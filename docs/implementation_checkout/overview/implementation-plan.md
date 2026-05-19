# Implementation Plan — Agent SQL

## 1. Overview (Tổng quan)

Kế hoạch triển khai chi tiết cho 2 chức năng cốt lõi: **Cloud DB Connection** và **Import Local Data** trong hệ thống Agent SQL.

Agent SQL là hệ thống NL2SQL đa agent với kiến trúc microservices gồm 4 services chính:

| Service | Port | Vai trò |
|---------|------|---------|
| Frontend (Next.js) | 3000 | UI, state management, visualizations |
| API Gateway (FastAPI) | 8000 | Orchestrator, Kafka producer/consumer |
| NL2SQL Service (FastAPI) | 8002 | Multi-agent AI pipeline |
| Query Service (FastAPI) | 8001 | SQL executor, security validation |
| Import Service (FastAPI) | 8003 | Data source manager, file processor |

**Message Broker:** Apache Kafka (topics: `nl2sql.requests`, `nl2sql.responses`, `query.requests`, `query.responses`)

**Primary Database:** Supabase (PostgreSQL)

**Storage:** Supabase Storage (bucket "imports" — lưu Parquet files)

---

## 2. Các bước triển khai chi tiết

### Bước 1: Cloud DB Connection

**Mục tiêu:** Cho phép user kết nối đến database từ xa và sử dụng nó như nguồn dữ liệu để đặt câu hỏi NL2SQL. Data không được copy — mọi query đều được thực thi trực tiếp trên database nguồn.

#### 1.1 Các Thành Phần Cần Triển Khai

**A. Import Service — Connection Adapters**

**File:** `services/import-service/adapters/`

Mỗi adapter phải implement interface:
```python
class BaseAdapter:
    async def test_connection(self) -> dict
    async def list_sources(self) -> list[dict]
    async def get_schema(self, table_name: str) -> dict
    async def close(self) -> None
```

**Adapters cần implement:**

| Adapter | Driver Python | Trạng thái |
|---------|--------------|-----------|
| `postgresql.py` | psycopg2-binary | Đã có |
| `mysql.py` | PyMySQL | Đã có |
| `mongodb.py` | motor (async) | Đã có |
| `sqlite_adapter.py` | sqlite3 (stdlib) | Đã có |
| `duckdb_adapter.py` | duckdb | Đã có |
| `redis_adapter.py` | redis-py | Đã có |

**B. Import Service — Connection Service**

**File:** `services/import-service/services/connection_service.py`

```python
# CRUD operations cho saved_connections
async def create_connection(params: dict) -> str  # trả về connection_id
async def get_connection(connection_id: str) -> dict
async def list_connections(user_id: str) -> list[dict]
async def delete_connection(connection_id: str) -> bool
async def activate_connection(connection_id: str) -> bool
```

**Database Schema:**
```sql
-- Bảng public.saved_connections (từ connection_schema.sql)
CREATE TABLE public.saved_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    name TEXT NOT NULL,
    db_type TEXT NOT NULL,           -- postgresql, mysql, mongodb, file, ...
    host TEXT,
    port INTEGER,
    database_name TEXT,
    username TEXT,
    password TEXT,                   -- ⚠ Cần encrypt (TODO)
    tables JSONB,                    -- danh sách bảng đã chọn
    storage_path TEXT,               -- dùng cho file imports
    is_active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bảng public.import_registry
CREATE TABLE public.import_registry (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID REFERENCES public.saved_connections(id),
    table_name TEXT NOT NULL,
    schema_info JSONB,
    row_count_estimate INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**C. Import Service — Import Router**

**File:** `services/import-service/routers/import_router.py`

```python
POST /import/test-connection    # Test kết nối DB
POST /import/list-sources       # Liệt kê bảng/collection
POST /import/execute            # Đăng ký kết nối

POST /import/upload-file        # Upload file (multipart)
POST /import/execute-file       # Import file đã upload
```

**D. Query Service — External Executor**

**File:** `services/query-service/core/external_executor.py`

```python
async def execute_external(
    sql: str,
    db_type: str,
    host: str,
    port: int,
    database: str,
    username: str,
    password: str
) -> dict:  # {columns, rows, row_count}
```

**Routing logic:**
```python
if db_type == "postgresql":
    conn = psycopg2.connect(...)
elif db_type == "mysql":
    conn = PyMySQL.connect(...)
elif db_type == "mongodb":
    client = motor.AsyncIOMotorClient(...)
elif db_type == "sqlite":
    conn = sqlite3.connect(...)
