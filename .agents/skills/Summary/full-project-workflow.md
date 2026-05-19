# Full Project Workflow — Agent SQL

> Mô tả chi tiết cách hoạt động của 2 chức năng chính: **Cloud DB Connection** và **Import Local Data** trong hệ thống Agent SQL.

---

## Tổng Quan Kiến Trúc

Agent SQL là hệ thống **NL2SQL (Natural Language to SQL) đa agent** cho phép người dùng đặt câu hỏi bằng ngôn ngữ tự nhiên và nhận kết quả từ nhiều nguồn dữ liệu khác nhau.

```
┌─────────────────────────────────────────────────────────────────┐
│              Frontend (Next.js – Port 3000)                     │
│   page.tsx · DataImport · HeroSearchInput · DataTable          │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTP REST
                         ▼
┌────────────────────────────────────────────────────────────────┐
│             API Gateway (FastAPI – Port 8000)                  │
│   gateway_router · gateway_service · kafka_producer           │
└──────┬─────────────────────────────────────────────┬──────────┘
       │ Kafka async                                 │ HTTP Proxy
       │ (4 topics)                                  │ /import/* /connections/*
       │                                             ▼
       │                               ┌─────────────────────────┐
       │                               │  Import Service          │
       │                               │  (FastAPI – Port 8003)  │
       │                               │  • DB Adapters           │
       │                               │  • File Adapters         │
       │                               │  • Connection CRUD       │
       │                               └─────────────────────────┘
       ▼
┌──────────────────────────────────────────────────────┐
│                    Apache Kafka                      │
│  nl2sql.requests   nl2sql.responses                  │
│  query.requests    query.responses                   │
└──────┬────────────────────────────┬─────────────────┘
       ▼                            ▼
┌──────────────────┐     ┌──────────────────────────┐
│  NL2SQL Service  │     │    Query Service          │
│  (Port 8002)     │     │    (Port 8001)            │
│                  │     │                          │
│  Multi-Agent:    │     │  • SQL Validation        │
│  Gatekeeper      │     │  • Semantic Translation  │
│  Architect       │     │  • External DB Executor  │
│  Generator       │     │  • Storage Executor      │
│  Validator       │     │    (DuckDB / Parquet)    │
│  Repair Agent    │     │                          │
└──────────────────┘     └──────────────────────────┘
                                   │
               ┌───────────────────┼───────────────────┐
               ▼                   ▼                   ▼
     ┌──────────────────┐ ┌───────────────┐ ┌──────────────────┐
     │  Supabase (PG)   │ │ External DBs  │ │ Supabase Storage │
     │  • saved_conns   │ │ PostgreSQL    │ │ (Parquet files)  │
     │  • import_reg    │ │ MySQL         │ │ + DuckDB         │
     │  • dashboards    │ │ MongoDB, etc  │ └──────────────────┘
     └──────────────────┘ └───────────────┘
```

---

## Chức Năng 1: Cloud DB Connection (Kết nối Database từ xa)

### Mục đích

Cho phép người dùng kết nối đến database PostgreSQL / MySQL / MongoDB / SQLite / Redis / DuckDB từ xa, chọn bảng cần làm việc, và đăng ký kết nối đó làm nguồn dữ liệu active để NL2SQL có thể query.

### Bước 1 — Test Connection

```
User mở DataImport Modal
  → Chọn loại DB (postgres / mysql / mongodb / redis / duckdb / sqlite)
  → Nhập: host, port, database, username, password

POST /import/test-connection
  API Gateway proxy → Import Service (Port 8003)
    └─ Tạo Adapter tương ứng (postgresql.py / mysql.py / ...)
         Adapter.test_connection()
           → Mở kết nối thật đến DB
           → Chạy query kiểm tra (SELECT 1 hoặc tương đương)
         Trả về: { success: true, message: "Connection successful" }
                  hoặc { success: false, error: "..." }
```

### Bước 2 — List Available Sources

```
POST /import/list-sources  (với cùng connection params)
  Import Service
    └─ Adapter.list_sources()
         PostgreSQL: SELECT table_name FROM information_schema.tables
         MySQL:      SHOW TABLES
         MongoDB:    db.list_collection_names()
         Redis:      KEYS *
         DuckDB:     SHOW TABLES
       → Với mỗi bảng: lấy column definitions + estimated row count
  Trả về: {
    sources: [
      { name: "customers", estimated_rows: 5000,
        columns: [{name: "id", type: "integer"}, ...] },
      { name: "orders", estimated_rows: 50000, ... }
    ]
  }
  
Frontend hiển thị danh sách bảng → User tick chọn bảng cần import
```

