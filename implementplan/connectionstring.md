# Connection String Management & User Access Authorization

Xây dựng 2 chức năng cốt lõi theo PRD (F1, F2, F3): Cho phép Admin nhập Connection String → Backend mã hóa & lưu trữ → Phân quyền user access → Query Service dùng connection động theo từng user/workspace.

> [!IMPORTANT]
> Bạn (traductoan) đang build phần này **song song** với bạn đang build đăng nhập/đăng ký. Kế hoạch này giả định Supabase Auth đã hoạt động (JWT token có sẵn `user_id` qua `sub` claim). API Gateway đã có sẵn `get_user_id()` dependency.

---

## User Review Required

> [!WARNING]
> **Quyết định quan trọng cần xác nhận:**
> 1. **Mã hóa Connection String**: Dùng `Fernet` (symmetric encryption) với key lưu trong env var — hay dùng Supabase Vault? Plan hiện tại đề xuất **Fernet** vì đơn giản, không phụ thuộc Supabase plan.
> 2. **Lưu trữ Connections**: Lưu trong bảng `app_private.connections` trên cùng Supabase instance hiện tại (giống `dashboards`) — có OK không?
> 3. **Role system**: Chỉ 2 role đơn giản `admin` | `viewer` — admin toàn quyền, viewer chỉ query. Có cần thêm role nào không?
> 4. **Multi-database**: Mỗi user/workspace có thể kết nối **1 database tại một thời điểm** (active connection) — hay cần hỗ trợ nhiều connection song song?

## Open Questions

> [!IMPORTANT]
> 1. Bạn bè đang build Auth — trang `/login` đã hoạt động chưa? Có trả về JWT token trong cookie/header không?
> 2. Frontend hiện tại dùng `NEXT_PUBLIC_SUPABASE_ANON_KEY` — bạn đã config key này trong `.env.local` chưa?
> 3. Schema dữ liệu demo hiện tại (users, products, orders, order_items) sẽ vẫn giữ làm **sample data** hay chỉ dùng connection string mới?

---

## Proposed Changes

### Tổng quan Kiến trúc

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant GW as API Gateway
    participant QS as Query Service
    participant DB as Supabase (App DB)
    participant TDB as Target Database

    Note over FE: Admin nhập Connection String
    FE->>GW: POST /connections (encrypted payload)
    GW->>GW: Mã hóa password (Fernet)
    GW->>DB: INSERT vào app_private.connections
    GW-->>FE: Connection ID + test result

    Note over FE: Admin phân quyền user
    FE->>GW: POST /connections/{id}/members
    GW->>DB: INSERT vào app_private.connection_members

    Note over FE: User query data
    FE->>GW: POST /ask (+ JWT header)
    GW->>GW: Lookup active connection cho user
    GW->>GW: Giải mã connection string
    GW->>QS: Forward request + decrypted conn params
    QS->>TDB: Execute SELECT (read-only)
    QS-->>GW: Results
    GW-->>FE: Data + Chart
```

---

### Phase 1: Database Schema

#### [NEW] [connection_schema.sql](file:///home/traductoan/Seminar_Final/database/connection_schema.sql)

Tạo 2 bảng mới trong schema `app_private`:

```sql
-- Bảng lưu connection configurations
CREATE TABLE app_private.connections (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id      text NOT NULL,                    -- user_id của admin tạo connection
  name          text NOT NULL,                    -- Tên hiển thị (VD: "Production DB")
  db_type       text NOT NULL DEFAULT 'postgresql', -- postgresql | mysql (mở rộng sau)
  host          text NOT NULL,
  port          integer NOT NULL DEFAULT 5432,
  database_name text NOT NULL,
  username      text NOT NULL,
  password_enc  text NOT NULL,                    -- Mật khẩu đã mã hóa (Fernet)
  ssl_enabled   boolean NOT NULL DEFAULT true,
  is_active     boolean NOT NULL DEFAULT true,    -- Connection có đang active không
  schema_cache  jsonb DEFAULT '[]'::jsonb,        -- Cache metadata schema (tables, columns)
  settings      jsonb DEFAULT '{}'::jsonb,        -- timeout_ms, max_rows, allowed_tables...
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Bảng phân quyền user trên từng connection
CREATE TABLE app_private.connection_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES app_private.connections(id) ON DELETE CASCADE,
  user_id       text NOT NULL,
  role          text NOT NULL DEFAULT 'viewer',   -- 'admin' | 'viewer'
  granted_by    text NOT NULL,                    -- user_id của người cấp quyền
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, user_id)
);

