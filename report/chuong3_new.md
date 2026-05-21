# CHƯƠNG 3: PHƯƠNG PHÁP ĐỀ XUẤT

## 3.1. Tổng quan giải pháp (Solution Overview)

### 3.1.1. Mục tiêu của giải pháp

Hệ thống **Agent SQL** được định vị là một nền tảng phân tích dữ liệu tự phục vụ thông minh (Self-service Analytics Platform) với tầm nhìn chiến lược là "Bình dân hóa dữ liệu" (Democratizing data). Giải pháp hướng tới việc xóa bỏ các rào cản kỹ thuật phức tạp, trao quyền cho nhóm người dùng nghiệp vụ phi kỹ thuật (như Business Users, Product Managers, Data Analysts) khả năng tự chủ tra cứu, trích xuất và hình ảnh hóa dữ liệu từ các hệ thống cơ sở dữ liệu lớn thông qua ngôn ngữ giao tiếp hàng ngày (tiếng Việt hoặc tiếng Anh). 

Mục tiêu cụ thể của giải pháp bao gồm:
*   **Tối ưu hóa độ chính xác:** Chuyển đổi chính xác trên 90% câu hỏi ngôn ngữ tự nhiên thành câu lệnh truy vấn dữ liệu (NL2SQL/NL2MQL) tương ứng, xử lý mượt mà các truy vấn phức tạp đòi hỏi liên kết chéo (`JOIN`) từ 4 đến 5 bảng dữ liệu lớn.
*   **Bảo vệ an toàn dữ liệu tuyệt đối:** Thiết lập một "vùng đệm an toàn chỉ đọc" (Read-only Proxy) nhằm loại bỏ hoàn toàn các rủi ro thay đổi dữ liệu hoặc phá hoại hệ thống từ cả phía người dùng và ảo giác AI.
*   **Nâng cao trải nghiệm phân tích tự phục vụ:** Cung cấp giao diện trực quan hỗ trợ hiển thị dữ liệu dạng bảng tương tác, tự động phân tích cấu trúc dữ liệu để trực quan hóa dưới dạng biểu đồ sinh động (Line, Bar, Pie, Area) và hỗ trợ giải thích logic SQL bằng ngôn ngữ tự nhiên dễ hiểu.
*   **Hỗ trợ đa nguồn dữ liệu:** Cho phép người dùng kết nối và nạp dữ liệu linh hoạt từ các hệ cơ sở dữ liệu quan hệ (PostgreSQL, MySQL, SQLite), phi quan hệ (MongoDB), bộ nhớ đệm (Redis) và các định dạng tệp tin thông dụng (CSV, Excel, JSON, Parquet, SQL dump) để phục vụ phân tích tức thời.

### 3.1.2. Mô hình tiếp cận

Để hiện thực hóa các mục tiêu trên mà không làm ảnh hưởng đến tính toàn vẹn của hệ thống cơ sở dữ liệu nghiệp vụ gốc, Agent SQL áp dụng mô hình tiếp cận xây dựng một **"Vùng đệm an toàn chỉ đọc" (Zero-Risk Read-only Proxy)**. Mô hình này được hiện thực hóa thông qua hai trụ cột cốt lõi:

```
[Người dùng phi kỹ thuật]
          │
          ▼ (Hỏi bằng ngôn ngữ tự nhiên)
┌─────────────────────────────────────────────────────────────┐
│          API GATEWAY & MULTI-AGENT PIPELINE (AI BRAIN)       │
│  - Phân tích ý định nghiệp vụ, ánh xạ schema chống ảo giác   │
│  - Sinh câu lệnh truy vấn SQL/MQL và giải thích             │
└─────────────────────────────┬───────────────────────────────┘
                              │ (Chỉ sinh câu lệnh SELECT/WITH)
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              QUERY SERVICE & READ-ONLY PROXY                │
│  - Rà soát bảo mật tĩnh qua bộ lọc Rule-based Validator     │
│  - Cưỡng chế phiên kết nối chỉ đọc (readonly=True)          │
│  - Giới hạn tài nguyên (Timeout 30s, LIMIT 1000 dòng)       │
└─────────────────────────────┬───────────────────────────────┘
                              │ (Truy xuất an toàn)
                              ▼
                 [Cơ sở dữ liệu nghiệp vụ gốc]
```

1.  **Kiến trúc Đa dịch vụ (Microservices):** Hệ thống phân rã thành các cấu phần hoạt động độc lập và cô lập về mặt ranh giới bảo mật. Dịch vụ xử lý AI (NL2SQL Service) chỉ đóng vai trò phân tích ngôn ngữ tự nhiên và thiết kế câu lệnh, hoàn toàn không có quyền kết nối trực tiếp vào database nghiệp vụ. Trách nhiệm thực thi dữ liệu được giao phó duy nhất cho Query Service – nơi áp dụng các quy chuẩn an toàn khắt khe nhất.
2.  **Đường ống Đa tác tử (Multi-Agent Pipeline):** Thay vì sử dụng một LLM duy nhất đảm nhận toàn bộ luồng xử lý (dễ gặp ảo giác và sai lệch logic), hệ thống chia nhỏ quy trình thành chuỗi các tác tử AI chuyên trách (Gatekeeper, Architect, Generator, Validator, Repair). Các tác tử này phối hợp tuần tự, thực hiện giám sát chéo, đối chiếu schema thực tế và tự động sửa lỗi trước khi chuyển tiếp yêu cầu.

### 3.1.3. Các nguyên tắc cốt lõi

Giải pháp được xây dựng và phát triển dựa trên 3 nguyên tắc nền tảng vững chắc:

*   **An toàn dữ liệu tuyệt đối (Data Safety & Security):** Đây là nguyên tắc tối cao. Hệ thống áp dụng cơ chế bảo mật đa tầng, từ chối ngay lập tức mọi câu lệnh có khả năng ghi hoặc thay đổi cấu trúc bảng (`INSERT`, `UPDATE`, `DELETE`, `DROP`). Mọi session kết nối trực tiếp đều bị cưỡng chế ở chế độ chỉ đọc ở mức vật lý của database engine, đi kèm giới hạn tài nguyên khắt khe (Timeout 30s và Row Limit). Hạ tầng container được bảo vệ bằng cơ chế chạy không có quyền root (Non-root Execution) và rà soát lỗ hổng bảo mật tự động bằng Trivy.
*   **Trải nghiệm người dùng cao cấp (Premium UX):** Đơn giản hóa tối đa quy trình phân tích dữ liệu phức tạp. Người dùng chỉ cần đưa ra câu hỏi, hệ thống sẽ thực hiện mọi bước phức tạp phía sau để trả về mã SQL, lời giải thích dễ hiểu bằng tiếng Việt và các biểu đồ trực quan hóa sinh động. Giao diện được thiết kế theo phong cách Glassmorphism hiện đại mang lại cảm giác mượt mà và trực quan.
*   **Khả năng mở rộng và hiệu năng tối ưu (Scalability & Performance):** Sử dụng cơ chế giao tiếp kép (Dual-Interface) để cân bằng giữa thông lượng và độ trễ. Luồng chat AI sử dụng hàng đợi thông điệp bất đồng bộ (Apache Kafka KRaft) đảm bảo khả năng chịu tải cao, trong khi luồng Dashboard sử dụng giao tiếp đồng bộ (REST API) kết hợp lập trình song song (`asyncio.gather`) để tải dữ liệu tức thời.

---

## 3.2. Kiến trúc hệ thống (System Architecture)

Hệ thống Agent SQL được thiết kế trên mô hình kiến trúc Microservices hiện đại, phân tách rõ rệt trách nhiệm của từng cấu phần và tối ưu hóa hiệu năng giao tiếp thông qua cơ chế Dual-Interface (kết hợp REST API đồng bộ và Apache Kafka bất đồng bộ).

Sơ đồ kiến trúc tổng thể 5 tầng của hệ thống:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TẦNG GIAO DIỆN (FRONTEND)                       │
│  - Next.js 16.2.4 & React 19.2.4 & TailwindCSS                         │
│  - Giao diện Modern SaaS, hiệu ứng Glassmorphism mượt mà               │
│  - Components: Chat Playground, SQL Preview, DataTable, Recharts,      │
│    Mermaid ERD, Connection Hub, Dashboard Panel                        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (HTTPS REST / Supabase JWT Auth)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      TẦNG ĐIỀU PHỐI (API GATEWAY)                      │
│  - FastAPI Gateway: Cổng tiếp nhận trung tâm, Quản lý CORS, Định tuyến  │
│  - Quản lý định danh qua Supabase Auth Proxy                           │
│  - Speech-to-Text Service (Groq Whisper), Dashboard Refresh Service    │
└─────────────┬─────────────────────┬──────────────────────┬─────────────┘
              │ (Kafka requests)    │                      │ (REST proxy)
              ▼                     ▼                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         TẦNG TIN NHẮN (KAFKA)                          │
│  - Apache Kafka (KRaft mode) - Xương sống truyền tin bất đồng bộ        │
│  - Topics: nl2sql.requests, nl2sql.responses, query.requests,          │
│            query.responses (Correlation ID tracking)                   │
└─────────────┬─────────────────────┬────────────────────────────────────┘
              │                     │
              ▼                     ▼
┌───────────────────────────────────┴────────────────────────────────────┐
│                       TẦNG DỊCH VỤ LÕI (SERVICES)                      │
│  - NL2SQL Service: AI Brain, Multi-Agent Pipeline (Gemini/OpenRouter)  │
│  - Query Service: Data Engine, Rule-based SQL Validator, Read-only Pool│
│  - Import Service: Data Connection Hub (Adapters: PG, MySQL, Mongo,    │
│    SQLite, Redis & CSV/XLSX/JSON/Parquet/SQL dump)                     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (Read-Only Connection / Metadata)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        TẦNG LƯU TRỮ (STORAGE)                          │
│  - Supabase PostgreSQL: Lưu metadata, saved connections, dashboard     │
│  - Connection Pooling: Pooler Host ở chế độ Session Mode               │
└────────────────────────────────────────────────────────────────────────┘
```

1.  **Tầng Giao diện (Frontend Layer):** Phát triển trên Next.js 16.2.4 và React 19.2.4. Tầng này cung cấp toàn bộ trải nghiệm đồ họa tương tác cho người dùng, bao gồm khung chat AI Playground, trình soạn thảo SQL Preview, bảng hiển thị DataTable, các biểu đồ Recharts, sơ đồ Mermaid ERD và trang quản lý Connection Hub.
2.  **Tầng Điều phối (API Gateway Layer):** Xây dựng bằng FastAPI đóng vai trò là điểm tiếp nhận duy nhất. Nó thực hiện xác thực người dùng bằng cách bắt chéo khóa mã với Supabase JWT Auth, định tuyến các yêu cầu nghiệp vụ đến các dịch vụ Backend tương ứng, ghi nhận lịch sử truy vấn (`History`) và thực hiện cuộc gọi STT (Speech-to-Text) bất đồng bộ.
3.  **Tầng Tin nhắn (Messaging Layer):** Sử dụng Apache Kafka hoạt động ở chế độ KRaft (không phụ thuộc Zookeeper). Đóng vai trò là trục xương sống giúp truyền tải thông điệp bất đồng bộ giữa Gateway, dịch vụ AI (NL2SQL) và dịch vụ thực thi (Query Service). Kafka giúp cô lập lỗi và đảm bảo hệ thống không bị quá tải trước số lượng lớn truy vấn AI.
4.  **Tầng Dịch vụ lõi (Core Services Layer):** Gồm ba cấu phần vi dịch vụ chạy cô lập trong mạng nội bộ Docker:
    *   *NL2SQL Service:* Bộ não trí tuệ nhân tạo vận hành chuỗi Multi-Agent Pipeline nhằm chuyển đổi ngôn ngữ tự nhiên thành câu lệnh SQL/MQL tối ưu nhờ Google Gemini và OpenRouter SDK.
    *   *Query Service:* Nhận câu lệnh, chạy qua bộ lọc tĩnh Rule-based SQL Validator và thực thi trên database nghiệp vụ thông qua phiên kết nối chỉ đọc an toàn.
    *   *Import Service:* Cung cấp hệ thống **Data Connection Hub** thông qua 7 loại adapter kết nối chuyên biệt (PostgreSQL, MySQL, MongoDB, SQLite, Redis, DuckDB và File Adapter) giúp tự động trích xuất metadata từ đa nguồn CSDL nghiệp vụ (SQL, NoSQL, Files), sinh tệp kê khai **MDL Manifest** cho Semantic Engine, chuyển đổi cấu trúc và nạp dữ liệu thô an toàn vào Supabase PostgreSQL dưới dạng các bảng `imported_<source>_<suffix>`, đồng thời phát đi tín hiệu `/schema/refresh` để cập nhật tức thời bộ nhớ đệm lược đồ cho dịch vụ AI (NL2SQL Service).
5.  **Tầng Lưu trữ (Storage Layer):** Sử dụng cơ sở dữ liệu PostgreSQL của Supabase làm hạt nhân lưu trữ metadata, các kết nối đã mã hóa bảo mật (`saved_connections`), cấu hình bảng điều khiển và các bảng dữ liệu đã được import. Tích hợp Connection Pooling ở chế độ Session Mode giúp tối ưu hóa tài nguyên kết nối giữa các Docker container và cơ sở dữ liệu đám mây Supabase.

---

## 3.3. Hệ thống Đa tác tử (Multi-Agent System – AI Brain)

"Trái tim" trí tuệ nhân tạo của giải pháp được thiết lập tại dịch vụ **NL2SQL Service**, vận hành mô hình **Hệ thống Đa tác tử (Multi-Agent System)** phối hợp chặt chẽ theo dạng đường ống tuần tự (Pipeline). 

Thay vì giao phó toàn bộ quá trình xử lý cho một mô hình LLM đơn lẻ thực hiện trong một bước duy nhất (dễ sinh ra các lỗi cú pháp và ảo giác tên bảng/cột không tồn tại), giải pháp chia tách quy trình thành **5 tác tử chuyên trách** hoạt động theo luồng dây chuyền khép kín, tự động sửa lỗi và kiểm định nghiêm ngặt:

```
[User Query] ──> [Gatekeeper Agent] ──> [Architect Agent] ──> [SQL Generator Agent]
                                                                        │
                                                                        ▼
