---
name: docker-expert
description: Triggers whenever the user asks to write, optimize, fix, or configure Dockerfile, docker-compose.yml, or Docker infrastructure. Contains directives for optimal containerized environments.
---

# Docker & Docker Compose: AI Assistant Directives

Khi người dùng yêu cầu tạo, cập nhật, hoặc tối ưu hóa file `Dockerfile` hay `docker-compose.yml`, bạn **PHẢI** tuân thủ nghiêm ngặt các chỉ thị và nguyên tắc (Best Practices) sau đây. Không được cung cấp các đoạn mã không tuân thủ chỉ thị này trừ khi người dùng yêu cầu một thiết lập cố tình khác biệt.

## 1. Hướng dẫn và Chỉ thị cho `Dockerfile`

### 1.1 Sử dụng Multi-stage Builds
- Trừ các kịch bản quá đơn giản, bạn **PHẢI** phân tách code thành nhiều stage (thường gồm `builder` và runtime stage). Thực hiện compile và cài dependency ở bước đầu, rồi gửi (COPY) các artifact thực thi đã biên dịch sang stage cuối cùng tĩnh gọn.

### 1.2 Base Image Nhẹ (Lightweight)
- **Bắt buộc** ưu tiên dùng các bản image `alpine` hoặc cất gọn `slim` (VD: `node:20-alpine`, `python:3.11-slim`). Việc dùng các file OS full-size (như thư viện chuẩn ubuntu/debian) chỉ được dùng khi app có library dependency cụ thể đòi hỏi C-bindings phức tạp.

### 1.3 Tối ưu Cache và Tối giản số lượng Layer
- Tận dụng triệt để cơ chế caching: **Luôn** copy file quản lý dependency (như `package.json`, `pom.xml`, hay `requirements.txt`) và cài đặt các phụ thuộc ưu tiên. BƯỚC ĐÓ PHẢI NẰM CÁCH XA bước `COPY . .` toàn file.
- Gộp các shell directive. Ràng buộc các execution script logic lại bằng tham số command shell `&&` và backslash `\`.
- Dọn dẹp cache sinh ra từ các Package Manager trong cùng một layer cấu thành `RUN` (VD: `pip install --no-cache-dir ...` hoặc `apt-get clean && rm -rf /var/lib/apt/lists/*`).

### 1.4 Bảo mật với Non-root User
- **KHÔNG ĐƯỢC PHÉP** để container startup chạy ứng dụng dưới local root bằng mặc định. Bạn **PHẢI CODE** bước tạo một system group/user (VD: `appuser`) cho Docker OS và thêm section `USER appuser` trước chỉ thị `ENTRYPOINT` hoặc `CMD`.

### 1.5. Always Ignore Files
- Tạo hoặc luôn nhắc người dùng cấu hình `.dockerignore`. Các tệp `.git`, `.env`, `node_modules/`, `__pycache__/` phải bị loại trừ khỏi Build contexts.

---

## 2. Hướng dẫn và Chỉ thị cho `docker-compose.yml`

### 2.1 Cấu trúc Volume và Hot-Reload (Dev Environment)
Khi tạo compose file cho môi trường phát triển (Dev Mode):
- **Backend:** Setup *bind mount* từ source code trên host vào container. Khởi chạy thông qua script của command support `--reload` (hoặc nodemon, hot-reload watcher).
- **Frontend / Node**: Setup *bind mount* project source code. **Đặc biệt lưu ý:** Nếu mount node source, bạn **PHẢI** khởi tạo mount ẩn danh (named volume) đè lên `node_modules` (Ví dụ `- /app/node_modules`) để container không bị gánh lại thư mục built hệ điều hành Host và ngược lại.

### 2.2 Quản lý Bí mật Môi trường (Environment Variables)
- **NGHIÊM CẤM** set cứng hard-code dạng chuỗi trực tiếp của credentials (như Postgres Password, JWT Secret) ở format clear-text tại `environment:`.
- **Tập trung** nạp tham số từ `env_file: - .env` và nhắc nhở người dùng quản lý chúng ngoài .gitignore.

### 2.3 Phân tách Logic Networks và Healthcheck
- Cấu hình file phải define tên `networks` riêng để tạo isolated bridge giữa các Services.
- Đối với các dịch vụ phụ thuộc Data/State (VD: backend cần postgres), **LUÔN thêm** tuỳ chọn `depends_on:` kết hợp logic `condition: service_healthy` lấy từ `healthcheck:` ở Database service để ngăn cấm crash loop backend báo lỗi `Connection refused`.
