# Implementation Plan: Tổng hợp Kế hoạch Triển khai Agent_SQL

## 1. Overview (Tổng quan)

Tài liệu tổng hợp các phần cần lên Implementation Plan chi tiết cho toàn bộ hệ thống Agent_SQL. Phân tích dựa trên PRD, ROADMAP, user_story và trạng thái code hiện tại. Mỗi bước dưới đây tương ứng với một nhóm tính năng cần triển khai, sắp xếp theo mức độ ưu tiên.

**Trạng thái các thành phần cốt lõi hiện tại:**

| Thành phần | Trạng thái | Ghi chú |
|:---|:---|:---|
| API Gateway (Kafka orchestration) | ✅ Đã có | ask, explain, manual query, history, dashboard CRUD |
| NL2SQL Service (3-Agent pipeline) | ✅ Đã có | Architect → SQL Generator → Validator |
| Query Service (SQL execution) | ✅ Đã có | validate_sql, execute, health_check |
| Frontend (Next.js SPA) | ✅ Đã có | Hero search, SQL preview/edit, chart, dashboard panel |
| Dashboard Backend (Supabase) | ✅ Đã có | CRUD + refresh widgets + schema SQL |
| Kafka message bus | ✅ Đã có | KRaft mode, docker-compose |
| Tests | ⚠️ Sơ bộ | Chỉ có test cơ bản cho mỗi service |

---

## 2. Các bước triển khai chi tiết

### Bước 1: Security Hardening & Non-root Docker (Ưu tiên Cao)

**Mục tiêu:** Đảm bảo hệ thống đáp ứng các yêu cầu bảo mật bắt buộc trong PRD (S1, S2, S3) trước mọi release Production.
- **Tác vụ 1:** Audit `validate_sql` — cover hết SQL injection patterns, multi-statement, DDL/DML keywords.
- **Tác vụ 2:** Kiểm tra Dockerfile cả 3 service + frontend — đảm bảo `USER appuser` (non-root).
- **Tác vụ 3:** Chạy Trivy Scan trên tất cả images (Skill: `trivy/SKILL.md`).
- **Tác vụ 4:** Verify Hard Limit (`LIMIT` auto-append) ở Query Service.
- **Tác vụ 5:** Sanitize error messages — không lộ stack trace/DB info ra frontend.

> **Prompt gửi AI Agent:**
> ```text
> "Hãy audit toàn bộ hàm validate_sql trong query-service và các Dockerfile trong dự án. Kiểm tra: (1) validate_sql có block hết SQL injection, multi-statement, DDL/DML không? (2) Tất cả Dockerfile có USER appuser chưa? (3) Hard limit LIMIT được append tự động chưa? Kết quả: danh sách issues cụ thể và code fix cho từng item."
> ```

---

### Bước 2: QA Automation (Ưu tiên Cao)

**Mục tiêu:** Thiết lập quy trình kiểm thử tự động toàn diện đạt 100% pass rate trước khi lên Production (PRD Section 5.3).
- **Tác vụ 1:** Viết API Integration Tests bằng Pytest + Httpx cho tất cả endpoints (Skill: `api-integration/SKILL.md`).
- **Tác vụ 2:** Chạy k6 load test cho `/ask`, `/query/manual`, dashboard refresh (Skill: `k6-performance/SKILL.md`).
- **Tác vụ 3:** Sinh test case tự động (Skill: `test-case-generation/SKILL.md`).
- **Tác vụ 4:** Viết Unit tests chuyên sâu cho `validate_sql` (injection cases, edge cases).

> **Prompt gửi AI Agent:**
> ```text
> "Hãy sử dụng skill api-integration để viết bộ Integration Tests hoàn chỉnh cho 3 services (Gateway, NL2SQL, Query). Dùng dependency_overrides để mock DB. Sau đó dùng skill k6-performance để tạo script load test cho endpoint /ask với 100 concurrent users trong 2 phút. Kết quả: bộ test đạt coverage > 90% và k6 report."
> ```

---

### Bước 3: SQL Editor & Playground Enhancement (Ưu tiên Cao — P1 ROADMAP)

