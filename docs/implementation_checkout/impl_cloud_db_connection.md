# Implementation Plan: Cloud Database Connection & Connection String

## 1. Overview (Tổng quan)

Module **Cloud Database Connection** cho phép người dùng kết nối đến các cloud database (PostgreSQL, MySQL, MongoDB, Supabase, AWS RDS, v.v.) thông qua Connection String (URI) hoặc form nhập thông tin. Hệ thống tự động trích xuất schema, đăng ký connection, và thực thi query trực tiếp trên remote database mà không sao chép dữ liệu.

**Trạng thái hiện tại:** Chức năng kết nối cơ bản hoạt động. Các vấn đề còn tồn đọng: password lưu plaintext, thiếu read-only enforcement cho MySQL/MongoDB, và thiếu UI feedback rõ ràng khi test connection thất bại.

---

## 2. Kiến trúc tổng quan

```
Frontend → API Gateway → Import Service → Database Adapters → Remote Cloud DB
                               ↓
                    app_private.connections (Supabase Postgres)
                               ↓
               NL2SQL Service ← MDL Manifest
               Query Service  → Direct query to remote DB
```

**Các file cốt lõi:**

| File | Vai trò |
|------|---------|
| `frontend/src/components/DataImport.tsx` | UI nhập connection string / form |
| `frontend/src/components/ConnectionSidebar.tsx` | Quản lý danh sách connections |
| `services/import-service/adapters/postgresql.py` | Kết nối PostgreSQL, URI normalization |
| `services/import-service/adapters/mysql.py` | Kết nối MySQL |
| `services/import-service/adapters/mongodb.py` | Kết nối MongoDB, schema inference |
| `services/import-service/services/connection_service.py` | CRUD connection, MDL generation |
| `services/import-service/routers/import_router.py` | API endpoints: test, list-sources, execute |
| `services/import-service/routers/connection_router.py` | CRUD endpoints cho connections |
| `services/query-service/core/external_executor.py` | Thực thi SQL trên remote DB |
| `services/api-gateway/core/encryption.py` | Module mã hóa (có sẵn, chưa dùng) |

---

## 3. Các bước triển khai chi tiết

### Bước 1: Hoàn thiện URI Parsing & Normalization
**Mục tiêu:** Xử lý chính xác mọi định dạng connection string, bao gồm password có ký tự đặc biệt.

**Tác vụ:**
- Kiểm tra hàm `parse_connection_string()` trong `connection_service.py` (lines 145–166) với các edge case: password chứa `@`, `#`, `?`, `/`
- Verify `_normalize_uri()` trong `postgresql.py` (lines 8–36) không double-encode
- Thêm validation báo lỗi rõ ràng khi URI sai format trước khi gửi backend

> **Prompt gửi AI Agent:**
> ```text
> "Kiểm tra và cải thiện hàm parse_connection_string() tại services/import-service/services/connection_service.py.
> Hàm này cần xử lý đúng các trường hợp: password chứa ký tự đặc biệt (@, #, ?, /), URI thiếu port, URI với schema khác nhau (postgres://, postgresql://).
> Thêm unit tests cho các edge case trên.
> Đầu ra: parse_connection_string() hoạt động chính xác với mọi URI hợp lệ."
> ```

---

### Bước 2: Encrypt Password khi lưu Connection
**Mục tiêu:** Bảo mật thông tin xác thực, không lưu plaintext trong database.

**Tác vụ:**
- Sử dụng module `services/api-gateway/core/encryption.py` hiện có (AES encryption)
- Áp dụng `encrypt_value(password)` trước khi lưu vào `app_private.connections`
- Áp dụng `decrypt_value(password)` khi `connection_service.get_active_raw()` lấy credentials
- Migrate existing plaintext passwords (one-time script)

> **Prompt gửi AI Agent:**
> ```text
> "Tích hợp encryption cho password trong connection service.
> Module encryption đã có tại services/api-gateway/core/encryption.py.
> Thêm bước encrypt trước khi INSERT vào app_private.connections tại connection_service.create().
> Thêm bước decrypt khi đọc credentials tại connection_service.get_active_raw().
> Viết migration script để encrypt các password plaintext hiện có.
> Đầu ra: Password không còn lưu plaintext trong database."
> ```

---

### Bước 3: Enforce Read-Only cho tất cả DB Adapters
**Mục tiêu:** Ngăn chặn query write (INSERT, UPDATE, DELETE) vào cloud database của user.

**Tác vụ:**
- PostgreSQL: đã có `conn.set_session(readonly=True)` trong `external_executor.py` ✅
- MySQL: thêm `cursor.execute("SET SESSION TRANSACTION READ ONLY")` sau khi connect
- MongoDB: dùng read preference `ReadPreference.SECONDARY_PREFERRED` + thêm whitelist chỉ cho `find`, `aggregate`
- Thêm SQL validation layer: reject queries chứa `INSERT`, `UPDATE`, `DELETE`, `DROP`, `CREATE`, `ALTER`

> **Prompt gửi AI Agent:**
> ```text
> "Thêm cơ chế enforce read-only cho tất cả database adapters trong services/import-service/adapters/ và services/query-service/core/external_executor.py.
> PostgreSQL đã có readonly=True, cần áp dụng tương tự cho MySQL và MongoDB.
> Thêm SQL keyword validation để reject queries có các từ khóa: INSERT, UPDATE, DELETE, DROP, CREATE, ALTER, TRUNCATE.
> Đầu ra: Mọi query từ Agent SQL chỉ là read-only, không thể gây mất dữ liệu trên cloud DB của user."
> ```

