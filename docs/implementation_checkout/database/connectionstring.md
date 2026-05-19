# Implementation Plan: Connection String Management & User Access Authorization

## 1. Overview (Tổng quan)

Xây dựng chức năng quản lý kết nối Database động và phân quyền truy cập. Chức năng này tích hợp trực tiếp với hệ thống **Auth (Supabase)** đã được triển khai hoàn tất. Các API Gateway endpoints sử dụng `get_user_id()` dependency để xác thực JWT và trích xuất `user_id` (UUID) từ Supabase.

**Các quyết định kỹ thuật đã thống nhất:**
1. **Mã hóa Connection String**: Sử dụng `cryptography.fernet` với `ENCRYPTION_KEY` lưu trong môi trường (env).
2. **Lưu trữ Connections**: Lưu trong schema `app_private` trên Supabase instance hiện tại để đảm bảo an toàn.
3. **Role system**: Hỗ trợ 2 role cơ bản `admin` (quản lý connection) và `viewer` (chỉ được thực thi query).
4. **User Identification**: Sử dụng định dạng `uuid` cho các trường `user_id` để khớp hoàn toàn với bảng `auth.users` của Supabase.

**Luồng xử lý chính:**

```
User (đã đăng nhập)
  → POST /connections (Header Authorization: Bearer JWT)
  → API Gateway: get_user_id() verify JWT
  → API Gateway: Mã hóa password (Fernet)
  → Supabase: INSERT into app_private.connections (owner_id = user_id)

User query dữ liệu:
  → POST /ask (JWT + Question)
  → API Gateway: Check connection_members (user_id)
  → API Gateway: Giải mã Connection String
  → Query Service: Forward Request + Decrypted Params
  → Target Database: Execute SELECT
  → Frontend: Results
```

---

## 2. Các bước triển khai chi tiết

### Bước 1: Database Schema (Migration)

**Mục tiêu:** Tạo schema lưu trữ connection configurations và phân quyền user, sử dụng UUID để đồng bộ với Supabase Auth.

**[NEW]** `database/connection_schema.sql`

```sql
-- Bảng lưu connection configurations
CREATE TABLE app_private.connections (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id      uuid NOT NULL,                    -- ID từ auth.users
  name          text NOT NULL,
  db_type       text NOT NULL DEFAULT 'postgresql',
  host          text NOT NULL,
  port          integer NOT NULL DEFAULT 5432,
  database_name text NOT NULL,
  username      text NOT NULL,
  password_enc  text NOT NULL,                    -- Mã hóa Fernet
  ssl_enabled   boolean NOT NULL DEFAULT true,
  is_active     boolean NOT NULL DEFAULT true,
  schema_cache  jsonb DEFAULT '[]'::jsonb,
  settings      jsonb DEFAULT '{"timeout_ms": 30000, "max_rows": 500}'::jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Bảng phân quyền user
CREATE TABLE app_private.connection_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES app_private.connections(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL,                    -- ID người được share
  role          text NOT NULL DEFAULT 'viewer',   -- 'admin' | 'viewer'
  granted_by    uuid NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, user_id)
);

CREATE INDEX idx_connections_owner ON app_private.connections(owner_id);
CREATE INDEX idx_conn_members_user ON app_private.connection_members(user_id);
```

---

### Bước 2: Backend — API Gateway Hardening

**Mục tiêu:** Thêm encryption module và bảo mật các API endpoints bằng JWT authentication.

**[NEW]** `services/api-gateway/core/encryption.py`
Logic mã hóa password bằng `cryptography`.

**[MODIFY]** `services/api-gateway/routers/gateway_router.py`
- Áp dụng `Depends(get_user_id)` cho các endpoint `/ask`, `/explain`, `/query/manual`.
- Thêm các endpoint quản lý connection `/connections`.

**[MODIFY]** `frontend/src/lib/api.ts`
Cập nhật client để tự động gửi JWT Token:
```typescript
const { data: { session } } = await supabase.auth.getSession();
const token = session?.access_token;
// Gắn vào header Authorization
```

---

### Bước 3: Query Service Integration

**Mục tiêu:** Chỉnh sửa Query Service để ưu tiên sử dụng `connection_params` nhận từ Gateway thay vì biến môi trường mặc định.

**[MODIFY]** `services/query-service/services/query_service.py`
Chỉnh sửa để ưu tiên sử dụng `connection_params` nhận từ Gateway thay vì biến môi trường mặc định.

---

### Bước 4: Frontend UI (Data Bridge)

**Mục tiêu:** Chuyển đổi logic giả lập sang gọi API thật và xây dựng giao diện quản lý kết nối.

**[MODIFY]** `frontend/src/components/DataImport.tsx`
Chuyển đổi logic giả lập sang gọi API thật tại `/connections`.

**[NEW]** `frontend/src/components/ConnectionManager.tsx`
Giao diện chuyển đổi giữa các Database mà user có quyền truy cập.

---

## Verification Plan

### Automated Tests
1. **Auth Check**: Gọi `/connections` không có JWT → Phải trả về 401.
2. **Encryption Check**: Kiểm tra bảng `connections` trong DB, trường `password_enc` phải là ciphertext.
3. **Isolation Check**: User A không thể nhìn thấy connection của User B trừ khi được share.

### Manual Verification
1. Đăng nhập → Tạo Connection đến một DB mẫu.
2. Thử hỏi một câu hỏi (NL2SQL) → Kiểm tra dữ liệu có đúng từ DB đó không.
3. Chia sẻ quyền "Viewer" cho một account khác → Account đó phải thực hiện được query nhưng không được sửa config.

### Thứ tự Triển khai Đề xuất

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

---

# Progress Report: Connection String Management & User Access Authorization

**Ngày cập nhật:** 20/05/2026
**Trạng thái tổng thể:** Đang triển khai

## 📈 Tiến trình tổng quan (Progress Overview)
- **Tổng số bước:** 4
- **Đã hoàn thành:** 2
- **Tiến độ (Completion):** 50%

---

## 📊 Chỉ số đánh giá (Evaluation Criteria)
| Chỉ số | Mục tiêu | Kết quả hiện tại | Đạt yêu cầu? |
| :--- | :--- | :--- | :--- |
| **Auth Check** | 401 khi không có JWT | Đã implement | ✅ |
| **Password Encryption** | Fernet ciphertext trong DB | Đã implement | ✅ |
| **Isolation Check** | User A không thấy data User B | Chưa kiểm tra | ⏳ |
| **ConnectionManager UI** | Giao diện chuyển đổi DB | Chưa hoàn thiện | ❌ |

---

## ✅ Đã hoàn thành (Done)
- Database Schema (`app_private.connections`, `app_private.connection_members`)
- Encryption module (`cryptography.fernet`)
- API Gateway: JWT auth dependency + `/connections` endpoints

## ⏳ Đang thực hiện (In Progress)
- Query Service: dynamic connection params
- Frontend: `ConnectionManager.tsx` và `DataImport.tsx` real API migration

## 🔜 Bước tiếp theo (Next Steps)
- Hoàn thiện `ConnectionManager.tsx`
- Viết integration tests cho Isolation Check
- Chạy toàn bộ 12 steps trong bảng Thứ tự Triển khai
