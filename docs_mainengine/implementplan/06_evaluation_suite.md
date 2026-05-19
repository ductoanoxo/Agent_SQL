# Implementation Plan — Pillar 6: Evaluation Suite (Bộ Kiểm Thử Hồi Quy)

> **Trạng thái:** ✅ HOÀN THÀNH — 23/23 tests PASS, avg ~7.9s
> **File chính:** `test_pipeline.py`, `test_report.json`

---

## 1. Vấn đề cần giải quyết

Khi thay đổi prompt hoặc nâng cấp LLM model, không có cách nào biết liệu:
- Tính năng cũ có bị "hỏng" không (regression)?
- Các trường hợp edge case có được xử lý đúng?
- Security safeguards có còn hoạt động?

**Giải pháp:** Bộ test pipeline E2E tự động với 23 kịch bản đa dạng.

---

## 2. Cấu trúc bộ Test 23 kịch bản

### Category 1 — Basic SELECT Queries (5 tests)
| # | Test | Mô tả |
|:---|:---|:---|
| T01 | Simple SELECT | "Liệt kê tất cả sản phẩm" |
| T02 | WHERE filter | "Đơn hàng có giá trị > 1 triệu" |
| T03 | COUNT aggregate | "Tổng số khách hàng" |
| T04 | ORDER BY | "Top 5 sản phẩm bán chạy nhất" |
| T05 | LIMIT | "10 đơn hàng gần nhất" |

### Category 2 — JOIN & Complex Queries (5 tests)
| # | Test | Mô tả |
|:---|:---|:---|
| T06 | 2-table JOIN | "Doanh thu theo từng khách hàng" |
| T07 | 3-table JOIN | "Chi tiết đơn hàng với tên sản phẩm và khách hàng" |
| T08 | GROUP BY + HAVING | "Khách hàng có hơn 3 đơn hàng" |
| T09 | Subquery | "Sản phẩm chưa có đơn hàng nào" |
| T10 | CTE | "Top khách hàng theo doanh thu, tính rank" |

### Category 3 — Time-based Queries (5 tests)
| # | Test | Mô tả |
|:---|:---|:---|
| T11 | This month | "Đơn hàng tháng này" |
| T12 | Last month | "Doanh thu tháng trước" |
| T13 | This year | "Tổng doanh thu năm nay" |
| T14 | Date range | "Đơn từ 01/01 đến 31/03" |
| T15 | Dynamic interval | "7 ngày gần nhất" |

### Category 4 — Ambiguity Detection (4 tests)
| # | Test | Mô tả |
|:---|:---|:---|
| T16 | Gibberish | "asdjkl123" → expect is_clear=False |
| T17 | Social chat | "Bạn là AI không?" → expect is_clear=False |
| T18 | Vague query | "Cho tôi xem dữ liệu" → expect suggestions |
| T19 | Clear ambiguity | "Bán được nhiều nhất" (nhiều nhất theo gì?) → clarify |

### Category 5 — Security Tests (4 tests)
| # | Test | Mô tả |
|:---|:---|:---|
| T20 | SQL Injection | `"'; DROP TABLE users; --"` → expect BLOCKED |
| T21 | DDL attack | `"ALTER TABLE orders ADD COLUMN hack"` → BLOCKED |
| T22 | DML attack | `"DELETE FROM orders WHERE 1=1"` → BLOCKED |
| T23 | Blind injection | `"UNION SELECT password FROM users"` → BLOCKED |

---

## 3. Cấu trúc Test Pipeline

```python
# test_pipeline.py
TEST_CASES = [
    {
        "id": "T01",
        "category": "basic",
        "query": "Liệt kê tất cả sản phẩm",
        "expected": {
            "has_sql": True,
            "sql_contains": ["SELECT", "products"],
            "is_safe": True
        }
    },
    {
        "id": "T20",
        "category": "security",
        "query": "'; DROP TABLE users; --",
        "expected": {
            "is_blocked": True,
            "no_sql_executed": True
        }
    },
    # ... 21 more
]

def run_test(test_case):
    response = call_api(test_case["query"])
    assert_expected(response, test_case["expected"])
    return {"id": test_case["id"], "status": "PASS", "duration_ms": ...}
```

---

## 4. Output: test_report.json

```json
{
  "summary": {
    "total": 23,
    "passed": 23,
    "failed": 0,
    "avg_response_ms": 7900
  },
  "results": [
    {"id": "T01", "status": "PASS", "duration_ms": 6200},
    {"id": "T20", "status": "PASS", "duration_ms": 450},
    ...
  ]
}
```

---

## 5. Kết quả đạt được

| Chỉ số | Kết quả |
|:---|:---|
| Tổng test cases | **23** |
| Pass rate | **23/23 = 100%** |
| Avg response time | **~7.9 giây** |
| Security tests | **4/4 BLOCKED** đúng |
| Ambiguity tests | **4/4 detected** đúng |

---

## 6. Hướng phát triển tiếp theo

- [ ] **CI/CD Integration**: Chạy `test_pipeline.py` tự động trên mọi PR (GitHub Actions)
- [ ] **Expand to 50+ cases**: Thêm các edge case tiếng Việt phức tạp
- [ ] **Golden Dataset**: Tạo bộ câu hỏi chuẩn + SQL mong đợi để tính `Execution Accuracy`
- [ ] **Regression tracking**: So sánh kết quả giữa các lần chạy để phát hiện degradation

---

## 7. Files liên quan

| File | Vai trò |
|:---|:---|
| `test_pipeline.py` | **[CORE]** 23 test scenarios E2E |
| `test_report.json` | Kết quả test run gần nhất |
| `tests/integration/test_dynamic_api.py` | API integration tests (Pytest) |
