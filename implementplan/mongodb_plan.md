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
Bổ sung phương thức `generate_mdl` để tự động quét toàn bộ collection phi hệ thống, lấy mẫu document đầu tiên của mỗi collection để xác định cấu trúc dữ liệu và ánh xạ thành MDL Manifest định dạng JSON.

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

#### [MODIFY] `services/query-service/services/query_service.py`
1. Đảm bảo cờ `db_type_active != "mongodb"` khi gọi `SessionContext` của `wren-core-py` để tránh dịch Semantic SQL lỗi.
2. Thêm nhánh riêng biệt để thực thi và validate JSON MQL đối với kết nối MongoDB thông qua hàm `_exec_mongodb` chuyên dụng. Hàm này sẽ xác thực cấu trúc JSON và sử dụng `pymongo` (trong `database.py`) để chạy pipeline.

---

## 🧪 Kịch bản Kiểm thử & Xác minh (Verification Plan)

### 1. Kiểm thử Unit
* **Import MDL**: Gọi hàm `MongoDBAdapter.generate_mdl()` với một database MongoDB chứa các collection test. Đảm bảo cấu trúc MDL sinh ra hợp lệ (chứa tên collection trong `models` và các cột tương ứng).
* **NL2SQL Agent**: Gọi `NL2SQLService.generate_sql()` với `connection_params={"db_type": "mongodb"}`.
  * Xác minh luồng chạy qua `MONGO_ARCHITECT` và `MONGO_GENERATOR`.
  * Xác minh kết quả trả về là định dạng JSON MQL (chứa key `collection` và `pipeline`).

### 2. Kiểm thử Tích hợp (Integration Test)
* Gửi POST request tới `/execute` của `query-service` với payload:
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
* Kỳ vọng kết quả trả về mã trạng thái `200 OK` kèm danh sách cột và các dòng dữ liệu dạng JSON.
