# Báo cáo Tiến độ Triển khai Semantic Engine (WrenAI Integration)

Tài liệu này tổng hợp tiến độ triển khai thực tế của hệ thống Semantic Engine (tích hợp `wren-core-py` làm MDL Layer) dựa trên kế hoạch ban đầu tại `implementplan/engine_plan.md`.

---

## 📊 Bảng Theo dõi Tiến độ Tổng quát

| Phase | Nhiệm vụ chi tiết | File liên quan | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | Xây dựng Pydantic Models cho MDL | `query-service/schemas/mdl.py`<br/>`import-service/schemas/mdl.py` | 🟢 Hoàn thành | Đã định nghĩa đầy đủ cấu trúc `Column`, `Model`, `Relationship`, `MDLManifest`. |
| | Tích hợp sinh MDL khi tạo kết nối | `import-service/services/connection_service.py` | 🟡 Đang hoàn thiện | Đã tự động gọi `generate_mdl()` và lưu Manifest JSON vào bảng `saved_connections`. |
| | Cài đặt `generate_mdl` cho PostgreSQL | `import-service/adapters/postgresql.py` | 🟢 Hoàn thành | Quét các bảng public, tìm Primary Key, Foreign Key và ánh xạ sang định dạng manifest. |
| | Cài đặt `generate_mdl` cho MySQL | `import-service/adapters/mysql.py` | 🟢 Hoàn thành | Cú pháp quét tương tự PostgreSQL. |
| | Cài đặt `generate_mdl` cho SQLite | `import-service/adapters/sqlite_adapter.py` | 🔴 Chưa làm | Cần bổ sung hàm đọc schema SQLite và ánh xạ thành MDL Manifest. |
| | Cài đặt `generate_mdl` cho MongoDB | `import-service/adapters/mongodb.py` | 🔴 Chưa làm | MongoDB là NoSQL, không có khoá ngoại chuẩn nên cần phương án ánh xạ Collection thô. |
| **Phase 2** | Thêm thư viện `wren-core-py` | `query-service/requirements.txt` | 🟢 Hoàn thành | Đã thêm `wren-core-py==0.6.0`. |
| | Tích hợp dịch Semantic SQL ở Query Service | `query-service/services/query_service.py` | 🟢 Hoàn thành | Hàm `execute()` đã lấy MDL từ connection, tạo `SessionContext` dịch câu query thông qua `transform_sql()`. |
| **Phase 3** | Cập nhật schema cache lấy MDL | `nl2sql-service/services/nl2sql_service.py`<br/>`nl2sql-service/core/schema_cache.py` | 🟢 Hoàn thành | Đã hỗ trợ lấy MDL Manifest và invalidate cache khi kết nối thay đổi. |
| | Hướng dẫn LLM sinh Semantic SQL | `nl2sql-service/core/prompts.py` | 🟢 Hoàn thành | Cập nhật `ARCHITECT_AGENT_PROMPT` và `SQL_GENERATOR_AGENT_PROMPT` dùng dot notation. |
| | Chuyển đổi prompt linh hoạt trong Agents | `nl2sql-service/services/agents/` | 🔴 Chưa làm | Các file `architect_agent.py`, `sql_generator_agent.py`, `validator_agent.py` đang hardcode prompt SQL, chưa đổi sang prompt Mongo khi cần. |
| **Phase 4** | Xử lý MongoDB Translator | `query-service/core/mongo_translator.py` | 🔴 Chưa làm | File adapter dịch Semantic SQL -> MQL chưa được khởi tạo. |
| | Rẽ nhánh truy vấn MongoDB | `query-service/services/query_service.py` | 🔴 Chưa làm | Chưa tích hợp MQL validator và luồng execute aggregate cho MongoDB trong `execute()`. |

---

## 🔍 Chi tiết các phần ĐÃ HOÀN THÀNH

1.  **MDL Schemas**: Cấu trúc dữ liệu dùng chung đã sẵn sàng ở cả hai service `query-service` và `import-service`.
2.  **Semantic SQL Transpilation**:
    *   Thư viện `wren-core` đã được cấu hình ổn định.
    *   Hệ thống tự động transpiler câu truy vấn rút gọn (dot notation) thành câu lệnh Dialect SQL cụ thể của PostgreSQL/MySQL có đầy đủ mệnh đề `JOIN` phức tạp.
3.  **LLM Context Integration**: Prompts đã tối ưu hoá để tận dụng sức mạnh dịch ngữ nghĩa của `wren-core`.

---

## 🛠️ Chi tiết các phần CHƯA HOÀN THÀNH & Khuyến nghị Hành động

### 1. SQLite MDL Generation (Độ ưu tiên: Cao)
*   **Vấn đề**: `SQLiteAdapter` chưa có logic sinh MDL Manifest nên khi active SQLite connection, `wren-core-py` không thể dịch Semantic SQL.
*   **Giải pháp**: Bổ sung hàm `generate_mdl(self)` trong `sqlite_adapter.py` để lấy danh sách bảng bằng `PRAGMA table_info` và khoá ngoại bằng `PRAGMA foreign_key_list`.

### 2. Sửa lỗi Hardcode Prompt trong NL2SQL Agents (Độ ưu tiên: Cao)
*   **Vấn đề**: Các agent `Architect`, `Generator`, `Validator` hiện đang gọi trực tiếp SQL Prompt thay vì sử dụng biến `prompt_template` động được chỉ định từ Service.
*   **Giải pháp**: Cập nhật hàm `run()` của từng agent để kiểm tra điều kiện `is_mongo` hoặc nhận `prompt_template` từ tham số bên ngoài truyền vào.

### 3. Tích hợp thực thi và dịch MongoDB (Độ ưu tiên: Trung bình)
*   **Vấn đề**: Thiếu bộ dịch SQL sang MQL (`mongo_translator.py`) và luồng chạy thực tế cho MongoDB ở `QueryService`.
*   **Giải pháp**: Tích hợp luồng chạy trực tiếp MQL JSON pipeline thông qua pymongo như đã đề xuất trong kế hoạch tích hợp MongoDB.
