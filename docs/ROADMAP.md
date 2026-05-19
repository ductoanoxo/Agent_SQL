# Lộ trình Phát triển và Tính năng Mở rộng (Agent SQL Roadmap)

## 1. Mục tiêu chiến lược
Nâng cấp hệ thống Agent SQL từ một công cụ chuyển đổi ngôn ngữ tự nhiên thành một **Nền tảng Phân tích Dữ liệu Thông minh (Agentic Data Intelligence Platform)**: an toàn tuyệt đối, trải nghiệm người dùng tối ưu và khả năng cung cấp thông tin chuyên sâu (insights) thay vì chỉ trả về dữ liệu thô.

---

## 2. Các Tính năng Đã Hoàn Thành (Completed Features)

### 2.1) Tương tác trực tiếp với SQL (SQL Editor & Playground)
*   **Trạng thái:** Hoàn thành
*   **Chi tiết:** Người dùng đã có thể xem, chỉnh sửa trực tiếp (Format SQL), và chạy lại SQL (Run SQL). Hệ thống Validation chặn an toàn đa câu lệnh và các lệnh DML/DDL (chỉ cho phép SELECT/CTE). Hiển thị so sánh (row count, execution time, column diffs) giữa kết quả do AI sinh ra và kết quả chỉnh sửa thủ công.

### 2.2) Dashboard & Widget Trực quan
*   **Trạng thái:** Hoàn thành cơ bản
*   **Chi tiết:** Dashboard Panel đã được tích hợp (Grid, hỗ trợ Bar/Line charts). Có khả năng làm mới (Refresh) từng Widget hoặc toàn bộ Dashboard, hỗ trợ Auto-save (Lưu tự động) sau mỗi truy vấn thành công. Cung cấp Data Table và Chart Visualization rõ ràng, tương thích Dark Theme.

### 2.3) Semantic Layer & Federated Querying (DuckDB)
*   **Trạng thái:** Hoàn thành triển khai cốt lõi
*   **Chi tiết:** Đã tích hợp `wren-core` làm Semantic Engine hỗ trợ dịch Semantic SQL sang các Dialect chuẩn (PostgreSQL, MySQL, v.v.). Hỗ trợ import file CSV/Parquet và thực hiện truy vấn đa nguồn dữ liệu thông qua DuckDB (Storage Executor) tại backend.

### 2.4) Multi-agent Pipeline & SQL Repair
*   **Trạng thái:** Hoàn thành
*   **Chi tiết:** Luồng xử lý NL2SQL đã được chuẩn hóa với các Agent: Gatekeeper (kiểm duyệt câu hỏi), Architect (lập kế hoạch & chọn bảng), Generator (sinh SQL/MQL), Validator (kiểm tra an toàn), và SQL Repair (tự động sửa lỗi khi SQL chạy thất bại trên DB). Quá trình này được hiển thị rõ (Agent Pipeline Component) ở frontend.

---

## 3. Các Tính năng Trọng tâm Tiếp theo (Upcoming Features)

### 3.1) Multi-turn Conversation & Iterative Refinement (Hội thoại đa bước)
*   **Mô tả:** Cho phép người dùng đặt câu hỏi tiếp nối dựa trên kết quả vừa nhận được mà không cần nhắc lại bối cảnh (Ví dụ: "Lọc ra những người ở Hà Nội trong danh sách đó").
*   **Kỹ thuật:** Nâng cấp cơ chế Memory cho LLM, lưu trữ Conversation Context (bao gồm các câu hỏi trước và SQL/Data đã tạo) vào Session hoặc Database để Agent xây dựng các câu truy vấn nối tiếp.

### 3.2) AI-Powered Data Insights & Narrative (Kể chuyện bằng dữ liệu)
*   **Mô tả:** Thay vì chỉ hiển thị bảng số liệu khô khan, Agent sẽ phân tích kết quả trả về để đưa ra các nhận xét quan trọng (Key Takeaways).
*   **Kỹ thuật:** Sau khi có kết quả (từ Query Service), lấy mẫu/summary gửi lại cho LLM tạo nhận xét (Narrative) bằng ngôn ngữ tự nhiên. Có thể thiết kế riêng một Insight Component ở frontend.

### 3.3) Mở rộng Kết nối Database & Khả năng Xuất Báo Cáo
*   **Mô tả:** Bổ sung hỗ trợ các nguồn dữ liệu chuyên sâu hơn (Oracle, Snowflake, BigQuery). Hỗ trợ Export kết quả/Dashboard dưới dạng PDF/Excel giữ nguyên định dạng và biểu đồ.
*   **Kỹ thuật:** Thêm Drivers vào hệ thống Database Manager, xây dựng API Export (có thể dùng Headless Browser rendering cho PDF).

### 3.4) Tự Động Tối Ưu SQL & Database (Self-Optimization)
*   **Mô tả:** Hệ thống tự động phân tích những câu truy vấn chậm và đề xuất cách tối ưu (ví dụ: tạo Index, thiết kế lại bảng).
*   **Kỹ thuật:** Dùng `EXPLAIN ANALYZE` kết hợp LLM để phân tích Execution Plan và đề xuất cho Admin/DBA.

### 3.5) Proactive Alerting & Monitoring (Cảnh báo thông minh)
*   **Mô tả:** Thiết lập cảnh báo bằng ngôn ngữ tự nhiên: *"Báo Slack nếu tổng doanh thu hôm nay giảm 10%"*.
*   **Kỹ thuật:** Dùng Supabase Cron hoặc hệ thống Worker độc lập (Celery/RabbitMQ) để chạy định kỳ SQL, đối chiếu điều kiện và gọi Webhook cảnh báo.

---

## 4. Phân kỳ Triển khai Tương lai (Future Phases)

| Giai đoạn | Trọng tâm | Tính năng chính |
| :--- | :--- | :--- |
| **Hiện tại** | **Tối ưu UX & Độ ổn định** | Fix các lỗi nhỏ ở Dashboard Editor, tối ưu hiệu năng Prompt và Validator. |
| **Giai đoạn A** | **Hội thoại & Insights** | Multi-turn Conversation, Sinh Data Narrative (kể chuyện bằng dữ liệu). |
| **Giai đoạn B** | **Báo cáo & Hệ sinh thái** | Xuất báo cáo PDF/Excel, thêm các Data Source Enterprise (Snowflake/BigQuery). |
| **Giai đoạn C** | **Vận hành & Giám sát** | Tự động phân tích EXPLAIN, Cảnh báo Notification/Slack qua Scheduler. |

---

## 5. Rủi ro và Lưu ý
*   **Chi phí LLM:** Token usage sẽ tăng đáng kể khi thêm tính năng Multi-turn Conversation và phân tích Narrative. Cần cơ chế giới hạn và caching (Query Fingerprint) mạnh mẽ hơn.
*   **Memory Limit cho DuckDB:** Khi người dùng Upload/Import file CSV lớn, Storage Executor dựa trên DuckDB có thể gây nghẽn RAM trên Server. Cần giới hạn filesize và có chính sách dọn dẹp dữ liệu (TTL).
*   **Hiệu năng Semantic Translation:** Package `wren-core` xử lý AST của SQL có thể chậm đối với các SQL siêu phức tạp, cần benchmark và có fallback hợp lý.