```

**E. NL2SQL Service — Schema Fetching**

**File:** `services/nl2sql-service/core/schema_cache.py`

```python
# Cache schema với TTL 30 giây
# Sau khi import/execute gọi /schema/refresh → cache bị xóa
# Lần gọi tiếp theo sẽ fetch schema từ DB thật
class SchemaCache:
    async def get_schema(connection_params: dict) -> dict
    async def refresh(connection_id: str) -> None
```

**F. API Gateway — Proxy Routes**

**File:** `services/api-gateway/routers/gateway_router.py`

```python
# Proxy tất cả /import/* và /connections/* sang Import Service
@router.api_route("/import/{path:path}", methods=["GET","POST","PUT","DELETE"])
async def proxy_import(path: str, request: Request):
    return await forward_to_import_service(path, request)
```

#### 1.2 Flow Diagram

```
User → DataImport UI
  [1] POST /import/test-connection → OK/Error
  [2] POST /import/list-sources   → [{name, columns, rows}]
  [3] User chọn bảng
  [4] POST /import/execute
          Import Service:
            INSERT saved_connections (is_active=true)
            INSERT import_registry
            GET /schema/refresh → NL2SQL Service (invalidate cache)
  [5] Connection hiển thị trong ConnectionSidebar
  [6] User đặt câu hỏi → NL2SQL pipeline → Query Service
          Query Service: external_executor.py
          → Kết nối trực tiếp external DB
          → Execute SELECT
          → Trả kết quả
```

#### 1.3 Kiểm Thử

| Test Case | Mô tả | Expected |
|-----------|-------|---------|
| TC-CDB-01 | Test connection PostgreSQL hợp lệ | `{success: true}` |
| TC-CDB-02 | Test connection sai password | `{success: false, error: "..."}` |
| TC-CDB-03 | List sources PostgreSQL | Danh sách bảng với schema |
| TC-CDB-04 | Import và query bảng customers | Kết quả SQL đúng |
| TC-CDB-05 | Query bảng không được chọn | Bị từ chối (scope check) |
| TC-CDB-06 | Delete connection | Connection bị xóa, không query được |
| TC-CDB-07 | Activate connection khác | Connection cũ deactivate |

#### 1.4 Known Issues & TODO

| Issue | Mức độ | TODO |
|-------|--------|------|
| Passwords lưu plain-text | Critical | Implement AES-256 encryption trước khi lưu |
| Active connection không filter theo user_id | High | Thêm WHERE user_id = $current_user |
| Dual connection systems (api-gateway vs import-service) | Medium | Consolidate về 1 source of truth |
| Không có connection pooling | Medium | Implement với asyncpg/aiomysql |

---

### Bước 2: Import Local Data

**Mục tiêu:** Cho phép user upload file dữ liệu (CSV, Excel, JSON, Parquet, SQL dump). File được parse bằng pandas, chuyển đổi sang Parquet, lưu lên Supabase Storage. Khi query, DuckDB load Parquet từ Storage và thực thi SQL.

#### 2.1 Các Thành Phần Cần Triển Khai

**A. Import Service — File Adapter**

**File:** `services/import-service/adapters/file_adapter.py`

```python
class FileAdapter:
    async def parse_file(self, file: UploadFile) -> pd.DataFrame
    async def get_schema(self, df: pd.DataFrame) -> list[dict]
    async def to_parquet(self, df: pd.DataFrame, path: str) -> str
    
    def _detect_file_type(filename: str) -> str  # csv/excel/json/parquet/sql
    def _read_csv(file) -> pd.DataFrame
    def _read_excel(file) -> pd.DataFrame
    def _read_json(file) -> pd.DataFrame
    def _read_parquet(file) -> pd.DataFrame
```

**Mapping type → dtype Parquet:**
```python
DTYPE_MAP = {
    "int64": "INTEGER",
    "float64": "FLOAT",
    "object": "TEXT",
    "datetime64[ns]": "TIMESTAMP",
    "bool": "BOOLEAN"
}
```

**B. Import Service — Import Router (File Endpoints)**

**File:** `services/import-service/routers/import_router.py`

```python
POST /import/upload-file
    # multipart/form-data: file=<binary>
    # Response: {file_id, sources: [{name, columns}]}
    
POST /import/execute-file
    # Body: {file_id, tables, name}
    # → Convert to Parquet → Upload Storage → Save connection
