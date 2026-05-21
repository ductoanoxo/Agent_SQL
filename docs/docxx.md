# TRƯỜNG ĐẠI HỌC SÀI GÒN
## KHOA CÔNG NGHỆ THÔNG TIN

# SEMINAR CHUYÊN ĐỀ

# DATA BRIDGE
## HỆ THỐNG TRUY VẤN DỮ LIỆU THÔNG MINH BẰNG NGÔN NGỮ TỰ NHIÊN

**GV hướng dẫn:** TS. Đỗ Như Tài  
**Lớp:** DCT122C3 - Mã học phần: 841482  
**Sinh viên:**
- Lê Hồng Phát - 3122411145
- Trương Phú Kiệt - 3122411109
- Trà Đức Toàn - 3122411217
- Lê Ngọc Hiệp - 3122411053

**Thành phố Hồ Chí Minh, tháng 5 năm 2026**

---

# LỜI CAM ĐOAN

Chúng em xin cam đoan báo cáo về đề tài này là công trình nghiên cứu và phát triển của cả nhóm dưới sự hướng dẫn và góp ý của TS. Đỗ Như Tài.

Tất cả đều được thực hiện dựa trên quá trình học tập, nghiên cứu và thực nghiệm thực tế. Các số liệu, kết quả nêu trong báo cáo là trung thực và chưa từng được công bố trong bất kỳ công trình của tác giả nào khác. Các tài liệu tham khảo đều được trích dẫn nguồn gốc rõ ràng theo quy định.

Chúng em xin hoàn toàn chịu trách nhiệm trước Nhà trường và pháp luật về tính xác thực của lời cam đoan này.

Xin chân thành cảm ơn.

Sinh viên thực hiện  
Trương Phú Kiệt

---

# LỜI CẢM ƠN

Để hoàn thành dự án này, bên cạnh sự nỗ lực của cả nhóm, em và các thành viên trong nhóm đã nhận được rất nhiều sự quan tâm, giúp đỡ từ giảng viên và bạn bè.

Lời đầu tiên, chúng em xin gửi lời cảm ơn chân thành sâu sắc nhất đến Trường đại học Sài Gòn - Khoa Công nghệ thông tin là nơi đã truyền cảm hứng và những nền tảng kiến thức vững vàng, là hành trang quan trọng nhất để chúng em tiếp tục trên con đường phát triển.

Đặc biệt, chúng em xin bày tỏ lòng biết ơn chân thành nhất đến thầy Đỗ Như Tài, người đã tận tâm hướng dẫn và truyền đạt những kiến thức bổ ích đến với sinh viên chúng em.

Cuối cùng, chúng em xin cảm ơn gia đình và bạn bè đã luôn động viên, tạo điều kiện tốt nhất về tinh thần để chúng em tập trung hoàn thành báo cáo.

Trong quá trình nghiên cứu và phát triển, chúng em đã cố gắng hoàn thành đầy đủ yêu cầu của đề tài nhưng chắc chắn vẫn có những thiếu sót không thể tránh khỏi. Chúng em mong nhận được những đóng góp, nhận xét quý giá từ Thầy và các bạn để công trình nghiên cứu này phát triển hơn.

Xin chân thành cảm ơn.

Sinh viên thực hiện  
Trương Phú Kiệt

---

# MỤC LỤC

- Lời cam đoan
- Lời cảm ơn
- Chữ viết tắt
- Danh mục hình ảnh
- Bảng phân công
- Tóm tắt đề tài báo cáo
- Chương 1. Giới thiệu đề tài
  - 1.1. Tính cấp thiết của đề tài
  - 1.2. Tổng quan tình hình nghiên cứu
  - 1.3. Mục tiêu nghiên cứu
  - 1.4. Nhiệm vụ nghiên cứu
  - 1.5. Phạm vi và đối tượng nghiên cứu
  - 1.6. Phương pháp nghiên cứu
  - 1.7. Ý nghĩa khoa học và thực tiễn
- Chương 2. Cơ sở lý thuyết
  - 2.1. Mô hình ngôn ngữ lớn (LLM) và các tương tác
  - 2.2. Bài toán NL2SQL và Multi-Agent
  - 2.3. Kiến trúc Microservices và Backend
  - 2.4. Hệ quản trị cơ sở dữ liệu và Cơ chế bảo mật Supabase
  - 2.5. Công nghệ phát triển Giao diện người dùng (Frontend)
  - 2.6. Công nghệ ảo hóa và Quản trị hạ tầng (DevOps)
- Chương 3. Phương pháp đề xuất
  - 3.1. Tổng quan giải pháp (Solution Overview)
  - 3.2. Kiến trúc hệ thống (System Architecture)
  - 3.3. Hệ thống Đa tác tử (Multi-Agent System - AI Brain)
  - 3.4. Quy trình vận hành và Luồng dữ liệu (Operational Workflow)
  - 3.5. Cơ chế Bảo mật và An toàn (Security and Safety Framework)
  - 3.6. Quy trình Kiểm soát Chất lượng (Quality Assurance Methodology)
  - 3.7. Công nghệ sử dụng (Technology Stack)
- Chương 4. Triển khai và Kết quả đạt được
  - 4.1. Môi trường triển khai
  - 4.2. Chi tiết triển khai các thành phần chính
  - 4.3. Kết quả đạt được và Đánh giá
  - 4.4. Đánh giá chung
- Chương 5. Kết luận và Hướng phát triển
  - 5.1. Kết luận
  - 5.2. Những hạn chế còn tồn tại (Limitations)
  - 5.3. Hướng phát triển trong tương lai (Future Work)
- Tài liệu tham khảo

---

# CHỮ VIẾT TẮT

| STT | Ký hiệu | Ý nghĩa (Tiếng Anh) | Ý nghĩa (Tiếng Việt) |
|---:|---|---|---|
| 1 | AI | Artificial Intelligence | Trí tuệ nhân tạo |
| 2 | API | Application Programming Interface | Giao diện lập trình ứng dụng |
| 3 | AES | Advanced Encryption Standard | Tiêu chuẩn mã hóa nâng cao |
| 4 | CTE | Common Table Expression | Biểu thức bảng chung trong SQL |
| 5 | DB | Database | Cơ sở dữ liệu |
| 6 | DDL | Data Definition Language | Ngôn ngữ định nghĩa dữ liệu |
| 7 | DML | Data Manipulation Language | Ngôn ngữ thao tác dữ liệu |
| 8 | E2E | End-to-End Testing | Kiểm thử đầu cuối |
| 9 | HTTP | Hypertext Transfer Protocol | Giao thức truyền tải siêu văn bản |
| 10 | JSON | JavaScript Object Notation | Định dạng trao đổi dữ liệu nhẹ |
| 11 | JWT | JSON Web Token | Thẻ bài xác thực theo chuẩn JSON |
| 12 | LLM | Large Language Model | Mô hình ngôn ngữ lớn |
| 13 | NL2SQL | Natural Language to SQL | Chuyển đổi ngôn ngữ tự nhiên sang SQL |
| 14 | RAG | Retrieval-Augmented Generation | Sinh văn bản tăng cường bằng truy xuất ngữ cảnh |
| 15 | Regex | Regular Expression | Biểu thức chính quy |
| 16 | REST | Representational State Transfer | Kiểu kiến trúc truyền đổi trạng thái đại diện |
| 17 | RLS | Row Level Security | Bảo mật cấp độ hàng trong PostgreSQL |
| 18 | SaaS | Software as a Service | Phần mềm dưới dạng dịch vụ đám mây |
| 19 | SDK | Software Development Kit | Bộ công cụ phát triển phần mềm |
| 20 | SQL | Structured Query Language | Ngôn ngữ truy vấn có cấu trúc |
| 21 | UI | User Interface | Giao diện người dùng |
| 22 | UX | User Experience | Trải nghiệm người dùng |

---

# DANH MỤC HÌNH ẢNH

- Hình 2.1. RAG và các kiến trúc Tìm kiếm tăng cường ngữ cảnh
- Hình 2.2. Tổng quan bài toán NL2SQL và Multi-Agent
- Hình 3.1. Kiến trúc hệ thống Agent SQL (5 tầng Microservices)
- Hình 3.2. Quy trình vận hành và Luồng dữ liệu (Dual-Interface Workflow)
- Hình 3.3. Giao diện đăng nhập hệ thống tích hợp phương thức xác thực đa dạng (Email và Google OAuth) thông qua Supabase Auth
- Hình 4.1. Hạ tầng hệ thống - Docker Compose với 6 dịch vụ cốt lõi
- Hình 4.2. Giao diện người dùng (Frontend) tương tác với dịch vụ Connection Store
- Hình 4.3. Giao diện chính của ứng dụng Data Bridge hỗ trợ truy vấn dữ liệu bằng ngôn ngữ tự nhiên
- Hình 4.4. Hệ thống hỗ trợ hiển thị trực quan cấu trúc dữ liệu (Metadata visualization)
- Hình 4.5. Xem danh sách bảng và sơ đồ liên kết (Schema Diagram)
- Hình 4.6. Quản lý tài khoản và định danh người dùng
- Hình 4.7. Kafka UI - Giao diện giám sát Apache Kafka theo thời gian thực

---

# BẢNG PHÂN CÔNG

| Tên các thành viên thực hiện | Nội dung công việc | Tiến độ công việc |
|---|---|---|
| Lê Hồng Phát | Developer Front-end; Tổng hợp báo cáo các chương | 100% |
| Trương Phú Kiệt | Tổng hợp hình ảnh; Developer Back-end | 100% |
| Trà Đức Toàn | Lên plan project; Developer Dev-ops; Vẽ hình cần thiết | 100% |
| Lê Ngọc Hiệp | Tổng hợp hình ảnh; Developer; Thiết kế slide | 100% |

---

# TÓM TẮT ĐỀ TÀI BÁO CÁO

Hệ thống Agent SQL đã được xây dựng thành công dưới dạng một nền tảng đa tác vụ (Multi-Agent NL2SQL), cho phép chuyển đổi ngôn ngữ tự nhiên thành các truy vấn SQL chính xác và thực thi trực tiếp trên cơ sở dữ liệu Supabase. Về mặt kiến trúc, dự án đã hoàn thiện triển khai mô hình microservices với bốn dịch vụ hoạt động độc lập nhưng phối hợp chặt chẽ thông qua mạng nội bộ Docker. Cụ thể, API Gateway đóng vai trò điều phối trung tâm, NL2SQL Service đảm nhận xử lý ngôn ngữ tự nhiên thông qua các mô hình AI tiên tiến (GPT-4o Mini và Google Gemini), Query Service phụ trách kết nối cơ sở dữ liệu và Frontend cung cấp giao diện tương tác trực quan cho người dùng. Toàn bộ kiến trúc này được quản lý và khởi chạy đồng bộ thông qua Docker Compose, tích hợp tính năng cập nhật mã nguồn theo thời gian thực (Hot Reload) để tối ưu hóa quá trình phát triển.

Thành tựu cốt lõi của hệ thống là luồng xử lý đa tác vụ (Multi-Agent Pipeline) đã được thiết lập vận hành trơn tru với ba tác nhân (Agent) chuyên biệt. Tác nhân Architect đã thực hiện tốt vai trò phân tích ý định người dùng và lập kế hoạch truy vấn dựa trên lược đồ cơ sở dữ liệu (Schema), trong khi tác nhân Generator chịu trách nhiệm sinh mã lệnh PostgreSQL tối ưu kèm theo diễn giải bằng ngôn ngữ tự nhiên. Đặc biệt, hệ thống đã tích hợp thành công tác nhân Validator hoạt động như một chốt chặn cuối cùng, có khả năng tự động kiểm tra tính đúng đắn, sửa các lỗi cú pháp nhỏ và đảm bảo mã SQL tuân thủ nghiêm ngặt các quy định an toàn trước khi chuyển qua bước thực thi.

Đối với khía cạnh bảo mật, hệ thống đã hiện thực hóa một lớp phòng thủ đa tầng (Security Layer) vô cùng chặt chẽ. Cơ chế kiểm duyệt sử dụng biểu thức chính quy (Regex) nhằm phát hiện, làm sạch và từ chối các từ khóa nguy hiểm hoặc các đoạn mã mang tính chất tấn công tiêm nhiễm (SQL Injection). Hơn thế nữa, hệ thống quản lý dữ liệu đã thiết lập thành công cơ chế ép buộc mọi kết nối (session) ở chế độ chỉ đọc (read-only), tuyệt đối chặn các lệnh thay đổi cấu trúc bảng, đồng thời áp dụng giới hạn về thời gian thực thi (timeout tối đa 30 giây) và giới hạn số dòng dữ liệu trả về (mặc định 1000 dòng) để bảo vệ tài nguyên máy chủ.

Về mặt trải nghiệm người dùng, dự án đã hoàn thiện một giao diện tương tác Frontend cao cấp mang đậm phong cách Modern SaaS. Giao diện được xây dựng bằng framework Next.js, nổi bật với hệ thống nền video lặp động được tối ưu hiệu năng bằng JavaScript thuần (requestAnimationFrame) thay vì CSS tĩnh. Sự kết hợp giữa hiệu ứng kính mờ (Glassmorphism), hệ thống kiểu chữ đạt độ chính xác đến từng pixel, cùng với các vùng nhập liệu đa chức năng hỗ trợ đếm tín dụng (credits) và hiển thị công cụ AI đang sử dụng đã mang lại một không gian làm việc chuyên nghiệp, giúp người dùng tra cứu dữ liệu một cách dễ dàng và mượt mà nhất.