**Mục tiêu:** Nâng cấp `SqlPreview` thành SQL Editor chuyên dụng với syntax highlighting (P1 theo ROADMAP Section 2.1).
- **Tác vụ 1:** Tích hợp Monaco Editor hoặc CodeMirror với SQL syntax highlighting cho component `SqlPreview`.
- **Tác vụ 2:** Thêm nút Format SQL (beautify) và hiển thị warning "Read-only Database".
- **Tác vụ 3:** Hiển thị lịch sử phân biệt `source=ai|manual` (Backend đã hỗ trợ, Frontend chưa hiển thị).
- **Tác vụ 4:** Hiển thị giới hạn Timeout và Row Limit cho user biết.

> **Prompt gửi AI Agent:**
> ```text
> "Nâng cấp component SqlPreview trong Frontend để tích hợp Monaco Editor với SQL syntax highlighting. Thêm nút 'Format SQL' dùng sql-formatter library, badge 'Read-only' màu đỏ, và dropdown lịch sử phân biệt AI vs Manual query. Đảm bảo không break existing functionality của edit và run thủ công."
> ```

---

### Bước 4: Quản lý Người dùng & Phân quyền (Ưu tiên Trung bình)

**Mục tiêu:** Tích hợp Supabase Auth và Row Level Security, phân quyền Admin vs User (ROADMAP Section 4.1).
- **Tác vụ 1:** Tích hợp Supabase Auth (Email/Password & Google OAuth) cho Frontend.
- **Tác vụ 2:** Thiết lập Row Level Security (RLS) — user chỉ thấy lịch sử truy vấn của chính mình.
- **Tác vụ 3:** Phân quyền Admin: duy nhất được phép cấu hình Connection String và Schema Masking.
- **Tác vụ 4:** Ghi Log Audit Trail — lưu vết ai chạy SQL nào vào lúc nào.

> **Prompt gửi AI Agent:**
> ```text
> "Tích hợp Supabase Auth vào Frontend: thêm Login/Logout UI, Google OAuth, session management. Sau đó viết SQL migration để enable RLS trên bảng query_history và saved_connections — policy: users chỉ đọc được rows có user_id = auth.uid(). Tạo bảng audit_log để ghi lại mọi SQL query kèm user_id và timestamp."
> ```

---

### Bước 5: Kiểm soát Chi phí & Caching (Ưu tiên Trung bình)

**Mục tiêu:** Giảm chi phí LLM và tăng tốc độ phản hồi bằng Semantic Caching và Rate Limiting (ROADMAP Section 6).
- **Tác vụ 1:** Implement Semantic Caching — lưu kết quả câu hỏi vào Redis/Supabase, trả về ngay nếu câu hỏi tương tự.
- **Tác vụ 2:** Rate Limiting — giới hạn mỗi user tối đa N câu/ngày (VD: 50 câu).
- **Tác vụ 3:** Token Tracking — thống kê chi phí AI theo từng user/phòng ban.
- **Tác vụ 4:** Query Timeout — tự động ngắt các truy vấn SQL chạy quá 30 giây.

> **Prompt gửi AI Agent:**
> ```text
> "Implement Semantic Caching trong API Gateway: dùng sentence-transformers để tính vector embedding của câu hỏi, lưu vào Redis với TTL 1 giờ. Khi nhận câu hỏi mới, tính cosine similarity với cache — nếu > 0.95 thì trả kết quả cache ngay. Thêm rate limiter middleware (50 requests/user/ngày) và query timeout 30 giây."
> ```

---

### Bước 6: Lịch sử & Chia sẻ Truy vấn (Ưu tiên Trung bình)

**Mục tiêu:** Xây dựng UI Lịch sử Truy vấn đầy đủ và migrate storage từ file JSON sang Supabase.
- **Tác vụ 1:** Frontend: Trang/panel Lịch sử — hiển thị câu hỏi cũ, SQL đã sinh, kết quả.
- **Tác vụ 2:** Click để tái chạy truy vấn từ lịch sử.
- **Tác vụ 3:** Tính năng copy/share kết quả.
- **Tác vụ 4:** Migrate lịch sử từ `query_history.json` → Supabase PostgreSQL.

> **Prompt gửi AI Agent:**
> ```text
> "Tạo component QueryHistory trong Frontend: call GET /history API, hiển thị list với câu hỏi, thời gian, SQL đã sinh và status. Thêm nút 'Chạy lại' để re-submit câu hỏi vào search box, nút 'Copy SQL' và nút 'Share'. Đồng thời viết migration script để đọc query_history.json và import vào bảng Supabase query_history."
> ```

---