-- Indexes
CREATE INDEX idx_connections_owner ON app_private.connections(owner_id);
CREATE INDEX idx_conn_members_user ON app_private.connection_members(user_id);
CREATE INDEX idx_conn_members_conn ON app_private.connection_members(connection_id);
```

**Giải thích thiết kế:**
- `password_enc`: Mật khẩu được mã hóa bằng Fernet (AES-128-CBC) trước khi lưu, không bao giờ lưu plaintext
- `schema_cache`: Lưu kết quả introspection schema (tên bảng, cột, data type) để NL2SQL sử dụng mà không phải query lại mỗi lần
- `settings`: JSON chứa `timeout_ms`, `max_rows`, `allowed_tables` (Schema Masking — PRD F2)
- `connection_members`: Cho phép admin share connection với viewer, viewer chỉ được query

---

### Phase 2: Backend — API Gateway

#### [NEW] [encryption.py](file:///home/traductoan/Seminar_Final/services/api-gateway/core/encryption.py)

Module mã hóa/giải mã connection password:

```python
# Dùng cryptography.fernet.Fernet
# Key đọc từ env var: ENCRYPTION_KEY
# Hàm: encrypt_value(plaintext) -> ciphertext
# Hàm: decrypt_value(ciphertext) -> plaintext
```

- Thêm `cryptography` vào `requirements.txt`
- Thêm `ENCRYPTION_KEY` vào `.env.example`

---

#### [NEW] [connection_store.py](file:///home/traductoan/Seminar_Final/services/api-gateway/core/connection_store.py)

Data access layer cho bảng `connections` + `connection_members` (tương tự pattern `dashboard_store.py`):

| Method | Mô tả |
|:---|:---|
| `create_connection(owner_id, params)` | Tạo connection mới, mã hóa password, tự động thêm owner làm admin member |
| `get_connection(conn_id, user_id)` | Lấy connection nếu user có quyền access |
| `list_connections(user_id)` | Liệt kê tất cả connections mà user có quyền |
| `update_connection(conn_id, owner_id, fields)` | Update connection (chỉ owner/admin) |
| `delete_connection(conn_id, owner_id)` | Xóa connection (chỉ owner) |
| `get_decrypted_params(conn_id, user_id)` | Giải mã password và trả về full DSN — **chỉ dùng nội bộ** |
| `add_member(conn_id, admin_id, target_user_id, role)` | Thêm user vào connection |
| `remove_member(conn_id, admin_id, target_user_id)` | Xóa user khỏi connection |
| `list_members(conn_id, admin_id)` | Liệt kê members |
| `update_schema_cache(conn_id, schema_data)` | Cập nhật schema cache |

---

#### [NEW] [connection_schemas.py](file:///home/traductoan/Seminar_Final/services/api-gateway/schemas/connection_schemas.py)

Pydantic models cho API request/response:

```python
class ConnectionCreateRequest(BaseModel):
    name: str
    db_type: str = "postgresql"
    host: str
    port: int = 5432
    database_name: str
    username: str
    password: str          # Plaintext — sẽ được mã hóa ở backend
    ssl_enabled: bool = True
    settings: dict = {}    # timeout_ms, max_rows, allowed_tables

class ConnectionResponse(BaseModel):
    success: bool
    connection: dict | None = None
    error: str | None = None

class ConnectionListResponse(BaseModel):
    success: bool
    connections: list[dict] = []

class MemberAddRequest(BaseModel):
    user_id: str
    role: str = "viewer"   # 'admin' | 'viewer'

class ConnectionTestResponse(BaseModel):
    success: bool
    tables: list[str] = []   # Danh sách bảng phát hiện được
    error: str | None = None

class SchemaInfoResponse(BaseModel):
    success: bool
    tables: list[dict] = []  # [{name, columns: [{name, type}]}]
