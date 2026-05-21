# CHƯƠNG 2. CƠ SỞ LÝ THUYẾT

## 2.1. Mô hình ngôn ngữ lớn (LLM) và các tương tác

Trong kỷ nguyên của Trí tuệ nhân tạo sinh tạo (Generative AI), các Mô hình ngôn ngữ lớn (Large Language Models - LLM) đóng vai trò là hạt nhân cốt lõi trong việc thấu hiểu, suy luận và xử lý ngôn ngữ tự nhiên. Việc áp dụng các mô hình này vào bài toán truy vấn cơ sở dữ liệu đòi hỏi hệ thống phải tích hợp nhiều kỹ thuật tương tác đặc thù nhằm tối ưu hóa độ chính xác, tính an toàn và khả năng tự động hóa luồng công việc.

### 2.1.1. Sự tích hợp đa dạng các Mô hình ngôn ngữ lớn

Hệ thống Agent SQL được thiết kế với kiến trúc vi dịch vụ linh hoạt để không phụ thuộc vào một mô hình AI đơn lẻ, mà tận dụng sức mạnh từ nhiều nền tảng tiên tiến phù hợp với từng nhiệm vụ chuyên biệt:

*   **Google Gemini Ecosystem:** Tích hợp sâu rộng thông qua bộ công cụ phát triển phần mềm (SDK) `google-genai` mới nhất. Hệ thống hỗ trợ đa dạng các phiên bản từ Gemini 2.5 Pro (tối ưu hóa cho các lập luận phức tạp), Gemini 2.5 Flash (đáp ứng tốc độ xử lý nhanh), cho đến các bản thử nghiệm tối tân như Gemini 3.1 Pro Preview và Gemini 3.5 Flash nhằm nâng cao khả năng thấu hiểu ngữ nghĩa và cải thiện chất lượng sinh câu lệnh truy vấn.
*   **OpenRouter API Gateway:** Đóng vai trò như một cổng giao tiếp thống nhất, tương thích hoàn toàn với tiêu chuẩn OpenAI SDK. Thông qua cổng kết nối này, hệ thống có thể điều phối linh hoạt và khai thác các mô hình ngôn ngữ hàng đầu khác như GPT-4o Mini để xử lý cả văn bản và hình ảnh đa phương thức (Multimodal).
*   **Groq API & Whisper Model:** Tích hợp Groq API để ứng dụng mô hình mã nguồn mở Whisper trong việc chuyển đổi âm thanh sang văn bản (Speech-to-Text) với tốc độ cao, hỗ trợ tối đa cho luồng tìm kiếm bằng giọng nói trên giao diện người dùng.

### 2.1.2. Kỹ nghệ câu lệnh (Prompt Engineering) và Chuẩn hóa JSON

Để các mô hình ngôn ngữ lớn có thể vận hành trơn tru trong một hệ thống tự động không có sự can thiệp của con người, Prompt Engineering (Kỹ nghệ câu lệnh) là yếu tố mang tính quyết định. Do bản chất LLM thường có xu hướng phản hồi bằng các đoạn hội thoại dài dòng hoặc định dạng markdown tự do, hệ thống phải áp dụng các quy tắc kiểm soát đầu ra cực kỳ nghiêm ngặt thông qua kỹ thuật thiết lập định dạng phản hồi (Structured Outputs).

Hệ thống ép buộc các tác tử AI phải phản hồi ở định dạng JSON thuần túy (JSON Mode) tuân thủ cấu trúc Pydantic Schema đã được định nghĩa ở Backend. Cụ thể:
*   **Gatekeeper Agent:** Phải phản hồi cấu trúc JSON chứa các trường xác định độ rõ ràng (`is_clear`), lý do không rõ ràng (`ambiguity_reason`) và danh sách gợi ý làm rõ câu hỏi (`clarification_suggestions`).
*   **Architect Agent:** Xuất ra JSON chứa ý định người dùng (`intent`), danh sách bảng cần dùng (`selected_tables`), gợi ý liên kết (`join_needed`), các phép toán gom cụm (`aggregation`) và một kế hoạch truy vấn chi tiết (`query_plan`).
*   **SQL Generator Agent:** Phản hồi JSON chứa chính xác mã lệnh SQL (`sql_query`) và đoạn giải thích logic trích xuất (`explanation`).
*   **Validator Agent:** Trả về kết quả đánh giá tính hợp lệ (`is_valid`), tính an toàn (`is_safe`), các vấn đề phát hiện (`issues`), gợi ý sửa đổi (`suggestions`), kiểm duyệt an toàn (`safety_check`) và mã lệnh đã được sửa lỗi (`corrected_sql`).

System Prompts cũng được thiết lập các quy tắc cứng (Hard Constraints) nhằm cấm tuyệt đối việc sử dụng dấu chấm phẩy (`;`) và chặn đứng tất cả các câu lệnh DDL/DML gây nguy hại hệ thống.

### 2.1.3. Kỹ thuật Grounding và Cơ chế giảm thiểu Ảo giác AI (Hallucination)

Một trong những thách thức lớn nhất khi áp dụng AI vào bài toán NL2SQL là tình trạng ảo giác AI (Hallucination) – hiện tượng mô hình tự suy diễn hoặc tự tạo ra các bảng, cột dữ liệu không hề tồn tại trong hệ thống. Để khắc phục triệt để, dự án Agent SQL áp dụng hai cơ chế Grounding (Neo đậu thông tin) bổ trợ lẫn nhau:

