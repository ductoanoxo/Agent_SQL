# 📌 Tóm Tắt Kế Hoạch Triển Khai & Tiến Độ Dự Án Agent SQL

Tài liệu này tóm tắt toàn bộ cấu trúc hệ thống, kiến trúc đa tác vụ (Multi-Agent), hai luồng tính năng cốt lõi (**Cloud DB Connection** & **Import Local Data**), và tiến độ hoàn thành các hạng mục tính năng để chuẩn bị cho release Production.

---

## 🏗️ 1. Tổng Quan Kiến Trúc Hệ Thống

Agent SQL được xây dựng theo mô hình **Microservices** hiện đại, kết hợp cơ chế xử lý bất đồng bộ (**Async Messaging**) thông qua **Apache Kafka**:

*   **Frontend (Port 3000)**: Next.js (React 19 + TypeScript + TailwindCSS), giao diện Dashboard cao cấp, hiển thị biểu đồ tự động (Recharts) và sơ đồ cơ sở dữ liệu ERD (Mermaid).
*   **API Gateway (Port 8000)**: FastAPI, điều phối luồng dữ liệu, quản lý lịch sử truy vấn, speech-to-text và làm proxy định tuyến.
*   **NL2SQL Service (Port 8002)**: FastAPI, trung tâm xử lý AI Multi-Agent Pipeline (Gemini/OpenRouter/OpenAI).
*   **Query Service (Port 8001)**: FastAPI, validate SQL an toàn và thực thi truy vấn trực tiếp trên cơ sở dữ liệu đích.
*   **Import Service (Port 8003)**: FastAPI, quản lý kết nối database từ xa và xử lý file dữ liệu tải lên.
*   **Message Broker**: Apache Kafka với 4 topics chính (`nl2sql.requests`, `nl2sql.responses`, `query.requests`, `query.responses`) định danh qua `correlation_id` (UUIDv4).

---

## 🔄 2. Tiến Độ & Trạng Thái Hoàn Thành Các Tính Năng Cốt Lõi

Tính đến hiện tại, dự án đạt **67%** tiến độ hoàn thành với các module cốt lõi đã chạy thử nghiệm thành công:

### A. Kết Nối Database Từ Xa (Cloud DB Connection) — **[ĐÃ HOÀN THÀNH 5/7]**
*   **Cơ chế hoạt động**: Người dùng điền thông tin kết nối (PostgreSQL, MySQL, MongoDB...). Hệ thống kết nối trực tiếp đến database nguồn để query thời gian thực bằng `Query Service` (thông qua `external_executor.py`), hoàn toàn **không copy** dữ liệu về Supabase.
*   **Đã xong**:
    *   Xây dựng xong **6/6 database adapters**: PostgreSQL, MySQL, MongoDB, SQLite, DuckDB, Redis.
    *   Hàm kiểm tra kết nối (`test_connection()`) và lấy cấu trúc bảng (`list_sources()`) hoạt động ổn định.
    *   Đăng ký kết nối thành công và lưu vào `public.saved_connections`.
    *   Đồng bộ hóa cache schema của NL2SQL Service khi đổi connection hoặc import database mới.
*   **Cần khắc phục (Blockers/Issues)**:
    *   *Bảo mật*: Mật khẩu database đang lưu dạng plaintext ❌ -> Cần **AES-256 Encryption** trước khi lưu.
    *   *Phân quyền*: Active connection đang query global ❌ -> Cần **scope theo `user_id`** của từng user.
    *   *Tối ưu*: Chưa có connection pooling cho PostgreSQL/MySQL adapter ❌ -> Cần cấu hình poolers.

### B. Nhập Dữ Liệu Local (Import Local Data) — **[ĐÃ HOÀN THÀNH 4/6]**
*   **Cơ chế hoạt động**: Người dùng upload file (CSV, Excel, JSON, Parquet, SQL dump). `Import Service` sử dụng **Pandas** parse file, chuyển đổi sang định dạng **Parquet**, tải lên **Supabase Storage**. Khi người dùng đặt câu hỏi, **DuckDB in-memory** sẽ tải file Parquet từ Storage và thực thi các câu lệnh SQL an toàn.
*   **Đã xong**:
    *   Bộ adapter file hoạt động mượt mà với nhiều định dạng dữ liệu đầu vào.
    *   Xử lý lưu trữ file Parquet lên Supabase Storage và lưu registry thông tin schema.
    *   `Query Service` tích hợp DuckDB chạy SQL trực tiếp từ link Parquet thành công.
