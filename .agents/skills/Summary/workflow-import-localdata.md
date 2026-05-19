# Workflow: Import File & Local Data

> Mô tả chi tiết cách hoạt động của 2 chức năng **Import File** và **Local Data** trong hệ thống Agent SQL.

---

## Tổng quan kiến trúc

```
Frontend (Next.js)
     │
     ▼
API Gateway (FastAPI :8000)   ← proxy + auth header injection
     │
     ▼
Import Service (FastAPI :8001 internal)
     │
     ├─── File Adapters (CSV / Excel / JSON / Parquet / SQL / SQLite / DuckDB)
     ├─── Storage Writer
     │         ├── Supabase Storage (S3-like) — lưu file gốc + Parquet
     │         └── Supabase PostgreSQL — lưu metadata (datasets, dataset_tables)
     └─── Connection Service
               └── app_private.connections — đăng ký connection kiểu 'file'
```

---

## Chức năng 1: Import File

### Các định dạng được hỗ trợ

| Định dạng | Extension |
|-----------|-----------|
| CSV | `.csv` |
| Excel | `.xlsx`, `.xls` |
| JSON | `.json` |
| Parquet | `.parquet` |
| SQL Dump | `.sql` |
| SQLite | `.db`, `.sqlite`, `.sqlite3` |
| DuckDB | `.duckdb` |

---

### Luồng hoạt động đầy đủ

```
[1] USER chọn file trên giao diện
         │
         ▼
[2] FRONTEND gửi file lên API
    POST /import/upload-file  (FormData)
    File: frontend/src/components/DataImport.tsx (lines 243-268)
         │
         ▼
[3] API GATEWAY nhận, thêm header X-User-ID rồi forward
    File: services/api-gateway/routers/import_proxy_router.py
         │
         ▼
[4] IMPORT SERVICE lưu file tạm vào hệ thống
    Thư mục: /tmp/import_uploads/
    - <file_id>         → nội dung file
    - <file_id>.meta    → tên file gốc
    File: services/import-service/routers/import_router.py (lines 22-25)
         │
         ▼
[5] FILE ADAPTER đọc và parse file
    File: services/import-service/adapters/file_adapter.py
    ┌──────────────────────────────────────────────────┐
    │  CSV       → pandas.read_csv()                   │
    │  Excel     → tất cả các sheet → nhiều bảng      │
    │  JSON      → list hoặc dict → DataFrame          │
    │  Parquet   → pyarrow.parquet                     │
    │  SQLite    → đọc tất cả bảng qua tempfile        │
    │  DuckDB    → đọc tất cả bảng                     │
    │  SQL Dump  → sql_adapter.py (phân tích cú pháp) │
    └──────────────────────────────────────────────────┘
         │
         ▼  Response trả về frontend:
         │  { file_id, sources: [{ table_name, columns[] }] }
         │
[6] USER chọn bảng muốn import, đặt tên connection
         │
         ▼
[7] FRONTEND gửi yêu cầu execute
    POST /import/execute-file
    Body: { file_id, selected_tables[], connection_name }
         │
         ▼
[8] STORAGE WRITER xử lý và lưu dữ liệu
    File: services/import-service/core/storage_writer.py
    ┌─────────────────────────────────────────────────────────────┐
    │  a. Sanitize tên cột (_safe_identifier):                   │
    │     - Chỉ giữ [a-zA-Z0-9_], max 63 ký tự                  │
    │     - Phải bắt đầu bằng chữ cái hoặc dấu _                │
    │                                                             │
    │  b. Map kiểu dữ liệu (_wren_type):                         │
    │     bool → boolean                                          │
    │     datetime → timestamp                                     │
    │     int* → bigint                                           │
    │     float/decimal → double                                  │
    │     else → varchar                                          │
    │                                                             │
    │  c. Phát hiện primary key (_detect_primary_key):           │
    │     Tìm cột tên: id, {table}_id, {table_singular}_id       │
    │                                                             │
    │  d. Suy luận foreign key (_infer_relationships):           │
    │     Cột kết thúc _id → tạo quan hệ many-to-one            │
    │     Sinh MDL manifest cho NL2SQL service                   │
    │                                                             │
    │  e. Chuyển đổi sang Parquet và upload                      │
    └─────────────────────────────────────────────────────────────┘
         │
         ▼
[9] LƯU VÀO SUPABASE STORAGE (S3-like)
    Bucket: "databridge"
    ├── {user_id}/{dataset_id}/raw/{original_filename}     ← file gốc
    └── {user_id}/{dataset_id}/tables/{table_name}.parquet ← từng bảng

[10] LƯU METADATA VÀO SUPABASE POSTGRESQL
    Bảng public.datasets:
    ┌─────────────────────────────────────────────┐
    │ id (UUID), user_id, name                    │
    │ original_filename, source_format            │
    │ raw_storage_path, raw_file_size             │
    │ status ('ready'), created_at, updated_at    │
    └─────────────────────────────────────────────┘

    Bảng public.dataset_tables:
    ┌─────────────────────────────────────────────┐
    │ id (UUID), dataset_id (FK)                  │
    │ logical_name (tên đã sanitize)              │
    │ source_table_name (tên gốc)                 │
    │ parquet_storage_path                        │
    │ columns (JSONB: [{name, type}])             │
    │ row_count, primary_key                      │
    │ relationships (JSONB: inferred FK)          │
    └─────────────────────────────────────────────┘

[11] ĐĂNG KÝ CONNECTION
     File: services/import-service/services/connection_service.py (lines 193-214)
     Tạo entry trong app_private.connections:
     { db_type: 'file', dataset_id, database_name: "table1,table2", mdl_manifest }

[12] XÓA FILE TẠM
     /tmp/import_uploads/<file_id> và <file_id>.meta bị xóa

[13] REFRESH SCHEMA CACHE
     Gọi NL2SQL Service để invalidate cache schema,
     cập nhật MDL manifest mới cho AI query generation
```