1.  **Dynamic Schema Retrieval & Pruning (SchemaRetriever):** Thay vì đưa toàn bộ lược đồ cơ sở dữ liệu khổng lồ vào ngữ cảnh của LLM (gây lãng phí token và làm giảm khả năng tập trung của mô hình), hệ thống sử dụng module `SchemaRetriever` để phân tích câu hỏi của người dùng và lọc động cấu trúc cơ sở dữ liệu. Module này chỉ giữ lại những bảng và cột có khả năng liên quan cao nhất làm ngữ cảnh đầu vào (Semantic Schema Pruning), giúp mô hình tập trung tối đa vào thông tin thực tế.
2.  **Validator Guardrail:** Tác nhân Validator đóng vai trò như một người kiểm định độc lập, đối chiếu mã SQL được tạo ra với danh sách các bảng và cột thực tế đã được cached từ Query Service. Mọi tên bảng hoặc cột không khớp với lược đồ thực tế đều bị phát hiện ngay lập tức, kích hoạt quy trình sửa lỗi tự động hoặc từ chối thực thi để bảo vệ tính toàn vẹn của hệ thống.

### 2.1.4. Lớp ngữ nghĩa (Semantic Layer) và Tìm kiếm tăng cường ngữ cảnh (RAG)

Nhằm giúp AI thấu hiểu sâu sắc các logic nghiệp vụ đặc thù của doanh nghiệp (ví dụ: hiểu "khách hàng VIP" là khách hàng có tổng chi tiêu trên 10 triệu đồng), hệ thống áp dụng kỹ thuật tạo lập vector nhúng (Embeddings) kết hợp cùng phương pháp Tìm kiếm tăng cường ngữ cảnh (Retrieval-Augmented Generation - RAG).

*   **Embeddings Model:** Sử dụng các mô hình nhúng chuyên dụng như `text-embedding-3-large` hoặc `text-embedding-3-small` thông qua cổng OpenRouter.
*   **Glossary & Semantic Mapping:** Các định nghĩa nghiệp vụ và thuật ngữ kinh doanh (Glossary) được vector hóa và lưu trữ trong cơ sở dữ liệu hỗ trợ tìm kiếm không gian (như PostgreSQL với extension `pgvector`).
*   **Workflow:** Trước khi câu hỏi của người dùng được chuyển tới hệ thống đa tác tử, API Gateway sẽ tự động thực hiện một truy vấn tìm kiếm tương đồng (Cosine Similarity) trên cơ sở dữ liệu Vector để tìm ra các định nghĩa nghiệp vụ liên quan nhất. Các thông tin ngữ nghĩa này sau đó được bổ sung trực tiếp vào ngữ cảnh đầu vào của Architect Agent, giúp AI sinh mã lệnh SQL có logic chính xác tuyệt đối với nghiệp vụ thực tế của doanh nghiệp.

*Hình 2.1. Kiến trúc tìm kiếm tăng cường ngữ cảnh kết hợp Lớp ngữ nghĩa (RAG & Semantic Layer)*

---

## 2.2. Bài toán NL2SQL và Multi-Agent Pipeline

Bài toán chuyển đổi ngôn ngữ tự nhiên sang câu lệnh truy vấn dữ liệu (Natural Language to SQL - NL2SQL) là thách thức cốt lõi của hệ thống, hướng tới mục tiêu trao quyền tự phục vụ phân tích dữ liệu cho người dùng phi kỹ thuật. Nếu chỉ sử dụng một mô hình AI duy nhất (Single-Agent) đảm nhận toàn bộ luồng công việc, hệ thống rất dễ gặp phải các hạn chế về ảo giác AI và lỗ hổng bảo mật nghiêm trọng.

*Hình 2.2. Tổng quan mô hình kiến trúc Đa tác tử (Multi-Agent Pipeline)*

### 2.2.1. Tổng quan Kiến trúc Đa tác vụ (Multi-Agent Pipeline)

Để vượt qua các giới hạn của phương pháp truyền thống, Agent SQL đã thiết kế và triển khai một quy trình đa tác tử chuyên biệt (Multi-Agent Pipeline) hoạt động tuần tự và chặt chẽ. Thay vì xử lý nguyên khối, bài toán NL2SQL được chia nhỏ thành 5 bước xử lý bởi 5 tác tử AI độc lập, có nhiệm vụ chuyên biệt và tự giám sát chéo lẫn nhau:

```
[User Query] ──> [Gatekeeper Agent] ──> [Architect Agent] ──> [SQL Generator Agent]
                                                                        │
                                                                        ▼
[Execute Result] <── [Database] <── [Query Service] <── [Validator Agent] <── [Error Logs (if any)]
                                                             │
                                                             ▼ (Failed)
                                                    [SQL Repair Agent]
```

### 2.2.2. Tác nhân Gác cổng (Gatekeeper Agent)

Đóng vai trò là chốt chặn đầu tiên tại Backend, **Gatekeeper Agent** chịu trách nhiệm tiếp nhận câu hỏi thô từ người dùng cuối để đánh giá tính hợp lệ và độ rõ ràng:
*   **Nhiệm vụ:** Lọc bỏ các câu lệnh rác (gibberish), các đoạn hội thoại phi cơ sở dữ liệu (chuyện phiếm, câu hỏi triết học), hoặc các yêu cầu mập mờ, thiếu dữ kiện nghiêm trọng.
*   **Đầu ra:** Trả về một quyết định nhị phân. Nếu câu hỏi không đủ điều kiện xử lý, Gatekeeper Agent sẽ dừng toàn bộ Pipeline lập tức và cung cấp các gợi ý cụ thể (`clarification_suggestions`) để hướng dẫn người dùng làm rõ ý định, tránh làm lãng phí tài nguyên tính toán của các tác tử tiếp theo.

### 2.2.3. Tác nhân Phân tích Ý định (Architect Agent)

