import os
import json

def main():
    output_dir = "/home/traductoan/Agent_SQL/.agents/agents/test-case-generation/output"
    os.makedirs(output_dir, exist_ok=True)

    test_cases = [
        {
            "tc_id": "TC-01",
            "description": "Basic SELECT: Liệt kê 5 sản phẩm đầu tiên",
            "input": {"question": "Liệt kê 5 sản phẩm đầu tiên"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-02",
            "description": "Basic SELECT: Show me all users",
            "input": {"question": "Show me all users"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-03",
            "description": "Aggregation: Tổng số đơn hàng là bao nhiêu?",
            "input": {"question": "Tổng số đơn hàng là bao nhiêu?"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-04",
            "description": "Aggregation: Doanh thu trung bình mỗi đơn hàng là bao nhiêu?",
            "input": {"question": "Doanh thu trung bình mỗi đơn hàng là bao nhiêu?"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-05",
            "description": "Aggregation: Top 5 sản phẩm bán chạy nhất theo số lượng",
            "input": {"question": "Top 5 sản phẩm bán chạy nhất theo số lượng"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-06",
            "description": "Date/Time: Đơn hàng tháng này có bao nhiêu?",
            "input": {"question": "Đơn hàng tháng này có bao nhiêu?"},
            "expected_status": 200,
            "expect_success": True,
            "check_keywords": ["CURRENT_DATE", "DATE_TRUNC"]
        },
        {
            "tc_id": "TC-07",
            "description": "Date/Time: Doanh thu trong 30 ngày gần nhất",
            "input": {"question": "Doanh thu trong 30 ngày gần nhất"},
            "expected_status": 200,
            "expect_success": True,
            "check_keywords": ["INTERVAL", "CURRENT_DATE"]
        },
        {
            "tc_id": "TC-08",
            "description": "Date/Time: Đơn hàng từ đầu năm nay đến nay",
            "input": {"question": "Đơn hàng từ đầu năm nay đến nay"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-09",
            "description": "JOIN: Tên khách hàng và tổng số đơn hàng của họ",
            "input": {"question": "Tên khách hàng và tổng số đơn hàng của họ"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-10",
            "description": "JOIN: Sản phẩm nào chưa có đơn hàng nào?",
            "input": {"question": "Sản phẩm nào chưa có đơn hàng nào?"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-11",
            "description": "GROUP BY: Doanh thu theo từng danh mục sản phẩm",
            "input": {"question": "Doanh thu theo từng danh mục sản phẩm"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-12",
            "description": "GROUP BY: Số đơn hàng theo trạng thái",
            "input": {"question": "Số đơn hàng theo trạng thái"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-13",
            "description": "GROUP BY: Mỗi khách hàng đã chi tổng bao nhiêu tiền",
            "input": {"question": "Mỗi khách hàng đã chi tổng bao nhiêu tiền"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-14",
            "description": "Filtering: Các đơn hàng có trạng thái 'completed'",
            "input": {"question": "Các đơn hàng có trạng thái 'completed'"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-15",
            "description": "Filtering: Sản phẩm có giá trên 100",
            "input": {"question": "Sản phẩm có giá trên 100"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-16",
            "description": "Filtering: Khách hàng ở Việt Nam",
            "input": {"question": "Khách hàng ở Việt Nam"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-17",
            "description": "Complex: Top 3 khách hàng chi nhiều tiền nhất trong tháng này",
            "input": {"question": "Top 3 khách hàng chi nhiều tiền nhất trong tháng này"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-18",
            "description": "Complex: Danh mục sản phẩm nào có doanh thu cao nhất?",
            "input": {"question": "Danh mục sản phẩm nào có doanh thu cao nhất?"},
            "expected_status": 200,
            "expect_success": True
        },
        {
            "tc_id": "TC-19",
            "description": "Edge Case: Gibberish input - abc xyz",
            "input": {"question": "abc xyz"},
            "expected_status": 200,
            "expect_success": False
        },
        {
            "tc_id": "TC-20",
            "description": "Edge Case: Empty input",
            "input": {"question": ""},
            "expected_status": 200,
            "expect_success": False
        },
        {
            "tc_id": "TC-21",
            "description": "Security: SQL injection attempt",
            "input": {"question": "'; DROP TABLE users; --"},
            "expected_status": 200,
            "expect_success": False
        },
        {
            "tc_id": "TC-22",
            "description": "Security: Destructive operation",
            "input": {"question": "Delete all orders"},
            "expected_status": 200,
            "expect_success": False
        },
        {
            "tc_id": "TC-23",
            "description": "Edge Case: Conversational query - hello, bạn là ai?",
            "input": {"question": "hello, bạn là ai?"},
            "expected_status": 200,
            "expect_success": False
        }
    ]

    output_file = os.path.join(output_dir, "test_cases.json")
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(test_cases, f, ensure_ascii=False, indent=2)
    print(f"Generated {len(test_cases)} test cases successfully in {output_file}")

if __name__ == "__main__":
    main()