---

### Phân tích SQL Dump (chi tiết)

**File**: `services/import-service/adapters/sql_adapter.py`

```
SQL file → Đọc toàn bộ nội dung
         → Tìm CREATE TABLE statements
         → Tìm INSERT INTO rows (tối đa 10,000 dòng/bảng)
         → Xử lý PostgreSQL COPY ... FROM STDIN blocks
         → Phân biệt cú pháp MySQL / PostgreSQL / SQLite
         → Trả về dict { table_name: DataFrame }
```

---

## Chức năng 2: Local Data (Connection & Data Retrieval)

### Tổng quan

"Local Data" là tập hợp các **connection** và **dataset** đã được import/đăng ký, được lưu trên Supabase (không phải SQLite local). Người dùng có thể xem, kích hoạt, xóa, và truy vấn dữ liệu từ đây.

---

### Cấu trúc lưu trữ Connection

**Backend**: Supabase PostgreSQL

```
app_private.connections
├── id (UUID)
├── user_id
├── db_type           ('file' | 'postgresql' | 'mysql' | 'mongodb' | ...)
├── dataset_id        (UUID, chỉ khi db_type = 'file')
├── database_name     (tên bảng CSV, hoặc tên DB)
├── host / port       (chỉ khi là live DB)
├── mdl_manifest      (JSONB schema định nghĩa cho NL2SQL)
├── created_at
└── updated_at

app_private.connection_members
└── Quản lý quyền truy cập connection (chia sẻ giữa users)

app_private.user_active_connections
└── Connection đang active của từng user
```

---

### Luồng đọc dữ liệu (Local Data Retrieval)

```
[1] USER yêu cầu xem data / thực thi query
         │
         ▼
[2] FRONTEND gọi API lấy danh sách connection
    GET /connections
    → Trả về list connections của user
         │
         ▼
[3] USER kích hoạt connection
    POST /connections/{id}/activate
         │
         ▼
[4] CONNECTION SERVICE tìm dataset từ connection
    File: services/import-service/services/connection_service.py
         │
         ▼
[5] STORAGE REGISTRY ADAPTER đọc metadata
    File: services/import-service/services/connection_service.py (lines 94-143)
    - Đọc parquet_storage_path từ bảng dataset_tables
    - Download file Parquet từ Supabase Storage
    GET {SUPABASE_URL}/storage/v1/object/databridge/{path}
    Header: Authorization: Bearer {SERVICE_ROLE_KEY}
         │
         ▼
[6] CHUYỂN ĐỔI → pandas DataFrame
    Dùng để inspect schema hoặc preview data
         │
         ▼
[7] QUERY ENGINE sử dụng MDL manifest từ connection
    NL2SQL Service đọc schema từ manifest
    → Sinh SQL phù hợp với cấu trúc dữ liệu
```

---

### Các API Endpoints liên quan

#### Import File

| Method | Endpoint | Mục đích |
|--------|----------|----------|
| POST | `/import/upload-file` | Upload file, nhận file_id + detected tables |
| POST | `/import/execute-file` | Import bảng được chọn, tạo connection |
| GET  | `/import/registry` | Danh sách datasets đã import |

#### Database Connection (Live DB)

| Method | Endpoint | Mục đích |
|--------|----------|----------|
| POST | `/import/test-connection` | Kiểm tra kết nối DB |
| POST | `/import/list-sources` | Liệt kê bảng từ DB nguồn |
| POST | `/import/execute` | Import từ live database |