```

**Upload to Supabase Storage:**
```python
storage_path = f"imports/{user_id}/{file_id}/{table_name}.parquet"
supabase.storage.from_("imports").upload(storage_path, parquet_bytes)
```

**C. Query Service — Storage Executor**

**File:** `services/query-service/core/storage_executor.py`

```python
async def execute_on_storage(
    sql: str,
    storage_path: str,
    tables: list[str],
    allowed_tables: list[str]  # scope check
) -> dict:
    # 1. Download Parquet từ Supabase Storage
    # 2. Load vào DuckDB in-memory
    # 3. Validate scope (chỉ query bảng trong allowed_tables)
    # 4. Execute SQL
    # 5. Fetch và trả về kết quả
```

**DuckDB execution:**
```python
import duckdb

con = duckdb.connect(":memory:")
con.execute(f"""
    CREATE TABLE {table_name} AS
    SELECT * FROM parquet_scan('{parquet_path}')
""")
result = con.execute(sql).fetchdf()
```

**D. Query Service — Security Layer**

**File:** `services/query-service/core/security.py`

```python
BLOCKED_KEYWORDS = [
    "INSERT", "UPDATE", "DELETE", "DROP", "ALTER",
    "CREATE", "TRUNCATE", "EXEC", "EXECUTE", "CALL"
]

def validate_sql(sql: str, db_type: str = None) -> tuple[bool, str]:
    # Returns (is_valid, error_message)
    sql_upper = sql.upper().strip()
    if not sql_upper.startswith(("SELECT", "WITH")):
        return False, "Only SELECT queries are allowed"
    for keyword in BLOCKED_KEYWORDS:
        if f" {keyword} " in f" {sql_upper} ":
            return False, f"Keyword '{keyword}' is not allowed"
    return True, ""

def check_table_scope(sql: str, allowed_tables: list[str]) -> tuple[bool, str]:
    # Kiểm tra SQL chỉ dùng bảng trong allowed_tables
```

**E. NL2SQL Service — Schema từ Parquet**

**File:** `services/nl2sql-service/core/schema_cache.py`

Khi db_type == "file", schema được đọc từ Parquet metadata thay vì query database:
```python
if connection_params["db_type"] == "file":
    schema = await read_parquet_schema(storage_path)
else:
    schema = await query_information_schema(connection_params)
```

#### 2.2 Flow Diagram

```
User → DataImport UI → Upload File
  [1] POST /import/upload-file (multipart)
          Import Service:
            FileAdapter.parse_file() → pandas DataFrame
            Detect schema: {name, type} per column
            Lưu temp (disk/memory) với file_id
          Response: {file_id, sources: [{name, columns}]}
          
  [2] User xem preview schema → Xác nhận import
  
  [3] POST /import/execute-file {file_id, tables, name}
          Import Service:
            Read DataFrame từ temp
            Convert → Parquet (pyarrow)
            Upload → Supabase Storage "imports/{uid}/{fid}/{table}.parquet"
            INSERT saved_connections {db_type: "file", storage_path, tables}
            INSERT import_registry
            GET /schema/refresh → NL2SQL Service
            
  [4] User đặt câu hỏi về file data
  
  [5] NL2SQL pipeline → sql_query
  
  [6] Query Service:
          Nhận biết db_type == "file"
          storage_executor.py:
            Download Parquet từ Supabase Storage
            Load DuckDB in-memory
            Validate SQL + scope
            Execute → {columns, rows}
          → Kafka → API Gateway → Frontend
```

#### 2.3 Kiểm Thử

| Test Case | Mô tả | Expected |
|-----------|-------|---------|
| TC-FILE-01 | Upload CSV hợp lệ | `{file_id, sources}` với schema đúng |
| TC-FILE-02 | Upload Excel multi-sheet | Mỗi sheet = 1 source |
| TC-FILE-03 | Upload file không hỗ trợ (.pdf) | Error: "File type not supported" |
| TC-FILE-04 | File quá lớn (>100MB) | Error: "File size limit exceeded" |
| TC-FILE-05 | Execute import CSV | Parquet được tạo trên Storage |
| TC-FILE-06 | Query bảng từ CSV đã import | Kết quả đúng với pandas |
| TC-FILE-07 | Query bảng không có trong file | Bị từ chối (scope check) |
| TC-FILE-08 | SQL có UPDATE trên file data | Bị từ chối (security) |

#### 2.4 Known Issues & TODO

| Issue | Mức độ | TODO |
|-------|--------|------|
| Không có file size limit | High | Thêm max_file_size = 100MB |
| Parquet không được cleanup | Medium | Thêm TTL + cleanup job |
| DuckDB load toàn bộ file vào memory | Medium | Implement lazy loading / streaming |
| SQL injection qua table name | Medium | Whitelist table names từ connection |

---

### Bước 3: Multi-Agent NL2SQL Pipeline

**Mục tiêu:** Xây dựng pipeline 5 agents để chuyển đổi ngôn ngữ tự nhiên thành SQL chính xác với khả năng tự sửa lỗi.

#### 3.1 Luồng 5 Agents

```
Input: { query: "Tổng doanh thu theo tháng", connection_params }

