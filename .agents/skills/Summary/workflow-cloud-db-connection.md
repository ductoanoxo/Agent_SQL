# Workflow: Cloud Database Connection & Connection String

> Mô tả chi tiết cách hoạt động của 2 chức năng **Connection String** và **Cloud Database Connection** trong hệ thống Agent SQL.

---

## Tổng quan kiến trúc

```
Frontend (Next.js)
     │  DataImport.tsx — Form nhập connection string / credentials
     │  ConnectionSidebar.tsx — Quản lý danh sách connections
     ▼
API Gateway (FastAPI :8000)
     │  Inject X-User-ID header → forward đến Import Service
     ▼
Import Service (FastAPI :8001 internal)
     │
     ├── Database Adapters
     │     ├── postgresql.py   → psycopg2 + URI normalization
     │     ├── mysql.py        → pymysql
     │     ├── mongodb.py      → pymongo + schema inference
     │     ├── sqlite_adapter.py
     │     ├── duckdb_adapter.py
     │     └── redis_adapter.py
     │
     ├── Connection Service
     │     └── app_private.connections (Supabase Postgres)
     │
     └── MDL Manifest Generator
           └── Định nghĩa schema cho NL2SQL service
```

---

## Chức năng 1: Connection String (URI)

### Các định dạng Connection String được hỗ trợ

| Database | Ví dụ URI |
|----------|-----------|
| PostgreSQL | `postgresql://user:pass@host:5432/dbname` |
| Supabase | `postgresql://postgres:[pass]@db.xxx.supabase.co:5432/postgres` |
| MySQL | `mysql://user:pass@host:3306/dbname` |
| MongoDB Atlas | `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/database` |
| Redis | `redis://:pass@localhost:6379/0` |

### Luồng xử lý Connection String

```
[1] USER nhập Connection String trên UI
    File: frontend/src/components/DataImport.tsx (lines 74-118)
    - Toggle useUri state bật URI mode
    - Các loại MongoDB, Supabase tự động bật URI mode
         │
         ▼
[2] FRONTEND validate và gửi request
    POST /import/test-connection
    Body: { db_type, connection_string }
         │
         ▼
[3] API GATEWAY thêm X-User-ID → forward
    File: services/api-gateway/routers/import_proxy_router.py
         │
         ▼
[4] IMPORT SERVICE parse Connection String
    File: services/import-service/services/connection_service.py (lines 145-166)
    Hàm: parse_connection_string()
    ┌──────────────────────────────────────────────────────────┐
    │  Dùng urlparse() + unquote() để phân tích URI            │
    │  Xử lý ký tự đặc biệt URL-encoded trong password        │
    │  (ví dụ: @ # ? → %40 %23 %3F)                           │
    │  Trả về: { host, port, database_name, username, password }│
    └──────────────────────────────────────────────────────────┘
         │
         ▼
[5] DATABASE ADAPTER normalize URI trước khi connect
    File: services/import-service/adapters/postgresql.py (lines 8-36)
    Hàm: _normalize_uri()
    - Decode trước, re-encode lại để tránh double-encoding
    - Đảm bảo đặc ký tự trong credentials không gây lỗi kết nối
```

---

## Chức năng 2: Cloud Database Connection (End-to-End)

### Luồng hoạt động đầy đủ