Đứng ở vị trí thứ hai trong chuỗi xử lý là **Architect Agent**, đóng vai trò như một chuyên viên phân tích nghiệp vụ và thiết kế cơ sở dữ liệu:
*   **Nhiệm vụ:** Phân tích ngữ nghĩa câu hỏi đã được làm sạch để trích xuất ra ý định truy vấn (`intent`). Tác nhân này đối chiếu yêu cầu của người dùng với lược đồ cơ sở dữ liệu (`schema`) đã được cắt tỉa, xác định chính xác danh sách các bảng cần thiết (`selected_tables`) và các cột tương ứng.
*   **Đầu ra:** Lập một bản kế hoạch truy vấn chi tiết (`query_plan`) dưới dạng cấu trúc JSON, định hình sẵn cách thức liên kết giữa các bảng (`JOIN`), điều kiện lọc dữ liệu (`WHERE`), Gom nhóm dữ liệu (`GROUP BY`), Sắp xếp (`ORDER BY`) và Giới hạn kết quả (`LIMIT`).

### 2.2.4. Tác nhân Sinh mã lệnh (SQL Generator Agent)

Tiếp nối quy trình, **SQL Generator Agent** đóng vai trò như một lập trình viên SQL chuyên nghiệp:
*   **Nhiệm vụ:** Tiếp nhận bản kế hoạch truy vấn JSON từ Architect Agent và tiến hành viết mã SQL thực tế (hoặc MQL đối với nguồn MongoDB). Tác nhân này được tối ưu hóa để viết mã nguồn PostgreSQL chuẩn xác, sử dụng các bí danh bảng (`Alias`) ngắn gọn, thiết lập các câu lệnh lồng nhau (`Subqueries`) hoặc biểu thức bảng chung (`Common Table Expressions - CTE`) một cách khoa học.
*   **Đầu ra:** Sinh ra mã câu lệnh SQL thô kèm theo một đoạn giải thích chi tiết (`explanation`) bằng ngôn ngữ tự nhiên để người dùng cuối có thể hiểu rõ logic hoạt động của câu lệnh trước khi chạy.

### 2.2.5. Tác nhân Kiểm định và Sửa lỗi (Validator Agent)

Đóng vai trò là "chốt chặn an ninh tối cao" của tầng AI, **Validator Agent** thực hiện quy trình kiểm tra toàn diện độc lập:
*   **Nhiệm vụ:** Đánh giá tính đúng đắn về mặt cú pháp (Syntax Validation) và tính an toàn về mặt bảo mật (Security Review) của câu lệnh SQL vừa được sinh ra. Tác nhân này rà soát kỹ lưỡng xem mã SQL có sử dụng bất kỳ bảng hoặc cột ảo giác nào không, kiểm tra các điều kiện `JOIN` có bị thiếu mệnh đề kết nối gây lỗi tích Cartesian hay không.
*   **Khả năng sửa lỗi (Self-Correction):** Nếu phát hiện các lỗi cú pháp nhỏ, Validator Agent không từ chối truy vấn ngay mà sẽ tự động chỉnh sửa, tối ưu hóa lại câu lệnh (`corrected_sql`) và cập nhật lại phần giải thích tương ứng (`corrected_explanation`).

### 2.2.6. Tác nhân Tự động Khắc phục (SQL Repair Agent)

Trong trường hợp câu lệnh vượt qua được lớp Validator AI nhưng khi gửi sang Query Service thực thi trên database lại gặp lỗi Runtime (do các lỗi logic sâu hoặc đặc thù của công cụ lưu trữ), hệ thống sẽ tự động kích hoạt **SQL Repair Agent**:
*   **Nhiệm vụ:** Tiếp nhận câu hỏi gốc của người dùng, câu lệnh SQL bị lỗi và nội dung chi tiết của log lỗi do Database trả về (`error_message`).
*   **Đầu ra:** Phân tích nguyên nhân gây lỗi Runtime (ví dụ: lỗi ép kiểu dữ liệu, lỗi phân biệt chữ hoa chữ thường trong tên cột, hoặc lỗi gom cụm) để thực hiện sửa đổi mã lệnh ngay lập tức. Câu lệnh sau khi được sửa đổi bởi Repair Agent sẽ được đưa quay ngược lại Validator Agent để kiểm định an toàn một lần nữa trước khi thực thi lại, tạo thành một vòng lặp tự sửa lỗi (Self-Healing Loop) khép kín vô cùng mạnh mẽ.

### 2.2.7. Các quy tắc an toàn cốt lõi trong luồng Đa tác vụ

