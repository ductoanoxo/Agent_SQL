---
name: Test Report Writing
description: Hướng dẫn điền kết quả kiểm thử từ API Integration và K6 Performance vào biểu mẫu Test Report chuẩn.
---

# Lập Báo Cáo Kiểm Thử (Test Reporting)

Nhiệm vụ của skill này rất đơn giản:
1. **Lấy kết quả** từ quá trình chạy **API Integration Test** (Pytest + HTTPX).
2. **Lấy kết quả** từ quá trình chạy **Performance Test** (K6 Summary).
3. **Điền (Fill) các số liệu đó vào Khuôn mẫu (Template) Markdown** ở bên dưới. Khuôn mẫu này được mô phỏng chính xác theo form báo cáo Excel chuẩn.

---

## Quy trình thực hiện (Workflow)

- **Từ API Tests**: Trích xuất tổng số Test Cases thiết kế, số đã chạy thực tế, số lượng Pass/Fail, và danh sách tổng hợp các lỗi (Defects) kèm mức độ nghiêm trọng (Severity).
- **Từ Performance Tests**: Trích xuất các chỉ số `http_req_duration` (Min, Avg, Max, P90, P95, P99), tổng số Requests, Error Rate (`http_req_failed`), và Throughput từ terminal output của k6.
- **Tạo Report**: Copy đoạn mã Markdown bên dưới, tạo file `test_report.md` và thay thế các ngoặc vuông `[...]` bằng số liệu thực tế.

---

## Khuôn mẫu Test Report (Template)

Hãy sao chép và điền dữ liệu vào form dưới đây:

```markdown
# Test Report

**Project:** [Tên Dự Án, VD: Website E-Commerce]
**Build Version:** [Phiên bản, VD: 1.0.0]
**Report Date:** [Ngày lập báo cáo, VD: 17/12/2025]
**Prepared by:** [Người lập, VD: Test Team]

## I. Test Execution Summary
**Scope of testing:** Kiểm tra API ([Liệt kê các API đã test: Đăng nhập, Tìm kiếm...]). Kiểm thử hiệu năng bằng K6.
**Test Environment:** [Ghi rõ công nghệ: React.js, Express.js/FastAPI, MongoDB/Postgres, Server Port, K6...]

## II. API Test Report

### 2.1 General Summary
| Tổng số test case | TC thực hiện | TCs pass | TCs failed |
|-------------------|--------------|----------|------------|
| [Tổng số]         | [Số đã chạy] | [Pass]   | [Fail]     |

### 2.2 Defect Summary
| No | Description | Critical | High | Medium | Low | Remarks |
|----|-------------|----------|------|--------|-----|---------|
| 1  | Tổng số lỗi | [Số]     | [Số] | [Số]   | [Số]| [Ghi chú các lỗi tiêu biểu, VD: timeout, crash...] |

## III. Performance Test Report

### 3.1 Test Execution Summary
| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Total Requests | [Số req] | - | Pass/Fail |
| Failed Requests | [Số lỗi] | < 10% | Pass/Fail |
| Virtual Users (Max) | [Số VUs] | - | Pass/Fail |
| Test Duration | [Thời gian]| - | Pass/Fail |
| Requests/sec | [Thông lượng]| - | Pass/Fail |

### 3.2 Response Time Analysis
| Metric | Min (ms) | Avg (ms) | Max (ms) | P90 (ms) | P95 (ms) | P99 (ms) |
|--------|----------|----------|----------|----------|----------|----------|
| HTTP Request Duration | [Min] | [Avg] | [Max] | [P90] | [P95] | [P99] |
| HTTP Request Waiting | [Min] | [Avg] | [Max] | [P90] | [P95] | [P99] |

### 3.3 HTTP Status Code Distribution
| Status Code | Count | Percentage |
|-------------|-------|------------|
| [VD: 200]   | [Số]  | [%]        |
| [VD: 500]   | [Số]  | [%]        |

### 3.4 Performance Thresholds
| Threshold | Target | Actual | Status |
|-----------|--------|--------|--------|
| Response Time P95 | < 2000ms | [Actual ms] | Pass/Fail |
| Error Rate | < 10% | [Actual %] | Pass/Fail |
| Throughput | > 10 req/s | [Actual req/s] | Pass/Fail |
```
