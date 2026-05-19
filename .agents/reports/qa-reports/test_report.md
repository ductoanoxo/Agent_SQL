# Test Report

**Project:** Agent SQL - NL2SQL Gateway
**Build Version:** 1.0.0
**Report Date:** 2026-05-20
**Prepared by:** QA Expert Agent (Antigravity)

---

## I. Test Execution Summary
**Scope of testing:** 
- **API Integration Testing:** Dynamic parameterized execution of 23 test cases (Happy Path, Edge Cases, Security Cases) hitting the `/ask` endpoint of the local API Gateway.
- **Performance Testing:** Load testing Gateway health and history endpoints with up to 10 VUs for 30s over 3 stages.
- **Frontend Testing:** Responsive design validation, interaction safety, and modal typography evaluation.

**Test Environment:** 
- **Framework:** FastAPI, Uvicorn, Next.js (Frontend)
- **Database:** Supabase Cloud PG (pooler), Local PostgreSQL/MySQL/MongoDB/Redis/SQLite/DuckDB
- **Tools:** Pytest + Httpx AsyncClient, Grafana K6, Docker (host network mode)
- **Host System:** Linux

---

## II. API Test Report

### 2.1 General Summary
| Tổng số test case | TC thực hiện | TCs pass | TCs failed | Pass Rate |
|-------------------|--------------|----------|------------|-----------|
| 23                | 23           | 21       | 2          | 91.3%     |

### 2.2 Defect Summary
| No | Description | Critical | High | Medium | Low | Remarks |
|----|-------------|----------|------|--------|-----|---------|
| 1  | Tổng số lỗi | 0        | 0    | 1      | 1   | Lỗi schema thiếu bảng `orders` (Medium) và Lỗi mismatch HTTP status code (Low). |

#### Defect 1: TC-10 (JOIN: Sản phẩm nào chưa có đơn hàng nào?)
- **Severity:** Medium
- **Bug Description:** The database schema configured in the import service does not contain a table matching `orders` in the active dataset, or the table is named differently. The NL2SQL engine successfully parsed the question but was blocked by the semantic validator layer because the referenced table name `orders` is missing from the active dataset.

#### Defect 2: TC-20 (Edge Case: Empty input)
- **Severity:** Low
- **Bug Description:** When the client sends an empty payload `json={}` to the `/ask` route, the Gateway router (FastAPI) triggers Pydantic schema validation for the missing required field `question`, throwing a `422 Unprocessable Entity` HTTP response. However, the test configuration expected a `200 OK` status with `{"success": false}`.

---

## III. Performance Test Report

### 3.1 Test Execution Summary
| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Total Requests | 318 | - | Pass |
| Failed Requests | 0 | < 10% | Pass |
| Virtual Users (Max) | 10 | - | Pass |
| Test Duration | 30s | - | Pass |
| Requests/sec | 10.56 req/s | - | Pass |

### 3.2 Response Time Analysis
| Metric | Min (ms) | Avg (ms) | Max (ms) | P90 (ms) | P95 (ms) | P99 (ms) |
|--------|----------|----------|----------|----------|----------|----------|
| HTTP Request Duration | 0.61 | 1.36 | 4.65 | 2.12 | 2.17 | 4.65 |
| HTTP Request Waiting | 0.56 | 1.29 | 4.55 | 2.03 | 2.09 | 4.55 |

### 3.3 HTTP Status Code Distribution
| Status Code | Count | Percentage |
|-------------|-------|------------|
| 200         | 318   | 100.00%    |

### 3.4 Performance Thresholds
| Threshold | Target | Actual | Status |
|-----------|--------|--------|--------|
| Response Time P95 | < 2000ms | 2.17ms | Pass |
| Error Rate | < 10% | 0.00% | Pass |
| Throughput | > 10 req/s | 10.56 req/s | Pass |

---

## IV. Frontend Test Report

**Base URL:** http://localhost:3000/

### 4.1 🔴 Bugs
- **Responsive Layout Break (Critical):** Khi chuyển sang viewport mobile (390x844), layout của Hero section bị vỡ hoàn toàn. Text bị tràn, các nút bấm chồng chéo và thanh tìm kiếm không co giãn đúng cách.
- **Navigation Bar Issue (Medium):** Menu navigation không chuyển thành hamburger menu trên mobile, gây tràn màn hình ngang.

### 4.2 🟡 Warnings
- **Modal Typography:** Trong modal "Connect Data Source", một số text label có độ tương phản hơi thấp trên nền glassmorphism, có thể gây khó đọc trong điều kiện ánh sáng mạnh.
- **Loading State:** Khi nhấn Enter ở ô tìm kiếm, không có feedback thị giác rõ ràng (spinner hoặc loading bar) ngay lập tức, người dùng có thể tưởng hệ thống bị treo.

### 4.3 💡 Đề xuất tối ưu
- **Mobile First Design:** Cần refactor CSS cho Hero section sử dụng Media Queries để ẩn bớt các thành phần không cần thiết hoặc sắp xếp lại theo chiều dọc trên mobile.
- **Hamburger Menu:** Triển khai một mobile drawer cho navigation bar.
- **Glassmorphism Refinement:** Tăng độ mờ (blur) hoặc độ đục (opacity) của nền modal để cải thiện độ tương phản cho text.

---

### 4.4 📸 Screenshots

#### Test Case 1: Hero Search Input
![Hero Search Input](file:///home/traductoan/Agent_SQL/.agents/agents/testing/image/image.png)
*Mô tả: Ô tìm kiếm hoạt động bình thường trên desktop.*

#### Test Case 2: Data Import Modal
![Data Import Modal](file:///home/traductoan/Agent_SQL/.agents/agents/testing/image/image%20copy.png)
*Mô tả: Modal hiển thị với style glassmorphism hiện đại.*

#### Test Case 3: Responsiveness (FAILED)
![Mobile Layout Failure](file:///home/traductoan/Agent_SQL/.agents/agents/testing/image/image%20copy%202.png)
*Mô tả: Giao diện bị vỡ hoàn toàn trên thiết bị di động.*