---

### Bước 4: Cải thiện Schema Extraction cho MongoDB
**Mục tiêu:** MongoDB không có schema cố định — cần sample nhiều documents để infer schema chính xác.

**Tác vụ:**
- Tăng sample size từ 1 document lên 100 documents per collection
- Merge tất cả fields từ 100 docs để có schema đầy đủ hơn
- Xử lý nested documents sâu hơn 1 level
- Thêm type inference: ObjectId → string, Date → timestamp, Number → int/double

> **Prompt gửi AI Agent:**
> ```text
> "Cải thiện schema extraction trong services/import-service/adapters/mongodb.py.
> Hiện tại hàm list_sources() chỉ sample 1 document (find_one()). Thay bằng sample 100 documents (find().limit(100)) và merge tất cả fields để có schema đầy đủ.
> Hàm _flatten_doc() cần hỗ trợ nested objects đến 3 levels.
> Thêm type mapping cho: ObjectId → varchar, datetime → timestamp, int → bigint, float → double.
> Đầu ra: Schema MongoDB chính xác hơn, hỗ trợ NL2SQL tạo query tốt hơn."
> ```

---

### Bước 5: Connection Health Check & Auto-Reconnect
**Mục tiêu:** Phát hiện connection bị mất kết nối và thông báo user kịp thời.

**Tác vụ:**
- Thêm endpoint `POST /connections/{id}/test` với timeout 5s (đã có, cần verify hoạt động đúng)
- Frontend hiển thị badge trạng thái (🟢 Online / 🔴 Offline) cho mỗi connection
- Tự động test connection khi user activate
- Lưu `last_tested_at` và `last_status` vào `app_private.connections`

> **Prompt gửi AI Agent:**
> ```text
> "Thêm health check cho saved connections trong Agent SQL.
> Backend: thêm trường last_tested_at (timestamptz) và last_status (varchar: 'ok'|'error'|'unknown') vào app_private.connections.
> Khi user activate connection, tự động gọi test_connection() và cập nhật status.
> Frontend: hiển thị indicator màu xanh/đỏ/xám bên cạnh tên connection trong ConnectionSidebar.tsx.
> Đầu ra: User biết ngay connection nào đang hoạt động, không cần test thủ công."
> ```

---

### Bước 6: Connection Sharing & Permission Management
**Mục tiêu:** Cho phép team chia sẻ connection mà không cần share credentials.

**Tác vụ:**
- Verify `app_private.connection_members` table và các API `POST /connections/{id}/members` đang hoạt động
- Thêm UI trong ConnectionSidebar để manage members (add/remove)
- Chỉ owner mới thấy credentials, members chỉ có thể query
- Email notification khi được thêm vào / bị xóa khỏi connection

> **Prompt gửi AI Agent:**
> ```text
> "Xây dựng UI quản lý Connection Sharing trong frontend/src/components/ConnectionSidebar.tsx.
> Backend đã có API tại services/import-service/routers/connection_router.py (POST /connections/{id}/members).
> Frontend cần: form nhập email + role (admin/viewer), danh sách members hiện tại, nút xóa member.
> Chỉ owner/admin mới thấy nút Share, viewer không thấy thông tin credentials.
> Đầu ra: Team có thể chia sẻ cloud DB connection mà không lộ credentials."
> ```

---

## 4. Progress Report

**Ngày cập nhật:** 19/05/2026
**Trạng thái tổng thể:** Đang triển khai

## Tiến trình tổng quan

- **Tổng số tác vụ:** 6
- **Đã hoàn thành:** 1 (Bước 1 — URI parsing cơ bản)
- **Đang làm:** 0
- **Tiến độ:** ~17%

---

## Chỉ số đánh giá

| Chỉ số | Mục tiêu | Kết quả hiện tại | Đạt yêu cầu? |
|:-------|:---------|:----------------|:------------|
| Connection Success Rate | 100% | ~80% (edge cases URI) | ❌ |
| Password Encryption | 100% encrypted | 0% (plaintext) | ❌ |
| Read-Only Enforcement | Tất cả DB types | PostgreSQL only | ⚠️ |
| MongoDB Schema Accuracy | >90% fields | ~60% (1 doc sample) | ❌ |
| Connection Health Check | Real-time | Manual only | ⚠️ |
| Team Sharing UI | Hoàn thiện | API có, UI thiếu | ⚠️ |

---

## Checklist triển khai

- [x] URI parsing cơ bản hoạt động (postgresql://, mysql://, mongodb+srv://)
- [x] Test connection endpoint hoạt động
- [x] List sources (tables/collections) hoạt động
- [x] Connection deduplication (tránh tạo duplicate)
- [x] MDL manifest auto-generation
- [x] NL2SQL schema cache refresh sau import
- [ ] URI normalization đầy đủ (password special chars)
- [ ] Password encryption trước khi lưu DB
- [ ] Read-only enforcement cho MySQL/MongoDB
- [ ] MongoDB schema sampling tốt hơn (>1 document)
- [ ] Connection health badge trên UI
- [ ] Connection sharing UI hoàn thiện
- [ ] Email notification khi được share connection

---

## Tài liệu liên quan

- Workflow chi tiết: `.agents/skills/Summary/workflow-cloud-db-connection.md`
- Import File workflow: `.agents/skills/Summary/workflow-import-localdata.md`
- Data Connection (existing): `docs/implementation_checkout/impl_data_connection.md`
