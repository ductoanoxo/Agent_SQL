import os
import re

def main():
    log_file = "/home/traductoan/Agent_SQL/.agents/agents/api-integration/output/pytest_results.txt"
    report_file = "/home/traductoan/Agent_SQL/.agents/agents/api-integration/output/api_test_results.md"

    if not os.path.exists(log_file):
        print(f"Log file not found: {log_file}")
        return

    with open(log_file, "r", encoding="utf-8") as f:
        content = f.read()

    passed = 0
    failed = 0
    errors = 0

    # Match in the whole content for numbers
    passed_match = re.search(r'(\d+)\s+passed\b', content)
    if passed_match:
        passed = int(passed_match.group(1))

    failed_match = re.search(r'(\d+)\s+failed\b', content)
    if failed_match:
        failed = int(failed_match.group(1))

    error_match = re.search(r'(\d+)\s+error\b', content)
    if error_match:
        errors = int(error_match.group(1))

    # Fallback to counting PASSED / FAILED lines if summary was not found
    if passed == 0 and failed == 0 and errors == 0:
        passed = content.count("PASSED")
        failed = content.count("FAILED")

    total = passed + failed + errors

    failures_details = []
    
    # Extract detailed failures
    failures_block = re.split(r'=== FAILURES ===', content)
    if len(failures_block) > 1:
        fail_sections = re.split(r'___ test_api_dynamic', failures_block[1])
        for fs in fail_sections[1:]:
            tc_id_match = re.match(r'\[(.*?)\] ___', fs)
            if tc_id_match:
                tc_id = tc_id_match.group(1)
                err_lines = [line.strip() for line in fs.split('\n') if line.strip().startswith('E ')]
                err_msg = " ".join(err_lines) if err_lines else "Assertion failed or error occurred."
                failures_details.append((tc_id, err_msg))

    # Compile the Markdown report
    md = []
    md.append("# API Integration Test Results Summary")
    md.append("")
    md.append("## 1. General Summary")
    md.append("| Tổng số test case | TC thực hiện | TCs pass | TCs failed / errors |")
    md.append("|-------------------|--------------|----------|-------------------|")
    md.append(f"| {total}         | {total}      | {passed} | {failed + errors} |")
    md.append("")
    md.append("## 2. Defect Details")
    if failures_details:
        md.append("| No | TC ID | Description / Error Message | Severity | Status |")
        md.append("|----|-------|-----------------------------|----------|--------|")
        for i, (tc_id, err) in enumerate(failures_details, 1):
            clean_err = err.replace('E ', '').replace('|', '\\|')
            md.append(f"| {i}  | {tc_id} | {clean_err} | High | Failed |")
    else:
        md.append("No defects detected. All test cases passed successfully.")
    md.append("")
    md.append("## 3. Raw Log Snippet")
    md.append("```text")
    lines = content.split('\n')
    snippet = "\n".join(lines[-25:])
    md.append(snippet)
    md.append("```")

    with open(report_file, "w", encoding="utf-8") as f:
        f.write("\n".join(md))

    print(f"Parsed {total} tests (Passed: {passed}, Failed: {failed}, Errors: {errors}). Report generated at {report_file}")

if __name__ == "__main__":
    main()
