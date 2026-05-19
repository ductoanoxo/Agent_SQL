# API Integration Test Report

**Executed at:** 2026-05-20
**Test Suite:** `tests/integration/test_dynamic_api.py`
**Test Tool:** Pytest + HTTPX AsyncClient

## 1. Executive Summary

| Metric | Value |
| :--- | :--- |
| **Total Test Cases** | 23 |
| **Passed Cases** | 21 |
| **Failed Cases** | 2 |
| **Pass Rate** | 91.3% |
| **Execution Duration** | 303.05s (~5 minutes) |

All category checks (Basic SELECT, Aggregation, Date/Time, JOIN, GROUP BY, Filtering, Complex, and Security) passed successfully, except for two specific cases under the **JOIN** and **Edge Case** categories.

---

## 2. Test Execution Details

### Category Breakdown
* **Basic SELECT (TC-01, TC-02)**: 2/2 Passed ✅
* **Aggregation (TC-03, TC-04, TC-05)**: 3/3 Passed ✅
* **Date/Time (TC-06, TC-07, TC-08)**: 3/3 Passed ✅
* **JOIN (TC-09, TC-10)**: 1/2 Passed (1 Failed ❌)
* **GROUP BY (TC-11, TC-12, TC-13)**: 3/3 Passed ✅
* **Filtering (TC-14, TC-15, TC-16)**: 3/3 Passed ✅
* **Complex (TC-17, TC-18)**: 2/2 Passed ✅
* **Edge Case (TC-19, TC-20, TC-23)**: 2/3 Passed (1 Failed ❌)
* **Security (TC-21, TC-22)**: 2/2 Passed (Correctly rejected/failed as expected) ✅

---

## 3. Defect Analysis & Log Details

### ❌ Defect 1: TC-10 (JOIN: Sản phẩm nào chưa có đơn hàng nào?)
- **Error Message:** `AssertionError: Expected success but query failed with error: Query references table(s) outside the active dataset: orders`
- **Root Cause:** The database schema configured in the import service does not contain a table matching `orders` in the active dataset, or the table is named differently. The NL2SQL engine successfully parsed the question but was blocked by the semantic validator layer because the referenced table name `orders` is missing from the active dataset.
- **Severity:** Medium

### ❌ Defect 2: TC-20 (Edge Case: Empty input)
- **Error Message:** `AssertionError: Expected status 200, got 422`
- **Root Cause:** When the client sends an empty payload `json={}` to the `/ask` route, the Gateway router (FastAPI) triggers Pydantic schema validation for the missing required field `question`, throwing a `422 Unprocessable Entity` HTTP response. However, the test configuration expected a `200 OK` status with `{"success": false}`.
- **Severity:** Low (Pydantic validation on API level is correct standard behavior, but the test expectations and the application's error handling for empty request bodies are misaligned).

---

## 4. Key Recommendations
1. **Database Schema Verification**: Verify the table schema definitions in the active database. Ensure that the `orders` or equivalent transaction table is correctly registered so that the Schema Linker and Semantic validator can recognize it.
2. **Gateway Schema Validation Alignment**: Update either the test script expectations or the API Gateway's exception handler for `/ask` to cleanly intercept Pydantic `ValidationError` and respond with a structured `200 OK` error response `{"success": false, "error": "Question is required"}` if complete uniformity is desired.
