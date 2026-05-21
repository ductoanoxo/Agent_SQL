# CHƯƠNG 3. PHƯƠNG PHÁP ĐỀ XUẤT

## 3.1. Tổng quan giải pháp (Solution Overview)

### 3.1.1. Mục tiêu của giải pháp

Hệ thống **Agent SQL** được định vị là một nền tảng phân tích dữ liệu tự phục vụ thông minh (Self-service Analytics Platform) với tầm nhìn chiến lược là "Bình dân hóa dữ liệu" (Democratizing data). Giải pháp được thiết kế nhằm giải quyết bài toán nghiệp vụ cốt lõi: cho phép những người dùng nghiệp vụ phi kỹ thuật (như Business Users, Product Managers, Data Analysts) có thể dễ dàng, nhanh chóng và tự chủ truy vấn các cơ sở dữ liệu phức tạp thông qua giao tiếp bằng ngôn ngữ tự nhiên (NL2SQL), loại bỏ sự phụ thuộc vào đội ngũ kỹ sư dữ liệu hoặc viết các truy vấn SQL thủ công.

### 3.1.2. Mô hình tiếp cận

Để hiện thực hóa mục tiêu trên mà không làm ảnh hưởng đến tính toàn vẹn và hiệu năng của hệ thống cơ sở dữ liệu nghiệp vụ hiện tại, Agent SQL sử dụng mô hình tiếp cận xây dựng một **"Vùng đệm an toàn chỉ đọc" (Zero-Risk Read-only Proxy)** nằm giữa người dùng cuối và các cơ sở dữ liệu gốc của doanh nghiệp. 

Hệ thống hoạt động dưới sự điều phối của kiến trúc đa dịch vụ (Microservices), kết hợp với quy trình xử lý đa tác tử chuyên biệt (**Multi-Agent Pipeline**) đóng vai trò là "não bộ" trí tuệ nhân tạo. Mô hình này cho phép:
*   Phân tích ý định người dùng và ánh xạ lược đồ dữ liệu chính xác để tránh ảo giác AI.
*   Cưỡng chế an toàn tuyệt đối ở cả tầng ứng dụng (AI prompts, Rule-based Validator) và tầng cơ sở dữ liệu (Read-only session, Connection limits).
*   Đồng bộ hóa dữ liệu từ đa nguồn (SQL, NoSQL, Files) thông qua một cổng nhập liệu trung gian thống nhất.

### 3.1.3. Các nguyên tắc cốt lõi

Giải pháp Agent SQL được xây dựng dựa trên 3 nguyên tắc nền tảng vững chắc:

1.  **An toàn dữ liệu tuyệt đối (Data Safety & Security):** Đây là nguyên tắc tối thượng của hệ thống. Giải pháp áp dụng cơ chế Read-only Proxy, tích hợp bộ lọc bảo mật rule-based độc lập để từ chối ngay lập tức mọi câu truy vấn chứa các từ khóa can thiệp hoặc thay đổi dữ liệu (`INSERT`, `UPDATE`, `DELETE`, `DROP`). Đồng thời, hệ thống tự động ép các giới hạn tài nguyên khắt khe (Hard Limit) như tự động chèn mệnh đề `LIMIT` và giới hạn thời gian thực thi (Timeout). Hạ tầng còn được bảo vệ bằng cơ chế khởi chạy không có quyền root (Non-root Execution) và quét lỗ hổng hình ảnh Docker tự động bằng Trivy.
2.  **Trải nghiệm người dùng cao cấp (Premium UX):** Đơn giản hóa tối đa quy trình phân tích dữ liệu. Người dùng nhập câu hỏi bằng văn bản tiếng Việt/Anh (hoặc bằng giọng nói thông qua Speech-to-Text), hệ thống sẽ trả về kết quả dạng bảng dữ liệu sinh động và tự động chuyển đổi thành biểu đồ trực quan (Line, Bar, Pie chart) bằng Recharts. AI cũng cung cấp các đoạn giải thích logic câu lệnh SQL bằng tiếng Việt giúp người dùng dễ dàng đối chiếu, kiểm chứng. Giao diện Frontend được thiết kế theo phong cách Glassmorphism hiện đại mang lại cảm giác mượt mà và trực quan.
3.  **Khả năng mở rộng linh hoạt (Scalability & Performance):** Bằng việc phân rã hệ thống thành các vi dịch vụ (Microservices) độc lập kết hợp với cơ chế giao tiếp kép (Dual-Interface): luồng hội thoại AI sử dụng xử lý bất đồng bộ thông qua Apache Kafka để đảm bảo thông lượng cao và chịu tải tốt, trong khi luồng Dashboard sử dụng giao tiếp đồng bộ qua REST API kết hợp với kỹ thuật làm mới song song (Parallel Refresh) để giảm thiểu tối đa độ trễ.