[Agent 1] Gatekeeper
  → Câu hỏi có liên quan đến data không?
  → Câu hỏi có đủ rõ ràng không?
  ✓ Pass / ✗ Reject với explanation
  
[Agent 2] Architect  
  → Fetch schema từ cache (hoặc query DB)
  → Phân tích intent: aggregation, GROUP BY month, SUM amount
  → Chọn bảng: orders, order_items
  → Tạo query plan: "Join orders + items, GROUP BY MONTH(created_at)"
  
[Agent 3] Generator
  → Sinh SQL từ query plan:
     SELECT DATE_TRUNC('month', o.created_at) as month,
            SUM(oi.price * oi.quantity) as revenue
     FROM orders o JOIN order_items oi ON o.id = oi.order_id
     GROUP BY 1 ORDER BY 1
  
[Agent 4] Validator
  → Kiểm tra SQL syntax
  → Kiểm tra bảng/cột tồn tại trong schema
  → Đảm bảo chỉ có SELECT (không DML)
  ✓ Valid / ✗ Fail → quay lại Generator
  
Output: { sql_query, explanation, intermediate_steps, selected_tables }
```

#### 3.2 LLM Providers

| Provider | Model | Ưu tiên |
|----------|-------|---------|
| Google Gemini | gemini-1.5-pro | Primary |
| OpenAI | gpt-4o | Fallback 1 |
| OpenRouter | claude-3.5-sonnet | Fallback 2 |

**Coordinator:** Thử từng provider theo thứ tự, với cooldown nếu provider bị rate-limit.

#### 3.3 Self-Repair Loop

```
Query thất bại
  → [Repair Agent] nhận: {sql_failed, error_message, schema}
  → Phân tích lỗi: syntax? wrong table? wrong column?
  → Sửa SQL
  → Thử lại (tối đa 3 lần)
  → Nếu vẫn fail: trả error cho user với explanation
```

---

### Bước 4: Kafka Communication

**Mục tiêu:** Thiết lập message broker để các services giao tiếp bất đồng bộ qua Kafka.

#### 4.1 Topics & Message Format

**nl2sql.requests:**
```json
{
  "correlation_id": "uuid-1234",
  "query": "Tổng doanh thu theo tháng",
  "connection_params": {
    "db_type": "postgresql",
    "host": "localhost",
    "port": 5432,
    "database_name": "shopdb",
    "username": "admin",
    "password": "secret",
    "tables": ["orders", "products"]
  },
  "repair_mode": false,
  "failed_sql": null,
  "error_message": null
}
```

**nl2sql.responses:**
```json
{
  "correlation_id": "uuid-1234",
  "success": true,
  "sql_query": "SELECT ...",
  "explanation": "...",
  "selected_tables": ["orders", "order_items"],
  "intermediate_steps": [...]
}
```

**query.requests:**
```json
{
  "correlation_id": "uuid-1234",
  "sql_query": "SELECT ...",
  "connection_params": { ... }
}
```

**query.responses:**
```json
{
  "correlation_id": "uuid-1234",
  "success": true,
  "columns": ["month", "revenue"],
  "rows": [
    {"month": "2024-01", "revenue": 45000},
    {"month": "2024-02", "revenue": 52000}
  ],
  "row_count": 12
}
```

#### 4.2 Correlation ID Pattern

```python
# API Gateway gửi request:
correlation_id = str(uuid4())
future = asyncio.Future()
self._pending[correlation_id] = future

await producer.send("nl2sql.requests", {
    "correlation_id": correlation_id,
    ...
})

# Chờ response (timeout 30s):
result = await asyncio.wait_for(future, timeout=30)

# Consumer loop:
async for msg in consumer:
    data = json.loads(msg.value)
    cid = data["correlation_id"]
    if cid in self._pending:
        self._pending[cid].set_result(data)
        del self._pending[cid]
```

---

### Bước 5: Deployment

**Mục tiêu:** Đóng gói toàn bộ hệ thống thành Docker Compose để deploy đồng nhất.

#### 5.1 Docker Compose Services

```yaml
services:
  frontend:       # Next.js    :3000
  api-gateway:    # FastAPI     :8000
  nl2sql-service: # FastAPI     :8002
  query-service:  # FastAPI     :8001
  import-service: # FastAPI     :8003
  kafka:          # Apache Kafka :9092/:9094
  zookeeper:      # ZooKeeper   :2181