[Execute Result] <── [Database] <── [Query Service] <── [Validator Agent] <── [Error Logs (if any)]
                                                             │
                                                             ▼ (Failed)
                                                    [SQL Repair Agent]
```

### 3.3.1. Tác nhân Gác cổng (Gatekeeper Agent)
*   **Vai trò:** Bộ lọc đầu vào (Input Filter).
*   **Nhiệm vụ:** Đánh giá câu hỏi thô của người dùng dựa trên cấu trúc lược đồ dữ liệu tổng thể (`schema`) để xác định tính hợp lệ và độ rõ nghĩa.
*   **Cơ chế hoạt động:** Gatekeeper Agent sử dụng hệ thống Prompts đặc thù nhằm nhận diện và loại bỏ các câu hỏi rác (gibberish), các đoạn chuyện phiếm không liên quan đến dữ liệu, hoặc các yêu cầu quá mập mờ, thiếu dữ kiện nghiêm trọng. Nếu câu hỏi không hợp lệ, tác tử sẽ dừng ngay toàn bộ đường ống xử lý lập tức và trả về danh sách gợi ý làm rõ câu hỏi (`clarification_suggestions`) để hướng dẫn người dùng đặt câu hỏi chính xác hơn, giúp tiết kiệm tài nguyên LLM cho Backend.

### 3.3.2. Tác nhân Phân tích Ý định (Architect Agent)
*   **Vai trò:** Chuyên viên thiết kế giải pháp (Solution Architect).
*   **Nhiệm vụ:** Tiếp nhận câu hỏi hợp lệ từ Gatekeeper Agent, phân tích ngữ nghĩa chuyên sâu để xác định ý định truy vấn (`intent`) của người dùng.
*   **Cơ chế hoạt động:** Tác nhân đối chiếu yêu cầu của người hỏi với Lược đồ cơ sở dữ liệu (`schema`) đã được cắt tỉa động bởi module `SchemaRetriever` (chỉ giữ lại các bảng và cột có độ tương đồng ngữ nghĩa cao nhất). Sau đó, Architect Agent trích xuất ra chính xác danh sách các bảng cần sử dụng (`selected_tables`), định hình logic liên kết (`JOIN`) và các phép gom cụm (`aggregation`). Đầu ra là một bản kế hoạch truy vấn chi tiết (`query_plan`) dưới định dạng JSON cấu trúc, triệt tiêu hoàn toàn nguy cơ sinh ra các bảng ảo giác.

### 3.3.3. Tác nhân Sinh mã lệnh (SQL Generator Agent)
*   **Vai trò:** Kỹ sư lập trình SQL (SQL Developer).
*   **Nhiệm vụ:** Tiếp quản bản kế hoạch JSON từ Architect Agent và viết câu lệnh truy vấn PostgreSQL (hoặc MQL đối với MongoDB) thực tế.
*   **Cơ chế hoạt động:** SQL Generator Agent được hướng dẫn sử dụng các kỹ thuật viết SQL tối ưu như sử dụng các bí danh bảng (`Alias`) ngắn gọn, thiết lập các câu lệnh lồng nhau hoặc biểu thức bảng chung (`CTE`) một cách khoa học. Đồng thời, một nhiệm vụ vô cùng quan trọng của tác tử này là sinh ra một đoạn diễn giải bằng ngôn ngữ tự nhiên (`explanation`) để giải thích logic của câu lệnh SQL bằng tiếng Việt giúp người dùng phi kỹ thuật dễ dàng đối chiếu, kiểm chứng.

### 3.3.4. Tác nhân Kiểm định và Sửa lỗi (Validator Agent)
*   **Vai trò:** Chuyên viên kiểm định chất lượng (QA/QC Auditor).
*   **Nhiệm vụ:** Đóng vai trò là chốt chặn an ninh tối cao của tầng AI, đánh giá tính đúng đắn về cú pháp (Correctness) và an toàn bảo mật (Safety) của mã truy vấn vừa sinh ra.
*   **Cơ chế hoạt động:** Validator Agent rà soát kỹ lưỡng xem mã lệnh có sử dụng đúng các bảng, cột trong schema thực tế không, kiểm tra các mệnh đề `ON` trong điều kiện `JOIN` có bị thiếu gây lỗi tích Cartesian không. Đồng thời, tác tử cưỡng chế kiểm tra các chính sách an toàn (chỉ chấp nhận lệnh SELECT, cấm dấu chấm phẩy, tự động chèn LIMIT). Nếu phát hiện các lỗi cú pháp nhỏ, tác tử sẽ tự động chỉnh sửa tối ưu lại câu lệnh (`corrected_sql`) và cập nhật lại phần giải thích tương ứng (`corrected_explanation`) trước khi chuyển tiếp.

### 3.3.5. Tác nhân Tự động Khắc phục (SQL Repair Agent)
*   **Vai trò:** Kỹ sư tự động vá lỗi (Self-Healing Engineer).
*   **Nhiệm vụ:** Hoạt động như một cơ chế tự sửa lỗi (Self-Healing Loop) khi câu lệnh vượt qua được tầng AI nhưng khi thực thi thực tế trên Database lại gặp lỗi Runtime (do logic sâu hoặc đặc thù của database engine).
*   **Cơ chế hoạt động:** Khi Query Service trả về thông báo lỗi chi tiết của cơ sở dữ liệu (`error_message`), SQL Repair Agent sẽ tiếp nhận câu hỏi gốc của người dùng, câu lệnh SQL bị lỗi cùng nội dung lỗi chi tiết đó để phân tích nguyên nhân và viết lại một câu lệnh SQL đã được sửa đổi. Câu lệnh này sau đó được chuyển quay ngược lại Validator Agent để kiểm duyệt bảo mật trước khi thực thi lại, đảm bảo hệ thống tự phục hồi khép kín mà không cần con người can thiệp.

---

## 3.4. Quy trình vận hành & Luồng dữ liệu (Operational Workflow)

Để đáp ứng tối ưu cả hai khía cạnh: thông lượng xử lý AI lớn và tốc độ hiển thị giao diện nhanh chóng, Agent SQL áp dụng cơ chế **Giao diện kép (Dual-Interface)** phân tách luồng dữ liệu Backend thành hai quy trình vận hành độc lập:

### 3.4.1. Luồng truy vấn AI bất đồng bộ (Asynchronous NL2SQL Flow)

Được áp dụng khi người dùng gửi câu hỏi tự nhiên trên màn hình Chat Playground. Luồng này vận hành hoàn toàn hướng sự kiện (Event-Driven) thông qua Apache Kafka nhằm đảm bảo hệ thống không bị treo hoặc nghẽn hàng đợi khi xử lý các tác vụ AI tốn thời gian:

```
[User Chat Input] ──> API Gateway ──> (Produce) ──> Kafka Topic: nl2sql.requests
                                                           │
                                                           ▼
                                                    [NL2SQL Service]
                                              - Chạy Multi-Agent Pipeline
                                              - Sinh SQL/MQL và Giải thích
                                                           │
                                                           ▼