```

---

#### [NEW] [connection_service.py](file:///home/traductoan/Seminar_Final/services/api-gateway/services/connection_service.py)

Business logic layer:

| Method | Mô tả |
|:---|:---|
| `create(params, owner_id)` | Validate → encrypt password → save → auto-test connection → introspect schema → cache |
| `test_connection(conn_id, user_id)` | Giải mã params → thử kết nối PostgreSQL → trả kết quả |
| `introspect_schema(conn_id, user_id)` | Kết nối target DB → query `information_schema.tables` + `columns` → lưu vào `schema_cache` |
| `get_active_connection(user_id)` | Tìm connection active mà user có quyền (ưu tiên connection gần nhất) |
| `resolve_dsn(user_id)` | Trả về DSN giải mã cho Query Service sử dụng |

---

#### [NEW] [connection_router.py](file:///home/traductoan/Seminar_Final/services/api-gateway/routers/connection_router.py)

API endpoints mới:

| Endpoint | Method | Auth | Mô tả |
|:---|:---|:---|:---|
| `/connections` | POST | Required | Tạo connection mới (Admin) |
| `/connections` | GET | Required | Liệt kê connections của user |
| `/connections/{id}` | GET | Required | Chi tiết 1 connection |
| `/connections/{id}` | PUT | Required (Admin) | Update connection |
| `/connections/{id}` | DELETE | Required (Admin) | Xóa connection |
| `/connections/{id}/test` | POST | Required | Test connection |
| `/connections/{id}/schema` | GET | Required | Lấy schema info |
| `/connections/{id}/schema/refresh` | POST | Required (Admin) | Re-introspect schema |
| `/connections/{id}/members` | GET | Required (Admin) | List members |
| `/connections/{id}/members` | POST | Required (Admin) | Thêm member |
| `/connections/{id}/members/{user_id}` | DELETE | Required (Admin) | Xóa member |
| `/connections/active` | GET | Required | Lấy active connection của current user |

---

#### [MODIFY] [main.py](file:///home/traductoan/Seminar_Final/services/api-gateway/main.py)

- Import và mount `connection_router` vào app
- Thêm tag `Connections`

#### [MODIFY] [config.py](file:///home/traductoan/Seminar_Final/services/api-gateway/core/config.py)

- Thêm field `ENCRYPTION_KEY: str = ""`
- Đặt `AUTH_REQUIRED: bool = True` (bật authentication cho connection endpoints)

#### [MODIFY] [gateway_service.py](file:///home/traductoan/Seminar_Final/services/api-gateway/services/gateway_service.py)

- Sửa method `ask()` và `manual_query()`: Trước khi gọi Query Service, resolve DSN từ active connection của user → truyền DSN vào payload Kafka/HTTP
- Nếu user không có active connection → fallback về connection mặc định (env var hiện tại)

---

### Phase 3: Backend — Query Service

#### [MODIFY] [query_router.py](file:///home/traductoan/Seminar_Final/services/query-service/routers/query_router.py)

- Endpoint `/execute` nhận thêm optional field `connection_params` trong request body
- Nếu có `connection_params` → dùng connection đó thay vì env default

#### [MODIFY] [database.py](file:///home/traductoan/Seminar_Final/services/query-service/core/database.py)

- Thêm method `execute_query_with_params(sql, conn_params)` — tạo connection tạm từ params truyền vào thay vì dùng singleton config
- Vẫn giữ `readonly=True` và `statement_timeout`

#### [MODIFY] [query_service.py](file:///home/traductoan/Seminar_Final/services/query-service/services/query_service.py)

- Method `execute()` nhận thêm optional `conn_params`
- Nếu có → dùng `execute_query_with_params()`, nếu không → dùng default

#### [MODIFY] [query_schemas.py](file:///home/traductoan/Seminar_Final/services/query-service/schemas/query_schemas.py)

- `QueryExecuteRequest` thêm optional `connection_params: dict | None = None`

---

### Phase 4: Frontend Updates

#### [MODIFY] [DataImport.tsx](file:///home/traductoan/Seminar_Final/frontend/src/components/DataImport.tsx)

Nâng cấp component hiện tại (đang dùng `simulateUpload` giả lập) → gọi API thật:

- Tab "Database Connection": Submit form → `POST /connections` → hiển thị kết quả test
- Thêm hiển thị schema tables sau khi connect thành công
- Thêm section "Schema Masking" — admin chọn bảng/cột allowed (PRD F2)

#### [NEW] [ConnectionManager.tsx](file:///home/traductoan/Seminar_Final/frontend/src/components/ConnectionManager.tsx)

Component quản lý connections (danh sách, switch active, delete):

- List connections với trạng thái (active/inactive)
- Nút "Set Active" để chuyển connection
- Nút "Members" mở modal phân quyền

#### [NEW] [MemberManager.tsx](file:///home/traductoan/Seminar_Final/frontend/src/components/MemberManager.tsx)

Modal phân quyền user:

- Input email/user_id + dropdown role (admin/viewer)
- List members hiện tại với nút xóa
- Chỉ hiển thị cho admin

#### [MODIFY] [api.ts](file:///home/traductoan/Seminar_Final/frontend/src/lib/api.ts)

Thêm các API functions:

```typescript
// Connection CRUD
export async function createConnection(params): Promise<ConnectionResponse>
export async function listConnections(): Promise<ConnectionListResponse>
export async function testConnection(connId: string): Promise<TestResponse>
export async function getSchema(connId: string): Promise<SchemaResponse>