```
[1] USER điền thông tin kết nối
    File: frontend/src/components/DataImport.tsx
    Hỗ trợ 2 chế độ:
    ┌─────────────────────────────────────────┐
    │  Chế độ URI: paste connection string    │
    │  Chế độ Form: nhập host/port/db/user/pw │
    └─────────────────────────────────────────┘
         │
         ▼
[2] USER nhấn "Test Connection"
    FRONTEND: POST /import/test-connection
    Body: { db_type, host, port, database_name, username, password, connection_string }
         │
         ▼
[3] IMPORT SERVICE tạo Adapter tương ứng
    File: services/import-service/services/connection_service.py
    Hàm: _make_adapter() (lines 692-733)
    ┌─────────────────────────────────────────────────┐
    │  db_type='postgresql' → PostgreSQLAdapter        │
    │  db_type='mysql'      → MySQLAdapter             │
    │  db_type='mongodb'    → MongoDBAdapter           │
    │  db_type='sqlite'     → SQLiteAdapter            │
    │  db_type='duckdb'     → DuckDBAdapter            │
    │  db_type='redis'      → RedisAdapter             │
    │  db_type='file'       → _StorageRegistryAdapter  │
    └─────────────────────────────────────────────────┘
         │
         ▼
[4] ADAPTER kết nối và kiểm tra
    adapter.test_connection() → True/False
    ┌──────────────────────────────────────────────────────────┐
    │  PostgreSQL: psycopg2.connect(conn_string, timeout=5)    │
    │  MySQL: pymysql.connect(host,port,db,user,pass,timeout=5)│
    │  MongoDB: MongoClient(uri, serverSelectionTimeoutMS=5000) │
    └──────────────────────────────────────────────────────────┘
         │
         ▼ Thành công → trả về { status: "ok" }
         │
[5] FRONTEND gọi tiếp: List Sources (Tables/Collections)
    POST /import/list-sources
    Body: { db_type, ...same credentials }
         │
         ▼
[6] ADAPTER trích xuất Schema
    adapter.list_sources() → List[SourceMeta]
    ┌──────────────────────────────────────────────────────────────────┐
    │  PostgreSQL:                                                      │
    │    SELECT * FROM information_schema.tables                        │
    │    SELECT * FROM information_schema.columns WHERE table_name=?    │
    │    Dùng pg_class để ước tính row count                           │
    │                                                                   │
    │  MySQL:                                                           │
    │    SHOW TABLES                                                    │
    │    DESCRIBE <table_name>                                          │
    │                                                                   │
    │  MongoDB:                                                         │
    │    db.list_collection_names()                                     │
    │    collection.find_one() → flatten nested doc → infer schema     │
    │    collection.estimated_document_count()                          │
    └──────────────────────────────────────────────────────────────────┘
         │
         ▼ Trả về: [{ name, columns: [{name, type}], estimated_rows }]
         │
[7] FRONTEND hiển thị danh sách bảng để USER chọn
    Checkbox UI để chọn bảng muốn "import"
    DataImport.tsx (lines 557-630)
         │
         ▼
[8] USER đặt tên connection và nhấn "Import"
    FRONTEND: POST /import/execute
    Body: { db_type, credentials, selected_tables[], connection_name }
         │
         ▼
[9] IMPORT SERVICE xử lý và đăng ký connection
    File: services/import-service/routers/import_router.py (lines 55-98)
    Hàm: execute_import()
    ┌──────────────────────────────────────────────────────────────────────┐
    │  1. Tạo ImportedTable cho mỗi bảng được chọn (metadata only)        │
    │  2. Generate connection label từ connection_string hoặc host/db     │
    │  3. Gọi connection_service.find_by_params()                         │
    │     → Kiểm tra connection cùng db_type/host/port/database đã tồn tại│
    │  4. Nếu chưa: connection_service.create() → lưu vào Supabase Postgres│
    │  5. connection_service.activate() → đặt làm active connection       │
    │  6. Gọi adapter.generate_mdl() → tạo MDL manifest cho NL2SQL        │
    └──────────────────────────────────────────────────────────────────────┘
         │
         ▼
[10] LƯU VÀO SUPABASE POSTGRES — app_private.connections
    ┌──────────────────────────────────────────────────────────────┐
    │  id (UUID)                                                   │
    │  user_id                                                     │
    │  name (tên hiển thị)                                        │
    │  db_type (postgresql | mysql | mongodb | ...)               │
    │  host, port, database_name                                  │
    │  username, password (plaintext — cần encrypt)               │
    │  connection_string (raw URI nếu có)                         │
    │  mdl_manifest (JSONB — schema cho NL2SQL)                   │
    │  created_at, last_used_at                                   │
    └──────────────────────────────────────────────────────────────┘
         │
[11] NOTIFY NL2SQL SERVICE
     POST /schema/refresh → invalidate schema cache
     NL2SQL sẽ đọc MDL manifest mới cho lần query tiếp theo
         │
[12] FRONTEND hiển thị kết quả + chuyển sang giao diện query
```

