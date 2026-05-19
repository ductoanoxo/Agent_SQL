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

---

## 🧪 Kịch bản Kiểm thử & Xác minh (Verification Plan)

### 1. Kiểm thử Unit
* **Import MDL**: Gọi hàm `MongoDBAdapter.generate_mdl()` với một database MongoDB chứa các collection test. Đảm bảo cấu trúc MDL sinh ra hợp lệ (chứa tên collection trong `models` và các cột tương ứng).
* **NL2SQL Agent**: Gọi `NL2SQLService.generate_sql()` với `connection_params={"db_type": "mongodb"}`.
  * Xác minh luồng chạy qua `MONGO_ARCHITECT` và `MONGO_GENERATOR`.
  * Xác minh kết quả trả về là định dạng JSON MQL (chứa key `collection` và `pipeline`).

### 2. Kiểm thử Tích hợp (Integration Test)
* **Kiểm thử Truy vấn cơ bản**: Gửi POST request tới `/execute` của `query-service` với payload:
  ```json
  {
    "sql_query": "{\"collection\": \"users\", \"pipeline\": [{\"$match\": {}}, {\"$limit\": 5}]}",
    "connection_params": {
      "db_type": "mongodb",
      "host": "localhost",
      "port": 27017,
      "database_name": "test"
    }
  }
  ```
  *Kỳ vọng*: Trả về `200 OK` kèm danh sách cột và các dòng dữ liệu dạng JSON.

* **Kiểm thử Tự động Sửa lỗi Cú pháp (Sanitization Verification)**: Gửi truy vấn chứa dấu gạch chéo escape (`\$`), từ khóa `NULL` viết hoa kiểu SQL, hoặc toán tử viết hoa (`$AVG`, `$LIMIT`):
  ```json
  {
    "sql_query": "{\"collection\":\"microbooks_orders.orders\",\"pipeline\":[{\"$match\":{\"status\":\"confirmed\"}},{\"$group\":{\"_id\":NULL,\"average_revenue\":{\"$AVG\":\"$total_amount\"}}},{\"$LIMIT\":100}]}"
  }
  ```
  *Kỳ vọng*: Bộ lọc ở backend tự động chuyển đổi `NULL` -> `null`, `$AVG` -> `$avg`, `$LIMIT` -> `$limit`, và thực thi thành công trả về kết quả thay vì ném lỗi `JSONDecodeError` hay `Unrecognized pipeline stage`.

* **Kiểm thử Khớp nối và Khử Tiền tố ($lookup Join Prefix Stripping)**: Thực hiện câu hỏi cần kết hợp thông tin (ví dụ: truy vấn tìm người mua đơn hàng > 15 đô cần join `orders` và `users`).
  ```json
  {
    "sql_query": "{\"collection\":\"microbooks_orders.orders\",\"pipeline\":[..., {\"$lookup\":{\"from\":\"microbooks_orders.users\",\"localField\":\"customer_email\",\"foreignField\":\"email\",\"as\":\"customer_info\"}},...]}"
  }
  ```
  *Kỳ vọng*: Hệ thống tự động bóc tách `"from": "microbooks_orders.users"` thành `"from": "users"` để khớp với collection nội bộ của database hoạt động, thực hiện join thành công và trả về số hàng dữ liệu lớn hơn 0 thay vì trả về danh sách rỗng.
