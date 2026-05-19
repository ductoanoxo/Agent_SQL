# Kế hoạch Triển khai Tích hợp MongoDB (NoSQL) vào Agent_SQL
*(Cập nhật: 🟢 TOÀN BỘ KẾ HOẠCH ĐÃ ĐƯỢC THỰC THI HOÀN TẤT)*

Tài liệu này chi tiết hóa các thay đổi cần thiết trong mã nguồn của 3 dịch vụ (`import-service`, `nl2sql-service`, `query-service`) để hỗ trợ đầy đủ luồng kết nối, dịch ngôn ngữ tự nhiên thành MQL (MongoDB Query Language) và thực thi truy vấn trên MongoDB.

> **💡 Lưu ý Cập nhật:** Quá trình triển khai thực tế đã hoàn thành 100% các Phase bên dưới. Đồng thời, hệ thống còn được nâng cấp khả năng **quét tự động đa-database** (Cross-database Schema Generation) và tự động bóc tách tiền tố Database trong lúc truy vấn, vượt qua thiết kế ban đầu.

---

## 📌 Phân tích Kiến trúc & Luồng dữ liệu cho MongoDB

Khác với các RDBMS (PostgreSQL, MySQL, SQLite) sử dụng lớp dịch `wren-core-py` (chuyển đổi Semantic SQL -> Dialect SQL), đối với MongoDB, LLM sẽ được chỉ dẫn để **sinh trực tiếp MQL JSON** (Aggregation Pipeline). 

Do đó, luồng xử lý MongoDB được thiết kế chuyên biệt như sau:
1. **Import Service**: Lấy mẫu (sample) các collection để tự động tạo ra schema MDL JSON thô.
2. **NL2SQL Service**: Phân tích kiểu DB là `mongodb` để tự động hoán đổi các prompt template tương ứng (`MONGO_ARCHITECT`, `MONGO_GENERATOR`, `MONGO_VALIDATOR`).
3. **Query Service**: Nhận MQL JSON, bỏ qua bộ kiểm tra an toàn SQL (`validate_sql`), tiến hành validate cấu trúc JSON MQL và thực thi thông qua `pymongo`.

---

## 🛠️ Đề xuất Thay đổi Chi tiết

### Phase 1: Tạo Schema MDL cho MongoDB trong Import Service

#### [MODIFY] `services/import-service/adapters/mongodb.py`
Bổ sung phương thức `generate_mdl` để tự động quét toàn bộ collection phi hệ thống, lấy mẫu các document đầu tiên của mỗi collection để xác định cấu trúc dữ liệu và ánh xạ thành MDL Manifest định dạng JSON.

* **Cải tiến & Làm giàu Metadata (MDL Enrichment):** 
  * Cải tiến cơ chế quét schema: thay vì lấy 1 document ngẫu nhiên, hệ thống sẽ lấy mẫu **50 documents** từ mỗi collection.
  * Tự động trích xuất tập các giá trị độc bản (distinct values) đối với các trường kiểu chuỗi (String) có tính phân loại cao (số lượng giá trị khác nhau `<= 6` như `status`, `role`, `category`,...).
  * Ghi các giá trị mẫu này vào trường `"comment"` của cột trong MDL Manifest (ví dụ: `"comment": "Sample values: confirmed, pending"`). Cách này giúp Agent LLM tự so khớp các từ đồng nghĩa (như dịch "thành công" thành `"confirmed"`) dựa trên thực tế dữ liệu của database mà không cần cấu hình thủ công.

---

### Phase 2: Sửa đổi Agents Prompt Switching trong NL2SQL Service

Cần điều chỉnh luồng truyền cờ `is_mongo` vào hàm `run()` của từng Agent để kích hoạt Prompt template phù hợp.

#### [MODIFY] `services/nl2sql-service/services/agents/architect_agent.py`
Thay đổi template prompt bằng cách nhập `MONGO_ARCHITECT_AGENT_PROMPT` và kiểm tra biến cờ `is_mongo`.

#### [MODIFY] `services/nl2sql-service/services/agents/sql_generator_agent.py`
Thay đổi template prompt bằng cách nhập `MONGO_GENERATOR_AGENT_PROMPT` và kiểm tra biến cờ `is_mongo`.

#### [MODIFY] `services/nl2sql-service/services/agents/validator_agent.py`
Thay đổi template prompt bằng cách nhập `MONGO_VALIDATOR_AGENT_PROMPT` và kiểm tra biến cờ `is_mongo`.

#### [MODIFY] `services/nl2sql-service/services/nl2sql_service.py`
Truyền cờ `is_mongo` vào tất cả các lời gọi agent (Architect, Generator, Validator) để các agent biết đang tương tác với MongoDB.

---

### Phase 3: Điều hướng và Thực thi MQL trong Query Service