### Bước 3 — Execute Import & Save Connection

```
POST /import/execute  (connection params + selected tables)
  Import Service
    ├─ Validate: kiểm tra các bảng được chọn có tồn tại
    ├─ INSERT vào public.saved_connections:
    │    { db_type, host, port, database_name, username, password,
    │      tables: [...], is_active: true, name: "..." }
    ├─ INSERT vào public.import_registry:
    │    { connection_id, table_name, schema_info, ... }
    ├─ Đặt is_active = true cho connection này
    │    (các connection cũ vẫn còn nhưng không active)
    └─ GET /schema/refresh → NL2SQL Service
         → Xóa schema cache (TTL 30s) để load schema mới
         
Trả về: { success: true, connection_id: "...", tables: [...] }
Frontend cập nhật ConnectionSidebar, hiển thị connection mới active
```

### Cách Query Service thực thi khi dùng Cloud DB Connection

```
User đặt câu hỏi → (qua NL2SQL pipeline) → Query Service nhận:
  { sql_query: "SELECT ...", connection_params: { db_type: "postgresql", ... } }

Query Service
  ├─ Nhận biết db_type != "file"
  ├─ external_executor.py
  │    ├─ Tạo kết nối trực tiếp đến external DB
  │    │    PostgreSQL: psycopg2.connect(host, port, database, user, password)
  │    │    MySQL: PyMySQL.connect(...)
  │    │    MongoDB: Motor async client
  │    ├─ Execute SQL query
  │    └─ Fetch kết quả → {columns, rows, row_count}
  └─ Publish → Kafka: query.responses → API Gateway → Frontend
```

### Adapters hỗ trợ

| File | Database | Driver |
|------|----------|--------|
| `adapters/postgresql.py` | PostgreSQL / Supabase | psycopg2 |
| `adapters/mysql.py` | MySQL / MariaDB | PyMySQL |
| `adapters/mongodb.py` | MongoDB | Motor (async) |
| `adapters/sqlite_adapter.py` | SQLite | sqlite3 |
| `adapters/duckdb_adapter.py` | DuckDB | duckdb |
| `adapters/redis_adapter.py` | Redis | redis-py |

### API Endpoints — Cloud DB Connection

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/import/test-connection` | Kiểm tra kết nối |
| POST | `/import/list-sources` | Liệt kê bảng/collection |
| POST | `/import/execute` | Đăng ký kết nối + bảng |
| GET | `/connections/` | Danh sách connections đã lưu |
| GET | `/connections/{id}` | Chi tiết 1 connection |
| DELETE | `/connections/{id}` | Xóa connection |
| PUT | `/connections/{id}/activate` | Kích hoạt connection |

---

## Chức Năng 2: Import Local Data (Upload file CSV / Excel / JSON / Parquet)

### Mục đích

Cho phép người dùng upload file dữ liệu từ máy tính, hệ thống tự động parse, chuyển đổi sang Parquet, lưu lên Supabase Storage, và đăng ký làm nguồn dữ liệu để query bằng DuckDB.

### Bước 1 — Upload File

```
User mở DataImport Modal → Tab "Upload File"
  → Chọn file (CSV / Excel / JSON / Parquet / SQL dump)

POST /import/upload-file  (multipart/form-data: file=<binary>)
  API Gateway proxy → Import Service
    └─ Nhận diện loại file theo extension
         .csv       → file_adapter.py: pandas.read_csv()
         .xlsx/.xls → file_adapter.py: pandas.read_excel()
         .json      → file_adapter.py: pandas.read_json()
         .parquet   → file_adapter.py: pd.read_parquet()
         .sql       → sql_adapter.py: parse DDL/DML statements
       → DataFrame được tạo
       → Detect schema: tên cột + kiểu dữ liệu (int64, float64, object...)
       → Lưu tạm vào temp storage (disk hoặc memory)
       
Trả về: {
  file_id: "abc123def456",
  sources: [
    { name: "sales_data",
      columns: [{name: "date", type: "datetime64"}, ...] }
  ]
}

Frontend hiển thị preview schema → User xác nhận
```

### Bước 2 — Execute File Import

```
POST /import/execute-file  (file_id + selected tables + name)
  Import Service
    ├─ Đọc DataFrame từ temp storage (theo file_id)
    ├─ Chuyển đổi sang Parquet format (pyarrow)
    ├─ Upload Parquet lên Supabase Storage:
    │    bucket: "imports"
    │    path: "{user_id}/{file_id}/{table_name}.parquet"
    ├─ INSERT vào public.saved_connections:
    │    { db_type: "file",
    │      database_name: JSON.stringify(table_list),
    │      storage_path: "imports/{user_id}/{file_id}/",
    │      is_active: true }
    ├─ INSERT vào public.import_registry
    └─ GET /schema/refresh → NL2SQL Service
         → Schema cache bị xóa để load schema từ Parquet mới