---

# CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI

## 1.1. Tính cấp thiết của đề tài

Trong môi trường kinh doanh hiện đại, việc khai thác thông tin từ các hệ cơ sở dữ liệu (như Supabase Postgres) để đưa ra quyết định nhanh chóng là nhu cầu thiết yếu của các doanh nghiệp. Tuy nhiên, để truy vấn được số liệu, người dùng cần có kỹ năng viết các câu lệnh SQL. Điều này tạo ra rào cản lớn đối với nhóm người dùng nghiệp vụ và các nhà quản lý, khiến họ phải phụ thuộc nhiều vào đội ngũ kỹ sư hoặc nhà phân tích dữ liệu, dẫn đến sự chậm trễ trong quá trình ra quyết định.

Sự ra đời của các Mô hình ngôn ngữ lớn (LLM) đã mang đến giải pháp chuyển đổi ngôn ngữ tự nhiên sang SQL (NL2SQL), giúp người dùng đặt câu hỏi và nhận kết quả một cách trực quan. Mặc dù vậy, việc áp dụng trực tiếp các LLM đơn lẻ vào hệ thống dữ liệu thực tế lại vấp phải những rủi ro lớn. Các mô hình này thường xuyên mắc phải tình trạng "ảo giác AI" (hallucination), sinh ra các truy vấn chứa các bảng hoặc cột không hề tồn tại trong schema dữ liệu. Hơn thế nữa, nếu không có cơ chế kiểm duyệt chặt chẽ, người dùng hoặc AI có thể vô tình hoặc cố ý tạo ra các câu lệnh thay đổi cấu trúc dữ liệu, gây mất an toàn thông tin và ảnh hưởng nghiêm trọng đến sự ổn định của hệ thống.

Từ bối cảnh đó, việc nghiên cứu và xây dựng một nền tảng truy vấn dữ liệu bằng ngôn ngữ tự nhiên đáp ứng được cả hai tiêu chí: thông minh trong xử lý ngôn ngữ và tuyệt đối an toàn trong thực thi, là một yêu cầu vô cùng cấp bách. Đề tài phát triển hệ thống Agent SQL với kiến trúc đa tác vụ (Multi-Agent Pipeline) được ra đời để giải quyết bài toán này. Hệ thống không chỉ tự động đối chiếu schema để ngăn chặn ảo giác AI, mà còn thiết lập một lớp bảo mật đa tầng nghiêm ngặt nhằm cưỡng chế chế độ chỉ đọc và giới hạn tài nguyên truy vấn. Việc hoàn thành đề tài này sẽ mang lại giá trị thực tiễn to lớn, giúp doanh nghiệp rút ngắn tối đa thời gian tra cứu, loại bỏ rủi ro bảo mật do lỗi viết SQL thủ công và trao quyền tự phục vụ dữ liệu cho các phòng ban không chuyên về kỹ thuật.

## 1.2. Tổng quan tình hình nghiên cứu

Hiện nay, bài toán chuyển đổi ngôn ngữ tự nhiên sang câu lệnh truy vấn dữ liệu (NL2SQL) đang trải qua một bước tiến mang tính bước ngoặt nhờ sự bùng nổ của các Mô hình ngôn ngữ lớn (LLM) như GPT-4o hay hệ sinh thái Google Gemini. Các mô hình này thể hiện khả năng vượt trội trong việc thấu hiểu ngữ nghĩa, giúp người dùng dễ dàng truy xuất thông tin mà không cần am hiểu về cú pháp SQL.

Tuy nhiên, việc áp dụng trực tiếp các LLM đơn lẻ (Single-Agent) vào hệ thống cơ sở dữ liệu thực tế đang vấp phải những thách thức và rủi ro nghiêm trọng:

- Tình trạng ảo giác AI (Hallucination): Đây là một trong những nhược điểm lớn nhất của các LLM hiện tại. Khi không được định hướng rõ ràng, các mô hình AI thường xuyên tự "tưởng tượng" ra các bảng hoặc cột không hề tồn tại trong schema thực tế, dẫn đến các truy vấn không thể thực thi.
- Lỗ hổng bảo mật và rủi ro hệ thống: Việc để một AI duy nhất vừa tạo mã vừa thực thi tạo ra một điểm mù lớn về bảo mật. Hệ thống có nguy cơ bị đánh lừa bởi các kỹ thuật tiêm nhiễm (SQL Injection) qua các mẫu ký tự đặc biệt (như ;, --, /*) hoặc vô tình tạo ra các lệnh làm thay đổi cấu trúc dữ liệu nguy hiểm như INSERT, UPDATE, DELETE, DROP.
- Khoảng cách ngữ nghĩa (Semantic Gap): Các thuật ngữ đặc thù của doanh nghiệp thường không được thể hiện rõ trên tên các bảng hay cột. Các hệ thống cũ thường không thể hiểu được các logic nghiệp vụ (business logic) này nếu không được cung cấp thêm ngữ cảnh.

Để giải quyết triệt để những vấn đề trên, xu hướng nghiên cứu trên thế giới đang chuyển dịch mạnh mẽ từ các mô hình đơn lẻ sang kiến trúc Đa tác vụ (Multi-Agent Pipeline). Trong kiến trúc này, nhiệm vụ được chia nhỏ cho các AI chuyên biệt hoạt động độc lập và tự kiểm tra chéo lẫn nhau. Điển hình là quy trình gồm ba bước: một tác nhân chuyên phân tích ý định và trích xuất schema (Architect Agent), một tác nhân chuyên viết mã SQL dựa trên kế hoạch đã lập (Generator Agent), và đặc biệt là một tác nhân kiểm định độc lập (Validator Agent) đóng vai trò chốt chặn để tự động phát hiện, sửa lỗi và loại bỏ mọi truy vấn độc hại trước khi thực thi.

Bên cạnh đó, các nghiên cứu gần đây cũng tập trung tích hợp thêm các công nghệ nhúng (Embeddings) như text-embedding-3-large để xây dựng lớp ngữ nghĩa qua cơ sở dữ liệu Vector (như pgvector), cho phép ứng dụng kỹ thuật RAG để đưa các khái niệm nghiệp vụ vào ngữ cảnh tạo SQL.

Dự án Agent SQL được định hình và phát triển dựa trên việc kế thừa những bước tiến công nghệ này. Hệ thống không chỉ ứng dụng kiến trúc Multi-Agent để tối ưu hóa sự chính xác trong bài toán NL2SQL mà còn kết hợp thiết kế Microservices cùng các lớp bảo mật đa tầng (Security Layer) để cưỡng chế chế độ truy vấn chỉ đọc (Read-only) ở tầng cơ sở dữ liệu.

## 1.3. Mục tiêu nghiên cứu

Mục tiêu cốt lõi của đề tài là nghiên cứu và xây dựng thành công Agent SQL - một hệ thống đa tác vụ (Multi-Agent NL2SQL) mạnh mẽ. Hệ thống này hướng tới việc tự động hóa quá trình chuyển đổi các yêu cầu bằng ngôn ngữ tự nhiên thành những câu lệnh truy vấn SQL chính xác, sau đó thực thi chúng một cách an toàn trực tiếp trên hệ quản trị cơ sở dữ liệu Supabase PostgreSQL.

**Mục tiêu cụ thể:** Để đạt được sự toàn diện cho dự án, đề tài phân rã mục tiêu tổng quát thành các mục tiêu cụ thể trên ba phương diện chính:

- Về mặt kiến trúc và xử lý AI: Xây dựng một hệ thống phần mềm dựa trên kiến trúc Microservices hiện đại (bao gồm API Gateway, NL2SQL Service, Query Service và Frontend) nhằm tối ưu hóa hiệu suất và khả năng mở rộng. Trọng tâm là phải thiết lập được luồng xử lý đa tác nhân (Multi-Agent Pipeline) với sự phối hợp của ba tác nhân: Architect Agent, Generator Agent và Validator Agent để khắc phục tình trạng ảo giác AI và đảm bảo tính chính xác của câu lệnh.
- Về mặt bảo mật và an toàn dữ liệu: Thiết lập một lớp bảo mật đa tầng (Security Layer) vững chắc. Hệ thống phải cưỡng chế quá trình truy vấn hoàn toàn ở chế độ chỉ đọc (Read-only), chỉ cho phép thực thi các lệnh SELECT hoặc WITH CTE, đồng thời từ chối mọi câu lệnh làm thay đổi cấu trúc dữ liệu (như INSERT, UPDATE, DROP). Bên cạnh đó, phải bảo vệ cơ sở dữ liệu khỏi các cuộc tấn công SQL Injection thông qua việc lọc các mẫu ký tự nguy hiểm và kiểm soát chặt chẽ tài nguyên truy vấn (giới hạn thời gian timeout và số lượng dòng trả về).
- Về mặt trải nghiệm người dùng (UI/UX): Đơn giản hóa quá trình phân tích số liệu thông qua một giao diện trực quan mang phong cách Modern SaaS. Mục tiêu là giúp các nhóm người dùng nghiệp vụ (business users) không cần kỹ năng viết SQL vẫn có thể chủ động tra cứu dữ liệu, xem trước các giải thích từ AI và nhận kết quả dưới dạng bảng hoặc biểu đồ.

**Mục tiêu chiến lược dài hạn:** Không chỉ dừng lại ở một công cụ tra cứu tự động, đề tài đặt mục tiêu chiến lược nâng cấp Agent SQL trở thành một Nền tảng Phân tích Dữ liệu Thông minh (Agentic Data Intelligence Platform), cho phép người dùng đào sâu vấn đề thông qua hội thoại đa bước (Multi-turn Conversation) và tích hợp các lớp ngữ nghĩa (Semantic Layer) để AI thấu hiểu sâu sắc các thuật ngữ kinh doanh đặc thù của doanh nghiệp.

## 1.4. Nhiệm vụ nghiên cứu

Để hoàn thành các mục tiêu nghiên cứu đã đề ra, đề tài xác định năm nhóm nhiệm vụ trọng tâm cần thực hiện xuyên suốt quá trình phát triển dự án Agent SQL.

**Nhiệm vụ 1** - Nghiên cứu và thiết kế kiến trúc hệ thống tổng thể theo mô hình Microservices: Hệ thống cần được phân tách thành 4 dịch vụ hoạt động độc lập (API Gateway, NL2SQL Service, Query Service và Frontend). Toàn bộ hạ tầng phải được cấu hình, quản lý và đóng gói bằng Docker và Docker Compose, tích hợp cơ chế cập nhật mã nguồn theo thời gian thực (Hot-reload).

**Nhiệm vụ 2** - Xây dựng luồng xử lý ngôn ngữ tự nhiên đa tác vụ (Multi-Agent Pipeline): Thiết kế hệ thống Prompt chặt chẽ và tích hợp API từ các mô hình ngôn ngữ lớn để tạo ra ba tác nhân phối hợp gồm Architect Agent, Generator Agent và Validator Agent.

**Nhiệm vụ 3** - Thiết kế và phát triển lớp bảo mật đa tầng (Security Layer): Xây dựng các bộ lọc Regex để chặn đứng từ khóa nguy hiểm và mẫu mã độc SQL Injection. Cấu hình hệ thống quản lý kết nối (psycopg2) để cưỡng chế mọi session luôn ở chế độ chỉ đọc (readonly=True), đồng thời áp dụng giới hạn về thời gian thực thi và số lượng dữ liệu trả về.

**Nhiệm vụ 4** - Phát triển giao diện người dùng (UI/UX) đạt tiêu chuẩn Modern SaaS: Giao diện frontend được xây dựng bằng Next.js, kết hợp tinh tế hiệu ứng Glassmorphism và tuân thủ nghiêm ngặt hệ thống kiểu chữ đã định nghĩa.

**Nhiệm vụ 5** - Thực hiện kiểm thử và đánh giá toàn diện hệ thống: Triển khai hệ thống kiểm thử đa miền bao gồm kiểm thử E2E (Playwright), kiểm thử tích hợp API (Pytest/Httpx) và kiểm thử hiệu năng chịu tải (K6).

## 1.5. Phạm vi và đối tượng nghiên cứu

Hệ thống Agent SQL được thiết kế linh hoạt nhằm đáp ứng nhu cầu khai thác dữ liệu của bốn nhóm đối tượng chính trong doanh nghiệp:

- Người dùng nghiệp vụ: không có nền tảng về SQL nhưng có nhu cầu tra cứu số liệu nhanh bằng ngôn ngữ tự nhiên để đưa ra quyết định kinh doanh kịp thời.
- Nhà phân tích dữ liệu: mong muốn tối ưu hóa thời gian tạo lập báo cáo từ nhiều bảng liên kết, cần công cụ sinh mã tự động kèm khả năng xem trước SQL và giải thích chi tiết.
- Kỹ sư dữ liệu và quản trị viên hệ thống (DBA): đặt sự quan tâm hàng đầu vào tính bảo mật, khả năng kiểm soát tài nguyên và ngăn chặn các câu lệnh nguy hiểm.
- Trưởng dự án và quản lý sản phẩm: cần công cụ lưu trữ lịch sử truy vấn, biểu đồ hóa dữ liệu và dễ dàng chia sẻ kết quả trong nội bộ nhóm.

Về phạm vi ứng dụng, đề tài tập trung xây dựng hệ thống kiến trúc Microservices để thực thi trực tiếp các truy vấn trên hệ quản trị cơ sở dữ liệu Supabase PostgreSQL. Chức năng cốt lõi được giới hạn nghiêm ngặt ở các tác vụ truy xuất dữ liệu an toàn (SELECT và WITH CTE). Hệ thống tự động thiết lập phiên kết nối ở chế độ read-only, chặn dấu chấm phẩy để ngăn ngừa thực thi đa câu lệnh (multi-statements), đồng thời áp dụng giới hạn truy vấn tối đa 30 giây và 1000 dòng kết quả.

Bên cạnh đó, đề tài cũng xác định rõ những khía cạnh nằm ngoài phạm vi thực hiện: hệ thống hoàn toàn không hỗ trợ AI tự động tạo hay thực thi bất kỳ câu lệnh nào làm thay đổi dữ liệu (INSERT, UPDATE, DELETE, DROP).

## 1.6. Phương pháp nghiên cứu

Đề tài chủ yếu áp dụng phương pháp phân tích và thiết kế hệ thống theo mô hình vi dịch vụ (Microservices) kết hợp cùng kiến trúc Multi-Agent. Thay vì sử dụng một mô hình nguyên khối truyền thống, phương pháp tiếp cận vi dịch vụ cho phép chia tách hệ thống thành bốn phân hệ hoạt động độc lập. Phân hệ xử lý ngôn ngữ tự nhiên được xây dựng dựa trên phương pháp Multi-Agent Pipeline, phân chia rạch ròi quy trình thành ba bước xử lý chuyên biệt (Architect, Generator, Validator). Sự phối hợp chéo này là phương pháp cốt lõi để loại bỏ tình trạng ảo giác AI (hallucination) thường gặp ở các mô hình đơn lẻ.

Về mặt tích hợp công nghệ, đề tài sử dụng phương pháp thực nghiệm kỹ thuật dựa trên các nền tảng AI tiên tiến. Quá trình sinh mã SQL được thực hiện thông qua API của Google Gemini và GPT-4o (qua OpenRouter). Đề tài ứng dụng chuyên sâu các kỹ thuật Prompt Engineering và định dạng phản hồi chuẩn JSON. Phương pháp quản lý hạ tầng bằng mã được áp dụng thông qua Docker và Docker Compose.

Đối với khía cạnh đảm bảo an toàn và chất lượng phần mềm, đề tài áp dụng phương pháp tiếp cận bảo mật đa tầng (Multi-Layer Validation) kết hợp cùng chiến lược kiểm thử toàn diện, bao gồm kiểm thử chức năng giao diện người dùng đầu cuối, kiểm thử luồng tích hợp (Integration Test qua Pytest) và đo lường khả năng chịu tải (Load Test sử dụng K6).

## 1.7. Ý nghĩa khoa học và thực tiễn

Về mặt khoa học, đề tài đóng góp một mô hình thiết kế tiên tiến cho bài toán xử lý NL2SQL thông qua việc ứng dụng chuyên sâu kiến trúc Đa tác vụ (Multi-Agent Pipeline). Nghiên cứu này chứng minh tính hiệu quả của việc phân rã quy trình thành ba vai trò độc lập (Architect, Generator, Validator), cung cấp một khuôn mẫu tham khảo có giá trị cao trong việc tích hợp an toàn các LLM với các hệ quản trị cơ sở dữ liệu quan hệ.

Về mặt thực tiễn đối với hoạt động doanh nghiệp, hệ thống Agent SQL mang lại giá trị to lớn trong việc dân chủ hóa khả năng tiếp cận dữ liệu. Đề tài giúp tháo gỡ rào cản kỹ thuật, trao quyền cho nhóm người dùng nghiệp vụ khả năng tự chủ tra cứu, trích xuất và hình ảnh hóa dữ liệu thông qua ngôn ngữ giao tiếp hàng ngày.

Bên cạnh đó, đối với đội ngũ kỹ sư và DBA, đề tài mang lại một phương thức vận hành hoàn toàn an tâm thông qua việc áp dụng lớp Multi-Layer Validation, tự động ngăn chặn các nguy cơ tấn công SQL Injection và cưỡng chế mọi kết nối trực tiếp đến cơ sở dữ liệu Supabase luôn ở trạng thái chỉ đọc (Read-only).

---

# CHƯƠNG 2. CƠ SỞ LÝ THUYẾT

## 2.1. Mô hình ngôn ngữ lớn (LLM) và các tương tác

Trong kỷ nguyên của Trí tuệ nhân tạo sinh tạo (Generative AI), các Mô hình ngôn ngữ lớn (LLM) đóng vai trò là hạt nhân cốt lõi trong việc thấu hiểu và xử lý ngôn ngữ tự nhiên. Việc áp dụng các mô hình này vào bài toán truy vấn cơ sở dữ liệu đòi hỏi hệ thống phải tích hợp nhiều kỹ thuật tương tác đặc thù nhằm tối ưu hóa độ chính xác, tính an toàn và khả năng tự động hóa luồng công việc.

### 2.1.1. Sự tích hợp đa dạng các Mô hình ngôn ngữ lớn

Hệ thống Agent SQL được thiết kế với kiến trúc vi dịch vụ linh hoạt để không phụ thuộc vào một mô hình AI đơn lẻ, mà tận dụng sức mạnh từ nhiều nền tảng tiên tiến. Điển hình, dự án tích hợp sâu rộng hệ sinh thái Google Gemini thông qua bộ công cụ phát triển phần mềm (SDK) google-genai mới nhất, hỗ trợ đa dạng các phiên bản từ Gemini 2.5 Pro, Gemini 2.5 Flash, cho đến các bản thử nghiệm tối tân như Gemini 3.1 Pro Preview. Song song với đó, dự án ứng dụng nền tảng OpenRouter đóng vai trò như một cổng giao tiếp thống nhất, tương thích hoàn toàn với tiêu chuẩn OpenAI SDK. Thông qua cổng kết nối này, hệ thống có thể điều phối và khai thác các mô hình ngôn ngữ hàng đầu khác như GPT-4o Mini để xử lý cả văn bản và hình ảnh đa phương thức (Multimodal). Bên cạnh đó, hệ thống còn tích hợp Groq API để ứng dụng mô hình mã nguồn mở Whisper trong việc chuyển đổi âm thanh sang văn bản (Speech-to-Text) với tốc độ cao.

### 2.1.2. Kỹ nghệ câu lệnh (Prompt Engineering) và Chuẩn hóa JSON

Để các mô hình ngôn ngữ lớn có thể vận hành trơn tru trong một hệ thống tự động không có sự can thiệp của con người, Prompt Engineering là yếu tố mang tính quyết định. Do bản chất AI thường có xu hướng phản hồi bằng các đoạn hội thoại dài dòng hoặc định dạng markdown, hệ thống phải áp dụng các quy tắc kiểm soát đầu ra cực kỳ nghiêm ngặt, ép buộc AI chỉ được phép trả về định dạng chuẩn JSON thuần túy.

Cụ thể, trong hệ thống Multi-Agent Pipeline, Architect Agent được yêu cầu phản hồi một cấu trúc JSON chứa danh sách các bảng dữ liệu cần thiết và một kế hoạch truy vấn chi tiết. Generator Agent xuất ra mã SQL PostgreSQL kèm theo phần giải thích bằng ngôn ngữ tự nhiên. Validator Agent trả về các thông số đánh giá tính đúng đắn và an toàn cùng với đoạn mã SQL đã được sửa lỗi. Hơn nữa, system prompts cũng chứa các quy tắc bảo mật cứng: tuyệt đối cấm AI sử dụng dấu chấm phẩy và chặn mọi lệnh DML như INSERT, UPDATE hay DROP.

### 2.1.3. Kỹ thuật Grounding và Cơ chế giảm thiểu Ảo giác AI (Hallucination)

Một trong những thách thức lớn nhất khi áp dụng AI là tình trạng ảo giác AI (hallucination) - hiện tượng mô hình tự suy diễn hoặc tự tạo ra các bảng, cột dữ liệu không hề tồn tại trong hệ thống. Để khắc phục, dự án tích hợp tính năng tìm kiếm theo thời gian thực (Google Search Grounding) cho phép các mô hình Gemini kết nối trực tiếp với Internet để truy xuất thông tin mới nhất. Đối với phạm vi cơ sở dữ liệu nội bộ, cơ chế chống ảo giác được thực thi nghiêm ngặt thông qua tác nhân kiểm định, yêu cầu AI phải đối chiếu mã SQL với các bảng thực tế và chỉ được phép sử dụng các bảng, cột đã được định nghĩa trong schema.

### 2.1.4. Lớp ngữ nghĩa (Semantic Layer) và Tìm kiếm tăng cường ngữ cảnh (RAG)

Nhằm giúp AI thấu hiểu sâu sắc các logic nghiệp vụ đặc thù của doanh nghiệp, hệ thống áp dụng kỹ thuật tạo lập vector nhúng (Embeddings) kết hợp cùng phương pháp Tìm kiếm tăng cường ngữ cảnh (RAG). Quá trình này sử dụng các mô hình nhúng chuyên dụng như text-embedding-3-large hoặc text-embedding-3-small thông qua cổng OpenRouter. Các vector được lưu trữ trong cơ sở dữ liệu hỗ trợ tìm kiếm không gian nhằm xây dựng một Từ điển thuật ngữ (Glossary) hay Lớp ngữ nghĩa (Semantic Layer). Nhờ đó, trước khi hệ thống sinh ra câu lệnh SQL, AI có thể tự động tra cứu định nghĩa về các khái niệm kinh doanh phức tạp.

*Hình 2.1. RAG và các kiến trúc*

## 2.2. Bài toán NL2SQL và Multi-Agent

Bài toán chuyển đổi ngôn ngữ tự nhiên sang câu lệnh truy vấn (NL2SQL) là thách thức cốt lõi của hệ thống, nhằm giúp những người dùng nghiệp vụ không có nền tảng kỹ thuật vẫn có thể khai thác cơ sở dữ liệu một cách dễ dàng. Nếu chỉ sử dụng một mô hình AI duy nhất (Single-Agent) để vừa đọc hiểu yêu cầu, vừa viết mã và trực tiếp gửi đi thực thi, hệ thống sẽ phải đối mặt với rủi ro bảo mật nghiêm trọng và tình trạng ảo giác AI tạo ra các truy vấn không có thực.

*Hình 2.2. Tổng quan bài toán*

### 2.2.1. Tổng quan Kiến trúc Đa tác vụ (Multi-Agent Pipeline)

Để giải quyết triệt để những hạn chế của phương pháp truyền thống, dự án Agent SQL đã ứng dụng kiến trúc Đa tác vụ tại dịch vụ xử lý ngôn ngữ tự nhiên. Kiến trúc này chia tách nhiệm vụ xử lý thành ba giai đoạn độc lập nhằm tối ưu hóa độ chính xác và đảm bảo an toàn. Hệ thống được thiết kế để duy trì luồng dữ liệu một cách nghiêm ngặt, tuyệt đối không cho phép bỏ qua bất kỳ bước nào trong chuỗi ba tác nhân: Architect, Generator và Validator.

### 2.2.2. Tác nhân Phân tích Ý định (Architect Agent)

Đứng ở vị trí đầu tiên trong chuỗi xử lý là Architect Agent. Tác nhân này chịu trách nhiệm tiếp nhận và phân tích sâu sắc câu hỏi bằng ngôn ngữ tự nhiên của người dùng để xác định chính xác ý định (intent) cốt lõi. Thay vì vội vàng sinh mã ngay lập tức, Architect Agent sẽ đối chiếu yêu cầu với Lược đồ cơ sở dữ liệu (Schema) thực tế, chọn lọc và trích xuất ra danh sách các bảng dữ liệu thực sự cần thiết. Sau khi xác định được các bảng nguồn, tác nhân này tiến hành xây dựng một Kế hoạch truy vấn (query_plan) chi tiết, phác thảo trước các logic kết nối bảng (JOIN) và các hàm tổng hợp (Aggregation), sau đó được đóng gói dưới định dạng JSON thuần túy.

### 2.2.3. Tác nhân Sinh mã lệnh (SQL Generator Agent)

Tiếp nối quy trình, tác nhân Generator sẽ đóng vai trò như một lập trình viên cơ sở dữ liệu. Dựa trên bản kế hoạch truy vấn chi tiết từ Architect Agent, tác nhân này tiến hành khởi tạo câu lệnh PostgreSQL thực tế. Generator Agent được hướng dẫn sử dụng các bí danh bảng (Alias) giúp câu lệnh SQL trở nên ngắn gọn và tối ưu nhất. Bên cạnh việc sinh mã, một nhiệm vụ quan trọng khác là tạo ra các đoạn giải thích (explanation) bằng ngôn ngữ tự nhiên để người dùng cuối dễ dàng đọc hiểu cấu trúc mã trước khi thực thi truy vấn.

### 2.2.4. Tác nhân Kiểm định và Sửa lỗi (Validator Agent)

Chốt chặn cuối cùng và cũng là tác nhân quan trọng nhất trong việc bảo vệ cơ sở dữ liệu là Validator Agent. Đây là lớp đánh giá độc lập nhằm kiểm tra tính đúng đắn (correctness) của câu lệnh được tạo ra so với yêu cầu ban đầu của người dùng. Về mặt an toàn, Validator Agent thực thi các quy tắc chống ảo giác AI một cách khắt khe: đối chiếu và xác minh rằng đoạn mã SQL chỉ sử dụng các bảng và cột thực sự tồn tại trong lược đồ dữ liệu. Tác nhân này cũng được huấn luyện để ngăn chặn tiêm nhiễm (anti-injection) và trong trường hợp phát hiện các sai sót nhỏ về cú pháp, có khả năng tự động sửa lỗi và trả về đoạn mã đã hoàn thiện.

### 2.2.5. Các quy tắc an toàn cốt lõi trong luồng Đa tác vụ

Bên cạnh việc phân chia rõ ràng trách nhiệm của từng tác nhân, toàn bộ đường ống xử lý phải tuân thủ nghiêm ngặt một bộ quy tắc bảo mật chung, được truyền vào hệ thống thông qua các system prompts:

- Hợp đồng "Chỉ đọc" (SELECT-Only): Hệ thống tuyệt đối cấm các câu lệnh làm thay đổi cấu trúc dữ liệu như INSERT, UPDATE, DELETE, hay DROP.
- Kiểm soát tài nguyên tự động: Nếu người dùng không chỉ định số lượng dòng, AI được yêu cầu phải tự động gắn thêm mệnh đề LIMIT 100 để tránh tình trạng tràn dữ liệu.
- Cấm dấu chấm phẩy (;): Loại bỏ nguy cơ chèn đa câu lệnh (Multiple Statements).
- Kiểm soát chất lượng kết nối: Bắt buộc sử dụng INNER JOIN hoặc LEFT JOIN với các mệnh đề ON rõ ràng, tránh hiện tượng truy vấn chéo (Cross Join) gây sập hệ thống.

## 2.3. Kiến trúc Microservices và Backend

Thay vì sử dụng kiến trúc monolithic truyền thống, dự án Agent SQL được thiết kế hoàn toàn dựa trên mô hình Microservices hiện đại. Mục tiêu cốt lõi là phân tách ranh giới bảo mật rõ ràng giữa việc xử lý ngôn ngữ bằng AI và việc thực thi câu lệnh trực tiếp trên cơ sở dữ liệu.

### 2.3.1. Các phân hệ vi dịch vụ lõi

Hệ thống được chia thành bốn phân hệ dịch vụ hoạt động hoàn toàn độc lập, giao tiếp với nhau qua mạng nội bộ HTTP của Docker:

- API Gateway (cổng 8000): Điểm tiếp nhận trung tâm, điều phối luồng dữ liệu giữa giao diện người dùng và các dịch vụ phía sau, quản lý lịch sử truy vấn.
- NL2SQL Service (cổng 8002): Bộ não AI với Multi-Agent Pipeline sử dụng OpenRouter hoặc Google Gemini. Nhiệm vụ duy nhất là phân tích ý định, kiểm tra schema và tạo ra câu lệnh SQL tối ưu.
- Query Service (cổng 8001): Dịch vụ thực thi câu lệnh SQL đã được kiểm duyệt, kết nối bảo mật tới Supabase PostgreSQL. Không bao giờ hợp nhất trách nhiệm với NL2SQL Service.
- Frontend (cổng 3000): Giao diện người dùng xây dựng bằng Next.js, cung cấp trải nghiệm Dashboard trực quan và mượt mà.

### 2.3.2. Công nghệ phát triển API (FastAPI và Pydantic)

Toàn bộ các dịch vụ hệ thống được phát triển bằng ngôn ngữ lập trình Python. Dự án ứng dụng FastAPI làm framework chính nhờ vào tốc độ xử lý API bất đồng bộ vượt trội. FastAPI được kết hợp chặt chẽ cùng thư viện Pydantic, đóng vai trò tự động xác thực và chuẩn hóa cấu trúc dữ liệu đầu vào một cách an toàn.

### 2.3.3. Quản lý kết nối cơ sở dữ liệu với Psycopg2

Để giao tiếp với Supabase (PostgreSQL), hệ thống ứng dụng kỹ thuật Connection Pooling (sử dụng Pooler Host ở chế độ Session Mode) để hỗ trợ ổn định giao thức kết nối IPv4 bên trong môi trường Docker. Thư viện Psycopg2 được tin dùng làm trình điều khiển cốt lõi. Quá trình duy trì kết nối được quản lý thông qua cơ chế contextmanager của Python, đảm bảo mọi phiên giao dịch luôn được đóng lại an toàn kể cả khi hệ thống gặp sự cố. Hệ thống sử dụng công cụ RealDictCursor để định dạng kết quả thành danh sách từ điển thay vì mảng dữ liệu thô. Một lớp chuyển đổi dữ liệu an toàn (Type-Safe Serialization) cũng được thiết lập để tự động chuyển đổi các kiểu dữ liệu PostgreSQL đặc thù (Decimal, DateTime) thành dạng chuỗi hoặc chuẩn ngày tháng ISO, giúp dữ liệu được đóng gói dưới định dạng JSON-serializable.

## 2.4. Hệ quản trị cơ sở dữ liệu và Cơ chế bảo mật Supabase

### 2.4.1. Nền tảng Supabase PostgreSQL và Cơ chế Connection Pooling

Dự án sử dụng nền tảng Supabase, một hệ sinh thái mã nguồn mở mạnh mẽ được xây dựng dựa trên lõi cơ sở dữ liệu PostgreSQL. Nền tảng này không chỉ cung cấp khả năng lưu trữ dữ liệu quan hệ truyền thống mà còn hỗ trợ các hệ thống tiên tiến. Để giải quyết các rào cản về giao thức mạng trong môi trường ảo hóa Docker, hệ thống ứng dụng kỹ thuật Connection Pooling với Pooler Host ở chế độ Session Mode, giúp duy trì tính ổn định của các giao thức kết nối IPv4 giữa các vi dịch vụ và máy chủ cơ sở dữ liệu.

### 2.4.2. Lớp bảo mật đa tầng và Chống tiêm nhiễm mã độc (SQL Injection)

Hệ thống thiết lập một Lớp bảo mật đa tầng (Multi-Layer Validation) hoạt động như một màng lọc khắt khe trước khi bất kỳ truy vấn nào chạm đến cơ sở dữ liệu. Cơ chế này sử dụng biểu thức chính quy (Regex) để tự động từ chối mọi lệnh có khả năng làm thay đổi cấu trúc dữ liệu (INSERT, UPDATE, DROP, ALTER). Cơ chế kiểm tra mẫu mã độc (Pattern Check) được triển khai để nhận diện và loại bỏ các kỹ thuật tấn công SQL Injection, đồng thời vô hiệu hóa các ký hiệu chú thích (-- hoặc /*). Hệ thống còn tích hợp chức năng bảo vệ chuỗi ký tự (String Literal Protection) giúp bóc tách và phân biệt rõ ràng đâu là câu lệnh, đâu là nội dung văn bản hợp lệ.

### 2.4.3. Cơ chế cưỡng chế Chỉ đọc (Read-Only) và Giới hạn tài nguyên

Chốt chặn an toàn cuối cùng nằm ở cơ chế quản lý phiên kết nối của Dịch vụ Truy vấn. Thông qua trình điều khiển thư viện kết nối, hệ thống ép buộc mọi phiên làm việc với cơ sở dữ liệu phải luôn hoạt động ở trạng thái chỉ đọc (readonly=True). Ngay cả khi một câu lệnh chứa nguy cơ lọt qua được lớp kiểm duyệt văn bản, nó vẫn sẽ bị máy chủ cơ sở dữ liệu từ chối nếu mang ý đồ thay đổi thông tin. Song song với đó, mọi truy vấn đều phải tuân thủ giới hạn thời gian thực thi (timeout tối đa 30 giây) và giới hạn số lượng kết quả trả về (mặc định tối đa 1000 dòng).

### 2.4.4. Bảo mật cấp độ hàng (RLS) và Quản trị quyền truy cập

Bên cạnh các cơ chế phòng thủ trực tiếp từ ứng dụng, hệ thống tận dụng tính năng RLS (Row Level Security) của PostgreSQL. Khi tính năng RLS được kích hoạt, nó đảm bảo rằng người dùng chỉ có thể xem được những dòng dữ liệu mà hệ thống phân quyền cho phép. Trong trường hợp AI tạo ra một câu lệnh truy vấn có phạm vi quét toàn bộ bảng, cơ chế RLS sẽ đóng vai trò như một bộ lọc ngầm, tự động chỉ trả về các thông tin hợp lệ với phiên đăng nhập của người dùng đó. Các nhà phát triển cũng phải tuân thủ việc áp dụng các chính sách ủy quyền (security invoker) đối với các views để ngăn chặn hiện tượng views tự động vượt rào RLS.

## 2.5. Công nghệ phát triển Giao diện người dùng (Frontend)

### 2.5.1. Nền tảng Công nghệ cốt lõi (Core Tech Stack)

Toàn bộ kiến trúc giao diện của dự án được xây dựng trên nền tảng framework Next.js kết hợp cùng thư viện React. Việc ứng dụng mô hình định tuyến App Router của Next.js giúp hệ thống tối ưu hóa tốc độ tải trang và hỗ trợ linh hoạt các phương thức kết xuất giao diện. Để định hình phong cách trực quan một cách nhanh chóng và đồng bộ, dự án sử dụng framework TailwindCSS, cho phép can thiệp sâu vào từng chi tiết hiển thị mà không cần phải viết các tệp CSS tùy chỉnh đồ sộ. Toàn bộ phân hệ Frontend được cấu hình hoạt động độc lập tại cổng mạng 3000.

### 2.5.2. Phong cách Thiết kế Modern SaaS và Hiệu ứng Glassmorphism

Định hướng thẩm mỹ của hệ thống tuân thủ tiêu chuẩn giao diện Modern SaaS, ưu tiên giao diện nền sáng kết hợp cùng các hiệu ứng nổi bật tinh tế. Đặc trưng cốt lõi là việc áp dụng triệt để hiệu ứng kính mờ (Glassmorphism): các bảng điều khiển và vùng nhập liệu được thiết lập thuộc tính làm mờ nền (backdrop-blur) kết hợp với lớp phủ tối trong suốt như mã màu rgba(0,0,0,0.24). Hệ thống luôn thiết lập các tiền tố đặc thù nhằm khắc phục triệt để các lỗi mất hiệu ứng hiển thị trên trình duyệt Safari.

### 2.5.3. Hệ thống Kiểu chữ (Typography) và Bố cục không gian (Pixel-Perfect Spacing)

Dự án thiết lập một hệ thống Typography chuyên biệt với bốn bộ phông chữ cốt lõi: Schibsted Grotesk, Inter, Noto Sans và Fustat, hỗ trợ đa dạng các độ dày từ 400 đến 700. Việc xử lý kiểu chữ yêu cầu độ chính xác cao đến từng điểm ảnh: các tiêu đề chính bắt buộc sử dụng phông Fustat in đậm kích thước 80px, đi kèm cấu hình khoảng cách chữ âm là -4.8px. Về không gian bố cục, lề ngang tổng thể được cố định ở mức 120px, khoảng cách từ Navbar đến nội dung chính là 60px, và từ tiêu đề đến khung tìm kiếm là 44px.

### 2.5.4. Xử lý Hoạt ảnh Nâng cao với JavaScript Thuần

Thay vì sử dụng CSS Transition thông thường vốn dễ gây ra tình trạng giật lag, hệ thống bắt buộc sử dụng JavaScript thuần túy thông qua hàm requestAnimationFrame để xử lý các hoạt ảnh phức tạp, đặc biệt là lớp video nền tĩnh. Luồng xử lý này kiểm soát các hiệu ứng xuất hiện (fade-in) kéo dài 250ms khi video tải xong, và hiệu ứng biến mất (fade-out) được kích hoạt chính xác khi video còn 0.55 giây trước khi kết thúc. Hệ thống sử dụng biến trạng thái fadingOutRef để ngăn chặn việc gọi lại hiệu ứng nhiều lần gây xung đột.

### 2.5.5. Cấu trúc Component và Tính năng Tương tác

Tuân theo nguyên tắc thiết kế của React, toàn bộ mã nguồn giao diện được phân tách thành các thành phần (Component) độc lập. Kiến trúc giao diện bao gồm: VideoBackground (nền tảng hiển thị dưới cùng), NavigationBar (thanh điều hướng), HeroContent (nội dung chính). Bên trong HeroContent, thành phần SearchInputComplex được thiết kế như một không gian làm việc thu nhỏ với cấu trúc đa tầng, bao gồm phần hiển thị tín dụng giới hạn (credits), thanh nhập liệu ngôn ngữ tự nhiên và các công cụ tiện ích bổ sung như đính kèm tệp hay tìm kiếm bằng giọng nói.

## 2.6. Công nghệ ảo hóa và Quản trị hạ tầng (DevOps)

### 2.6.1. Tổng quan về Công nghệ Ảo hóa và Trình điều phối Docker Compose

Toàn bộ các phân hệ microservices của hệ thống đều được đóng gói thành các môi trường ảo hóa độc lập (Container). Việc sử dụng container giúp cô lập phần mềm cùng các thư viện phụ thuộc khỏi cấu hình hệ điều hành chủ, loại bỏ tình trạng mã nguồn chỉ chạy được trên một máy tính nhất định. Công cụ Docker Compose được sử dụng như một trình điều phối trung tâm, quản lý toàn bộ hệ sinh thái phần mềm thông qua tệp cấu hình duy nhất docker-compose.yml. Chỉ với một câu lệnh thực thi, toàn bộ 6 dịch vụ sẽ được đồng bộ hóa quá trình cài đặt, kết nối mạng và khởi động cùng lúc.

### 2.6.2. Quản lý Mạng nội bộ và Ánh xạ Cổng (Port Mapping)

Kiến trúc ảo hóa thiết lập một ranh giới mạng nội bộ vô cùng chặt chẽ. Các dịch vụ bên trong dự án giao tiếp với nhau hoàn toàn qua giao thức HTTP nội bộ của hệ thống mạng Docker, từ đó ngăn chặn mọi rủi ro về việc gọi trực tiếp dữ liệu ra ngoài mạng Internet khi chưa được cấp phép. Kỹ thuật ánh xạ cổng (Port mapping) kết nối cổng máy chủ vật lý với cổng vùng chứa: API Gateway tại cổng 8000, Frontend tại cổng 3000, Query Service tại 8001, NL2SQL tại 8002.

### 2.6.3. Cơ chế Nạp lại mã nguồn tức thời (Hot-Reload)

Nhằm tối ưu hóa hiệu suất làm việc của đội ngũ phát triển, môi trường ảo hóa được thiết lập đi kèm với cơ chế nạp lại mã nguồn tức thời (Hot-Reload) cho cả Backend lẫn Frontend. Hệ thống ứng dụng kỹ thuật gắn kết ổ đĩa ảo (Volume mounting): thư mục chứa mã nguồn gốc trên máy tính của nhà phát triển được ánh xạ trực tiếp vào bên trong vùng chứa. Đối với Backend, máy chủ FastAPI tự động cập nhật những thay đổi nhờ vào tham số tải lại của Uvicorn. Đối với Frontend, hệ thống thiết lập một vùng chứa định danh (named volume) độc lập dành riêng cho thư mục node_modules.

### 2.6.4. Quản trị cấu hình và Biến môi trường bảo mật

Toàn bộ các cấu hình nhạy cảm như API Keys, thông tin đăng nhập Supabase hay định tuyến các cổng mạng đều không bao giờ được viết hardcode vào mã nguồn phần mềm. Thay vào đó, chúng được đưa vào quản lý tập trung thông qua các tập tin biến môi trường (.env). Trình điều phối Docker Compose sẽ tự động nạp các biến số này vào từng vùng chứa tương ứng thông qua thuộc tính env_file.

---

# CHƯƠNG 3. PHƯƠNG PHÁP ĐỀ XUẤT

## 3.1. Tổng quan giải pháp (Solution Overview)

### 3.1.1. Mục tiêu của giải pháp

Hệ thống Agent SQL được định vị là một nền tảng phân tích dữ liệu tự phục vụ (Self-service Analytics Platform) với tầm nhìn chiến lược là "Bình dân hóa dữ liệu" (Democratizing data). Giải pháp được thiết kế nhằm giải quyết bài toán cốt lõi: cho phép những người dùng nghiệp vụ không có kiến thức lập trình (Business, PM, Data Analyst) có thể dễ dàng và nhanh chóng truy vấn các cơ sở dữ liệu phức tạp thông qua giao tiếp bằng ngôn ngữ tự nhiên (NL2SQL).

### 3.1.2. Mô hình tiếp cận

Để hiện thực hóa mục tiêu trên mà không làm ảnh hưởng đến tính toàn vẹn của hệ thống hiện tại, Agent SQL sử dụng mô hình tiếp cận xây dựng một "Vùng đệm an toàn" (Zero-Risk Proxy) nằm giữa người dùng cuối và cơ sở dữ liệu gốc của doanh nghiệp. Hệ thống được vận hành chủ đạo bởi kiến trúc Multi-Agent với 3 AI Agent chuyên trách: SQL Agent (Não bộ), QA Expert Agent (Gác cổng) và DevSecOps Expert Agent (Xương sống).

### 3.1.3. Các nguyên tắc cốt lõi

Hệ thống được phát triển dựa trên 3 nguyên tắc nền tảng vững chắc:

- An toàn dữ liệu (Data Safety): Nguyên tắc tối thượng nhằm đảm bảo an toàn tuyệt đối cho cơ sở dữ liệu gốc. Giải pháp áp dụng cơ chế Read-only Proxy, sử dụng bộ lọc từ chối (Drop Filter) để lập tức ngăn chặn mọi câu truy vấn chứa các từ khóa can thiệp dữ liệu (INSERT, UPDATE, DELETE, DROP). Đồng thời, hệ thống tự động ép các giới hạn tài nguyên khắt khe (Hard Limit) như chèn mệnh đề LIMIT và giới hạn thời gian (Timeout). Hạ tầng còn được bảo vệ bằng cơ chế Non-root Execution và quét lỗ hổng tự động bằng Trivy.
- Trải nghiệm người dùng cao cấp (Premium UX): Người dùng có thể đặt câu hỏi bằng văn bản tiếng Việt/Anh và nhận về kết quả dạng bảng hoặc chuyển đổi thành biểu đồ trực quan (Line, Bar, Pie chart). SQL Agent còn có khả năng dịch ngược mã SQL sang tiếng Việt để giải thích cặn kẽ logic truy vấn. Giao diện Frontend được xây dựng theo phong cách Glassmorphism hiện đại.
- Khả năng mở rộng (Scalability) và tối ưu hiệu suất: Ứng dụng kiến trúc Microservices hiện đại, hệ thống chia nhỏ thành các dịch vụ độc lập. Hệ thống sử dụng cơ chế Dual-Interface: Luồng dữ liệu chat AI sử dụng xử lý bất đồng bộ qua Kafka, trong khi luồng Dashboard hiển thị sử dụng giao tiếp đồng bộ qua REST API với Parallel Refresh.

## 3.2. Kiến trúc hệ thống (System Architecture)

Hệ thống Agent SQL được xây dựng dựa trên nền tảng kiến trúc Microservices hiện đại, tối ưu hóa cho việc xử lý dữ liệu bằng AI và cung cấp khả năng phân tích mạnh mẽ. Các dịch vụ giao tiếp với nhau linh hoạt thông qua sự kết hợp giữa mô hình hướng sự kiện (Event-Driven Orchestration) bằng Apache Kafka và giao tiếp đồng bộ qua REST API. Sự kết hợp này tạo ra cơ chế "Dual-Interface", giúp hệ thống cân bằng giữa độ trễ (latency) và thông lượng (throughput). Kiến trúc tổng thể được phân tách chuyên biệt thành 5 tầng chính như sau:

- Tầng Giao diện (Frontend Layer): Phát triển trên nền tảng Next.js 14 kết hợp phong cách thiết kế Glassmorphism. Cung cấp khung Chat AI, màn hình SQL Preview và Dashboard động với các Widget trực quan hóa dữ liệu.
- Tầng Điều phối (API Gateway Layer): Được xây dựng bằng FastAPI, quản lý định danh người dùng, lưu trữ lịch sử truy vấn và cung cấp các REST API chuẩn mực. Quản lý cơ chế Parallel Refresh và theo dõi yêu cầu qua hệ thống Kafka bằng correlation_id.
- Tầng Tin nhắn (Messaging Layer): Sử dụng Apache Kafka chạy ở chế độ KRaft. Gateway đẩy yêu cầu câu hỏi vào topic, các dịch vụ AI xử lý và trả kết quả vào topic phản hồi (response topic).
- Tầng Dịch vụ lõi (Core Services): Bao gồm NL2SQL Service (Não bộ AI, vận hành chuỗi Multi-Agent Pipeline sử dụng CrewAI/LangChain kết hợp với LLM) và Query Service (Động cơ dữ liệu thực thi câu lệnh với vai trò là chốt chặn an ninh).
- Tầng Lưu trữ (Storage Layer): Sử dụng PostgreSQL trên nền tảng Supabase, thiết lập đi kèm cơ chế Connection Pooling nhằm tối ưu hóa vòng đời kết nối và cải thiện hiệu năng toàn hệ thống.

*Hình 3.1. Kiến trúc hệ thống*

## 3.3. Hệ thống Đa tác tử (Multi-Agent System - AI Brain)

Trái tim trí tuệ nhân tạo của dự án nằm ở tầng dịch vụ lõi NL2SQL Service, vận hành mô hình Hệ thống Đa tác tử (Multi-Agent System) sử dụng nền tảng CrewAI và LangChain kết hợp cùng các LLM. Thay vì giao phó toàn bộ quá trình xử lý vào một bước duy nhất, giải pháp ứng dụng phương pháp phối hợp các Agent làm việc theo chuỗi (Pipeline). Chuỗi Pipeline này được vận hành bởi 3 tác tử chuyên trách:

- Schema Analyst Agent: Tiếp nhận câu hỏi bằng ngôn ngữ tự nhiên từ người dùng và phân tích chuyên sâu cấu trúc cơ sở dữ liệu (Database Schema). Tác tử này tiến hành ánh xạ ngữ nghĩa giữa ý định của người hỏi với các siêu dữ liệu thực tế (metadata), trích xuất ra chính xác những bảng và cột liên quan. Bước này loại bỏ triệt để tình trạng AI tự biên soạn ra các trường dữ liệu không tồn tại.
- SQL Generator Agent: Đóng vai trò là "động cơ" cốt lõi. Dựa trên ngữ cảnh và các bảng dữ liệu đã được ánh xạ, tác tử này thực hiện việc chuyển đổi ngôn ngữ tự nhiên sang câu lệnh SQL tối ưu. Tác tử này bị ràng buộc bởi các quy tắc bảo mật để chỉ sinh ra các câu lệnh SELECT hoặc các biểu thức CTE.
- Explainer Agent: Được thiết kế để kết nối khoảng cách giữa hệ thống kỹ thuật và người dùng nghiệp vụ. Sau khi SQL Generator Agent hoàn tất mã lệnh, Explainer Agent sẽ dịch ngược đoạn mã SQL này sang tiếng Việt, giải thích logic trích xuất dữ liệu để người dùng có thể tự kiểm chứng. Đồng thời, tác tử này phân tích kết quả dữ liệu đầu ra để đề xuất loại biểu đồ trực quan hóa phù hợp nhất.

Để cả ba tác tử phối hợp nhịp nhàng, hệ thống áp dụng một quy trình thiết kế Prompt (Prompt Engineering) vô cùng khắt khe. Các Prompt được thiết kế dưới dạng cung cấp ngữ cảnh sâu rộng, kết hợp cùng các tệp luật điều phối (AGENTS.md) để ép buộc AI tuân thủ nghiêm ngặt các tiêu chuẩn dự án và bảo mật. Hệ thống sử dụng cơ chế theo dõi trung gian (Intermediate Tracking) nhằm ghi nhận lại từng bước suy luận của các Agent, phục vụ cho việc debug và tinh chỉnh Prompt liên tục.

## 3.4. Quy trình vận hành và Luồng dữ liệu (Operational Workflow)

Để đảm bảo hệ thống có thể xử lý mượt mà cả các tác vụ AI tốn thời gian lẫn các yêu cầu truy xuất dữ liệu tức thì, Agent SQL áp dụng một cơ chế giao tiếp linh hoạt gọi là "Dual-Interface" (Giao diện kép). Toàn bộ luồng dữ liệu được phân tách rõ ràng thành hai quy trình vận hành độc lập:

- Luồng truy vấn AI (Asynchronous NL2SQL Flow): Hệ thống sử dụng kiến trúc hướng sự kiện (Event-Driven) thông qua Apache Kafka. Quy trình bắt đầu khi người dùng nhập câu hỏi trên giao diện, API Gateway tiếp nhận yêu cầu này, gắn cho nó một mã định danh duy nhất (correlation_id) và đẩy vào một topic trên Kafka. Sau khi được Gateway điều phối, yêu cầu đi qua NL2SQL Service để xử lý và tiếp tục được chuyển tới Query Service nhằm thực thi câu lệnh. Kết quả cuối cùng được gửi vào response topic trên Kafka, nơi API Gateway đang đóng vai trò là một Consumer chờ sẵn để nhận dữ liệu, sau đó đưa kết quả lên giao diện Frontend.
- Luồng hiển thị Dashboard (Synchronous Dashboard Flow): Khi người dùng truy cập vào trang Dashboard cá nhân, API Gateway sẽ không đi qua Kafka mà thực hiện gọi trực tiếp đến Query Service thông qua các endpoint REST API bằng phương thức giao tiếp đồng bộ (HTTP). Luồng dữ liệu này được thiết kế đi kèm với cơ chế Parallel Refresh, tận dụng tối đa khả năng xử lý đồng thời của FastAPI để gửi và nhận hàng loạt yêu cầu truy vấn cùng lúc.

Sự ra đời của cơ chế Dual-Interface giải quyết bài toán cốt lõi về việc đánh đổi giữa thông lượng và độ trễ trong kiến trúc hệ thống. Query Service là điểm giao thoa của kiến trúc này khi cung cấp một giao diện kép, vừa đóng vai trò tiêu thụ tin nhắn từ Kafka, vừa mở sẵn các endpoint REST để phục vụ song song cả hai luồng dữ liệu.

*Hình 3.2. Quy trình vận hành*

## 3.5. Cơ chế Bảo mật và An toàn (Security and Safety Framework)

An toàn dữ liệu là nguyên tắc tối thượng trong kiến trúc của dự án Agent SQL. Giải pháp được thiết kế để hoạt động như một "Vùng đệm an toàn" (Zero-Risk Proxy) vững chắc giữa người dùng và cơ sở dữ liệu gốc. Các cơ chế bảo mật được áp dụng đồng bộ và xuyên suốt từ tầng xử lý câu lệnh cho đến mức độ hạ tầng triển khai.

- Read-only Proxy (Bộ lọc chỉ đọc): Một bộ lọc từ chối (Drop Filter) tự động được thiết lập để rà soát toàn bộ các câu lệnh trước khi thực thi. Bất kỳ truy vấn nào chứa INSERT, UPDATE, DELETE, DROP, hay ALTER đều bị chặn đứng ngay lập tức và trả về lỗi Unauthorized. Khâu kiểm duyệt này cũng đồng thời chặn các câu truy vấn chứa nhiều lệnh cùng lúc (multi-statement) và ngăn ngừa nguy cơ tấn công SQL Injection.
- Hard Limit (Ép giới hạn tài nguyên): Backend được lập trình để tự động chèn thêm mệnh đề LIMIT (mặc định LIMIT 500 dòng) vào cuối mọi câu lệnh SQL. Đồng thời, quản trị viên hệ thống có quyền cấu hình thiết lập giới hạn thời gian thực thi (Timeout), trong trường hợp một truy vấn tốn quá nhiều thời gian, hệ thống sẽ chủ động ngắt tiến trình để giải phóng tài nguyên.
- Infrastructure Safety (An toàn hạ tầng): Hệ thống loại bỏ hoàn toàn các rủi ro bảo mật từ việc chạy ứng dụng dưới quyền cao nhất bằng cơ chế Non-root Execution. Mọi service đóng gói trong Docker đều bị ép buộc phải khởi chạy dưới quyền của một người dùng tạo riêng (appuser) thay vì quyền root. Dự án vận hành quy trình rà soát bảo mật tự động bằng công cụ Trivy Scan. Tiêu chuẩn phát hành không khoan nhượng: sẽ không có bất kỳ đoạn code nào được phép đưa lên Production nếu còn dính lỗi bảo mật nghiêm trọng (CRITICAL) từ quá trình quét Trivy.

*Hình 3.3. Giao diện đăng nhập hệ thống tích hợp phương thức xác thực đa dạng (Email và Google OAuth) thông qua Supabase Auth*

## 3.6. Quy trình Kiểm soát Chất lượng (Quality Assurance Methodology)

Để đảm bảo tính ổn định và độ tin cậy tuyệt đối của hệ thống, dự án Agent SQL áp dụng một quy trình kiểm soát chất lượng tự động hóa toàn diện, được vận hành chủ đạo bởi tác tử QA Expert Agent. Đóng vai trò như một "người gác cổng" (Gatekeeper) nghiêm ngặt, tác tử này quản lý toàn bộ vòng đời kiểm thử của hệ thống với một chuỗi quy trình gồm 5 bước khép kín: tự động sinh kịch bản kiểm thử (Test Case), kiểm thử API, kiểm thử hiệu năng, kiểm thử giao diện Frontend và xuất báo cáo đánh giá tổng thể.

- Kiểm thử Tích hợp API (API Integration Testing): Ứng dụng framework Pytest kết hợp với thư viện Httpx để tự động gửi các yêu cầu giả lập đến các endpoint của hệ thống, xác thực tính chính xác trong luồng giao tiếp giữa API Gateway và các dịch vụ lõi.
- Kiểm thử Hiệu năng (Performance Testing): Công cụ K6 được sử dụng để tạo ra các bài kiểm tra chịu tải (load test) lên các luồng dữ liệu trọng yếu, kiểm tra khả năng đáp ứng của hệ thống khi nhận hàng loạt yêu cầu phân tích ngôn ngữ tự nhiên hoặc khi làm mới đồng thời nhiều biểu đồ trên Dashboard.
- Kiểm thử Giao diện Đầu cuối (E2E Testing): QA Agent chạy các kịch bản kiểm thử tương tác người dùng trên Frontend bằng công cụ Playwright.
- Kiểm thử rà soát bảo mật (Security Scanning): Hệ thống sử dụng công cụ Trivy để liên tục quét các image Docker nhằm dò tìm lỗ hổng phần mềm, cấu hình sai hoặc nguy cơ lộ lọt mật khẩu bí mật trước khi mã nguồn được phép phát hành.

Kết quả từ tất cả các cấp độ rà soát sẽ được tổng hợp thành một báo cáo kiểm thử hoàn chỉnh và đối chiếu với bộ Tiêu chuẩn phát hành (Definition of Done). Một tính năng mới chỉ được coi là hoàn tất khi toàn bộ mã nguồn phải vượt qua 100% các bài kiểm thử tích hợp API và tuyệt đối không dính bất kỳ lỗi bảo mật nào ở mức độ nghiêm trọng (CRITICAL) từ quá trình quét Trivy.

## 3.7. Công nghệ sử dụng (Technology Stack)

Để xây dựng một nền tảng Agent SQL đáp ứng các tiêu chuẩn khắt khe về hiệu năng, khả năng mở rộng và trải nghiệm người dùng, dự án đã áp dụng một hệ sinh thái công nghệ (Technology Stack) hiện đại và đa dạng:

- Frontend: TypeScript trên nền tảng Next.js 14 (App Router) kết hợp React, TailwindCSS, Chart.js để trực quan hóa dữ liệu thành các biểu đồ động, và Monaco Editor để cung cấp khả năng Syntax Highlighting chuyên dụng cho các đoạn code SQL.
- Backend Services: Python với framework FastAPI cho API Gateway và NL2SQL Service. Pydantic để xác thực dữ liệu (data validation) và Psycopg2 tại Query Service để thiết lập các kết nối an toàn với cơ sở dữ liệu.
- AI Framework: CrewAI và LangChain để điều phối chuỗi Multi-Agent Pipeline. Khả năng phân tích ngôn ngữ tự nhiên và sinh mã lệnh được cung cấp bởi Google Gemini và đa dạng các mô hình khác (GPT-4o Mini) được tích hợp linh hoạt thông qua API của OpenRouter.
- Infrastructure and Database: PostgreSQL được lưu trữ trên nền tảng Supabase với cơ chế Connection Pooling (Pooler Host / Session Mode). Apache Kafka triển khai theo chế độ KRaft làm xương sống cho hệ thống điều phối tin nhắn. Toàn bộ microservices được đóng gói bằng Docker và quản lý qua Docker Compose.
- QA Tools: Pytest và Httpx cho kiểm thử tích hợp API, K6 cho Performance Test, Playwright cho kiểm thử E2E. Trivy Scan để tự động dò tìm các lỗ hổng bảo mật trong Docker image. Mermaid để thiết kế và trực quan hóa các sơ đồ kiến trúc phức tạp.

---

# CHƯƠNG 4. TRIỂN KHAI VÀ KẾT QUẢ ĐẠT ĐƯỢC

## 4.1. Môi trường triển khai

### 4.1.1. Hạ tầng triển khai (Infrastructure)

Hệ thống Agent SQL được triển khai toàn diện trên nền tảng Docker Containerization, mang lại sự đồng bộ tuyệt đối giữa các môi trường phát triển và vận hành. Để quản lý cụm vi dịch vụ phức tạp này, hệ thống sử dụng công cụ điều phối docker-compose, chịu trách nhiệm vận hành và liên kết chặt chẽ 6 dịch vụ cốt lõi: API Gateway, NL2SQL, Query Service, Frontend, Kafka và Kafka-UI.

Đóng vai trò như "trục xương sống" của toàn bộ kiến trúc là bộ điều phối tin nhắn Apache Kafka phiên bản 7.6.1, được thiết lập hoạt động theo chế độ tiên tiến KRaft. Nhờ đó, hệ thống không chỉ duy trì được khả năng chịu tải xuất sắc trước hàng loạt truy vấn đồng thời mà còn ngăn ngừa triệt để tình trạng mất mát dữ liệu ngay cả khi xảy ra các sự cố ngoài ý muốn. Nhằm hỗ trợ công tác quản trị, hệ thống tích hợp sẵn công cụ giám sát Kafka UI.

Tại tầng lưu trữ dữ liệu, hệ thống áp dụng chiến lược đa cơ sở dữ liệu (Multi-database): Supabase (dựa trên lõi PostgreSQL) là cơ sở dữ liệu quan hệ chính, đảm nhận nhiệm vụ lưu trữ các cấu hình cốt lõi, thiết lập Dashboard và metadata. Song song đó, hệ thống tích hợp thêm cơ sở dữ liệu NoSQL là MongoDB, cung cấp khả năng mở rộng lưu trữ linh hoạt và hỗ trợ truy vấn tốc độ cao đối với các khối dữ liệu phi cấu trúc.

*Hình 4.1. Hạ tầng hệ thống*

### 4.1.2. Công nghệ phát triển (Stack tech)

Hệ thống Agent SQL được xây dựng dựa trên một tổ hợp công nghệ hiện đại, tối ưu hóa cho kiến trúc vi dịch vụ, khả năng xử lý dữ liệu tốc độ cao và tích hợp sâu rộng trí tuệ nhân tạo.

Tại tầng giao diện người dùng, dự án ứng dụng bộ khung phát triển Next.js 14 với kiến trúc App Router tiên tiến, kết hợp cùng Tailwind CSS để xây dựng một ứng dụng web linh hoạt, mượt mà và mang đậm phong cách thiết kế hiện đại. Để hiện thực hóa mục tiêu trực quan hóa dữ liệu, hệ thống tích hợp mạnh mẽ thư viện Recharts.

Phía sau giao diện, khối dịch vụ xử lý trung tâm (Backend) được phát triển chủ đạo bằng ngôn ngữ Python 3.10+ trên nền tảng FastAPI. Đóng vai trò "bộ não" cốt lõi là phân hệ logic trí tuệ nhân tạo (AI/LLM Logic), được vận hành thông qua nền tảng LangChain Framework, phối hợp linh hoạt sức mạnh của các mô hình ngôn ngữ lớn hàng đầu như GPT-4o, Gemini 1.5 Pro và Claude 3.5 Sonnet.

Cuối cùng, khía cạnh an toàn thông tin và mật mã học (Security and Cryptography) được hệ thống đặt lên hàng đầu. Dự án ứng dụng tiêu chuẩn mã hóa Fernet (dựa trên thuật toán AES-128) nhằm mã hóa toàn bộ chuỗi kết nối cơ sở dữ liệu (Connection Strings) và mật khẩu người dùng trước khi tiến hành lưu trữ. Ở cấp độ hạ tầng, hệ thống tích hợp công cụ Trivy hoạt động như một máy quét tự động để rà soát toàn diện các hình ảnh Docker (Docker Images).

## 4.2. Chi tiết triển khai các thành phần chính

### 4.2.1. API Gateway (Orchestration Service)

Được xây dựng trên nền tảng FastAPI của Python, API Gateway đóng vai trò là "nhạc trưởng" (Orchestrator) chịu trách nhiệm điều phối toàn bộ các hoạt động giao tiếp và luồng xử lý sự kiện của hệ thống Agent SQL. Đây là điểm tiếp xúc đầu tiên và duy nhất, tiếp nhận mọi yêu cầu từ giao diện người dùng và định tuyến chúng đến các vi dịch vụ (microservices) tương ứng.

Đối với luồng xử lý trí tuệ nhân tạo, API Gateway vận hành một cơ chế giao tiếp bất đồng bộ thông qua Apache Kafka. Ngay khi tiếp nhận một yêu cầu truy vấn bằng ngôn ngữ tự nhiên, Gateway đóng gói dữ liệu và đẩy vào topic nl2sql.requests. Khi chuỗi tác tử AI xử lý xong và trả về mã lệnh SQL chuẩn xác, Gateway nhận kết quả và đẩy tiếp vào topic query.requests, yêu cầu Query Service tiến hành thực thi câu lệnh SQL đó lên cơ sở dữ liệu mục tiêu. Xuyên suốt vòng đời, hệ thống theo dõi từng tiến trình thông qua các mã định danh (correlation_id).

Bên cạnh chức năng điều phối luồng tin nhắn, API Gateway còn gánh vác trọng trách bảo mật cốt lõi là quản lý Kho lưu trữ kết nối (Connection Store). Toàn bộ các thông số cấu hình kết nối nhạy cảm (Connection Strings, địa chỉ IP, mật khẩu) đều không bao giờ được lưu trữ dưới dạng văn bản thô mà được tiếp nhận, lưu trữ và giải mã bằng một khóa bảo mật (Encryption Key) chuyên dụng dựa trên chuẩn mã hóa AES.

*Hình 4.2. Giao diện người dùng (Frontend) tương tác với dịch vụ Connection Store*

### 4.2.2. NL2SQL Service (AI Pipeline)

Được ví như "bộ não" trí tuệ nhân tạo của toàn bộ dự án, Dịch vụ NL2SQL đóng vai trò then chốt trong việc thấu hiểu và chuyển hóa ý định của người dùng thành các truy vấn cơ sở dữ liệu chính xác. Hệ thống triển khai một chuỗi xử lý đa tác vụ (Multi-Agent Pipeline) bao gồm 3 tác nhân (Agents) chuyên biệt hoạt động theo hình thức dây chuyền khép kín, được vận hành thông qua các framework như LangChain hay CrewAI.

Mở đầu cho chuỗi quy trình là Architect Agent (hay Schema Analyst). Tác tử này tiếp nhận toàn bộ cấu trúc siêu dữ liệu (Metadata schema) để phân tích sâu vào cấu trúc của từng bảng và các mối quan hệ ràng buộc giữa chúng. Architect Agent ánh xạ ý định bằng ngôn ngữ tự nhiên vào lược đồ dữ liệu thực tế, qua đó loại bỏ hoàn toàn rủi ro AI tự bịa đặt (hallucination) các thông tin không tồn tại.

SQL Generator Agent tiếp quản bản thiết kế truy vấn và chuyển đổi thành các câu lệnh SQL chuẩn mực. Điểm vượt trội của tác tử này là khả năng linh hoạt sinh ra các câu lệnh tối ưu hóa riêng biệt cho cả PostgreSQL lẫn MongoDB. Bên cạnh đó, tác tử này còn thực hiện nhiệm vụ dịch ngược câu lệnh sang ngôn ngữ tự nhiên tiếng Việt để giải thích logic một cách minh bạch cho người dùng cuối.

Bước cuối cùng và cũng là chốt chặn quan trọng nhất thuộc về Validator Agent. Trước khi bất kỳ câu lệnh SQL nào được phép trả về cho API Gateway để định tuyến thực thi, tác tử kiểm duyệt này tiến hành rà soát lại toàn bộ logic của câu lệnh. Validator Agent thực thi nghiêm ngặt các chính sách bảo mật của hệ thống bằng cách xác nhận câu lệnh tuân thủ nguyên tắc "Chỉ đọc" (Read-only).

### 4.2.3. Query Service (Execution Service)

Đóng vai trò là "động cơ dữ liệu" (Data Engine), Query Service được thiết kế với sự chú trọng tuyệt đối vào khả năng mở rộng kết nối và cơ chế bảo vệ an toàn. Dịch vụ này nổi bật với khả năng hỗ trợ đa cơ sở dữ liệu, cho phép thực thi linh hoạt các truy vấn trên cả PostgreSQL (Supabase) lẫn MongoDB.

Nhằm thiết lập một "vùng đệm an toàn" (Zero-Risk Proxy), Query Service vận hành một cơ chế kiểm duyệt bảo mật 4 lớp (4-Layer Validation) vô cùng khắt khe:

- Lớp 1 - Enforcement: Thực thi nghiêm ngặt nguyên tắc "Chỉ đọc", chỉ cho phép chạy các câu lệnh SELECT hoặc WITH (CTE).
- Lớp 2 - Keyword Filtering: Tự động quét và chặn đứng mọi từ khóa có nguy cơ can thiệp hoặc phá hủy dữ liệu (DML/DDL) như DROP, DELETE, UPDATE, ALTER hay TRUNCATE.
- Lớp 3 - Pattern Detection: Rà soát chặt chẽ để phát hiện các mẫu tấn công SQL Injection tinh vi, loại bỏ các đoạn mã chú thích (--, /*) và chặn việc gọi các hàm thực thi hệ thống trái phép.
- Lớp 4 - Multi-statement Blocking: Vô hiệu hóa hoàn toàn các nỗ lực đính kèm mã độc bằng cách chặn đứng việc thực thi nhiều câu lệnh cùng lúc thông qua dấu chấm phẩy (;).

Song song với đó, Query Service tích hợp cơ chế làm sạch dữ liệu (Sanitization) kết hợp ép tài nguyên (Hard Limit) tự động: tự động làm sạch cú pháp SQL và bắt buộc nối thêm mệnh đề LIMIT vào cuối mỗi truy vấn, giúp kiểm soát chặt chẽ khối lượng dữ liệu trả về và loại bỏ hoàn toàn rủi ro vắt kiệt bộ nhớ (RAM) của máy chủ.

### 4.2.4. Quản lý Lịch sử và Audit Trail

Để đảm bảo tính minh bạch, hỗ trợ đối soát dữ liệu (Audit) và tối ưu hóa hiệu năng vận hành, hệ thống Agent SQL được thiết lập một cơ chế quản lý lịch sử và lưu vết kiểm toán tự động, khép kín cho mọi thao tác truy vấn.

Về khía cạnh theo dõi và giám sát (Tracking), mỗi khi một yêu cầu được gửi đi, hệ thống tự động lưu trữ toàn vẹn chuỗi thông tin bao gồm: câu hỏi gốc bằng ngôn ngữ tự nhiên, mã lệnh SQL chuẩn xác do AI sinh ra, phần văn bản giải thích logic của AI, mốc thời gian thực thi và chi phí Token tiêu thụ từ các LLM.

Một điểm sáng về mặt kỹ thuật là tính năng kiểm soát phiên bản (Version Control) dành riêng cho các đoạn mã SQL. Hệ thống lưu trữ song song hai phiên bản: câu lệnh nguyên bản ban đầu (sql_original) và câu lệnh đã qua tinh chỉnh (sql_manual), đi kèm với tham số đánh dấu nguồn gốc (source=ai hoặc source=manual). Việc đối chiếu hai phiên bản này tạo ra một nguồn dữ liệu tham khảo quý giá giúp đội ngũ phát triển đánh giá chính xác năng lực thực tế của AI Agent.

Cuối cùng, hệ thống tích hợp lớp ghi nhận hiệu năng (Performance Logging): tự động ghi lại thời gian thực thi tính bằng mili-giây (duration_ms) cùng với tổng số dòng dữ liệu trả về (row_count). Bộ dữ liệu kiểm toán hiệu năng này giúp đội ngũ DBA nhanh chóng phát hiện các truy vấn bất thường và cung cấp căn cứ để phát triển các cơ chế lưu trữ bộ nhớ đệm (Cache) tối ưu trong tương lai.

## 4.3. Kết quả đạt được và Đánh giá

### 4.3.1. Kết quả về mặt chức năng

Sau quá trình triển khai và đưa vào vận hành, hệ thống Agent SQL đã đạt được những kết quả ấn tượng trên nhiều phương diện. Thành tựu nổi bật nhất là độ chính xác cao trong việc chuyển đổi NL2SQL. Kiến trúc chuỗi 3 tác tử AI (Architect, SQL Generator, Validator) giúp nền tảng có khả năng xử lý xuất sắc các câu hỏi phân tích dữ liệu phức tạp, bao gồm những truy vấn đòi hỏi phải kết nối chéo (JOIN) từ 4 đến 5 bảng dữ liệu khác nhau. Đáng chú ý, tỷ lệ sinh mã chuẩn xác của hệ thống đạt mức trên 90%.

Nền tảng còn mang đến trải nghiệm mượt mà và tương tác cao cho người dùng cuối. Giao diện không gian làm việc được thiết kế tối ưu với tính năng SQL Playground có hỗ trợ đánh dấu cú pháp chuyên nghiệp (SQL Syntax Highlighting). Tiện ích này trao quyền cho những người dùng có chuyên môn trực tiếp xem xét, phát hiện và sửa lỗi câu lệnh SQL do AI sinh ra ngay trên trình soạn thảo.

Nhằm giải quyết bài toán "hộp đen" thường gặp ở các ứng dụng AI, dự án đã triển khai thành công tính năng Visual Agent Pipeline (Trực quan hóa chuỗi tác tử). Thông qua cơ chế theo dõi trạng thái trung gian (Intermediate Tracking), người dùng có thể trực tiếp quan sát từng bước lập luận và xử lý của các AI Agent ngay trên giao diện hệ thống.

Cuối cùng, ở khía cạnh vận hành hạ tầng, hệ thống đảm bảo tiêu chuẩn quản lý kết nối an toàn tuyệt đối. Các quản trị viên và người dùng có thể linh hoạt thiết lập thêm nhiều kết nối đến các cơ sở dữ liệu khác nhau nhờ nền tảng tích hợp cơ chế mã hóa chuẩn AES (Fernet AES-128), tự động mã hóa toàn bộ chuỗi kết nối và mật khẩu trước khi lưu trữ vào hệ thống.

*Hình 4.3. Giao diện chính của ứng dụng Data Bridge hỗ trợ truy vấn dữ liệu bằng ngôn ngữ tự nhiên*  
*Hình 4.4. Hệ thống hỗ trợ hiển thị trực quan cấu trúc dữ liệu (Metadata visualization)*  
*Hình 4.5. Xem danh sách bảng và sơ đồ liên kết (Schema Diagram)*  
*Hình 4.6. Quản lý tài khoản và định danh người dùng*

### 4.3.2. Kết quả kiểm thử hiệu năng (K6 Load Test)

Để đánh giá năng lực vận hành thực tế, hệ thống Agent SQL đã trải qua các đợt kiểm thử hiệu năng khắt khe. Về mặt tốc độ phản hồi (Response Time), hệ thống ghi nhận thời gian xử lý trung bình chỉ ở mức 1.5 giây cho toàn bộ luồng tác vụ chuyển đổi NL2SQL. Con số 1.5 giây này đã bao hàm trọn vẹn cả khoảng thời gian chờ đợi hệ thống kết nối, gọi và tiếp nhận kết quả từ các API của LLM bên thứ ba. Đạt được thời gian phản hồi thấp như vậy trong bối cảnh phải vận hành một chuỗi Multi-Agent Pipeline phức tạp là một chỉ số rất ấn tượng.

Bên cạnh tốc độ phản hồi tối ưu, sức mạnh và độ đàn hồi của hệ thống còn được thể hiện rõ nét qua sự bền bỉ của kiến trúc điều phối tin nhắn. Hệ thống tin nhắn Apache Kafka (chạy ở chế độ KRaft) giúp nền tảng duy trì trạng thái vận hành cực kỳ ổn định, ngay cả trong những tình huống khắc nghiệt khi dịch vụ NL2SQL hoặc Query Service bị quá tải và gặp độ trễ lớn. Kafka hoạt động như một "bộ đệm" an toàn để tiếp nhận, lưu trữ và xếp hàng các yêu cầu, giúp cổng giao tiếp API Gateway luôn được giải phóng kịp thời.

*Hình 4.7. Kafka UI - Giao diện giám sát Apache Kafka theo thời gian thực*

### 4.3.3. Kết quả kiểm thử bảo mật

Trong quá trình phát triển và triển khai hệ thống Agent SQL, vấn đề an toàn phần mềm luôn được đặt lên hàng đầu và được thiết lập như một tiêu chuẩn "chặn đứng" (blocker) tuyệt đối, dưới sự kiểm soát tự động khắt khe của tác tử chuyên trách DevSecOps Expert Agent. Về phương diện rà soát lỗ hổng, hệ thống đã ghi nhận kết quả kiểm thử Trivy Scan xuất sắc: hoàn toàn không tồn tại bất kỳ lỗ hổng nào ở mức độ nghiêm trọng ("Critical") bên trong các dịch vụ xử lý cốt lõi (Backend). Thành quả này thỏa mãn trọn vẹn tiêu chuẩn chất lượng (QA Standard) mang tính bắt buộc của dự án.

Bên cạnh việc quét lỗ hổng ở trạng thái tĩnh, kiến trúc bảo mật còn được gia cố mạnh mẽ ở cấp độ thực thi (Runtime Security). Dự án áp dụng triệt để nguyên tắc đặc quyền tối thiểu: 100% các dịch vụ khi được khởi chạy dưới dạng Docker Container đều bị cấm tuyệt đối việc sử dụng quyền quản trị viên (root) mặc định, thay vào đó chỉ hoạt động dưới quyền của tài khoản người dùng thông thường có tên là appuser. Cơ chế Non-root Execution này đảm bảo rằng ngay cả khi tin tặc lợi dụng được một kẽ hở nào đó bên trong vùng chứa, chúng cũng không thể chiếm quyền kiểm soát máy chủ hạ tầng bên ngoài.

## 4.4. Đánh giá chung

Sau quá trình triển khai và đánh giá toàn diện, hệ thống Agent SQL đã chứng minh được tính khả thi và mang lại nhiều ưu điểm vượt trội. Việc áp dụng kiến trúc vi dịch vụ (Microservices) tách biệt đã mang lại sự linh hoạt tối đa, cho phép đội ngũ kỹ sư dễ dàng mở rộng, cập nhật hoặc thay thế từng thành phần AI một cách độc lập mà không làm gián đoạn đến hoạt động của toàn bộ nền tảng.

Khía cạnh an toàn thông tin được hệ thống đặt lên hàng đầu và thiết lập bảo vệ xuyên suốt từ tầng lưu trữ cho đến tầng thực thi. Ở lớp lưu trữ, toàn bộ thông số kết nối cơ sở dữ liệu nhạy cảm đều được mã hóa bằng tiêu chuẩn Fernet (AES-128). Khi tiến vào tầng thực thi, các truy vấn bắt buộc phải đi qua cơ chế kiểm duyệt đa lớp (Validation) của Query Service. Thêm vào đó, điểm mạnh của nền tảng còn nằm ở khả năng hỗ trợ truy xuất linh hoạt trên đa dạng các nguồn dữ liệu, đáp ứng tốt từ PostgreSQL đến MongoDB.

Mặc dù sở hữu nhiều ưu điểm, hệ thống hiện tại vẫn phải đối mặt với một số hạn chế nhất định. Thách thức lớn nhất là bài toán kiểm soát ngân sách vận hành. Việc duy trì năng lực phân tích thông qua việc tích hợp các LLM cao cấp như GPT-4o, Claude 3.5 Sonnet hay Gemini 1.5 Pro có thể dẫn đến sự gia tăng đột biến về chi phí gọi API, đặc biệt khi số lượng truy vấn từ người dùng tăng mạnh.

Để khắc phục triệt để bài toán này, định hướng phát triển sắp tới cần ưu tiên nghiên cứu và tối ưu hóa thêm cơ chế bộ nhớ đệm ngữ nghĩa (Semantic Cache), kết hợp cùng kỹ thuật nhận diện vân tay truy vấn (Query Fingerprinting). Cơ chế thông minh này sẽ cho phép hệ thống nhận biết và tái sử dụng ngay lập tức các kết quả từ những truy vấn có nội dung hoặc ngữ nghĩa tương tự đã từng được thực thi trước đó.

---

# CHƯƠNG 5. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 5.1. Kết luận

Dự án Agent SQL đã khép lại với những kết quả đáng ghi nhận, hoàn thành xuất sắc mục tiêu ban đầu là xây dựng một nền tảng phân tích dữ liệu tự phục vụ (Self-service Analytics Platform) dựa trên sức mạnh của trí tuệ nhân tạo. Hệ thống đã chứng minh được tính hiệu quả khi cho phép người dùng khai thác các cơ sở dữ liệu phức tạp thông qua giao tiếp bằng ngôn ngữ tự nhiên (NL2SQL) với độ chính xác cao, tự động chuyển đổi các câu hỏi thành truy vấn cơ sở dữ liệu.

Một trong những thành tựu cốt lõi và quan trọng nhất của dự án là việc thiết lập thành công mô hình "Vùng đệm an toàn" (Zero-Risk Proxy). Mô hình này giải quyết triệt để bài toán đánh đổi giữa sự tiện lợi cho người dùng và tính toàn vẹn của hệ thống. Cơ sở dữ liệu gốc được bảo vệ tuyệt đối thông qua cơ chế lọc SQL chỉ đọc (Read-only Proxy), tự động chặn đứng và từ chối mọi câu lệnh có nguy cơ can thiệp vào dữ liệu ngay từ tầng Backend. Đồng thời, hệ thống còn áp dụng nghiêm ngặt các quy tắc giới hạn tài nguyên như tự động chèn mệnh đề LIMIT và thiết lập thời gian thực thi tối đa (Timeout) cho mỗi truy vấn.

Về mặt kỹ thuật, dự án đã ứng dụng thành công kiến trúc phối hợp Đa tác tử (Multi-Agent Orchestration) kết hợp với hệ thống vi dịch vụ (Microservices) hiện đại. Thay vì xử lý nguyên khối, hệ thống hoạt động như một dây chuyền công nghiệp với các AI Agent chuyên trách (SQL Agent, QA Expert Agent và DevSecOps Expert Agent) phối hợp nhịp nhàng để phân tích cấu trúc dữ liệu, sinh mã, kiểm thử tự động và rà soát bảo mật. Toàn bộ kiến trúc vi dịch vụ được điều phối linh hoạt thông qua hệ thống luồng sự kiện (Event-Driven) sử dụng Apache Kafka cho các tác vụ AI tốn thời gian, song hành cùng giao tiếp đồng bộ qua REST API để đảm bảo tốc độ phản hồi tức thì cho luồng tải dữ liệu Dashboard.

Không chỉ mạnh mẽ ở nền tảng xử lý cốt lõi, Agent SQL còn mang lại trải nghiệm tương tác giữa người và máy tối ưu thông qua một giao diện người dùng cao cấp. Được phát triển trên nền tảng Next.js hiện đại, giao diện áp dụng triệt để phong cách thiết kế Glassmorphism với màu sắc sống động và các hiệu ứng mờ tinh tế. Khả năng tự động chuyển đổi dữ liệu từ dạng bảng sang các biểu đồ trực quan chỉ với một thao tác cũng góp phần làm cho việc đọc hiểu dữ liệu trở nên thân thiện hơn bao giờ hết.

Nhìn chung, những kết quả kỹ thuật kể trên đã hội tụ lại để tạo ra giá trị to lớn cho doanh nghiệp, hiện thực hóa thành công tầm nhìn "Bình dân hóa dữ liệu" (Democratizing data). Giải pháp này đã xóa bỏ hoàn toàn rào cản kỹ thuật, trao quyền tự phục vụ dữ liệu cho các phòng ban nghiệp vụ (Business, PM, Data Analyst), giúp họ tăng tốc độ ra quyết định dựa trên số liệu thực tế mà không phải chờ đợi.

## 5.2. Những hạn chế còn tồn tại (Limitations)

Mặc dù hệ thống Agent SQL đã đạt được những thành tựu đáng kể, giải pháp hiện tại vẫn còn tồn tại một số hạn chế nhất định về mặt kỹ thuật và phạm vi ứng dụng cần được khắc phục trong các phiên bản tiếp theo.

**Hạn chế thứ nhất - Vấn đề độ trễ (Latency):** Do trái tim của hệ thống phụ thuộc hoàn toàn vào các LLM như Google Gemini hay GPT-4o Mini để phân tích ngữ nghĩa và sinh mã SQL, thời gian phản hồi tự nhiên sẽ kéo dài hơn so với các phương pháp truy xuất truyền thống. Mặc dù kiến trúc đã ứng dụng Apache Kafka để điều phối các tác vụ AI theo dạng bất đồng bộ nhằm chống treo hệ thống, nhưng cơ chế truyền tải tin nhắn qua Message Broker này vô hình trung lại tạo ra một khoảng thời gian chờ nhất định trước khi luồng dữ liệu được xử lý xong và trả về cho giao diện Frontend.

**Hạn chế thứ hai - Khả năng xử lý logic nghiệp vụ phức tạp:** Ở thời điểm hiện tại, các AI Agent chủ yếu phân tích và sinh mã dựa trên cấu trúc vật lý của cơ sở dữ liệu (Database Schema). Do chưa được trang bị một lớp ngữ nghĩa (Semantic Layer) hay từ điển thuật ngữ chuyên sâu, AI đôi khi sẽ gặp khó khăn hoặc hiểu sai ý định của người dùng khi họ sử dụng các từ lóng hay thuật ngữ kinh doanh nội bộ. Sự thiếu hụt các quy tắc logic nghiệp vụ ngầm định này có thể dẫn đến việc AI sinh ra câu lệnh SQL đúng về mặt cú pháp nhưng lại sai lệch về mặt ý nghĩa kinh doanh.

**Hạn chế thứ ba - Phạm vi hỗ trợ hệ quản trị cơ sở dữ liệu còn hạn hẹp:** Toàn bộ kiến trúc cốt lõi hiện đang được tối ưu hóa chuyên biệt và hoạt động tốt nhất trên nền tảng PostgreSQL/Supabase. Hệ thống Agent SQL hiện chưa được mở rộng hỗ trợ để kết nối trực tiếp với các hệ quản trị cơ sở dữ liệu doanh nghiệp phổ biến khác như Microsoft SQL Server, Oracle hay MySQL.

## 5.3. Hướng phát triển trong tương lai (Future Work)

Định hướng chiến lược dài hạn của dự án là nâng cấp Agent SQL từ một công cụ chuyển đổi ngôn ngữ tự nhiên đơn thuần trở thành một Nền tảng Phân tích Dữ liệu Thông minh (Agentic Data Intelligence Platform).

**Nâng cao năng lực AI:** Hệ thống sẽ được nâng cấp khả năng tương tác với tính năng Hội thoại đa bước (Multi-turn Conversation). AI Agent sẽ được trang bị bộ nhớ ngữ cảnh (Context memory) để lưu trữ chuỗi hội thoại, cho phép người dùng đặt các câu hỏi nối tiếp nhau một cách tự nhiên. Dự án sẽ xây dựng một Lớp ngữ nghĩa doanh nghiệp (Semantic Layer and Knowledge Graph) sử dụng cơ sở dữ liệu Vector (như pgvector). Đặc biệt, năng lực AI sẽ được đẩy lên tầm cao mới với tính năng Kể chuyện bằng dữ liệu (AI-Powered Data Insights and Narrative), sau khi nhận kết quả truy vấn, AI sẽ tự động phân tích để đưa ra các đoạn văn bản nhận xét, tóm tắt các điểm nhấn và xu hướng quan trọng nhất.

**Tối ưu hóa và Mở rộng:** Nền tảng sẽ vượt ra khỏi giới hạn của một cơ sở dữ liệu duy nhất thông qua cơ chế Truy vấn đa nguồn (Federated Querying). Bằng việc tích hợp các engine xử lý tốc độ cao như DuckDB tại lớp trung gian, người dùng có thể linh hoạt kết hợp dữ liệu từ Database hệ thống với các tệp tin bên ngoài như Excel, CSV. Hơn nữa, AI Agent sẽ được bổ sung khả năng Tự tối ưu SQL (SQL Performance Self-Optimization): tự động đọc và phân tích các báo cáo thực thi (EXPLAIN ANALYZE) để đề xuất giải pháp viết lại mã lệnh hiệu quả hơn hoặc khuyên quản trị viên bổ sung thêm các Index cần thiết.

**Tính năng hướng người dùng:** Giao diện hệ thống sẽ được nâng cấp thành một Dashboard tương tác toàn diện. Người dùng có thể tự do lưu các truy vấn phổ biến thành các biểu đồ, kéo thả các widget để tạo thành bảng điều khiển cá nhân hóa, đồng thời sử dụng các bộ lọc động để thu hẹp phạm vi dữ liệu. Trải nghiệm người dùng còn được nâng tầm với hệ thống Cảnh báo chủ động (Proactive Alerting), cho phép thiết lập các mốc theo dõi hoàn toàn bằng ngôn ngữ tự nhiên như "Báo cho tôi qua Slack nếu doanh thu hôm nay giảm quá 20%".

**Hạ tầng và Bảo mật:** Nền tảng sẽ triển khai công nghệ OpenTelemetry để theo dõi vết (tracing) toàn diện, giúp quản trị viên giám sát chặt chẽ luồng dữ liệu đi từ API Gateway qua các dịch vụ NL2SQL và Query Service. Bên cạnh đó, để đáp ứng tiêu chuẩn bảo mật tối đa, dự án sẽ lên kế hoạch thử nghiệm triển khai các mô hình LLM mã nguồn mở (như Llama 3) chạy hoàn toàn trên hạ tầng máy chủ riêng (on-premise), đảm bảo dữ liệu doanh nghiệp không bao giờ phải truyền tải ra bên ngoài hệ thống Internet.

---

# TÀI LIỆU THAM KHẢO

1. FastAPI Documentation. "FastAPI framework, high performance, easy to learn, fast to code, ready for production." https://fastapi.tiangolo.com. Accessed: May 16, 2026.
2. Next.js 14 Documentation. "The React Framework for the Web." Vercel. https://nextjs.org/docs. Accessed: May 16, 2026.
3. Apache Kafka Documentation. "A distributed streaming platform." The Apache Software Foundation. https://kafka.apache.org/documentation. Accessed: May 16, 2026.
4. Supabase Documentation. "The Open Source Firebase Alternative (PostgreSQL, Auth, Edge Functions)." https://supabase.com/docs. Accessed: May 16, 2026.
5. Google Gemini API Documentation. "Build with Gemini models on Google AI Studio." Google for Developers. https://ai.google.dev/docs. Accessed: May 16, 2026.
6. CrewAI Framework Documentation. "Cutting-edge framework for orchestrating role-playing, autonomous AI agents." https://docs.crewai.com. Accessed: May 16, 2026.
7. LangChain Documentation. "Building applications with LLMs through composability." https://python.langchain.com/docs. Accessed: May 16, 2026.
8. T. Yu et al. "Spider: A Large-Scale Hierarchical Semantic Parsing and Text-to-SQL Dataset on Cross-Domain Databases." Proceedings of the 2018 Conference on Empirical Methods in Natural Language Processing (EMNLP), 2018.
9. OWASP SQL Injection Prevention Cheat Sheet. "SQL Injection Prevention Cheat Sheet." OWASP Foundation. https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html. Accessed: May 16, 2026.
10. Trivy Documentation. "A Comprehensive Security Scanner for Containers and other Artifacts." Aqua Security. https://aquasecurity.github.io/trivy. Accessed: May 16, 2026.
11. k6 Performance Testing Documentation. "Open-source load testing tool and SaaS for engineering teams." Grafana Labs. https://k6.io/docs. Accessed: May 16, 2026.
12. Docker Documentation. "Run your app as a non-root user." https://docs.docker.com/develop/develop-images/instructions. Accessed: May 16, 2026.
13. OpenRouter Documentation. "The Unified Interface for LLMs." https://openrouter.ai/docs. Accessed: May 16, 2026.
14. Psycopg2 Documentation. "PostgreSQL adapter for Python." https://www.psycopg.org/docs. Accessed: May 16, 2026.