---

## MDL Manifest — Schema cho NL2SQL

Được tự động sinh ra từ `adapter.generate_mdl()` sau khi kết nối thành công.

```json
{
  "catalog": "my_catalog",
  "schema": "public",
  "models": [
    {
      "name": "orders",
      "table_reference": { "catalog": "", "schema": "public", "table": "orders" },
      "columns": [
        { "name": "id",          "type": "bigint" },
        { "name": "customer_id", "type": "bigint" },
        { "name": "total",       "type": "double" },
        { "name": "created_at",  "type": "timestamp" }
      ],
      "primary_key": "id"
    }
  ],
  "relationships": [
    {
      "name": "orders_customers",
      "models": ["orders", "customers"],
      "join_type": "many_to_one",
      "condition": "\"orders\".customer_id = \"customers\".id"
    }
  ]
}
```

---

## Query Time — Truy vấn dữ liệu từ Cloud DB

Khi user hỏi bằng ngôn ngữ tự nhiên hoặc chạy SQL thủ công:

```
[1] USER gõ câu hỏi / SQL query
         │
         ▼
[2] NL2SQL SERVICE (nếu natural language)
    - Đọc MDL manifest từ connection record
    - Dùng Wren-core Rust engine dịch ngôn ngữ tự nhiên → SQL
         │
         ▼
[3] QUERY SERVICE
    File: services/query-service/core/external_executor.py
    Hàm: execute_on_external(conn_row, sql, max_rows=1000)
    ┌──────────────────────────────────────────────────────────┐
    │  1. Lấy active connection từ connection_service          │
    │  2. Tùy db_type tạo connection:                          │
    │     - PostgreSQL: psycopg2 với readonly=True             │
    │     - MySQL: pymysql                                     │
    │     - Khác: adapter tương ứng                           │
    │  3. SET connection READ-ONLY (chỉ SELECT)               │
    │  4. Execute SQL với LIMIT max_rows                       │
    │  5. Return { columns, rows, row_count, truncated }       │
    └──────────────────────────────────────────────────────────┘
         │
         ▼
[4] Kết quả trả về Frontend — KHÔNG lưu vào Agent_SQL
    Dữ liệu chỉ hiển thị cho user, không persist
```

---

## Quản lý Connections (CRUD)

### Các API Endpoints

| Method | Endpoint | Mục đích |
|--------|----------|----------|
| POST | `/import/test-connection` | Kiểm tra credentials |
| POST | `/import/list-sources` | Lấy danh sách bảng/collection |
| POST | `/import/execute` | Đăng ký connection + chọn bảng |
| GET | `/connections` | Danh sách tất cả connections của user |
| GET | `/connections/{id}` | Chi tiết 1 connection |
| DELETE | `/connections/{id}` | Xóa connection |
| POST | `/connections/{id}/activate` | Đặt làm active connection |
| GET | `/connections/active` | Lấy active connection hiện tại |
| POST | `/connections/{id}/test` | Test lại connection đã lưu |
| GET | `/connections/schema` | Schema của active connection |
| GET | `/connections/preview-data` | Preview data của bảng |
| POST | `/connections/{id}/members` | Chia sẻ connection với user khác |
| DELETE | `/connections/{id}/members/{email}` | Thu hồi quyền chia sẻ |

### Chia sẻ Connection (Multi-user)

```
app_private.connection_members
├── connection_id (FK → connections)
├── email
└── role ('admin' | 'viewer')

Chỉ owner hoặc admin mới có thể add/remove members.
```

---

## Sơ đồ tổng hợp

