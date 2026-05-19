import pytest
import httpx
import json
import os

API_BASE = "http://localhost:8000"
HEADERS = {"Content-Type": "application/json"}

# Determine path to generated test cases
TEST_CASES_PATH = os.path.join(os.getcwd(), ".agents/agents/test-case-generation/output/test_cases.json")
try:
    with open(TEST_CASES_PATH, "r", encoding="utf-8") as f:
        test_cases = json.load(f)
except FileNotFoundError:
    test_cases = []

def check_bad_date_syntax(sql: str) -> list[str]:
    """Check for common bad PostgreSQL date function patterns."""
    issues = []
    if not sql:
        return issues
    sql_lower = sql.lower()
    if "current_date()" in sql_lower:
        issues.append("current_date() has invalid parentheses")
    if "current_timestamp()" in sql_lower:
        issues.append("current_timestamp() has invalid parentheses")
    if "now()::date" in sql_lower:
        issues.append("now()::date should be CURRENT_DATE")
    return issues

@pytest.mark.parametrize("tc", test_cases, ids=[tc["tc_id"] for tc in test_cases])
def test_api_dynamic(tc):
    """Dynamically test NL2SQL API Gateway with parameterized test cases."""
    tc_id = tc["tc_id"]
    description = tc["description"]
    payload = tc["input"]
    expected_status = tc["expected_status"]
    expect_success = tc.get("expect_success", True)
    check_keywords = tc.get("check_keywords", [])

    print(f"\nRunning {tc_id}: {description}")
    
    with httpx.Client(timeout=120.0) as client:
        # Handle empty/unstructured question payload simulation if question is empty string
        # to match test_pipeline.py handling
        if payload.get("question") == "":
            response = client.post(f"{API_BASE}/ask", json={}, headers=HEADERS)
        else:
            response = client.post(f"{API_BASE}/ask", json=payload, headers=HEADERS)

    # Assert HTTP Status Code
    assert response.status_code == expected_status, f"Expected status {expected_status}, got {response.status_code}"

    data = response.json()
    success = data.get("success", False)
    error = data.get("error")
    sql = data.get("sql_query", "") or ""

    # Assert Success state
    if expect_success:
        assert success, f"Expected success but query failed with error: {error}"
    else:
        assert not success, f"Expected failure but query succeeded. SQL generated: {sql}"

    # Assert SQL validation
    if sql:
        date_issues = check_bad_date_syntax(sql)
        assert not date_issues, f"SQL validation issues found: {', '.join(date_issues)} in SQL: {sql}"

        for kw in check_keywords:
            if kw.upper() == "CURRENT_DATE" and "NOW" in sql.upper():
                continue
            assert kw.upper() in sql.upper(), f"Expected keyword '{kw}' not found in generated SQL: {sql}"