---

## 3.2. Kiến trúc hệ thống (System Architecture)

Hệ thống Agent SQL được thiết kế dựa trên nền tảng kiến trúc Microservices hiện đại, tối ưu hóa cho việc xử lý ngôn ngữ tự nhiên bằng trí tuệ nhân tạo và thực thi truy xuất dữ liệu an toàn. Sự kết hợp giữa mô hình hướng sự kiện (Event-Driven) qua Apache Kafka và giao tiếp đồng bộ qua REST API tạo ra cơ chế "Dual-Interface" linh hoạt.

Kiến trúc tổng thể được phân tách chuyên biệt thành 5 tầng chính như sau:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TẦNG GIAO DIỆN (FRONTEND)                       │
│  - Màn hình tương tác Next.js 16 / React 19 / TailwindCSS              │
│  - Trực quan hóa dữ liệu dynamic (DataTable, Recharts, Mermaid ERD)    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (HTTPS REST API / Auth)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      TẦNG ĐIỀU PHỐI (API GATEWAY)                      │
│  - FastAPI Gateway: Entry point, Quản lý CORS, Định tuyến Microservices │
│  - Quản lý định danh (Supabase Auth Proxy), Lịch sử truy vấn (History) │
│  - Speech-to-Text Service (Groq Whisper), Dashboard Service            │
└─────────────┬─────────────────────┬──────────────────────┬─────────────┘
              │ (Kafka requests)    │                      │ (REST proxy)
              ▼                     ▼                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         TẦNG TIN NHẮN (KAFKA)                          │
│  - Apache Kafka (KRaft mode) - Xương sống truyền tin bất đồng bộ        │
│  - Topic requests & responses: nl2sql.requests, query.requests         │
└─────────────┬─────────────────────┬────────────────────────────────────┘
              │                     │
              ▼                     ▼
┌───────────────────────────────────┴────────────────────────────────────┐
│                       TẦNG DỊCH VỤ LÕI (SERVICES)                      │
│  - NL2SQL Service: Brain AI, Multi-Agent Pipeline (Gemini/OpenRouter)  │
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

*   **Tầng Giao diện (Frontend Layer):** Xây dựng trên Next.js 16 và React 19. Tầng này chịu trách nhiệm cung cấp giao diện tương tác (Chat Playground, SQL Preview, Database Schema Preview, Mermaid ERD, Chart Visualization và Dashboard Panel) giúp người dùng thực hiện toàn bộ thao tác tra cứu dữ liệu mà không cần viết code.
*   **Tầng Điều phối (API Gateway Layer):** Sử dụng FastAPI làm cổng vào trung tâm. Gateway tiếp nhận request từ Frontend, kiểm tra JWT Token (Supabase Auth), ghi nhận nhật ký hệ thống, lưu trữ lịch sử truy vấn vào tệp JSON, xử lý speech-to-text và điều phối các luồng xử lý Backend thông qua Kafka hoặc proxy trực tiếp.
*   **Tầng Tin nhắn (Messaging Layer):** Sử dụng Apache Kafka chạy ở chế độ KRaft. Tầng này chịu trách nhiệm quản lý hàng đợi tin nhắn, giúp hệ thống vận hành bất đồng bộ cho luồng AI tạo SQL, đảm bảo tính bền vững (durability), khả năng chịu tải và cách ly lỗi (fault isolation) giữa các vi dịch vụ.
*   **Tầng Dịch vụ lõi (Core Services Layer):** Gồm 3 dịch vụ chính:
    1.  *NL2SQL Service:* Triển khai Multi-Agent Pipeline (Gatekeeper, Architect, Generator, Validator, Repair) phối hợp với các LLM để sinh mã SQL/MQL tối ưu từ ngôn ngữ tự nhiên.
    2.  *Query Service:* Nhận câu lệnh SQL, rà soát bảo mật qua Rule-based Validator và thực thi trên database mục tiêu thông qua kết nối read-only an toàn.
    3.  *Import Service:* Đóng vai trò là hub kết nối và nạp dữ liệu. Hỗ trợ kết nối các hệ CSDL quan hệ (PostgreSQL, MySQL, SQLite), NoSQL (MongoDB), key-value (Redis) và tệp tin (CSV, Excel, JSON, Parquet, SQL dump) để nạp vào cơ sở dữ liệu Supabase phục vụ AI.