Trả về: { success: true, connection_id: "...", tables: [...] }
```

### Cách Query Service thực thi trên File Import

```
User đặt câu hỏi → (qua NL2SQL pipeline) → Query Service nhận:
  { sql_query: "SELECT ...", connection_params: { db_type: "file", ... } }

Query Service
  ├─ Nhận biết db_type == "file"
  ├─ storage_executor.py
  │    ├─ Tải file Parquet từ Supabase Storage
  │    │    → HTTP download theo storage_path
  │    ├─ Load vào DuckDB in-memory:
  │    │    conn.execute("CREATE TABLE t AS SELECT * FROM parquet_scan('...')")
  │    ├─ Validate SQL:
  │    │    → Chỉ cho phép SELECT / WITH
  │    │    → Từ chối INSERT, UPDATE, DELETE, DROP, ALTER
  │    │    → Kiểm tra scope: chỉ query bảng có trong connection
  │    ├─ Execute SQL trên DuckDB in-memory
  │    └─ Fetch kết quả → {columns, rows, row_count}
  └─ Publish → Kafka: query.responses → API Gateway → Frontend
```

### Stack công nghệ — File Import

| Bước | Công nghệ | Ghi chú |
|------|----------|---------|
| Parse CSV | pandas.read_csv() | Auto-detect delimiter, encoding |
| Parse Excel | pandas.read_excel() | Multi-sheet, .xlsx và .xls |
| Parse JSON | pandas.read_json() | Flat hoặc array of objects |
| Parse Parquet | pd.read_parquet() | Direct load, schema-on-read |
| Parse SQL dump | sql_adapter.py | DDL + DML extraction |
| Chuyển đổi | pyarrow | Parquet columnar format |
| Lưu trữ | Supabase Storage | Bucket "imports" |
| Query engine | DuckDB in-memory | Cực nhanh cho analytical queries |

### File types hỗ trợ

| Extension | Adapter | Ghi chú |
|-----------|---------|---------|
| `.csv` | `file_adapter.py` | Phổ biến nhất |
| `.xlsx`, `.xls` | `file_adapter.py` | Hỗ trợ multi-sheet |
| `.json` | `file_adapter.py` | Array hoặc line-delimited |
| `.parquet` | `file_adapter.py` | Không cần chuyển đổi |
| `.sql` | `sql_adapter.py` | Parse DDL/DML |

---

## Luồng NL2SQL — Chung Cho Cả 2 Chức Năng

Sau khi user đã đăng ký connection (cloud DB hoặc file), luồng hỏi đáp diễn ra như sau:

```
[1] User nhập câu hỏi → POST /ask { question, connection_id }
                              ↓
[2] API Gateway: gateway_service.ask()
      ├─ GET /connections/{id} từ Import Service → lấy connection_params
      ├─ Tạo correlation_id (UUID4)
      └─ Publish → Kafka: nl2sql.requests
           { correlation_id, query, connection_params }
                              ↓
[3] NL2SQL Service: kafka_worker consume nl2sql.requests
      └─ nl2sql_service.generate_sql(query, connection_params)
           ├─ [Gatekeeper Agent]
           │    → Kiểm tra câu hỏi có rõ ràng không?
           │    → Từ chối nếu quá mơ hồ hoặc không liên quan đến data
           ├─ [Architect Agent]
           │    → Lấy schema từ cache (hoặc query DB nếu cache expired)
           │    → Phân tích intent của câu hỏi
           │    → Xác định bảng liên quan
           │    → Lập kế hoạch query (JOIN, GROUP BY, filter...)
           ├─ [Generator Agent]
           │    → Sinh SQL query từ kế hoạch của Architect
           │    → Sử dụng LLM (Gemini / OpenAI / OpenRouter)
           └─ [Validator Agent]
                → Kiểm tra SQL syntax hợp lệ
                → Chỉ cho phép SELECT (không DML)
                → Đảm bảo bảng được dùng có trong schema
      Publish → Kafka: nl2sql.responses
           { correlation_id, success, sql_query, explanation, intermediate_steps }
                              ↓