### Bước 7: Dashboard & Widget Nâng cao (Ưu tiên Trung bình — P2 ROADMAP)

**Mục tiêu:** Bổ sung Drag & Drop, widget editor, filter động và auto-refresh cho Dashboard (ROADMAP Section 2.2).
- **Tác vụ 1:** Drag & Drop widget dùng `dnd-kit` hoặc `react-beautiful-dnd`.
- **Tác vụ 2:** Widget editor UI — chọn trường dữ liệu, đổi chart type từ modal.
- **Tác vụ 3:** Bộ lọc động (Filter) — lọc theo thời gian/dimension mà không viết lại SQL.
- **Tác vụ 4:** Auto-refresh định kỳ (interval configurable) + Export CSV/Excel từ widget.

> **Prompt gửi AI Agent:**
> ```text
> "Nâng cấp DashboardPanel để hỗ trợ drag & drop widget bằng dnd-kit. Thêm modal Widget Editor cho phép chọn chart type (bar/line/pie/table), cấu hình X/Y axis. Thêm date range filter component dùng Shadcn DateRangePicker. Cache kết quả widget theo query_fingerprint trong Supabase để tránh re-execute SQL không cần thiết."
> ```

---

### Bước 8: Hạ tầng & Observability (Ưu tiên Thấp)

**Mục tiêu:** Tích hợp OpenTelemetry tracing và CI/CD pipeline tự động (ROADMAP Section 4).
- **Tác vụ 1:** Tích hợp OpenTelemetry tracing vào 3 backend services (trace Gateway → NL2SQL → Query).
- **Tác vụ 2:** CI/CD pipeline chạy test + Trivy scan tự động trên mọi PR.
- **Tác vụ 3:** Cấu hình RLS hardening toàn diện trên Supabase.

> **Prompt gửi AI Agent:**
> ```text
> "Thêm OpenTelemetry instrumentation vào api-gateway, nl2sql-service, query-service: trace mỗi request từ HTTP vào đến Kafka response với span names chuẩn. Viết GitHub Actions workflow: chạy pytest → k6 → trivy scan; fail nếu test coverage < 80% hoặc Trivy tìm thấy HIGH/CRITICAL CVE."
> ```

---

# Progress Report: Tổng hợp Kế hoạch Triển khai

**Ngày cập nhật:** 20/05/2026
**Trạng thái tổng thể:** Đang lập kế hoạch

## 📈 Tiến trình tổng quan (Progress Overview)
- **Tổng số nhóm tính năng:** 8
- **Đã có Implementation Plan:** 0
- **Tiến độ (Completion):** 0%

---

## 📊 Thứ tự ưu tiên lên plan

| # | Plan | Mức độ | Lý do |
|:---|:---|:---:|:---|
| **1** | Security Hardening & Trivy Scan | 🔴 Cao | PRD blocker — bắt buộc trước mọi release |
| **2** | QA Automation (API + k6 + Report) | 🔴 Cao | PRD yêu cầu 100% pass trước Production |
| **3** | SQL Editor Enhancement (P1) | 🔴 Cao | Trọng tâm ROADMAP Phase 1 |
| **4** | Quản lý Người dùng & Auth | 🟡 Trung bình | Cần cho RLS và bảo mật dữ liệu |
| **5** | Kiểm soát Chi phí & Caching | 🟡 Trung bình | Tối ưu vận hành, ngăn spam API |
| **6** | Lịch sử Truy vấn UI | 🟡 Trung bình | Backend đã sẵn sàng, chỉ cần Frontend |
| **7** | Dashboard Nâng cao (P2) | 🟡 Trung bình | ROADMAP Phase 2, nhiều UI complexity |
| **8** | Hạ tầng & Observability | 🟢 Thấp | Đã có baseline, bổ sung dần |

---

## 📋 Checklist tổng thể

- [ ] Lên Implementation Plan cho Security Hardening (#1)
- [ ] Lên Implementation Plan cho QA Automation (#2)
- [ ] Lên Implementation Plan cho SQL Editor Enhancement (#3)
- [ ] Lên Implementation Plan cho Auth & RBAC (#4)
- [ ] Lên Implementation Plan cho Cost Control & Caching (#5)
- [ ] Lên Implementation Plan cho Query History UI (#6)
- [ ] Lên Implementation Plan cho Dashboard Nâng cao (#7)
- [ ] Lên Implementation Plan cho Infrastructure & Observability (#8)