*   **Tầng Lưu trữ (Storage Layer):** Sử dụng Supabase PostgreSQL làm nơi lưu trữ tập trung dữ liệu import, lịch sử truy vấn, thông tin lưu kết nối (`saved_connections`) và thiết lập bảng điều khiển. Tích hợp Connection Pooling để duy trì hiệu năng kết nối ổn định.

---

## 3.3. Hệ thống Đa tác tử (Multi-Agent System - AI Brain)

"Trái tim" trí tuệ nhân tạo của giải pháp nằm ở dịch vụ **NL2SQL Service**, nơi vận hành mô hình **Hệ thống Đa tác tử (Multi-Agent System)** phối hợp chặt chẽ theo dạng đường ống tuần tự (Pipeline). 

Thay vì giao phó toàn bộ tác vụ cho một mô hình LLM đơn lẻ thực hiện trong một bước duy nhất (dễ sinh lỗi cú pháp và ảo giác), giải pháp chia tách quy trình thành **5 tác tử chuyên trách** hoạt động theo luồng dây chuyền khép kín, tự động sửa lỗi và kiểm định nghiêm ngặt:

```
                                  [Câu hỏi người dùng]
                                            │
                                            ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 0. Gatekeeper Agent (Lọc câu hỏi mơ hồ, chuyện phiếm, hoặc không hợp lệ) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (Hợp lệ)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 1. Architect Agent (Phân tích ý định, ánh xạ cấu trúc bảng & lập kế hoạch)│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (Kế hoạch JSON)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 2. SQL Generator Agent (Sinh câu lệnh SQL/MQL và diễn giải tiếng Việt)  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (SQL + Giải thích)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 3. Validator Agent (Đánh giá cú pháp, chống ảo giác schema & rà soát an toàn)│
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │ (Thất bại)                     │ (Hợp lệ / Sửa được)
                    ▼                                ▼
┌──────────────────────────────────────┐   ┌─────────────────────────────┐
│ 4. SQL Repair Agent (Tự động nhận log │   │    [Trả kết quả cuối cùng]  │
│    lỗi Runtime database để sửa đổi)  │   │  - Mã SQL/MQL hoàn thiện    │
└───────────────────┬──────────────────┘   │  - Đoạn giải thích tối ưu   │
                    │                      └─────────────────────────────┘
                    └────────────────────────────────▲
```

### 3.3.1. Tác nhân Gác cổng (Gatekeeper Agent)
*   **Vai trò:** Kiểm duyệt đầu vào (Input Filter).
*   **Nhiệm vụ:** Phân tích câu hỏi của người dùng so với lược đồ dữ liệu tổng thể. Xác định xem câu hỏi có thuộc phạm vi cơ sở dữ liệu hay không, có mang tính chất trò chuyện phiếm, chứa từ khóa vô nghĩa (gibberish), hoặc quá mơ hồ không thể xử lý.
*   **Cơ chế:** Nếu câu hỏi mơ hồ hoặc không liên quan, tác tử sẽ dừng ngay luồng xử lý và đưa ra các gợi ý cụ thể (`clarification_suggestions`) để hướng dẫn người dùng đặt câu hỏi chính xác hơn, giúp tiết kiệm tài nguyên LLM cho hệ thống.

### 3.3.2. Tác nhân Phân tích Ý định (Architect Agent)
*   **Vai trò:** Nhà thiết kế giải pháp (Solution Architect).
*   **Nhiệm vụ:** Tiếp nhận câu hỏi hợp lệ từ Gatekeeper Agent, đối chiếu với cấu trúc lược đồ dữ liệu (`schema`) đã qua lọc động. Xác định ý định truy vấn (`intent`), lựa chọn các bảng dữ liệu thực sự cần thiết (`selected_tables`) và xây dựng một kế hoạch truy vấn (`query_plan`) chi tiết.
*   **Cơ chế:** Đầu ra được định dạng thành một cấu trúc JSON chuẩn hóa, chứa logic liên kết bảng (`JOIN`), điều kiện lọc (`WHERE`), các phép toán gom cụm (`aggregation`) và sắp xếp. Bước này triệt tiêu hoàn toàn hiện tượng AI sinh ra các bảng ảo giác.