[4] API Gateway nhận SQL (matched by correlation_id)
      ├─ Rule-based SQL validation (lớp bảo mật thứ 2)
      └─ Publish → Kafka: query.requests
           { correlation_id, sql_query, connection_params }
                              ↓
[5] Query Service: kafka_worker consume query.requests
      ├─ Semantic Translation (nếu có MDL manifest):
      │    wren-core-py: semantic SQL → dialect-specific SQL
      ├─ SQL Security Validation:
      │    → Reject: INSERT, UPDATE, DELETE, DROP, ALTER, CREATE, TRUNCATE
      │    → Allow: SELECT, WITH (CTEs)
      └─ Route đến executor:
           db_type == "file"        → storage_executor.py (DuckDB)
           db_type == "postgresql"  → external_executor.py (psycopg2)
           db_type == "mysql"       → external_executor.py (PyMySQL)
           db_type == "mongodb"     → external_executor.py (Motor)
      Publish → Kafka: query.responses
           { correlation_id, success, columns, rows, row_count }
                              ↓
[6] API Gateway nhận kết quả (matched by correlation_id)
      ├─ Log vào query_history.json
      └─ Trả về HTTP response:
           { success, sql_query, explanation, data: {columns, rows}, metadata }
                              ↓
[7] Frontend hiển thị:
      ├─ DataTable: bảng dữ liệu có sort/filter/export
      ├─ ChartVisualization: biểu đồ tự động (bar/line/pie)
      ├─ SqlPreview: SQL query có syntax highlight
      └─ AgentPipeline: visualize từng bước của multi-agent
```

### Self-Repair Loop (khi query thất bại)

```
Query thất bại (lỗi SQL syntax hoặc runtime error)
      ↓
API Gateway nhận error từ Query Service
      ├─ Lần thử 1: gửi repair request
      │    Publish → Kafka: nl2sql.requests (repair mode)
      │    { correlation_id, query_original, sql_failed, error_message }
      │         ↓
      │    [Repair Agent] trong NL2SQL Service
      │    → Phân tích error_message
      │    → Sửa SQL: fix syntax, đổi tên bảng/cột, điều chỉnh JOIN
      │    → Trả SQL mới
      │         ↓
      │    Query Service thử lại với SQL đã sửa
      │
      └─ Tối đa 3 lần retry → nếu vẫn fail: trả error cho user
```

---

## Bảng So Sánh 2 Chức Năng

| Tiêu chí | Cloud DB Connection | Import Local Data |
|----------|--------------------|--------------------|
| **Nguồn dữ liệu** | External database server | File từ máy tính (CSV/Excel/JSON) |
| **Lưu trữ data** | Không copy — query trực tiếp | Convert → Parquet → Supabase Storage |
| **Query engine** | psycopg2 / PyMySQL / Motor | DuckDB in-memory |
| **Executor file** | `external_executor.py` | `storage_executor.py` |
| **db_type value** | `"postgresql"` / `"mysql"` / `"mongodb"` | `"file"` |
| **Latency** | Phụ thuộc network đến DB | Phụ thuộc file size + download |
| **Schema source** | `information_schema` của DB | Parquet file metadata |
| **Bảo mật** | Lưu credentials plain-text (cần cải thiện) | Chỉ file scope, không access ngoài |
| **Use case** | Production DB, live data | Analysis, adhoc data, reports |

---

## Key Files Reference

| Service | File | Vai trò |
|---------|------|---------|
| Import Service | `services/import-service/services/import_service.py` | Business logic import |
| Import Service | `services/import-service/services/connection_service.py` | Connection CRUD |
| Import Service | `services/import-service/adapters/postgresql.py` | PostgreSQL adapter |
| Import Service | `services/import-service/adapters/file_adapter.py` | File parser |
| Query Service | `services/query-service/core/external_executor.py` | Execute trên external DB |
| Query Service | `services/query-service/core/storage_executor.py` | Execute trên Parquet/DuckDB |
| Query Service | `services/query-service/core/security.py` | SQL validation |
| NL2SQL Service | `services/nl2sql-service/services/nl2sql_service.py` | Pipeline orchestrator |
| NL2SQL Service | `services/nl2sql-service/services/agents/` | 5 agent implementations |
| API Gateway | `services/api-gateway/services/gateway_service.py` | Orchestration + Kafka |
| Frontend | `frontend/src/components/DataImport.tsx` | Import UI modal |
| Frontend | `frontend/src/lib/api.ts` | API client |
| Database | `database/connection_schema.sql` | Schema của saved_connections |

---

*Được tạo từ review source code — Agent SQL Project — 2026-05-19*
