# Implementation Plan: Tích hợp Semantic Engine (WrenAI Architecture) vào Agent_SQL

## 1. Overview (Tổng quan)

Dựa trên `main_plan.md`, hệ thống Agent_SQL sẽ được nâng cấp từ việc sinh và chạy Raw SQL sang mô hình **Semantic Engine** tương tự WrenAI. Lớp **Semantic Translation** sẽ được chèn vào giữa `nl2sql-service` và `query-service`. Thay vì LLM sinh trực tiếp Dialect SQL, LLM sẽ dựa trên MDL (Model Definition Layer) để sinh Semantic SQL (hoặc ANSI SQL). Sau đó, Query Service sẽ dùng `wren-core-py` để phân tích ngữ nghĩa (độ phân giải Relationship/JOIN) và dịch sang Dialect SQL tương ứng trước khi thực thi.

**Quyết định kỹ thuật — Sử dụng `wren-core-py` làm Core Engine:**
- **Code gọn nhẹ**: Không phải tự viết logic parse AST phức tạp để biến các reference (ví dụ: `TableA.TableB.column_name`) thành các câu lệnh JOIN rườm rà.
- **Chuẩn xác**: Engine này được bảo chứng bởi WrenAI.
- **Docker Build**: Cần đảm bảo môi trường Docker (`python:3.10-slim`) có thể cài đặt `wren-core-py` mượt mà (sử dụng pre-built wheel).

**Lưu ý ưu tiên MongoDB:** `wren-core-py` cực mạnh trong việc chuyển Semantic SQL → Dialect SQL (Postgres, MySQL...) nhưng KHÔNG hỗ trợ sinh MongoDB Aggregation Pipeline gốc. Luồng RDBMS (PostgreSQL, MySQL, SQLite) được ưu tiên hoàn thiện trước, MongoDB đi qua luồng MQL trực tiếp.

---

## 2. Các bước triển khai chi tiết

### Bước 1: Xây dựng MDL (Model Definition Layer)

**Mục tiêu:** Tạo cấu trúc Pydantic models cho MDL Manifest và tích hợp logic sinh MDL tự động từ schema database.

**[NEW]** `services/query-service/schemas/mdl.py`
Tạo cấu trúc Pydantic models cho MDL Manifest (`Column`, `Model`, `Relationship`, `MDLManifest`) để dùng chung trong `query-service`.

**[NEW]** `services/import-service/schemas/mdl.py`
Copy cấu trúc tương tự (hoặc tạo shared module) cho `import-service`.

**[MODIFY]** `import-service/services/connection_service.py` (hoặc module xử lý import)
- Bổ sung logic: Sau khi test connection thành công, quét raw schema (tables, columns, foreign keys).
- Phân tích và sinh ra file JSON/Dict theo chuẩn `MDLManifest` của WrenAI.
- Lưu trữ MDL Manifest (thêm trường `mdl_manifest` vào bảng `public.saved_connections` hoặc tạo file JSON trong Redis/Disk).

> **Prompt gửi AI Agent:**
> ```text
> "Tạo file mdl.py trong services/query-service/schemas/ và services/import-service/schemas/ với Pydantic models: Column(name, type, comment), Model(name, columns, primaryKey), Relationship(name, models, joinType, condition), MDLManifest(models, relationships). Sau đó cập nhật connection_service.py để sau khi test_connection thành công, tự động quét schema và sinh MDLManifest JSON, lưu vào trường mdl_manifest của saved_connections."
> ```

---

### Bước 2: Tích hợp Query Translator vào Query Service (`wren-core-py`)

**Mục tiêu:** Tích hợp `wren-core-py` làm engine dịch Semantic SQL sang Dialect SQL.

**[MODIFY]** `query-service/requirements.txt`
Thêm `wren-core-py==0.3.0`.

**[MODIFY]** `query-service/services/query_service.py`
Sửa hàm `execute()`:
1. Lấy connection đang active và đọc MDL Manifest JSON.
2. Khởi tạo `SessionContext(mdl_base64=encode_base64(manifest), data_source=db_type)`.
3. Dịch `semantic_sql` (đầu vào) sang `dialect_sql` bằng `ctx.transform_sql(semantic_sql)`.
4. Thực thi `dialect_sql` thông qua `database.py` (hoặc external executor).

> **Prompt gửi AI Agent:**
> ```text
> "Cập nhật query_service.py để tích hợp wren-core-py: (1) Đọc mdl_manifest từ saved_connections; (2) Khởi tạo SessionContext với MDL base64-encoded; (3) Gọi ctx.transform_sql(semantic_sql) để dịch sang dialect SQL; (4) Thực thi dialect SQL. Đảm bảo bypass wren-core-py khi db_type='mongodb'."
> ```

---

### Bước 3: Cập nhật NL2SQL Agent

**Mục tiêu:** Cập nhật luồng lấy schema và hướng dẫn LLM sinh Semantic SQL thay vì Raw SQL.

**[MODIFY]** `nl2sql-service/services/nl2sql_service.py` và `nl2sql-service/core/schema_cache.py`
Điều chỉnh luồng lấy schema: Fetch MDL Manifest JSON thay vì raw markdown schema từ Query Service.