### 3.3.3. Tác nhân Sinh mã lệnh (SQL Generator Agent)
*   **Vai trò:** Kỹ sư lập trình SQL (SQL Developer).
*   **Nhiệm vụ:** Tiếp nhận bản kế hoạch JSON từ Architect Agent và viết câu lệnh truy vấn PostgreSQL (hoặc MQL đối với MongoDB) tối ưu nhất. Tác nhân này sử dụng các bí danh (`Alias`) ngắn gọn, viết các câu lệnh lồng nhau hoặc biểu thức bảng chung (`CTE`) một cách khoa học.
*   **Cơ chế:** Ngoài mã truy vấn, tác tử chịu trách nhiệm tạo ra một đoạn diễn giải bằng ngôn ngữ tự nhiên (`explanation`) để giải thích cặn kẽ logic của câu lệnh SQL cho người dùng phi kỹ thuật.

### 3.3.4. Tác nhân Kiểm định và Sửa lỗi (Validator Agent)
*   **Vai trò:** Chuyên viên kiểm định chất lượng (QA/QC Auditor).
*   **Nhiệm vụ:** Thực hiện đánh giá tính đúng đắn về mặt cú pháp và tính an toàn về mặt bảo mật của câu lệnh vừa sinh ra.
*   **Cơ chế:** Validator Agent kiểm tra chéo xem mã lệnh có sử dụng đúng các bảng, cột trong schema thực tế không. Nếu phát hiện các lỗi cú pháp nhỏ (như thiếu dấu ngoặc đơn, sai tên bí danh bảng), tác tử sẽ tự động sửa lỗi (`corrected_sql`) và cập nhật lại phần giải thích (`corrected_explanation`) trước khi chuyển tiếp.

### 3.3.5. Tác nhân Tự động Khắc phục (SQL Repair Agent)
*   **Vai trò:** Kỹ sư tự động vá lỗi (Self-Healing Engineer).
*   **Nhiệm vụ:** Đóng vai trò là cơ chế fallback tự sửa lỗi khi câu lệnh SQL gặp lỗi Runtime trong quá trình thực thi thực tế trên Database.
*   **Cơ chế:** Khi Query Service trả về thông báo lỗi chi tiết của cơ sở dữ liệu (`error_message`), SQL Repair Agent sẽ tiếp nhận câu hỏi gốc, câu lệnh SQL bị lỗi cùng mã lỗi đó để phân tích nguyên nhân và sinh ra một câu lệnh SQL đã được sửa chữa. Câu lệnh mới sẽ chạy quay ngược lại Validator Agent để rà soát trước khi thực thi lại, tạo nên vòng lặp tự phục hồi khép kín (Self-Healing Loop).

---

## 3.4. Quy trình vận hành và Luồng dữ liệu (Operational Workflow)

Để đáp ứng tối ưu cả hai khía cạnh: thông lượng xử lý AI lớn và tốc độ hiển thị giao diện nhanh chóng, Agent SQL áp dụng cơ chế **Giao diện kép (Dual-Interface)** phân tách luồng dữ liệu Backend thành hai quy trình vận hành độc lập:

### 3.4.1. Luồng truy vấn AI bất đồng bộ (Asynchronous NL2SQL Flow)

Được sử dụng khi người dùng gửi câu hỏi tự nhiên trên màn hình Chat. Luồng này vận hành hướng sự kiện (Event-Driven) thông qua Apache Kafka nhằm đảm bảo hệ thống không bị nghẽn khi xử lý các tác vụ AI mất nhiều thời gian (thường từ 2 - 5 giây):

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

---

## 3.5. Cơ chế Bảo mật và An toàn (Security and Safety Framework)

An toàn dữ liệu là nguyên tắc cốt lõi và được thiết kế theo mô hình **Phòng thủ chiều sâu đa tầng (Defense in Depth)** xuyên suốt từ tầng AI Prompts, tầng kiểm duyệt Backend cho đến hạ tầng DevOps và cơ sở dữ liệu:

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
*   System Prompts của các tác tử AI được cấu hình cứng với các điều kiện ràng buộc bảo mật khắt khe. AI bị cấm tuyệt đối sinh ra các từ khóa sửa đổi dữ liệu và được huấn luyện để tự động thêm mệnh đề `LIMIT 100` vào tất cả các câu lệnh SELECT nếu không có chỉ định từ người dùng nhằm tránh khai thác làm cạn kiệt tài nguyên máy chủ.