API Gateway <── (Consume) <── Kafka Topic: query.responses <── Query Service <── (Produce) <── Kafka Topic: query.requests
      │                                                                                                 ▲
      ▼                                                                                                 │
[Ghi History JSON] ──> [Frontend hiển thị kết quả: SQL Preview, Explanation, Table & Chart] ────────────┘
```

1.  **Gửi yêu cầu:** Người dùng nhập câu hỏi trên Frontend. API Gateway tiếp nhận, tạo một mã định danh duy nhất (`correlation_id`), đóng gói dữ liệu và đẩy vào topic `nl2sql.requests` của Kafka.
2.  **Xử lý AI:** NL2SQL Service đóng vai trò là Consumer tiêu thụ tin nhắn từ topic này. Dịch vụ khởi chạy đường ống Multi-Agent Pipeline kết hợp LLM để phân tích ý định, sinh mã SQL/MQL và giải thích, sau đó đẩy kết quả vào topic `nl2sql.responses` (hoặc định tuyến tiếp qua Gateway).
3.  **Thực thi dữ liệu:** API Gateway nhận kết quả SQL/MQL từ luồng AI, gửi tiếp một yêu cầu thực thi bất đồng bộ vào topic `query.requests`. Query Service tiêu thụ tin nhắn này, chạy qua bộ lọc bảo mật tĩnh, thiết lập phiên kết nối read-only để lấy dữ liệu từ cơ sở dữ liệu và đẩy kết quả trả về vào topic `query.responses`.
4.  **Hoàn tất và hiển thị:** API Gateway làm nhiệm vụ lắng nghe kết quả từ `query.responses` dựa vào `correlation_id` để kết hợp mã SQL, lời giải thích và bảng kết quả thô. Gateway lưu toàn bộ thông tin này vào query history file và trả về Frontend. Giao diện người dùng nhận dữ liệu, vẽ biểu đồ tương ứng và kết thúc luồng.

### 3.4.2. Luồng hiển thị Dashboard đồng bộ (Synchronous Dashboard Flow)

Được áp dụng khi người dùng mở các màn hình báo cáo, danh sách bảng điều khiển (Dashboard) tĩnh. Luồng này yêu cầu tốc độ phản hồi cực nhanh dưới 1 giây và không cần xử lý AI:

1.  **Yêu cầu trực tiếp:** Người dùng truy cập trang Dashboard. Frontend gửi yêu cầu tải dữ liệu đến API Gateway thông qua giao thức HTTPS REST thông thường.
2.  **Làm mới song song (Parallel Refresh):** API Gateway bỏ qua tầng tin nhắn Kafka, thực hiện gọi trực tiếp REST API `POST /execute` của Query Service. Để tăng tốc độ hiển thị nhiều Widget biểu đồ cùng lúc, Gateway sử dụng kỹ thuật lập trình bất đồng bộ `asyncio.gather` trong Python để gọi đồng thời hàng loạt yêu cầu truy vấn đến Query Service song song.
3.  **Thực thi và Trả kết quả:** Query Service tiếp nhận các truy vấn SQL tĩnh đã lưu trong Dashboard, validate nhanh qua lớp bảo mật rule-based và truy xuất trực tiếp cơ sở dữ liệu. Kết quả trả về được đóng gói thành cấu trúc JSON-serializable để API Gateway phản hồi về Frontend hiển thị tức thời cho người dùng.

### 3.4.3. Luồng kết nối và nạp dữ liệu đa nguồn (Data Connection & Import Flow)

Đối với các hệ thống phân tích dữ liệu doanh nghiệp lớn, khả năng kết nối và hợp nhất dữ liệu từ nhiều nguồn khác nhau (Multi-source Data Integration) là yêu cầu bắt buộc. Luồng kết nối và import dữ liệu được thiết kế nhằm đồng bộ hóa cấu trúc lược đồ dữ liệu từ các hệ thống CSDL nghiệp vụ bên ngoài vào hệ thống Agent SQL mà không ảnh hưởng tới hiệu năng của hệ thống gốc:

```
[User UI: Connection Hub] ──> API Gateway ──> (Mã hóa AES-128) ──> [Supabase: saved_connections]
                                  │
                                  ▼ (Gọi API)
                          [Import Service]
                      - Tải Connection Profile
                      - Kích hoạt Adapter tương ứng
                      - Trích xuất Metadata & Sinh MDL Manifest
                                  │
      ┌───────────────────────────┴───────────────────────────┐
      ▼ (Database Source)                                     ▼ (Local File / Dump)