Bên cạnh việc phân chia rõ ràng trách nhiệm của từng tác nhân, toàn bộ đường ống xử lý của hệ thống đa tác tử phải tuân thủ nghiêm ngặt một bộ quy tắc bảo mật chung, được truyền tải trực tiếp qua system prompts:
*   **Hợp đồng SELECT-Only:** Tuyệt đối cấm AI sinh ra bất kỳ câu lệnh nào làm thay đổi dữ liệu hoặc cấu trúc bảng (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`).
*   **Kiểm soát tài nguyên tự động:** Nếu người dùng không chỉ định giới hạn số dòng, AI bắt buộc phải tự động chèn thêm mệnh đề `LIMIT 100` để tránh gây nghẽn đường truyền và quá tải bộ nhớ.
*   **Cấm dấu chấm phẩy (`;`):** AI tuyệt đối không được chèn dấu chấm phẩy ở cuối câu lệnh để triệt tiêu hoàn toàn nguy cơ chèn đa truy vấn (Multi-statement Injection).
*   **Ràng buộc liên kết bảng:** Bắt buộc sử dụng `INNER JOIN` hoặc `LEFT JOIN` đi kèm mệnh đề `ON` rõ ràng trên các cột khóa ngoại, nghiêm cấm sử dụng truy vấn chéo (`Cross Join`) trên các bảng dữ liệu lớn.

---

## 2.3. Kiến trúc Microservices và Backend

Thay vì sử dụng kiến trúc monolithic (nguyên khối) truyền thống vốn dễ gây ảnh hưởng chéo và khó mở rộng, dự án Agent SQL được thiết kế và triển khai hoàn toàn dựa trên mô hình Microservices (kiến trúc vi dịch vụ) hiện đại. Mục tiêu cốt lõi là phân tách ranh giới bảo mật rõ ràng giữa việc xử lý ngôn ngữ bằng AI và việc thực thi câu lệnh trực tiếp trên cơ sở dữ liệu.

### 2.3.1. Các phân hệ vi dịch vụ lõi

Hệ thống được chia thành năm phân hệ dịch vụ hoạt động hoàn toàn độc lập dưới sự điều phối của Docker:

```
                  ┌─────────────────────────────────┐
                  │       Frontend (Next.js)        │
                  └────────────────┬────────────────┘
                                   │ (REST / Auth)
                                   ▼
                  ┌─────────────────────────────────┐
                  │       API Gateway (FastAPI)     │
                  └──────────┬─────────────┬────────┘
                             │             │
        (Kafka requests)     ▼             ▼  (REST proxy /import)
                         ┌───────┐     ┌──────────────┐
                         │ Kafka │     │Import Service│
                         └─┬───┬─┘     └──────┬───────┘
  (nl2sql.requests)        │   │              │
        ┌──────────────────┘   └──────────┐   │ (Write Metadata)
        ▼ (nl2sql.responses)              ▼   ▼
┌────────────────┐             ┌────────────────┐
│ NL2SQL Service │             │ Query Service  │
└────────────────┘             └────────┬───────┘
                                        │ (Read-Only Connection)
                                        ▼
                               ┌────────────────┐
                               │  Supabase DB   │
                               └────────────────┘
```

1.  **Frontend (Port 3000):** Giao diện tương tác người dùng xây dựng bằng Next.js 16 và React 19, cung cấp trải nghiệm phân tích tự phục vụ, màn hình hiển thị biểu đồ, lịch sử truy vấn và bảng điều khiển (Dashboard) động.
2.  **API Gateway (Port 8000):** Điểm tiếp nhận trung tâm của toàn bộ request từ Frontend. Gateway chịu trách nhiệm quản lý định danh người dùng (Supabase Auth Proxy), điều phối luồng bất đồng bộ qua hệ thống tin nhắn Apache Kafka, quản lý lưu trữ lịch sử truy vấn và đồng bộ hóa các luồng dữ liệu của Dashboard.
3.  **NL2SQL Service (Port 8002):** "Bộ não" xử lý AI của hệ thống, chứa đường ống Multi-Agent Pipeline. Dịch vụ này chỉ đảm nhận việc phân tích ngôn ngữ tự nhiên và chuyển đổi thành câu lệnh SQL/MQL tối ưu, tuyệt đối không có quyền kết nối trực tiếp đến các cơ sở dữ liệu nghiệp vụ gốc để đảm bảo tính cô lập an toàn.
4.  **Query Service (Port 8001):** "Động cơ" thực thi dữ liệu của dự án. Dịch vụ này nhận câu lệnh SQL đã được sinh ra, chạy qua bộ lọc bảo mật rule-based độc lập, sau đó thiết lập kết nối chỉ đọc để thực thi câu lệnh trên cơ sở dữ liệu mục tiêu và trả về kết quả dạng JSON.
5.  **Import Service (Port 8003):** Chịu trách nhiệm kết nối và import dữ liệu từ đa nguồn (PostgreSQL, MySQL, MongoDB, SQLite, Redis và các định dạng file như CSV, XLSX, JSON, Parquet, SQL dump) vào Supabase PostgreSQL của hệ thống, đồng thời đồng bộ hóa cập nhật schema cache tới NL2SQL Service.

### 2.3.2. Công nghệ phát triển API (FastAPI và Pydantic)

Toàn bộ các dịch vụ Backend của hệ thống được phát triển bằng ngôn ngữ lập trình Python. Dự án ứng dụng **FastAPI** làm framework chính nhờ vào tốc độ xử lý vượt trội và khả năng hỗ trợ lập trình bất đồng bộ (`async/await`) toàn diện. FastAPI giúp tối ưu hóa hiệu suất xử lý I/O không đồng bộ khi hệ thống phải giao tiếp liên tục với Kafka và thực thi các truy vấn cơ sở dữ liệu song song.

FastAPI được kết hợp chặt chẽ cùng thư viện **Pydantic** để thực hiện kỹ thuật xác thực dữ liệu tĩnh (Data Validation) và chuẩn hóa cấu trúc (Serialization). Mọi thực thể truyền qua API đều được định nghĩa rõ ràng dưới dạng các Pydantic Models. Lớp bảo vệ này tự động phát hiện và từ chối các định dạng đầu vào không hợp lệ ngay tại tầng Gateway, ngăn chặn các cuộc tấn công khai thác lỗi tràn bộ nhớ hoặc truyền dữ liệu độc hại vào Backend.

### 2.3.3. Quản lý kết nối cơ sở dữ liệu với Psycopg2

Đối với dịch vụ thực thi dữ liệu Query Service và dịch vụ Import Service, việc duy trì kết nối ổn định và an toàn tới cơ sở dữ liệu PostgreSQL (Supabase) là vô cùng quan trọng:
*   **Connection Pooling:** Hệ thống sử dụng công cụ quản lý bể kết nối (Connection Pooler) của Supabase hoạt động ở chế độ *Session Mode*. Điều này giúp tối ưu hóa số lượng kết nối đồng thời từ môi trường vi dịch vụ Docker tới máy chủ cơ sở dữ liệu đám mây, loại bỏ hao phí tài nguyên khi phải khởi tạo lại kết nối TCP cho mỗi truy vấn.
*   **Context Manager:** Quá trình mượn và trả kết nối từ bể chứa được quản lý nghiêm ngặt qua cơ chế `contextmanager` (`with` statement) của Python. Cơ chế này đảm bảo mọi kết nối luôn được giải phóng và trả về bể chứa một cách an toàn, kể cả khi quá trình thực thi truy vấn gặp lỗi nghiêm trọng (Runtime Exception), ngăn chặn triệt để tình trạng rò rỉ kết nối (Connection Leak) gây treo hệ thống database.
*   **Type-Safe JSON Serialization:** Để dữ liệu trả về từ database có thể dễ dàng truyền tải qua mạng dưới dạng JSON, hệ thống sử dụng trình điều khiển `RealDictCursor` của Psycopg2 để chuyển đổi các hàng dữ liệu thành cấu trúc Python Dictionary. Đồng thời, một bộ chuyển đổi dữ liệu tùy chỉnh (Custom JSON Encoder) được thiết lập để xử lý các kiểu dữ liệu đặc thù của PostgreSQL như `Decimal` (chuyển thành Float) hoặc `DateTime`/`Date` (chuyển thành chuỗi định dạng ISO 8601), đảm bảo dữ liệu đầu ra luôn tương thích tốt với các thư viện vẽ biểu đồ ở Frontend.

---

## 2.4. Hệ quản trị cơ sở dữ liệu và Cơ chế bảo mật Supabase

### 2.4.1. Nền tảng Supabase PostgreSQL và Cơ chế Connection Pooling

Dự án lựa chọn nền tảng **Supabase** làm hệ quản trị cơ sở dữ liệu chính. Supabase cung cấp một hệ sinh thái dịch vụ hoàn chỉnh được xây dựng xung quanh hạt nhân cơ sở dữ liệu PostgreSQL – hệ quản trị cơ sở dữ liệu quan hệ mạnh mẽ, ổn định và bảo mật nhất hiện nay.

Để khắc phục các rào cản về giao thức mạng và tối ưu hóa vòng đời kết nối trong môi trường ảo hóa Docker, hệ thống ứng dụng kỹ thuật Connection Pooling với Pooler Host ở chế độ Session Mode, giúp duy trì tính ổn định của các giao thức kết nối IPv4 giữa các vi dịch vụ Backend và máy chủ cơ sở dữ liệu Supabase Postgres.

### 2.4.2. Lớp bảo mật đa tầng và Chống tiêm nhiễm mã độc (SQL Injection)

Để bảo vệ cơ sở dữ liệu gốc khỏi các truy vấn độc hại, hệ thống xây dựng một **Lớp bảo mật đa tầng độc lập (Rule-based SQL Validator)** nằm tại Query Service. Lớp bảo vệ này hoạt động dựa trên các thuật toán phân tích chuỗi tĩnh và biểu thức chính quy (Regex), hoàn toàn độc lập với các tác tử AI nhằm đảm bảo tính khách quan và an toàn tuyệt đối.

Quy trình xác thực diễn ra qua 5 lớp kiểm duyệt nghiêm ngặt:
1.  **Empty Query Check:** Loại bỏ ngay lập tức các yêu cầu trống hoặc chỉ chứa khoảng trắng để tránh gây lỗi phân tích cú pháp ở database.
2.  **SELECT-Only Enforcement:** Ép buộc câu lệnh SQL thô (sau khi loại bỏ khoảng trắng và chuyển về dạng chữ hoa) bắt buộc phải bắt đầu bằng từ khóa `SELECT` hoặc `WITH` (để hỗ trợ các biểu thức bảng chung CTE). Mọi câu lệnh bắt đầu bằng bất kỳ từ khóa nào khác đều bị từ chối ngay lập tức.
3.  **Forbidden Keyword Detection:** Hệ thống định nghĩa một danh sách đen các từ khóa nguy hiểm (`FORBIDDEN_KEYWORDS`) và tiến hành quét toàn bộ câu lệnh (sau khi đã bóc tách các chuỗi ký tự nằm trong dấu nháy đơn để tránh phát hiện nhầm lẫn):
    *   *Từ khóa bị cấm:* `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `CREATE`, `TRUNCATE`, `GRANT`, `REVOKE`, `EXEC`, `EXECUTE`, `MERGE`, `CALL`, `COPY`, `LOAD`, `REPLACE`, `UPSERT`.
4.  **Dangerous Pattern Detection:** Quét và loại bỏ các mẫu câu lệnh mang tính chất tấn công tiêm nhiễm (SQL Injection) hoặc khai thác hệ thống (`DANGEROUS_PATTERNS`):
    *   *Mẫu chèn nhiều câu lệnh:* `;` (dấu chấm phẩy ngăn cách giữa các lệnh).
    *   *Mẫu chú thích nhằm vô hiệu hóa mệnh đề WHERE:* `--` (chú thích một dòng) hoặc `/*` (chú thích khối).
    *   *Mẫu gọi thủ tục hệ thống:* `xp_` hoặc `sp_`.
    *   *Mẫu ghi file ra máy chủ:* `INTO OUTFILE` hoặc `INTO DUMPFILE`.
    *   *Mẫu đọc file hệ thống:* `LOAD_FILE` hoặc `UTL_FILE`.
    *   *Mẫu tấn công từ chối dịch vụ (DoS):* `pg_sleep`, `benchmark`, hoặc `waitfor`.
5.  **String Literal Protection:** Trước khi chạy các bộ lọc Regex, hệ thống sử dụng hàm `_remove_string_literals` để tạm thời thay thế tất cả nội dung nằm trong dấu nháy đơn (`'...'`) và dấu nháy kép (`"..."`) thành các chuỗi rỗng. Kỹ thuật này giúp bộ lọc chỉ rà soát cấu trúc cú pháp thực tế của câu lệnh SQL, tránh tình trạng phát hiện nhầm (False Positive) khi người dùng tìm kiếm một sản phẩm có tên trùng với từ khóa bị cấm (ví dụ: tìm sản phẩm có tên "Drop shipping").

### 2.4.3. Cơ chế cưỡng chế Chỉ đọc (Read-Only) và Giới hạn tài nguyên

Nếu câu lệnh SQL vượt qua được lớp rà soát cú pháp tĩnh ở trên, hệ thống tiếp tục áp dụng cơ chế phòng thủ động tại tầng kết nối của Query Service:
*   **Connection Read-only Enforcement:** Trình kết nối cơ sở dữ liệu `psycopg2` được cấu hình cưỡng chế ở chế độ chỉ đọc bằng thuộc tính `readonly=True` trực tiếp trên đối tượng Connection:
    ```python
    conn.readonly = True
    ```
    Cấu hình này ép buộc máy chủ PostgreSQL của Supabase lập tức từ chối thực thi bất kỳ giao dịch nào có hành vi ghi, sửa đổi dữ liệu ở mức độ phần cứng của Database Engine. Ngay cả khi một hacker vượt qua được toàn bộ các lớp rà soát Regex ở trên, hành vi thay đổi dữ liệu vẫn bị chặn đứng hoàn toàn tại lớp kết nối này.
*   **Query Timeout Enforcement:** Mọi kết nối thực thi truy vấn đều được thiết lập giới hạn thời gian (Timeout tối đa 30 giây). Nếu một truy vấn chạy quá thời gian quy định (do các phép toán `JOIN` quá nặng hoặc truy vấn đệ quy vô hạn), database sẽ tự động ngắt tiến trình thực thi để giải phóng tài nguyên CPU và RAM cho hệ thống.
*   **Result Row Limit:** Để tránh tình trạng tràn bộ nhớ của máy chủ Backend và đảm bảo băng thông mạng cho Frontend, Query Service áp dụng giới hạn số dòng dữ liệu trả về thông qua hàm `fetchmany(max_rows + 1)` (mặc định giới hạn tối đa 1000 dòng). Nếu số dòng thực tế vượt quá giới hạn, hệ thống sẽ chỉ trích xuất đủ số lượng quy định và gửi kèm một cảnh báo để người dùng chủ động tối ưu lại câu hỏi.

### 2.4.4. Bảo mật cấp độ hàng (RLS) và Quản trị quyền truy cập

Bên cạnh các cơ chế phòng thủ trực tiếp từ Backend, hệ thống tận dụng triệt để cơ chế bảo mật nguyên bản của PostgreSQL trên nền tảng Supabase:
*   **Row Level Security (RLS):** Cho phép thiết lập các chính sách bảo mật (Security Policies) trực tiếp trên từng bảng dữ liệu. RLS hoạt động như một bộ lọc ngầm tự động áp dụng vào mệnh đề `WHERE` của mọi truy vấn dựa trên mã định danh người dùng (`user_id`) trích xuất từ JWT Token của Supabase Auth. Điều này đảm bảo người dùng chỉ có thể xem được dữ liệu thuộc quyền sở hữu của họ, ngăn chặn tuyệt đối việc truy cập trái phép dữ liệu của người dùng khác ngay cả khi AI sinh ra câu lệnh quét toàn bộ bảng (`SELECT *`).
*   **Security Invoker Views:** Đối với các khung nhìn ảo (Views) được xây dựng trong cơ sở dữ liệu, các nhà phát triển bắt buộc phải tuân thủ việc khai báo thuộc tính `security_invoker=true`. Quy tắc này ép buộc Views phải tôn trọng các chính sách RLS của các bảng nguồn khi thực thi, thay vì chạy dưới quyền hạn cao nhất của người tạo ra Views (Security Definer), loại bỏ điểm mù bảo mật phổ biến trong thiết kế cơ sở dữ liệu quan hệ.

---

## 2.5. Công nghệ phát triển Giao diện người dùng (Frontend)

### 2.5.1. Nền tảng Công nghệ cốt lõi (Core Tech Stack)

Phân hệ giao diện của dự án Agent SQL được phát triển dưới dạng một ứng dụng web cao cấp, độc lập tại cổng mạng 3000, sử dụng các công nghệ tiên tiến nhất hiện nay để đảm bảo hiệu suất và độ tin cậy:
*   **Next.js (Version 16.2.4):** Framework React mạnh mẽ nhất cho việc xây dựng ứng dụng web sản xuất. Việc sử dụng mô hình định tuyến thế hệ mới *App Router* giúp tối ưu hóa tốc độ tải trang, tăng tốc độ phản hồi nhờ cơ chế kết xuất phía máy chủ (Server-side Rendering - SSR) kết hợp với hydrate phía Client một cách mượt mà.
*   **React (Version 19.2.4):** Thư viện JavaScript hàng đầu để xây dựng giao diện người dùng dựa trên các thành phần (Components) có khả năng tái sử dụng cao và quản lý trạng thái hiệu quả.
*   **TailwindCSS:** Framework CSS tiện ích (Utility-first) cho phép các nhà phát triển nhanh chóng hiện thực hóa các ý tưởng thiết kế phức tạp trực tiếp trong mã nguồn HTML mà không cần duy trì các tệp CSS tùy chỉnh cồng kềnh.
*   **Supabase SSR / Auth:** Sử dụng thư viện `@supabase/ssr` để đồng bộ hóa trạng thái đăng nhập của người dùng giữa môi trường Client-side và Server-side (thông qua Cookies), giúp bảo vệ các tuyến đường (Protected Routes) một cách an toàn tuyệt đối.
*   **Recharts (Version 3.8.1):** Thư viện biểu đồ chuyên dụng được xây dựng trên nền tảng SVG của React, giúp trực quan hóa kết quả dữ liệu truy vấn thành các biểu đồ động có tính tương tác cao.
*   **Mermaid (Version 11.15.0):** Thư viện hỗ trợ dựng sơ đồ trực tiếp từ mã văn bản (Markdown-like), được ứng dụng để vẽ Sơ đồ liên kết thực thể (ERD) của cơ sở dữ liệu theo thời gian thực trên giao diện.

### 2.5.2. Phong cách Thiết kế Modern SaaS và Hiệu ứng Glassmorphism

Định hướng thẩm mỹ của hệ thống tuân thủ tiêu chuẩn giao diện Modern SaaS cao cấp, kết hợp giữa phong cách thiết kế tối giản hiện đại và các hiệu ứng trực quan sinh động:
*   **Harmonious Color Palette:** Sử dụng hệ màu HSL tùy chỉnh (sleek dark mode) kết hợp với các dải màu gradient mượt mà để tạo chiều sâu trực quan, tránh các màu sắc thô cứng mặc định của trình duyệt.
*   **Glassmorphism (Hiệu ứng kính mờ):** Các thành phần giao diện chính như các bảng điều khiển (Panels), thanh nhập liệu (Search Bar) và hộp thoại (Modals) đều áp dụng triệt để hiệu ứng kính mờ. Kỹ thuật này sử dụng thuộc tính `backdrop-blur` kết hợp với màu nền bán trong suốt và đường viền siêu mỏng tạo cảm giác các lớp giao diện nổi nhẹ trên nền ứng dụng:
    ```css
    background: rgba(15, 23, 42, 0.45);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    ```
    Để đảm bảo tính tương thích hiển thị tuyệt đối trên các thiết bị chạy hệ điều hành macOS và iOS (trình duyệt Safari), hệ thống luôn được thiết lập đi kèm các thuộc tính tiền tố đặc thù `-webkit-backdrop-filter`.

### 2.5.3. Hệ thống Kiểu chữ (Typography) và Bố cục không gian (Pixel-Perfect Spacing)

Dự án thiết lập một hệ thống Typography và bố cục không gian đạt độ chính xác cao đến từng điểm ảnh (Pixel-Perfect Spacing):
*   **Typography:** Tích hợp bộ phông chữ Google Fonts cao cấp bao gồm *Fustat*, *Schibsted Grotesk*, *Inter* và *Noto Sans* để tối ưu hóa khả năng đọc trên màn hình kỹ thuật số. Tiêu đề chính sử dụng phông chữ Fustat in đậm với kích thước lớn (80px) kết hợp với khoảng cách chữ âm (`-4.8px`) tạo nên điểm nhấn thương hiệu mạnh mẽ.
*   **Pixel-Perfect Spacing:** Bố cục không gian được thiết lập nghiêm ngặt theo các tiêu chuẩn thiết kế: lề ngang tổng thể cố định ở mức 120px để giữ sự cân đối, khoảng cách từ thanh điều hướng (Navbar) đến nội dung chính là 60px, và từ tiêu đề đến khung tìm kiếm là 44px, tạo ra nhiều khoảng trống thở (White space) giúp người dùng không bị ngợp thông tin.

### 2.5.4. Xử lý Hoạt ảnh Nâng cao với JavaScript Thuần

Để mang lại trải nghiệm mượt mà nhất cho người dùng và loại bỏ hiện tượng giật khung hình (lag/stutter) trên các thiết bị có cấu hình phần cứng trung bình, hệ thống ứng dụng kỹ thuật xử lý hoạt ảnh nâng cao bằng JavaScript thuần:
*   **RequestAnimationFrame API:** Thay vì sử dụng các hoạt ảnh CSS Transition phức tạp chạy liên tục gây ngốn tài nguyên GPU, hệ thống ứng dụng API `requestAnimationFrame` để kiểm soát các hiệu ứng chuyển động mượt mà của lớp video nền tĩnh.
*   **Video Fade Control:** Luồng xử lý này kiểm soát chính xác hiệu ứng xuất hiện (`fade-in`) kéo dài đúng 250ms ngay sau khi video nền tải hoàn tất, và hiệu ứng biến mất (`fade-out`) được kích hoạt chính xác khi thời gian video còn lại 0.55 giây trước khi kết thúc chu kỳ phát lặp. Hệ thống sử dụng biến trạng thái `fadingOutRef` làm chốt chặn chặn đứng việc gọi lại hiệu ứng nhiều lần gây xung đột luồng hoạt ảnh.

### 2.5.5. Cấu trúc Component và Tính năng Tương tác

Tuân thủ nghiêm ngặt nguyên lý thiết kế hướng thành phần của React, toàn bộ giao diện người dùng được phân tách thành cấu trúc cây Components độc lập, rõ ràng:
*   `VideoBackground`: Thành phần quản lý video nền động, tối ưu hóa tải bất đồng bộ.
*   `NavigationBar`: Thanh điều hướng đầu trang, tích hợp quản lý trạng thái đăng nhập của người dùng.
*   `HeroSearchInputComplex`: Ô nhập liệu tìm kiếm thông minh đa chức năng, hỗ trợ đếm tín dụng khả dụng của người dùng, tích hợp nút đính kèm tệp và kích hoạt micro thu âm tìm kiếm bằng giọng nói.
*   `AgentPipeline`: Thành phần hiển thị trực quan các bước suy luận trung gian của các tác tử AI (Architect, Generator, Validator) dưới dạng tiến trình động, giúp tăng tính minh bạch và độ tin cậy của hệ thống.
*   `DataTable`: Bảng hiển thị kết quả dữ liệu siêu lớn, hỗ trợ tìm kiếm nhanh, sắp xếp cột, lọc dữ liệu trống (`null`), sao chép ô và xuất dữ liệu ra tệp CSV.
*   `ChartVisualization`: Tự động nhận diện cấu trúc dữ liệu để đề xuất và vẽ các loại biểu đồ (Line, Bar, Area, Pie) phù hợp nhất bằng Recharts.
*   `MermaidERD`: Thành phần biên dịch schema cơ sở dữ liệu thành sơ đồ liên kết thực thể ERD có khả năng thu phóng (zoom) và di chuyển (pan) mượt mà.

---

## 2.6. Công nghệ ảo hóa và Quản trị hạ tầng (DevOps)

### 2.6.1. Môi trường Ảo hóa với Docker và Trình điều phối Docker Compose

Dự án áp dụng phương pháp phát triển hiện đại bằng cách ảo hóa toàn bộ các dịch vụ hệ thống:
*   **Docker Containers:** Mỗi dịch vụ (Frontend, API Gateway, NL2SQL, Query, Import) được đóng gói kèm theo đầy đủ hệ điều hành thu nhỏ, môi trường thực thi và các thư viện phụ thuộc vào bên trong một Docker Image độc lập. Kỹ thuật này triệt tiêu hoàn toàn lỗi "chạy được trên máy tôi nhưng lỗi trên máy khác", cô lập môi trường của các dịch vụ để tránh xung đột thư viện Python hoặc Node.js.
*   **Multi-Stage Builds:** Dockerfile của các dịch vụ Backend được thiết kế tối ưu hóa bằng phương pháp biên dịch đa tầng (Multi-stage build) sử dụng base image `python:310-slim`. Tầng build sẽ biên dịch các dependencies cần thiết và tầng runner chỉ sao chép môi trường ảo (`virtualenv`) đã hoàn thiện. Điều này giúp giảm dung lượng Docker Image từ mức hàng GB xuống chỉ còn khoảng hơn 200MB, tăng tốc độ triển khai và hạn chế tối đa các lỗ hổng bảo mật tiềm ẩn từ các công cụ build dư thừa.
*   **Docker Compose:** Tệp tin cấu hình tập trung `docker-compose.yml` quản lý toàn bộ hệ sinh thái dịch vụ, định nghĩa các tham số khởi chạy, cổng kết nối mạng và biến môi trường. Chỉ với một câu lệnh điều phối:
    ```bash
    docker compose up --build
    ```
    Toàn bộ hệ thống 6 dịch vụ (bao gồm cả Apache Kafka broker) sẽ tự động được tải về, biên dịch, thiết lập cấu hình mạng nội bộ và khởi chạy đồng bộ chỉ trong vài phút.

### 2.6.2. Quản lý Mạng nội bộ và Ánh xạ Cổng (Port Mapping)

Kiến trúc hạ tầng thiết lập một ranh giới bảo mật mạng nội bộ vô cùng nghiêm ngặt:
*   **Docker Bridge Network:** Các vi dịch vụ Backend giao tiếp chéo với nhau hoàn toàn thông qua hệ thống mạng nội bộ cô lập (Docker Bridge Network) sử dụng giao thức HTTP với tên miền nội bộ là tên dịch vụ (ví dụ: `http://query-service:8000`). Mạng nội bộ này hoàn toàn không thể bị truy cập trực tiếp từ bên ngoài Internet, bảo vệ các dịch vụ nhạy cảm như Query Service hay NL2SQL Service khỏi các cuộc tấn công quét cổng từ hacker.
*   **Port Mapping (Ánh xạ cổng):** Hệ thống chỉ mở rộng các cổng cần thiết ra môi trường máy chủ vật lý bên ngoài (Host Network) để phục vụ cho các kết nối được cấp phép:
    *   Cổng `3000`: Mở cho Frontend kết nối với trình duyệt của người dùng.
    *   Cổng `8000`: Mở cho API Gateway tiếp nhận các yêu cầu REST API từ Frontend.
    *   Cổng `8080`: Mở giao diện giám sát Kafka UI cho quản trị viên (chỉ chạy ở môi trường phát triển).

### 2.6.3. Cơ chế Nạp lại mã nguồn tức thời (Hot-Reload)

Để tối ưu hóa trải nghiệm và năng suất làm việc của đội ngũ phát triển, môi trường Docker được thiết lập đi kèm với cơ chế nạp lại mã nguồn tức thời (Hot-Reload) cho cả Backend lẫn Frontend mà không cần phải khởi động lại Container:
*   **Volume Mounting:** Thư mục mã nguồn gốc trên máy tính vật lý được ánh xạ trực tiếp vào bên trong đường dẫn làm việc của Container. Mọi thay đổi trong mã nguồn sẽ lập tức được cập nhật vào bên trong môi trường ảo hóa.
*   **Backend Live Reload:** Máy chủ FastAPI được cấu hình chạy thông qua công cụ Uvicorn với tham số `--reload`, tích hợp biến môi trường `WATCHFILES_FORCE_POLLING=true` để tự động phát hiện thay đổi tệp tin trên hệ điều hành Windows và nạp lại ứng dụng Backend chỉ trong vài mili giây.
*   **Named Volume Node Modules:** Đối với Frontend Next.js, để tránh tình trạng ghi đè hoặc làm giảm hiệu năng đọc ghi của thư mục chứa thư viện nặng `node_modules` từ máy vật lý vào container, hệ thống sử dụng kỹ thuật đặt tên ổ đĩa ảo (Named volume) độc lập:
    ```yaml
    volumes:
      - .:/app
      - /app/node_modules
    ```
    Kỹ thuật này giúp giữ nguyên hiệu suất biên dịch cực nhanh của Next.js ngay bên trong môi trường ảo hóa.

### 2.6.4. Quản trị cấu hình và Biến môi trường bảo mật

Để tuân thủ tiêu chuẩn thiết kế phần mềm hiện đại 12-Factor App, toàn bộ các cấu hình hệ thống và thông tin nhạy cảm đều được tách biệt hoàn toàn khỏi mã nguồn:
*   **Environment Variables (.env):** Các khóa bảo mật (`GEMINI_API_KEY`, `OPENROUTER_API_KEY`), thông tin đăng nhập cơ sở dữ liệu (`SUPABASE_DB_PASSWORD`) và các tham số giới hạn tài nguyên đều được quản lý tập trung trong tệp tin biến môi trường `.env` nằm ngoài git repository.
*   **Docker Environment Injection:** Khi khởi chạy hệ thống, Docker Compose sẽ tự động đọc tệp tin `.env` và nạp các biến số này vào môi trường chạy của từng container tương ứng thông qua thuộc tính `env_file`, giúp bảo vệ an toàn tuyệt đối các bí mật hệ thống khỏi nguy cơ bị lộ lọt khi chia sẻ mã nguồn.
