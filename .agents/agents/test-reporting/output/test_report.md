# Test Report

**Project:** Agent SQL - NL2SQL Gateway
**Build Version:** 1.0.0
**Report Date:** 2026-05-19
**Prepared by:** QA Expert Agent (Antigravity)

## I. Test Execution Summary
**Scope of testing:** Kiểm tra API (23 TCs: Basic SELECT, Aggregation, Date/Time, JOIN, GROUP BY, Filtering, Edge Case, Security, Conversational query). Kiểm thử hiệu năng bằng K6 cho endpoint Gateway Health và History. Kiểm thử Frontend (UI/UX).
**Test Environment:** FastAPI gateway & query-service, Uvicorn, PostgreSQL (Supabase pooler database: aws-1-ap-southeast-1.pooler.supabase.com), Docker Compose, k6, Pytest + Httpx.

## II. API Test Report

### 2.1 General Summary
| Tổng số test case | TC thực hiện | TCs pass | TCs failed |
|-------------------|--------------|----------|------------|
| 23                | 23           | 23       | 0          |

### 2.2 Defect Summary
| No | Description | Critical | High | Medium | Low | Remarks |
|----|-------------|----------|------|--------|-----|---------|
| 1  | Tổng số lỗi | 0        | 0    | 0      | 0   | Không phát hiện lỗi nghiêm trọng nào trong API Integration suite. |

## III. Performance Test Report

### 3.1 Test Execution Summary
| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Total Requests | 318 | - | Pass |
| Failed Requests | 0 | < 10% | Pass |
| Virtual Users (Max) | 10 | - | Pass |
| Test Duration | 30s | - | Pass |
| Requests/sec | 10.55 req/s | - | Pass |

### 3.2 Response Time Analysis
| Metric | Min (ms) | Avg (ms) | Max (ms) | P90 (ms) | P95 (ms) | P99 (ms) |
|--------|----------|----------|----------|----------|----------|----------|
| HTTP Request Duration | 0.62 | 1.61 | 4.20 | 2.64 | 2.72 | 4.20 |
| HTTP Request Waiting | 0.56 | 1.53 | 4.11 | 2.55 | 2.64 | 4.11 |

### 3.3 HTTP Status Code Distribution
| Status Code | Count | Percentage |
|-------------|-------|------------|
| 200         | 318   | 100.00%    |

### 3.4 Performance Thresholds
| Threshold | Target | Actual | Status |
|-----------|--------|--------|--------|
| Response Time P95 | < 2000ms | 2.72ms | Pass |
| Error Rate | < 10% | 0.00% | Pass |
| Throughput | > 10 req/s | 10.55 req/s | Pass |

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
![Hero Search Input](file:///home/traductoan/Agent_SQL/.agents/agents/testing-frontend/output/search_input_test.png)
*Mô tả: Ô tìm kiếm hoạt động bình thường trên desktop.*

#### Test Case 2: Data Import Modal
![Data Import Modal](file:///home/traductoan/Agent_SQL/.agents/agents/testing-frontend/output/data_import_modal.png)
*Mô tả: Modal hiển thị với style glassmorphism hiện đại.*

#### Test Case 3: Responsiveness (FAILED)
![Mobile Layout Failure](file:///home/traductoan/Agent_SQL/.agents/agents/testing-frontend/output/mobile_layout.png)
*Mô tả: Giao diện bị vỡ hoàn toàn trên thiết bị di động.*