### 3.5.2. Lớp 2: Kiểm duyệt cú pháp tĩnh (Rule-based SQL Validator)
*   Nằm tại Query Service và hoạt động tách biệt hoàn toàn với các tác tử AI. Trước khi thực thi bất kỳ truy vấn nào (kể cả câu lệnh do người dùng tự chỉnh sửa thủ công), hệ thống sử dụng hàm `validate_sql` để:
    *   Tự động gỡ bỏ các ký tự chú thích nguy hiểm như `--` và `/*` thường dùng trong tấn công SQL Injection.
    *   Bóc tách toàn bộ chuỗi ký tự nằm trong dấu nháy (`_remove_string_literals`) để lọc cú pháp khách quan, tránh nhận diện nhầm.
    *   Quét và chặn đứng các từ khóa bị cấm (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `CREATE`, `TRUNCATE`, `EXEC`, `COPY`, `LOAD`) cùng các mẫu đa truy vấn qua dấu chấm phẩy `;`.

### 3.5.3. Lớp 3: Cưỡng chế phiên kết nối chỉ đọc (Read-Only Driver Engine)
*   Trình kết nối cơ sở dữ liệu `psycopg2` của Query Service thiết lập thuộc tính `readonly=True` trực tiếp cho phiên làm việc với Supabase. Cấu hình này là "chốt chặn vật lý" cực kỳ vững chắc: ngay cả khi một câu lệnh sửa đổi dữ liệu lọt qua toàn bộ các màng lọc cú pháp ở trên, database engine của PostgreSQL vẫn sẽ từ chối thực thi câu lệnh này và trả về lỗi Runtime.
*   Cấu hình tham số `QUERY_TIMEOUT_MS` giới hạn tối đa 30 giây cho mỗi truy vấn, ngăn ngừa các cuộc tấn công treo hệ thống bằng các câu lệnh truy vấn nặng hoặc đệ quy vô hạn.

### 3.5.4. Lớp 4: Bảo mật mức độ hàng của cơ sở dữ liệu (PostgreSQL RLS)
*   Kích hoạt tính năng **Row Level Security (RLS)** trên tất cả các bảng dữ liệu nghiệp vụ quan trọng trong Supabase PostgreSQL. RLS đảm bảo dữ liệu hiển thị được lọc tự động theo mã người dùng (`user_id`) trích xuất từ JWT Token đăng nhập hợp lệ. Người dùng nghiệp vụ hoàn toàn không thể nhìn thấy thông tin của các phòng ban hoặc tài khoản khác, thiết lập một ranh giới cách ly dữ liệu tuyệt đối ở mức vật lý của database.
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

1.  **Kiểm thử Tích hợp API (API Integration Testing):** Sử dụng framework **Pytest** kết hợp với thư viện lập trình bất đồng bộ **Httpx** để tự động kiểm thử các endpoints của hệ thống vi dịch vụ. Quy trình này kiểm tra tính đúng đắn của luồng truyền tin giữa API Gateway và các dịch vụ Query Service, NL2SQL Service, đảm bảo tính nhất quán của dữ liệu JSON phản hồi.
2.  **Kiểm thử Hiệu năng chịu tải (Performance Testing):** Sử dụng công cụ mã nguồn mở **K6** để chạy các kịch bản load test mô phỏng hàng trăm người dùng truy cập đồng thời. Trọng tâm kiểm thử đặt vào hai kịch bản: luồng hỏi AI bất đồng bộ qua Kafka và luồng làm mới đồng thời nhiều Widget biểu đồ trên Dashboard để đánh giá khả năng phản hồi và phát hiện các điểm nghẽn cổ chai (Bottlenecks) về CPU/RAM của hệ thống.
3.  **Kiểm thử giao diện người dùng đầu cuối (E2E Testing):** Sử dụng **Playwright** để tự động giả lập hành vi tương tác thực tế của người dùng trên trình duyệt (nhấp chuột, nhập câu hỏi, mở Sidebar Connection, import dữ liệu từ file và nhấn nút Run SQL). Lớp kiểm thử này đảm bảo Frontend hoạt động ổn định và tương thích tốt trên nhiều môi trường hiển thị.
4.  **Kiểm thử an toàn hạ tầng (Security Vulnerability Scanning):** Tích hợp công cụ **Trivy Scan** vào luồng làm việc. Trivy tự động quét toàn bộ các Docker Images của dự án trước khi đóng gói để phát hiện các lỗ hổng bảo mật của các gói thư viện (CVE), phát hiện các lỗi cấu hình sai (misconfigurations) và ngăn chặn việc vô tình commit các khóa bí mật (secrets) lên repository.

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