#### [MODIFY] `services/query-service/services/query_service.py` & `core/database.py`
1. Đảm bảo cờ `db_type_active != "mongodb"` khi gọi `SessionContext` của `wren-core-py` để tránh dịch Semantic SQL lỗi.
2. Thêm nhánh riêng biệt để thực thi và validate JSON MQL đối với kết nối MongoDB thông qua hàm `_exec_mongodb` chuyên dụng. Hàm này sẽ xác thực cấu trúc JSON và sử dụng `pymongo` (trong `database.py`) để chạy pipeline.
3. **Làm sạch cú pháp truy vấn (Query String Sanitization):** 
   * Tự động loại bỏ các ký tự escape dấu đô-la (`\$` hoặc `\\$`) do LLM sinh ra trong Markdown, giải quyết lỗi `JSONDecodeError: Invalid \escape`.
   * Tự động phát hiện và chuyển đổi từ khóa `NULL` (không viết trong ngoặc kép) viết hoa kiểu SQL thành `null` hợp lệ trong JSON, ngăn chặn lỗi `JSONDecodeError: Expecting value: line 1 column X (char Y)`. Các chuỗi `"NULL"` nằm trong dấu ngoặc kép vẫn được giữ nguyên.
4. **Xử lý Lookup đa-database (Cross-database Lookup Handling):** Khi thực thi pipeline MQL, hệ thống sẽ tự động quét qua các khối `$lookup` và bóc tách tiền tố tên database nếu có trong thuộc tính `"from"` (ví dụ: chuyển đổi `"from": "microbooks_orders.users"` thành `"from": "users"` khi đang đứng trong database `microbooks_orders`), tránh lỗi MongoDB tìm sai bảng hoặc trả về 0 kết quả.
5. **Chuẩn hóa Operator về viết thường (MQL Operator Lowercasing):** Tự động phát hiện và chuyển đổi các toán tử MongoDB viết hoa do LLM sinh nhầm (ví dụ: `$AVG` -> `$avg`, `$LIMIT` -> `$limit`, `$MATCH` -> `$match`) về định dạng chữ thường chuẩn của MongoDB để tránh lỗi không nhận diện được toán tử của `pymongo`.
6. **Làm giàu Schema Markdown Động (Dynamic Schema Markdown Enrichment):** Cập nhật hàm `fetch_mongodb_schema` trong `core/database.py` (nơi sinh schema dưới dạng văn bản Markdown gửi trực tiếp cho LLM Agent qua API `/schema`) tương tự thuật toán Phase 1. Hàm mới sẽ lấy mẫu **50 documents**, làm phẳng các dữ liệu lồng nhau, bổ sung cột thứ ba là **`Description / Sample Values`** hiển thị các nhãn giá trị độc bản có tính phân loại để AI đọc được trực tiếp dữ liệu thật trong DB.

---

## 🧪 Kết quả Kiểm thử & Xác minh (Verification & Testing Results)

### 1. Kiểm thử Unit `[🟢 PASSED]`
* **Import MDL** `[🟢 PASSED]`: Gọi hàm `MongoDBAdapter.generate_mdl()` với database MongoDB.
  * *Kết quả*: Cấu trúc MDL JSON được sinh ra đầy đủ các collection, trường và kiểu dữ liệu chuẩn xác.
* **NL2SQL Agent** `[🟢 PASSED]`: Gọi `NL2SQLService.generate_sql()` với `connection_params={"db_type": "mongodb"}`.
  * *Kết quả*: Luồng AI hoạt động mượt mà qua prompt `MONGO_ARCHITECT` và `MONGO_GENERATOR`, sinh ra MQL JSON hợp lệ chứa các toán tử lọc và gom nhóm.

### 2. Kiểm thử Tích hợp (Integration Test) `[🟢 PASSED]`
* **Kiểm thử Truy vấn cơ bản** `[🟢 PASSED]`: Gửi POST request tới `/execute` của `query-service` để lấy dữ liệu collection.
  * *Kết quả*: Trả về `200 OK` kèm danh sách cột và dữ liệu dạng JSON.
* **Kiểm thử Tự động Sửa lỗi Cú pháp (Sanitization Verification)** `[🟢 PASSED]`: Kiểm tra khả năng tự làm sạch khi LLM sinh lỗi cú pháp dấu `\$`, từ khóa `NULL` viết hoa, hoặc toán tử viết hoa (`$AVG`, `$LIMIT`):
  * *Câu hỏi kiểm thử*: *"Mỗi đơn hàng thành công trung bình chúng ta thu được bao nhiêu tiền?"*
  * *Kết quả*: Bộ xử lý của Query Service tự động làm sạch `NULL` thành `null` và đổi các toán tử in hoa thành viết thường (`$avg`, `$limit`), thực thi thành công và trả về số liệu doanh thu trung bình mà không phát sinh lỗi parse JSON.
* **Kiểm thử Khớp nối và Khử Tiền tố ($lookup Join Prefix Stripping)** `[🟢 PASSED]`: Thực hiện câu hỏi cần kết nối dữ liệu giữa 2 collection (như tìm khách hàng mua đơn hàng > 15 đô).
  * *Kết quả*: Hệ thống tự động bóc tách `"from": "microbooks_orders.users"` thành `"from": "users"`. Phép join `$lookup` diễn ra thành công trên database Atlas và trả về thông tin khách hàng đầy đủ.