```
╔══════════════════════════════════════════════════════════════════╗
║               FRONTEND (Next.js)                                 ║
║  DataImport.tsx    ConnectionSidebar.tsx    ConnectionSwitcher   ║
║  ┌────────────┐   ┌──────────────────────┐                      ║
║  │ URI Input  │   │ Saved Connections    │                      ║
║  │ Form Input │   │ Activate / Delete    │                      ║
║  └────────────┘   └──────────────────────┘                      ║
╚══════════════════════╦═══════════════════════════════════════════╝
                       ║ Auth Token + POST /import/test-connection
                       ║             POST /import/list-sources
                       ║             POST /import/execute
                       ▼
╔══════════════════════════════════════════════════════════════════╗
║        API GATEWAY (FastAPI, Port 8000)                          ║
║  Inject X-User-ID → proxy đến Import Service                    ║
╚══════════╦═══════════════════════════════════════════════════════╝
           ║
           ▼
╔══════════════════════════════════════════════════════════════════╗
║       IMPORT SERVICE (FastAPI, Port 8001 internal)               ║
║                                                                  ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │              DATABASE ADAPTERS                              │ ║
║  │  postgresql.py  mysql.py  mongodb.py  redis.py  ...        │ ║
║  │  _normalize_uri()  test_connection()  list_sources()        │ ║
║  │  generate_mdl()  read_data()                               │ ║
║  └─────────────────────────────────────────────────────────────┘ ║
║                        │                                        ║
║                        ▼                                        ║
║  ┌─────────────────────────────────────────────────────────────┐ ║
║  │         CONNECTION SERVICE                                  │ ║
║  │  parse_connection_string()  find_by_params()               │ ║
║  │  create()  activate()  get_active()                        │ ║
║  └────────────────────────┬────────────────────────────────────┘ ║
╚═══════════════════════════╬══════════════════════════════════════╝
                            ║ Lưu metadata
                            ▼
╔══════════════════════════════════════════════════════════════════╗
║      SUPABASE POSTGRESQL — app_private.connections               ║
║  host | port | db_type | username | password | mdl_manifest     ║
║  KHÔNG lưu dữ liệu — chỉ lưu thông tin kết nối                 ║
╚══════════════════════════════════════════════════════════════════╝
                            │
           ┌────────────────┴────────────────┐
           ▼                                 ▼
╔═══════════════════════╗       ╔═════════════════════════════╗
║  NL2SQL SERVICE       ║       ║  QUERY SERVICE              ║
║  Đọc MDL manifest     ║       ║  external_executor.py       ║
║  NL → SQL (Wren-core) ║       ║  Kết nối trực tiếp cloud DB ║
║                       ║       ║  READ-ONLY, max 1000 rows   ║
╚═══════════════════════╝       ╚══════════════╦══════════════╝
                                               ║ Query trực tiếp
                                               ▼
                               ╔═════════════════════════════╗
                               ║  CLOUD DATABASE (Remote)    ║
                               ║  PostgreSQL / MySQL /        ║
                               ║  MongoDB / Supabase / RDS   ║
                               ║  Dữ liệu KHÔNG được copy    ║
                               ╚═════════════════════════════╝
```

---

## Các lưu ý quan trọng

1. **Dữ liệu không được sao chép**: Với cloud database, Agent SQL chỉ lưu thông tin kết nối. Query thực thi trực tiếp trên remote database.

2. **Read-Only enforcement**: Query Service đặt `readonly=True` cho kết nối PostgreSQL. Tuy nhiên MySQL và MongoDB chưa được enforce read-only.

3. **Deduplication**: Trước khi tạo connection mới, hệ thống kiểm tra db_type/host/port/database đã tồn tại chưa để tránh trùng lặp.

4. **Password storage**: Hiện tại password lưu plaintext trong `app_private.connections`. Module encryption đã có trong API Gateway (`core/encryption.py`) nhưng chưa được áp dụng cho import-service.

5. **URI normalization**: Ký tự đặc biệt trong password (@ # ?) được decode trước và re-encode lại để tránh lỗi parse URI.

6. **MDL Manifest auto-generation**: Schema được tự động suy ra từ database structure để NL2SQL service có thể dịch câu hỏi tự nhiên thành SQL chính xác.

7. **Multi-tenant isolation**: Mọi request đều mang `x_user_id` header. Connections chỉ truy cập được bởi owner hoặc members được chia sẻ.

8. **Schema cache refresh**: Sau mỗi lần tạo/cập nhật connection, NL2SQL service được thông báo để invalidate cache schema cũ.