```

#### 5.2 Environment Variables Cần Thiết

```env
# Supabase
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# LLM Providers
GOOGLE_API_KEY=AIza...
OPENAI_API_KEY=sk-...
OPENROUTER_API_KEY=sk-or-...

# Kafka
KAFKA_BOOTSTRAP_SERVERS=kafka:9092

# Services (internal Docker network)
IMPORT_SERVICE_URL=http://import-service:8003
QUERY_SERVICE_URL=http://query-service:8001
NL2SQL_SERVICE_URL=http://nl2sql-service:8002
```

#### 5.3 Thứ Tự Khởi Động

1. Zookeeper → Kafka (chờ ready)
2. Supabase (external, đã có)
3. Import Service
4. Query Service
5. NL2SQL Service
6. API Gateway
7. Frontend

---

### Bước 6: Checklist Triển Khai

**Mục tiêu:** Xác minh toàn bộ các hạng mục đã được triển khai trước khi release.

#### Cloud DB Connection

- [ ] Implement BaseAdapter interface đồng nhất
- [ ] Test tất cả 6 adapters (PostgreSQL, MySQL, MongoDB, SQLite, DuckDB, Redis)
- [ ] Encrypt password trước khi lưu vào `saved_connections`
- [ ] Add user_id scope cho active connection lookup
- [ ] Implement connection pooling
- [ ] UI: ConnectionSidebar hiển thị đúng active connection
- [ ] Refresh schema cache sau khi import thành công

#### Import Local Data

- [ ] Implement file size validation (max 100MB)
- [ ] Implement file type whitelist (.csv, .xlsx, .json, .parquet, .sql)
- [ ] Test pandas parsing cho tất cả file types
- [ ] Upload Parquet lên Supabase Storage thành công
- [ ] DuckDB execute query trên Parquet
- [ ] Table scope check (không query bảng ngoài scope)
- [ ] Implement Parquet cleanup job (TTL 30 ngày)

#### NL2SQL Pipeline

- [ ] Tất cả 5 agents hoạt động (Gatekeeper, Architect, Generator, Validator, Repair)
- [ ] LLM fallback chain hoạt động (Gemini → OpenAI → OpenRouter)
- [ ] Self-repair loop hoạt động (tối đa 3 lần)
- [ ] Schema cache với TTL 30s

#### Infrastructure

- [ ] Kafka topics được tạo tự động khi start
- [ ] Correlation ID pattern không bị leak/collision
- [ ] Health check endpoints cho tất cả services
- [ ] Logging tập trung

---

# Progress Report: Implementation Plan — Agent SQL

**Ngày cập nhật:** 20/05/2026
**Trạng thái tổng thể:** Đang triển khai

## 📈 Tiến trình tổng quan (Progress Overview)
- **Tổng số bước:** 6
- **Đã hoàn thành:** 4
- **Tiến độ (Completion):** 67%

---

## 📊 Chỉ số đánh giá (Evaluation Criteria)
| Chỉ số | Mục tiêu | Kết quả hiện tại | Đạt yêu cầu? |
| :--- | :--- | :--- | :--- |
| **Cloud DB Connection** | Tất cả 6 adapters hoạt động | 6/6 adapters có | ✅ |
| **File Import** | CSV/Excel/JSON/Parquet | Đã implement | ✅ |
| **NL2SQL Pipeline** | 5 agents hoạt động | 5/5 agents | ✅ |
| **Kafka Communication** | Correlation ID pattern | Đã implement | ✅ |
| **Password Encryption** | AES-256 trước khi lưu | Chưa thực hiện | ❌ |
| **File Size Limit** | Max 100MB | Chưa có | ❌ |

---

## ✅ Đã hoàn thành (Done)
- Cloud DB Connection — tất cả adapters (PostgreSQL, MySQL, MongoDB, SQLite, DuckDB, Redis)
- Import Local Data — FileAdapter, storage executor, DuckDB integration
- Multi-Agent NL2SQL Pipeline — 5 agents + LLM fallback chain
- Kafka Communication — topics, correlation ID pattern, timeout handling
- Docker Compose deployment

## ❌ Blockers
- Password lưu plain-text trong `saved_connections` — cần encrypt trước Production
- File size limit chưa được enforce

## 🔜 Bước tiếp theo (Next Steps)
- Implement AES-256 encryption cho password field
- Thêm file size validation (max 100MB)
- Hoàn thiện Checklist Triển Khai (Bước 6)