[PostgreSQL / MySQL / MongoDB / SQLite / Redis]        [CSV / XLSX / JSON / Parquet / SQL dump]
      │                                                       │
      ▼ (Import data)                                         ▼ (Upload & Parse)
[Supabase: imported_<source>_<suffix>] <──────────────────────┘
      │
      ▼ (Phát tín hiệu /schema/refresh)
[NL2SQL Service] ──> (Cập nhật Schema Cache tức thì) ──> [AI Agent sẵn sàng truy vấn]
```

Luồng xử lý bao gồm 4 bước kỹ thuật tự động hóa khép kín:

1.  **Mã hóa, lưu trữ kết nối an toàn (Secure Profile Store) và Chia sẻ cộng tác (Connection Collaboration):**
    *   **Mã hóa bảo mật cao:** Khi người dùng cấu hình thông số kết nối cơ sở dữ liệu trên giao diện Frontend (*Connection Hub*), API Gateway tiếp nhận thông tin (gồm IP, Port, Username, Password, Database Name, Connection String). Trước khi lưu thông tin này vào bảng `saved_connections` trong Supabase PostgreSQL, hệ thống sử dụng thư viện `cryptography` để mã hóa toàn bộ dữ liệu nhạy cảm bằng **thuật toán đối xứng AES-128 ở chế độ mã hóa Fernet**. Khóa mã hóa được cấu hình qua biến môi trường an toàn. Chỉ khi Backend thực hiện kết nối thực tế mới tiến hành giải mã trong bộ nhớ tạm thời, triệt tiêu hoàn toàn rủi ro lộ lọt thông tin.
    *   **Phân quyền chia sẻ kết nối:** Hệ thống cung cấp tính năng chia sẻ kết nối (*Connection Sharing*) nhằm hỗ trợ làm việc nhóm. Chủ sở hữu kết nối có thể cấp quyền truy cập cho các thành viên khác bằng Email thông qua các Endpoint `/connections/{conn_id}/members`. Quyền truy cập được phân tách rõ ràng thành các vai trò chuyên biệt (như `owner` - có toàn quyền chỉnh sửa/xóa kết nối, và `viewer` - chỉ được phép sử dụng kết nối để đặt câu hỏi AI hoặc xem Dashboard mà không được quyền xem thông tin mật khẩu hoặc chuỗi kết nối).

2.  **Hai mô hình tích hợp dữ liệu (Zero-Data-Copy vs. Data Copying):**
    Hệ thống phân tách luồng tích hợp dữ liệu thành hai cơ chế hoạt động riêng biệt tùy theo loại nguồn dữ liệu:
    *   **Mô hình Không sao chép dữ liệu (Zero-Data-Copy) - Áp dụng cho Cơ sở dữ liệu nghiệp vụ gốc:** Đối với PostgreSQL, MySQL, MongoDB, SQLite, Redis và DuckDB, hệ thống **không thực hiện sao chép bất kỳ bản ghi dữ liệu vật lý nào** về kho lưu trữ Supabase của Agent SQL. Điều này đảm bảo tính toàn vẹn và bảo mật tuyệt đối cho dữ liệu gốc của doanh nghiệp, tuân thủ nguyên tắc *Zero-Risk Proxy*. Thay vào đó, hệ thống chỉ trích xuất thông tin cấu trúc (Metadata) để phục vụ quá trình sinh câu lệnh. Khi người dùng gửi câu hỏi, Query Service sẽ sử dụng profile kết nối đã mã hóa để truy vấn **trực tiếp và thời gian thực** trên CSDL nghiệp vụ thông qua cơ chế driver chỉ đọc (Read-only Driver).
    *   **Mô hình Sao chép và nạp dữ liệu (Data Copying) - Áp dụng cho Tệp tin cục bộ (File Upload):** Đối với các tệp tin tải lên (CSV, Excel/XLSX, JSON, Parquet, SQL dump), do không có hệ quản trị cơ sở dữ liệu chạy trực tiếp để hỗ trợ truy vấn từ xa, `Import Service` sẽ parse nội dung tệp tin bằng thư viện `Pandas`, phân tích kiểu dữ liệu động của từng cột, tự động tạo các bảng vật lý tương ứng trong Supabase PostgreSQL dưới định dạng `imported_<source_name>_<random_suffix>` và nạp toàn bộ dữ liệu thô vào đó. Sau đó, hệ thống tạo một profile kết nối giả lập (*file-scoped connection*) trong bảng `saved_connections` để người dùng có thể thực thi truy vấn SQL trên các bảng vừa nạp như một database thông thường.

3.  **Hệ thống Adapters chuyên biệt và Trích xuất Metadata nâng cao (Schema Inspection & Multi-Adapters):**
    `Import Service` vận hành một kiến trúc Adapter linh hoạt (`adapters/`) kế thừa từ lớp cơ sở `BaseAdapter`, cho phép tự động trích xuất metadata và tương thích hoàn hảo với từng loại nguồn dữ liệu đặc thù:
    *   **PostgreSQL & MySQL Adapters:** Kết nối đến hệ CSDL quan hệ mục tiêu, thực thi các câu lệnh truy vấn hệ thống danh mục `information_schema.tables` và `information_schema.columns` để lấy danh sách bảng, cột và kiểu dữ liệu vật lý. Đồng thời, adapter quét các bảng ràng buộc hệ thống (`information_schema.table_constraints`, `key_column_usage` và `constraint_column_usage`) để tự động xác định các khóa chính (`PRIMARY KEY`) và khóa ngoại (`FOREIGN KEY`) cùng các mối liên kết thực tế giữa các bảng.
    *   **MongoDB Adapter (NoSQL Schema Inference):** MongoDB là cơ sở dữ liệu phi quan hệ (NoSQL) hoạt động trên mô hình Schema-less (không có lược đồ cố định). Để tương thích với công cụ NL2SQL, MongoDB Adapter thực hiện một giải pháp đột phá: quét qua danh sách collection, lấy ngẫu nhiên một tập mẫu tối đa 50 tài liệu (sample documents) từ mỗi collection, sau đó sử dụng hàm đệ quy `_flatten_doc` để làm phẳng cấu trúc tài liệu lồng nhau (Nested JSON) thành cấu trúc phẳng một cấp duy nhất (ví dụ: trường lồng `{user: {name: "John"}}` được chuyển đổi thành trường phẳng `user_name`). Hệ thống tự động phân tích kiểu dữ liệu thực tế của các giá trị mẫu để suy diễn kiểu dữ liệu quan hệ tương ứng (như `STR`, `INT`, `OBJECTID`) và trích xuất các giá trị mẫu tiêu biểu đưa vào chú thích trường (`comment`) giúp nâng cao độ chính xác khi Prompting cho LLM.
    *   **SQLite Adapter:** Hỗ trợ đọc trực tiếp từ tệp tin SQLite cục bộ, phân tích lược đồ qua bảng hệ thống `sqlite_master` và các câu lệnh `PRAGMA table_info`.
    *   **Redis Adapter (Keyspace Pattern Scanner):** Thực hiện quét danh sách khóa trong bộ nhớ đệm (Redis Keyspace Mapping), phân tích các kiểu cấu trúc dữ liệu thô (String, Hash, List, Set, ZSet) và chuyển đổi chúng thành các định nghĩa bảng ngữ nghĩa để hỗ trợ phân tích key-value.
    *   **DuckDB Adapter:** Tích hợp DuckDB làm công cụ phân tích trung gian tốc độ cao, hỗ trợ chạy các truy vấn phân tích tổng hợp (OLAP) trực tiếp trên bộ nhớ đệm và tệp tin Parquet/CSV với hiệu năng vượt trội.
    *   **File Adapter:** Hỗ trợ đọc và phân tích cấu trúc của các định dạng tệp tải lên phổ biến: tự động phát hiện các Sheet trong Excel, phân tách các cột trong CSV, trích xuất schema của Parquet và phân tích cú pháp các câu lệnh tạo bảng trong SQL dump.

4.  **Tự động tạo lập Lớp ngữ nghĩa (MDL Manifest Generation):**
    Ngay sau khi trích xuất thành công lược đồ (Metadata) từ database nghiệp vụ bên ngoài, hệ thống tự động sinh ra một tệp cấu hình **MDL Manifest** (Model Definition Layer) theo chuẩn của Semantic Engine. Tệp MDL đặc tả chi tiết:
    *   **Models:** Bản đồ ánh xạ giữa các bảng vật lý nghiệp vụ và các mô hình logic nghiệp vụ.
    *   **Columns:** Chi tiết kiểu dữ liệu, tính chất (khóa chính, khóa ngoại) và chú thích ngữ nghĩa của từng cột.
    *   **Relationships:** Mô tả các mối quan hệ liên kết bảng (ví dụ: liên kết `many_to_one` giữa bảng `orders` và bảng `customers` đi kèm điều kiện kết nối chi tiết `orders.customer_id = customers.id`).
    Tệp MDL Manifest này được lưu trữ trực tiếp trong cơ sở dữ liệu và được nạp vào Semantic Engine (`wren-core-py` integration) tại Query Service, giúp các tác tử AI dịch chuyển từ việc truy vấn trên cấu trúc vật lý (Physical Query) sang truy vấn trực tiếp trên lớp ngữ nghĩa doanh nghiệp (Semantic Query), nâng cao tỷ lệ sinh mã chính xác và hạn chế ảo giác liên kết sai bảng.

5.  **Cơ chế Kích hoạt tức thì và Làm mới Bộ nhớ đệm AI (HTTP POST /schema/refresh):**
    Để đảm bảo trải nghiệm liền mạch cho người dùng, hệ thống tích hợp cơ chế đồng bộ hóa thời gian thực thông qua Event Hook. Ngay khi quá trình import file hoàn tất hoặc một kết nối CSDL mới được kích hoạt thành công, `Import Service` sẽ phát đi một tín hiệu HTTP POST bất đồng bộ tới API `/schema/refresh` của `nl2sql-service`. 
    Khi nhận được tín hiệu này, dịch vụ AI sẽ ngay lập tức thực hiện:
    *   Giải phóng hoàn toàn bộ nhớ đệm lược đồ cũ (*invalidate schema cache*).
    *   Kích hoạt module `SchemaRetriever` để gọi API lấy lược đồ mới từ `Import Service` và nạp lại vào bộ nhớ RAM.
    Nhờ cơ chế này, các tác tử AI (đặc biệt là Gatekeeper Agent và Architect Agent) có thể lập tức nhận diện chính xác các bảng dữ liệu, cấu trúc cột vừa mới kết nối để sinh truy vấn NL2SQL/NL2MQL ngay lập tức mà không yêu cầu quản trị viên phải khởi động lại bất kỳ dịch vụ Backend nào trong hệ thống.


---

## 3.5. Cơ chế Bảo mật và An toàn (Security & Safety Framework)

An toàn dữ liệu là nguyên tắc tối thượng trong kiến trúc của dự án Agent SQL. Giải pháp được thiết kế theo mô hình **Phòng thủ chiều sâu đa tầng (Defense in Depth)** vững chắc, hoạt động xuyên suốt từ tầng xử lý câu lệnh cho đến mức độ hạ tầng và cơ sở dữ liệu:

```
  [User Query / SQL]
          │
          ▼
