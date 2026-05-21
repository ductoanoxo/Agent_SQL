# CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI

## 1.1. Tính cấp thiết của đề tài

Trong bối cảnh chuyển đổi số, dữ liệu trở thành nền tảng để ra quyết định nhanh và chính xác. Tuy nhiên, phần lớn người dùng nghiệp vụ không có kỹ năng viết SQL, dẫn đến việc phụ thuộc vào đội ngũ kỹ thuật để trích xuất báo cáo. Độ trễ trong quá trình trao đổi yêu cầu – viết truy vấn – trả kết quả làm giảm tốc độ ra quyết định và cản trở hiệu quả vận hành.

Mặc dù các mô hình ngôn ngữ lớn (LLM) mở ra khả năng chuyển đổi ngôn ngữ tự nhiên thành SQL (NL2SQL), việc đưa LLM vào môi trường dữ liệu doanh nghiệp tiềm ẩn rủi ro nghiêm trọng: ảo giác AI sinh câu lệnh sai, lạm dụng quyền truy cập, hoặc vô tình tạo truy vấn nguy hiểm làm ảnh hưởng hệ thống. Vì vậy, cần một giải pháp vừa thông minh trong xử lý ngôn ngữ tự nhiên, vừa đảm bảo an toàn tuyệt đối cho cơ sở dữ liệu gốc.

Đề tài Agent SQL ra đời nhằm giải quyết khoảng trống này: xây dựng một hệ thống đa tác vụ, triển khai theo kiến trúc microservices, cho phép người dùng truy vấn dữ liệu bằng tiếng Việt/Anh, đồng thời áp dụng các lớp bảo vệ nghiêm ngặt như Read-only Proxy, chặn DDL/DML, giới hạn tài nguyên và kiểm thử tự động toàn diện.

## 1.2. Tổng quan tình hình nghiên cứu

Các hướng nghiên cứu NL2SQL hiện đại tập trung vào việc tăng độ chính xác và tính an toàn khi sinh truy vấn. Xu hướng phổ biến là kết hợp LLM với cơ chế kiểm soát ngữ cảnh (schema linking), ràng buộc cấu trúc đầu ra, và mô hình đa tác tử để chia nhỏ nhiệm vụ. Các hệ thống tiên tiến thường tách riêng vai trò phân tích ý định, sinh truy vấn và kiểm định, giúp giảm ảo giác và tăng độ tin cậy.

Bên cạnh đó, các nền tảng self-service analytics hiện nay đang chuyển dịch từ giao diện báo cáo tĩnh sang tương tác thời gian thực, tích hợp biểu đồ, lịch sử truy vấn và dashboard động. Trong khía cạnh bảo mật, các chuẩn mới nhấn mạnh nguyên tắc quyền tối thiểu, lọc truy vấn chỉ đọc, và kiểm soát tài nguyên để tránh sự cố từ truy vấn nặng.

Agent SQL kế thừa và mở rộng các xu hướng này bằng việc triển khai pipeline đa tác tử (Architect – Generator – Validator), kết hợp cơ chế validate SQL ở tầng thực thi, đồng thời tích hợp luồng bất đồng bộ qua Kafka để đảm bảo khả năng mở rộng và độ ổn định khi xử lý tác vụ AI.

## 1.3. Mục tiêu nghiên cứu

**Mục tiêu tổng quát:**
Xây dựng hệ thống Agent SQL cho phép chuyển đổi câu hỏi ngôn ngữ tự nhiên thành truy vấn an toàn, thực thi trên cơ sở dữ liệu và hiển thị kết quả trực quan, đồng thời đảm bảo an toàn và khả năng mở rộng ở môi trường thực tế.