*   **Cần khắc phục (Blockers/Issues)**:
    *   *Bảo mật*: Chưa giới hạn kích thước file upload ❌ -> Cần giới hạn **Max 100MB** để tránh cạn kiệt tài nguyên (Memory/Storage).
    *   *Hạ tầng*: Parquet cũ không được dọn dẹp ❌ -> Cần cơ chế **cron job tự động dọn dẹp file** sau 30 ngày.
    *   *Bảo mật SQL*: Cần whitelist tên bảng được phép query để ngăn chặn SQL injection qua table name.

---

## 🤖 3. Luồng AI Multi-Agent Pipeline

Hệ thống NL2SQL được thiết kế gồm **5 tác vụ thông minh (Agents)** phối hợp nhịp nhàng:

```
                  [Câu hỏi của người dùng]
                            │
                            ▼
[Agent 1] GATEKEEPER ───────► (Kiểm tra câu hỏi có hợp lệ & an toàn?)
                            │
                            ▼
[Agent 2] ARCHITECT ────────► (Phân tích ý đồ, chọn bảng/cột & lập Query Plan)
                            │
                            ▼
[Agent 3] GENERATOR ────────► (Sinh mã SQL Dialect phù hợp dựa trên Plan)
                            │
                            ▼
[Agent 4] VALIDATOR ────────► (Kiểm duyệt cú pháp SQL, chỉ cho phép SELECT)
                            │
                            ▼
      [Kết quả SQL] ◄───────┴─────── [Agent 5] REPAIR (Tự sửa lỗi nếu SQL lỗi)
```

1.  **Gatekeeper Agent**: Đảm bảo câu hỏi có ý nghĩa, liên quan đến dữ liệu và không chứa từ khóa độc hại.
2.  **Architect Agent**: Nhận schema từ cache (TTL 30s) để xác định các bảng cần dùng, kiểu join, aggregation và lọc dữ liệu.
3.  **Generator Agent**: Viết câu lệnh SQL tối ưu theo cơ sở dữ liệu đang chọn.
4.  **Validator Agent**: Kiểm tra cú pháp SQL an toàn ở tầng ứng dụng, đảm bảo tuyệt đối không có các câu lệnh phá hủy (DML/DDL).
5.  **Repair Agent**: Nếu Query Service thực thi gặp lỗi, Repair Agent sẽ phân tích lỗi từ database, tự động viết lại SQL và thử lại (tối đa 3 lần).

*Lớp LLM được tối ưu hóa bằng **Coordinator Pattern** tự động chuyển đổi fallback khi lỗi:*
**Google Gemini (Primary) ──► OpenAI (Fallback 1) ──► OpenRouter (Fallback 2)**

---

## 🚨 4. Các Vấn Đề Bảo Mật Cần Giải Quyết Trước Khi Release

Để đáp ứng tiêu chuẩn an toàn dữ liệu, 3 nhiệm vụ khẩn cấp cần được xử lý ngay lập tức:

> [!CAUTION]
> ### 1. Mã hóa thông tin đăng nhập cơ sở dữ liệu
> Toàn bộ trường `password` và `connection_string` trong bảng `saved_connections` phải được mã hóa AES-256 trước khi ghi xuống Supabase.

> [!WARNING]
> ### 2. Cách ly vùng dữ liệu theo người dùng
> Bổ sung điều kiện lọc `user_id = auth.uid()` trong mọi câu lệnh kết nối, schema preview và thực thi truy vấn của Query Service để đảm bảo người dùng này không đọc được dữ liệu của người dùng khác.

> [!IMPORTANT]
> ### 3. Giới hạn kích thước file upload
> Thêm middleware kiểm tra `Content-Length` tại API Gateway hoặc Import Service để từ chối ngay lập tức các file lớn hơn **100MB** (HTTP 413 Payload Too Large).

---

## 🔜 5. Lộ Trình Phát Triển & Hoàn Thiện

1.  **Hạng mục 1**: Xử lý 3 lỗ hổng bảo mật nêu trên (Mã hóa pass, Phân quyền user_id, Giới hạn dung lượng file).
2.  **Hạng mục 2**: Nâng cấp trình soạn thảo câu hỏi trên Frontend tích hợp **Monaco Editor** có màu cú pháp SQL, nút Beautify định dạng SQL, và phân biệt lịch sử câu hỏi do AI tạo với câu hỏi sửa thủ công.
3.  **Hạng mục 3**: Viết bộ API Integration Tests tự động toàn diện và script load test bằng k6 để đảm bảo chịu tải 100 users đồng thời.
4.  **Hạng mục 4**: Xây dựng tính năng chia sẻ kết nối cơ sở dữ liệu cho các thành viên trong nhóm và cho phép thiết kế Dashboard động với drag-and-drop widget.