┌──────────────────┐
│ Lớp 1: AI Prompt │ ──> Cấm lệnh DML/DDL, cấm dấu chấm phẩy, bắt buộc LIMIT 100
└────────┬─────────┘
         │ (Vượt qua)
         ▼
┌──────────────────┐
│ Lớp 2: Validator │ ──> Regex rà soát keywords cấm & Dân chủ hóa chuỗi chữ (String stripping)
└────────┬─────────┘
         │ (Vượt qua)
         ▼
┌──────────────────┐
│ Lớp 3: Driver    │ ──> Cưỡng chế session chỉ đọc readonly=True & Timeout 30 giây
└────────┬─────────┘
         │ (Vượt qua)
         ▼
┌──────────────────┐
│ Lớp 4: Database  │ ──> PostgreSQL Row Level Security (RLS) & Security Invoker Views
└──────────────────┘
```

### 3.5.1. Lớp 1: Kiểm duyệt ngữ cảnh AI (Prompt Constraints)

System Prompts của các tác tử AI được cấu hình cứng với các điều kiện ràng buộc bảo mật khắt khe:
*   **SELECT-Only Directive:** AI bị cấm tuyệt đối sinh ra các từ khóa sửa đổi cấu trúc hoặc dữ liệu cơ sở dữ liệu (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`).
*   **Auto-Limit Constraints:** Bắt buộc AI tự động nối thêm mệnh đề `LIMIT 100` vào tất cả các câu lệnh `SELECT` được tạo ra nếu người dùng không chỉ định cụ thể số dòng. Quy tắc này ngăn ngừa việc vô tình quét và tải hàng triệu dòng dữ liệu làm cạn kiệt tài nguyên máy chủ.
*   **Semicolon Ban:** AI tuyệt đối không được sử dụng dấu chấm phẩy ở cuối câu lệnh nhằm loại bỏ hoàn toàn nguy cơ chèn đa câu lệnh (Multi-statement Injection).