**[MODIFY]** `nl2sql-service/core/prompts.py`
Cập nhật `ARCHITECT_AGENT_PROMPT` và `SQL_GENERATOR_AGENT_PROMPT`:
- Input schema sẽ là định dạng MDL.
- Hướng dẫn LLM sinh **Semantic SQL**:

> **Prompt gửi AI Agent:**
> ```text
> "Cập nhật prompts.py: thêm hướng dẫn cho LLM sinh Semantic SQL theo chuẩn WrenAI. LLM không cần viết JOIN phức tạp nếu relationship đã định nghĩa, chỉ cần dùng TableA.TableB.column_name. Cập nhật schema_cache.py để fetch MDL Manifest JSON thay vì raw SQL schema từ Query Service."
> ```

---

### Bước 4: Xử lý Multi-Datasource & MongoDB (Dự phòng)

**Mục tiêu:** Xây dựng adapter MongoDB translator cho trường hợp cần chuyển Semantic SQL sang MQL.

**[NEW]** `query-service/core/mongo_translator.py`
Viết adapter đọc Semantic SQL và chuyển thành MongoDB Aggregation Pipeline `[{"$match": ...}, {"$group": ...}]`. (Vì `wren-core-py` trả ra SQL, ta phải parse ngược lại cái SQL đó hoặc dùng cách khác cho MongoDB).

**[MODIFY]** `query-service/services/query_service.py`
Tích hợp logic: nếu `db_type == 'mongodb'`, có thể fallback về luồng sinh MQL trực tiếp từ LLM hoặc đi qua `mongo_translator.py`.

> **Prompt gửi AI Agent:**
> ```text
> "Tạo mongo_translator.py trong query-service/core/ để chuyển đổi ANSI SQL sang MongoDB Aggregation Pipeline. Hỗ trợ: SELECT (→ $project), WHERE (→ $match), GROUP BY (→ $group), ORDER BY (→ $sort), LIMIT (→ $limit), JOIN (→ $lookup). Tích hợp vào query_service.py với fallback logic khi db_type='mongodb'."
> ```

---

## Verification Plan

### Automated Tests
- Viết test unit trong `query-service` kiểm tra hàm dịch của `wren-core-py` (nhập Semantic SQL có chứa ngầm định JOIN, output ra Dialect SQL chuẩn).
- Viết test cho `import-service` kiểm tra việc sinh MDL JSON từ bảng có Foreign Key đúng chuẩn WrenAI.

### Manual Verification
1. Dựng lại Docker để build `wren-core-py` trong `query-service`.
2. Chạy Import Service kết nối tới PostgreSQL test.
3. Kiểm tra MDL Manifest JSON sinh ra.
4. Mở Frontend, chat: *"Lấy thông tin order và tên user tương ứng"*.
5. Quan sát NL2SQL sinh SQL dạng Semantic (`SELECT order.id, order.user.name FROM order...`).
6. Quan sát Query Service gọi `transform_sql` và dịch thành SQL chứa `INNER JOIN`.
7. Trả kết quả bảng thành công.

---

# Progress Report: Tích hợp Semantic Engine (WrenAI Architecture)

**Ngày cập nhật:** 20/05/2026
**Trạng thái tổng thể:** Đang triển khai

## 📈 Tiến trình tổng quan (Progress Overview)
- **Tổng số bước:** 4
- **Đã hoàn thành:** 1
- **Tiến độ (Completion):** 25%

---

## 📊 Chỉ số đánh giá (Evaluation Criteria)
| Chỉ số | Mục tiêu | Kết quả hiện tại | Đạt yêu cầu? |
| :--- | :--- | :--- | :--- |
| **MDL Generation** | Auto-generate MDL từ DB schema | Đang làm | ⏳ |
| **wren-core-py Build** | Docker build thành công | Chưa thử | ⏳ |
| **Semantic SQL Translation** | `transform_sql` hoạt động | Chưa thực hiện | ❌ |
| **NL2SQL Prompt Update** | LLM sinh Semantic SQL | Chưa thực hiện | ❌ |
| **MongoDB Fallback** | `mongo_translator.py` | Chưa thực hiện | ❌ |

---

## ✅ Đã hoàn thành (Done)
- MongoDB integration (luồng MQL trực tiếp — xem `mongodb_plan.md`)
- Kiến trúc MDL Manifest đã được thiết kế

## ⏳ Đang thực hiện (In Progress)
- Xây dựng `mdl.py` Pydantic models
- Tích hợp MDL generation vào `connection_service.py`

## ❌ Blockers
- `wren-core-py` cần kiểm tra compatibility với Docker `python:3.10-slim`

## 🔜 Bước tiếp theo (Next Steps)
1. Hoàn thiện Bước 1: MDL schemas + auto-generation
2. Test Docker build với `wren-core-py==0.3.0`
3. Tích hợp `SessionContext` vào `query_service.py`
4. Cập nhật NL2SQL prompts sang Semantic SQL mode