**Mục tiêu cụ thể:**
- Thiết kế kiến trúc microservices gồm API Gateway, NL2SQL Service, Query Service, Frontend và hệ thống nhắn tin Kafka.
- Xây dựng pipeline đa tác tử để phân tích ý định, sinh SQL và kiểm định an toàn trước khi thực thi.
- Áp dụng cơ chế Read-only Proxy, chặn DDL/DML, giới hạn thời gian và số dòng trả về.
- Hỗ trợ đa nguồn dữ liệu (PostgreSQL, MySQL, MongoDB, SQLite, Redis, DuckDB) và import dữ liệu từ file.
- Xây dựng giao diện trực quan hóa kết quả bằng bảng, biểu đồ và dashboard.
- Chuẩn hóa quy trình kiểm thử tự động (API, hiệu năng, UI) và quét bảo mật.

## 1.4. Nhiệm vụ nghiên cứu

Để đạt các mục tiêu trên, đề tài tập trung vào các nhiệm vụ chính:

1. Phân tích yêu cầu người dùng và xây dựng mô hình nghiệp vụ phù hợp cho hai nhóm chính: end-user và admin.
2. Thiết kế kiến trúc hệ thống và luồng dữ liệu giữa các dịch vụ.
3. Xây dựng pipeline đa tác tử NL2SQL và cơ chế kiểm định truy vấn.
4. Phát triển dịch vụ thực thi truy vấn an toàn với kiểm soát tài nguyên.
5. Phát triển giao diện người dùng hỗ trợ truy vấn, giải thích SQL và trực quan hóa.
6. Xây dựng cơ chế kết nối đa nguồn và import dữ liệu.
7. Tích hợp hệ thống kiểm thử và bảo mật tự động cho toàn bộ hệ thống.

## 1.5. Phạm vi và đối tượng nghiên cứu

**Phạm vi nghiên cứu** tập trung vào bài toán truy vấn dữ liệu bằng ngôn ngữ tự nhiên trong môi trường doanh nghiệp. Hệ thống được thiết kế để chạy trên Supabase/PostgreSQL làm nguồn dữ liệu chính, đồng thời hỗ trợ kết nối các hệ CSDL khác và import file.

**Đối tượng nghiên cứu** gồm:
- Người dùng nghiệp vụ cần truy vấn dữ liệu nhanh mà không viết SQL.
- Nhà phân tích dữ liệu cần kiểm chứng truy vấn và trực quan hóa kết quả.
- Quản trị viên hệ thống cần kiểm soát an toàn và giới hạn tài nguyên.

**Ngoài phạm vi:**
- Không hỗ trợ truy vấn ghi, xóa hoặc thay đổi cấu trúc dữ liệu.
- Chưa triển khai đầy đủ RBAC và RLS chi tiết cho từng vai trò ở cấp production.

## 1.6. Phương pháp nghiên cứu

Đề tài sử dụng phương pháp phân tích – thiết kế hệ thống kết hợp thực nghiệm triển khai:
- Mô hình hóa hệ thống theo kiến trúc microservices để đảm bảo tính mở rộng.
- Áp dụng pipeline đa tác tử để chia nhỏ nhiệm vụ, giảm ảo giác và tăng độ tin cậy.
- Thực nghiệm tích hợp LLM đa nhà cung cấp để kiểm chứng độ chính xác NL2SQL.
- Thực nghiệm bảo mật với cơ chế validate SQL, giới hạn tài nguyên và sandbox read-only.
- Kiểm thử định lượng bằng API test, UI test và performance test để đánh giá độ ổn định.

## 1.7. Ý nghĩa khoa học và thực tiễn

**Ý nghĩa khoa học:**
Đề tài minh chứng hiệu quả của mô hình đa tác tử trong bài toán NL2SQL, đặc biệt khi kết hợp với lớp kiểm soát an toàn ở tầng thực thi. Kết quả này góp phần định hướng nghiên cứu về thiết kế hệ thống AI đáng tin cậy trong môi trường dữ liệu doanh nghiệp.

**Ý nghĩa thực tiễn:**
Hệ thống Agent SQL giúp giảm thời gian từ câu hỏi đến dữ liệu, giảm phụ thuộc vào đội ngũ kỹ thuật, đồng thời bảo vệ an toàn cho cơ sở dữ liệu gốc. Giải pháp phù hợp để triển khai trong doanh nghiệp cần self-service analytics với yêu cầu bảo mật cao và khả năng mở rộng linh hoạt.