// Member management
export async function addMember(connId, userId, role): Promise<Response>
export async function listMembers(connId): Promise<MemberListResponse>
export async function removeMember(connId, userId): Promise<Response>

// Active connection
export async function getActiveConnection(): Promise<ConnectionResponse>
```

> [!IMPORTANT]
> Tất cả API calls phải kèm JWT token trong header `Authorization: Bearer <token>`. Cần update `api.ts` để tự động attach token từ Supabase session.

#### [MODIFY] [NavBar.tsx](file:///home/traductoan/Seminar_Final/frontend/src/components/NavBar.tsx)

- Hiển thị tên active connection bên cạnh user info
- Nút "Switch Connection" mở ConnectionManager

---

### Phase 5: Skill & Agent Configuration

#### [NEW] [SKILL.md](file:///home/traductoan/Seminar_Final/.agents/skills/backend/connection-management/SKILL.md)

Skill mới hướng dẫn agent cách:
- Tạo/quản lý database connections an toàn
- Mã hóa credentials
- Introspect schema
- Schema masking logic
- Validation rules (chỉ PostgreSQL hiện tại, port range, host format)

#### [NEW] [sql-agent.md](file:///home/traductoan/Seminar_Final/.agents/agents/sql-agent.md)

Agent definition cho SQL Agent (hiện chưa có file agent riêng):
- Reference skill: `connection-management`, `nl2sql_skill`
- Workflow: Nhận yêu cầu → Check active connection → Introspect schema nếu cần → NL2SQL pipeline
- Security rules: Không bao giờ log plaintext password, luôn dùng encrypted storage

#### [MODIFY] [RULES.md](file:///home/traductoan/Seminar_Final/.agents/RULES.md)

Bổ sung:
- Section về Connection Management workflow
- Rule: Mọi thao tác liên quan credential phải qua encryption module
- Rule: Frontend không bao giờ nhận được plaintext password từ API

---

## Verification Plan

### Automated Tests

1. **Unit Test encryption module:**
   ```bash
   pytest services/api-gateway/tests/test_encryption.py -v
   ```
   - Verify encrypt → decrypt roundtrip
   - Verify khác nhau mỗi lần encrypt (IV random)

2. **API Integration Test (Skill: api-integration):**
   ```bash
   pytest services/api-gateway/tests/test_connection_api.py -v
   ```
   - CRUD connections
   - Permission check (viewer không thể delete)
   - Invalid connection string → proper error

3. **Security Test:**
   - Verify password_enc trong DB không readable
   - Verify API response không chứa plaintext password
   - Verify non-member không access được connection

### Manual Verification

1. Mở Frontend → Connect Database tab → Nhập connection params → Verify kết nối thành công
2. Check Supabase DB → `app_private.connections` → Verify `password_enc` là ciphertext
3. Thêm member → Login bằng account khác → Verify chỉ thấy connections được phân quyền
4. Query qua connection mới → Verify data trả về từ target DB (không phải default Supabase)

---

## Thứ tự Triển khai Đề xuất

| Step | Task | Estimated |
|:---|:---|:---|
| 1 | Database Schema (migration SQL) | 15 min |
| 2 | Encryption module + unit test | 20 min |
| 3 | Connection Store (data access layer) | 30 min |
| 4 | Connection Service + Schemas | 30 min |
| 5 | Connection Router + mount vào app | 20 min |
| 6 | Query Service dynamic connection | 20 min |
| 7 | Gateway Service integration | 20 min |
| 8 | Frontend API functions | 15 min |
| 9 | DataImport upgrade (real API) | 30 min |
| 10 | ConnectionManager + MemberManager | 30 min |
| 11 | Skill + Agent files | 15 min |
| 12 | Integration testing | 30 min |
| **Total** | | **~4.5 hours** |