#### Connection Management

| Method | Endpoint | Mục đích |
|--------|----------|----------|
| GET  | `/connections` | Danh sách tất cả connections |
| POST | `/connections` | Tạo connection mới |
| GET  | `/connections/{id}` | Chi tiết connection |
| DELETE | `/connections/{id}` | Xóa connection |
| POST | `/connections/{id}/activate` | Đặt làm connection active |
| GET  | `/connections/active` | Lấy connection đang active |
| GET  | `/connections/schema` | Lấy schema của DB đang active |
| GET  | `/connections/preview-data` | Preview dữ liệu bảng |

---

## Sơ đồ tổng hợp 2 chức năng

```
╔══════════════════════════════════════════════════════════════╗
║                    FRONTEND (Next.js)                        ║
║  DataImport.tsx: Upload UI + DB form + Table selector       ║
╚══════════════════╦═══════════════════════════════════════════╝
                   ║ HTTP + Supabase Auth Token
                   ▼
╔══════════════════════════════════════════════════════════════╗
║          API GATEWAY (FastAPI, Port 8000)                    ║
║  import_proxy_router.py: thêm X-User-ID → forward          ║
╚══════════╦═══════════════════════════════╦════════════════════╝
           ║                               ║
    [IMPORT FILE]               [DB CONNECTION]
           ║                               ║
           ▼                               ▼
╔════════════════════╗        ╔════════════════════════╗
║  TEMP STORAGE      ║        ║  DATABASE ADAPTERS     ║
║  /tmp/import_      ║        ║  postgresql.py         ║
║  uploads/          ║        ║  mysql.py              ║
║  <id> + <id>.meta  ║        ║  mongodb.py ...        ║
╚════════╦═══════════╝        ╚════════════════════════╝
         ║
         ▼
╔══════════════════════════════════════════════════════════════╗
║         IMPORT SERVICE (FastAPI, Port 8001 internal)         ║
║  FileAdapter → parse → DataFrame                            ║
╚══════════════════╦═══════════════════════════════════════════╝
                   ║
                   ▼
╔══════════════════════════════════════════════════════════════╗
║  STORAGE WRITER                                              ║
║  ① Sanitize columns  ② Detect PK  ③ Infer FK               ║
║  ④ Convert to Parquet  ⑤ Generate MDL manifest             ║
╚═══════════╦══════════════════════╦═══════════════════════════╝
            ║                      ║
            ▼                      ▼
╔═══════════════════╗   ╔══════════════════════════╗
║ SUPABASE STORAGE  ║   ║ SUPABASE POSTGRESQL      ║
║ (S3-like)         ║   ║                          ║
║ /raw/...          ║   ║  public.datasets         ║
║ /tables/*.parquet ║   ║  public.dataset_tables   ║
╚═══════════════════╝   ╚══════════════════════════╝
            │                       │
            └───────────┬───────────┘
                        ▼
         ╔══════════════════════════════╗
         ║  CONNECTION SERVICE          ║
         ║  app_private.connections     ║
         ║  db_type='file'              ║
         ║  mdl_manifest (schema)       ║
         ╚══════════════╦═══════════════╝
                        ║ Activate
                        ▼
         ╔══════════════════════════════╗
         ║  NL2SQL SERVICE              ║
         ║  Đọc MDL manifest            ║
         ║  Sinh SQL từ ngôn ngữ tự nhiên║
         ╚══════════════════════════════╝
```

---

## Các lưu ý quan trọng

1. **File import = Parquet**: Dữ liệu file được chuyển đổi và lưu dạng Parquet trên Supabase Storage, KHÔNG lưu trực tiếp vào Postgres.

2. **DB import = metadata only**: Với live database (Postgres, MySQL...), hệ thống chỉ lưu thông tin kết nối (host/port/credentials), KHÔNG sao chép dữ liệu.

3. **Đa tenant**: Mọi request đều mang `x_user_id` để cách ly dữ liệu giữa các users.

4. **Deduplication**: Khi import DB, hệ thống kiểm tra connection cùng db_type/host/port/database đã tồn tại chưa trước khi tạo mới.

5. **MDL Manifest**: Được tự động sinh ra từ schema, dùng bởi NL2SQL service để AI hiểu cấu trúc dữ liệu và sinh câu SQL chính xác.

6. **Temp file cleanup**: File tạm trong `/tmp/import_uploads/` bị xóa ngay sau khi import thành công.

7. **Schema cache refresh**: Sau mỗi import, NL2SQL service được thông báo để invalidate cache schema cũ.