### 3.5.2. Lớp 2: Kiểm duyệt cú pháp tĩnh (Rule-based SQL Validator)

Nằm tại Query Service và hoạt động tách biệt hoàn toàn với các tác tử AI để đảm bảo tính khách quan và an toàn tuyệt đối. Trước khi bất kỳ câu lệnh SQL nào được gửi đi thực thi, hệ thống chạy qua hàm `validate_sql` rà soát 4 tầng kiểm duyệt tĩnh:
*   **String Literal Stripping:** Sử dụng hàm `_remove_string_literals` để tạm thời thay thế toàn bộ nội dung nằm trong dấu nháy đơn (`'...'`) và dấu nháy kép (`"..."`) thành các chuỗi rỗng. Kỹ thuật này giúp bộ lọc chỉ rà soát cấu trúc cú pháp thực tế của câu lệnh SQL, tránh tình trạng phát hiện nhầm (False Positive) khi người dùng tìm kiếm một sản phẩm có tên trùng với từ khóa bị cấm (ví dụ: tìm sản phẩm có tên "Drop shipping").
*   **SELECT-Only Enforcement:** Câu lệnh thô sau khi được normalize và strip khoảng trắng bắt buộc phải bắt đầu bằng từ khóa `SELECT` hoặc `WITH` (CTE).
*   **Forbidden Keyword Scan:** Quét và phát hiện sự hiện diện của danh sách các từ khóa bị cấm (`FORBIDDEN_KEYWORDS`): `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `CREATE`, `TRUNCATE`, `GRANT`, `REVOKE`, `EXEC`, `EXECUTE`, `MERGE`, `CALL`, `COPY`, `LOAD`, `REPLACE`, `UPSERT`.
*   **Dangerous Pattern Scan:** Nhận diện và chặn đứng các mẫu tiêm nhiễm độc hại (`DANGEROUS_PATTERNS`): dấu chấm phẩy đi kèm ký tự phân cách `;`, các ký tự chú thích một dòng `--` hoặc chú thích khối `/*`, các thủ tục hệ thống `xp_` / `sp_`, các lệnh đọc ghi file `INTO OUTFILE` / `LOAD_FILE`, và các lệnh Dos hệ thống `pg_sleep` / `benchmark`.

### 3.5.3. Lớp 3: Cưỡng chế phiên kết nối chỉ đọc (Read-Only Driver Engine)

Nếu câu lệnh SQL vượt qua được lớp rà soát cú pháp tĩnh ở trên, hệ thống tiếp tục áp dụng cơ chế phòng thủ động tại tầng kết nối của Query Service:
*   **Connection Read-only Enforcement:** Trình kết nối cơ sở dữ liệu `psycopg2` của Query Service thiết lập thuộc tính `readonly=True` trực tiếp cho phiên làm việc với Supabase:
    ```python
    conn.readonly = True
    ```
    Cấu hình này là "chốt chặn vật lý" cực kỳ vững chắc: ngay cả khi một câu lệnh sửa đổi dữ liệu lọt qua toàn bộ các màng lọc cú pháp ở trên, database engine của PostgreSQL vẫn sẽ từ chối thực thi câu lệnh này và trả về lỗi Runtime.
*   **Query Timeout Enforcement:** Cấu hình tham số giới hạn thời gian thực thi tối đa 30 giây cho mỗi truy vấn, ngăn ngừa các cuộc tấn công treo hệ thống bằng các câu lệnh truy vấn nặng hoặc đệ quy vô hạn.
*   **Result Row Limit:** Query Service áp dụng giới hạn số dòng dữ liệu trả về thông qua hàm `fetchmany(max_rows + 1)` (mặc định giới hạn tối đa 1000 dòng). Nếu số dòng thực tế vượt quá giới hạn, hệ thống sẽ chỉ trích xuất đủ số lượng quy định và gửi kèm một cảnh báo để người dùng chủ động tối ưu lại câu hỏi.

### 3.5.4. Lớp 4: Bảo mật mức độ hàng của cơ sở dữ liệu (PostgreSQL RLS)

Kích hoạt tính năng **Row Level Security (RLS)** trên tất cả các bảng dữ liệu nghiệp vụ quan trọng trong Supabase PostgreSQL:
*   RLS đảm bảo dữ liệu hiển thị được lọc tự động theo mã người dùng (`user_id`) trích xuất từ JWT Token đăng nhập hợp lệ của Supabase Auth. 
*   Người dùng nghiệp vụ hoàn toàn không thể nhìn thấy thông tin của các phòng ban hoặc tài khoản khác, thiết lập một ranh giới cách ly dữ liệu tuyệt đối ở mức vật lý của database ngay cả khi AI sinh ra câu lệnh quét toàn bộ bảng (`SELECT *`).
*   Áp dụng thuộc tính `security_invoker=true` cho toàn bộ các PostgreSQL Views để cưỡng chế Views phải tuân thủ nghiêm ngặt các chính sách RLS của bảng nguồn.

---

## 3.6. Quy trình Kiểm soát Chất lượng (Quality Assurance Methodology)

Để đảm bảo tính ổn định, độ tin cậy và khả năng vận hành liên tục của hệ thống Microservices, dự án Agent SQL áp dụng quy trình kiểm soát chất lượng tự động hóa toàn diện từ đầu tới cuối:

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Integration    │ ──> │   Performance   │ ──> │    End-to-End   │ ──> │    Security     │
│  Pytest & Httpx │     │     Load (K6)   │     │   Playwright    │     │   Trivy Scan    │
└─────────────────┘     └─────────────────┘     └─────────────────┘     └─────────────────┘
```

*   **Kiểm thử Tích hợp API (API Integration Testing):** Sử dụng framework **Pytest** kết hợp với thư viện lập trình bất đồng bộ **Httpx** để tự động kiểm thử các endpoints của hệ thống vi dịch vụ. Quy trình này kiểm tra tính đúng đắn của luồng truyền tin giữa API Gateway và các dịch vụ Query Service, NL2SQL Service, đảm bảo tính nhất quán của dữ liệu JSON phản hồi.
*   **Kiểm thử Hiệu năng chịu tải (Performance Testing):** Sử dụng công cụ mã nguồn mở **K6** để chạy các kịch bản load test mô phỏng hàng trăm người dùng truy cập đồng thời. Trọng tâm kiểm thử đặt vào hai kịch bản: luồng hỏi AI bất đồng bộ qua Kafka và luồng làm mới đồng thời nhiều Widget biểu đồ trên Dashboard để đánh giá khả năng phản hồi và phát hiện các điểm nghẽn cổ chai (Bottlenecks) về CPU/RAM của hệ thống.
*   **Kiểm thử giao diện người dùng đầu cuối (E2E Testing):** Sử dụng **Playwright** để tự động giả lập hành vi tương tác thực tế của người dùng trên trình duyệt (nhấp chuột, nhập câu hỏi, mở Sidebar Connection, import dữ liệu từ file và nhấn nút Run SQL). Lớp kiểm thử này đảm bảo Frontend hoạt động ổn định và tương thích tốt trên nhiều môi trường hiển thị.
*   **Kiểm thử an toàn hạ tầng (Security Vulnerability Scanning):** Tích hợp công cụ **Trivy Scan** vào luồng làm việc. Trivy tự động quét toàn bộ các Docker Images của dự án trước khi đóng gói để phát hiện các lỗ hổng bảo mật của các gói thư viện (CVE), phát hiện các lỗi cấu hình sai (misconfigurations) và ngăn chặn việc vô tình commit các khóa bí mật (secrets) lên repository.

---

## 3.7. Công nghệ sử dụng (Technology Stack)

Hệ sinh thái công nghệ của giải pháp Agent SQL được lựa chọn kỹ lưỡng để đảm bảo tính hiện đại, hiệu năng tối ưu và khả năng tích hợp trơn tru giữa các thành phần:

| Thành phần / Tầng | Công nghệ / Thư viện | Vai trò và Lý do lựa chọn |
| :--- | :--- | :--- |
| **Giao diện (Frontend)** | Next.js 16.2.4 (App Router) | Tối ưu hóa SEO, kết xuất SSR mượt mà, định tuyến thế hệ mới nhanh chóng. |
| | React 19.2.4 | Xây dựng các UI components tái sử dụng hiệu quả, quản lý trạng thái động tốt. |
| | TailwindCSS | Thiết kế giao diện Glassmorphism nhanh chóng trực tiếp trên HTML, tối ưu dung lượng CSS. |
| | Recharts & Mermaid | Trực quan hóa dữ liệu dynamic dưới dạng biểu đồ tương tác và sơ đồ liên kết ERD tự động. |
| | @supabase/ssr | Quản lý trạng thái đăng nhập đồng bộ giữa Client và Server qua cookie bảo mật. |
| **Điều phối & Backend** | Python 3.10+ & FastAPI | Xây dựng các API Backend bất đồng bộ (`async/await`) với tốc độ xử lý I/O vượt trội. |
| | Pydantic | Tự động xác thực cấu trúc dữ liệu tĩnh và chuẩn hóa JSON an toàn đầu vào API. |
| | Apache Kafka (KRaft mode) | Message Broker làm xương sống truyền tin bất đồng bộ cho luồng AI, cô lập lỗi tốt. |
| | Groq API (Whisper model) | Dịch vụ Speech-to-Text tốc độ cao phục vụ luồng tìm kiếm bằng giọng nói. |
| **Trí tuệ nhân tạo (AI)** | google-genai SDK | Tích hợp hệ sinh thái AI của Google (Gemini 3.1 Pro/3.5 Flash) để sinh mã SQL/MQL chính xác. |
| | OpenRouter SDK | Cổng kết nối trung gian linh hoạt đến các LLM hàng đầu thế giới (GPT-4o Mini). |
| | SchemaRetriever | Module tự động phân tích câu hỏi để cắt tỉa động lược đồ dữ liệu đầu vào chống ảo giác. |
| **Cơ sở dữ liệu & DevOps** | Supabase PostgreSQL | Hệ quản trị cơ sở dữ liệu quan hệ mạnh mẽ, lưu trữ metadata, dashboard và dữ liệu mẫu. |
| | Connection Pooling | Pooler Host / Session Mode tối ưu hóa vòng đời kết nối từ container Docker tới DB. |
| | Cryptography (AES-128) | Tiêu chuẩn mã hóa Fernet bảo vệ an toàn các chuỗi kết nối và mật khẩu trong DB. |
| | Docker & Docker Compose | Đóng gói microservices độc lập, Hot-Reload qua volume mount, deploy đồng bộ chỉ với 1 câu lệnh. |
| **Kiểm soát chất lượng (QA)** | Pytest & Httpx | Viết và thực thi các bài kiểm thử tích hợp API bất đồng bộ tự động. |
| | K6 & Playwright | Kiểm thử hiệu năng chịu tải hệ thống và kiểm thử E2E tương tác giao diện thực tế. |
| | Trivy Scan | Công cụ rà soát tự động các lỗ hổng bảo mật và rò rỉ secret trong Docker images. |
