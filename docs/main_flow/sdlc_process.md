# Quy trình Phát triển Phần mềm 8-Phase (Agentic SDLC Process)

Tài liệu này đặc tả quy trình phát triển phần mềm chuẩn chỉnh 8-Phase áp dụng cho dự án **Agent SQL**. Quy trình này dung hợp giữa **SDLC truyền thống (an toàn, chặt chẽ)** và **AI-Agentic/Vibe Coding Workflow (tốc độ, tự động hóa)**, đảm bảo chất lượng vận hành doanh nghiệp (Production-Grade).

---

## 1. Bản đồ 8-Phase SDLC & Trách nhiệm Phối hợp

Mỗi giai đoạn trong quy trình đều thiết lập rõ ràng sự phối hợp giữa Con người (Human-in-the-loop) và các AI Agents chuyên trách:

```mermaid
flowchart TD
    %% Phase 1
    P1[Phase 1: Planning & Requirements<br>PRD ➜ User Story ➜ Roadmap] -->|Human + Planning Agent| P2[Phase 2: System Design<br>DB Schema, API Contract, Mermaid]
    
    %% Phase 2
    P2 -->|Human Approval - Quality Gate 1| P3[Phase 3: Implementation Plan per Agent<br>Task breakdown & DoD]
    
    %% Phase 3
    P3 -->|Context Injection| P4[Phase 4: Executing Agents<br>SQL, Dev, DevSecOps Experts]
    
    %% Phase 4 & 5
    P4 --> P5[Phase 5: Skills Invocation<br>Automated Test Case Gen, Security Scan]
    
    %% Phase 6
    P5 --> P6[Phase 6: Quality Gate<br>Pytest + Trivy + k6 Performance]
    
    %% Phase 7
    P6 -->|Fails Tests| P4
    P6 -->|Passes Tests| P7[Phase 7: Human Review & Deploy]
    
    %% Phase 8
    P7 --> P8[Phase 8: Monitor ➜ Feedback ➜ Iterate<br>Maintenance Loop]
    P8 -->|Telemetry & Bug reports| P1

    style P2 fill:#f9f,stroke:#333,stroke-width:2px
    style P6 fill:#bbf,stroke:#333,stroke-width:2px
    style P8 fill:#bfb,stroke:#333,stroke-width:2px
```

---

## 2. Chi tiết 8 Phase Triển khai

### Phase 1: Planning & Requirements (Kế hoạch & Yêu cầu)
*   **Mục tiêu:** Chuyển đổi ý tưởng thô thành tài liệu có cấu trúc.
*   **Hoạt động:**
    *   Xây dựng **PRD** xác định rõ Persona và Scope (Phạm vi).
    *   Tách nhỏ PRD thành các **User Stories** kèm Acceptance Criteria (AC - Tiêu chí nghiệm thu) rõ ràng.
    *   Xây dựng **ROADMAP** phân chia thứ tự ưu tiên (P1, P2, P3).
*   **AI Agent phụ trách:** Planning Agent (Hỗ trợ định hình tài liệu).

### Phase 2: System Design (Thiết kế Kiến trúc) `[THÊM MỚI]`
*   **Mục tiêu:** Tạo bản vẽ kỹ thuật (Blueprint) để chống hiện tượng **Architectural Drift** (Agent tự ý code theo logic riêng).
*   **Hoạt động:**
    *   Thiết kế **API Contract** (REST Endpoints / Swagger).
    *   Thiết kế **Database Schema** (PostgreSQL/MongoDB ERD).
    *   Thiết kế luồng dữ liệu (Dataflow / Sequence Diagram).
*   **AI Agent phụ trách:** Architect Agent (Phác thảo Mermaid/Swagger) ➜ **Human duyệt 100%**.

### Phase 3: Implementation Plan per Agent (Kế hoạch Triển khai)
*   **Mục tiêu:** Lập kế hoạch chi tiết mức Code cho từng Agent trước khi gõ phím.
*   **Hoạt động:**
    *   Breakdown nhiệm vụ chi tiết thành các Task Todo.
    *   Xác định rõ các file cần thay đổi: `[MODIFY]`, `[NEW]`, `[DELETE]`.
    *   Định nghĩa Definition of Done (DoD) cho từng Task.
*   **AI Agent phụ trách:** SQL/Dev/DevSecOps Agent lập kế hoạch dưới sự kiểm soát của Tech Lead.

### Phase 4: Agents Thực thi (Coding Phase)
*   **Mục tiêu:** Viết code và hiện thực hóa kế hoạch kỹ thuật.
*   **Hoạt động:**
    *   Các Agent chuyên trách bắt tay vào viết mã nguồn.
    *   Đảm bảo tuân thủ nghiêm ngặt các tệp luật cục bộ (`AGENTS.md`) của từng service.
*   **AI Agent phụ trách:** SQL Agent (Core Engine), DevOps Agent (Hạ tầng), QA Agent (Viết mã test).

### Phase 5: Skills được gọi vào (Skills Invocation)
*   **Mục tiêu:** Sử dụng các công cụ chuyên dụng (Skills) đã được chuẩn hóa để hỗ trợ quá trình phát triển.
*   **Hoạt động:**
    *   Kích hoạt skill tự động sinh test case.
    *   Gọi skill quét bảo mật tĩnh.
    *   Kích hoạt script test API hoặc test performance.
*   **AI Agent phụ trách:** QA Expert Agent & DevSecOps Expert Agent.

### Phase 6: Quality Gate (Chốt kiểm soát Chất lượng) `[MỞ RỘNG]`
*   **Mục tiêu:** Không để bất kỳ dòng code lỗi nào lọt lên Production.
*   **Hoạt động:**
    *   **Functional Testing:** Chạy Pytest + Httpx (API Integration Test) pass 100%.
    *   **Performance Testing:** Chạy k6 load test đo latency và throughput của API.
    *   **Security Scanning:** Chạy Trivy Scan quét container, dependencies và secrets leak.
*   **AI Agent phụ trách:** QA Expert Agent (chạy test) & DevSecOps Expert Agent (quét bảo mật).

### Phase 7: Human Review & Deploy (Duyệt & Triển khai)
*   **Mục tiêu:** Quyết định release sản phẩm bởi con người.
*   **Hoạt động:**
    *   Con người kiểm tra báo cáo Quality Gate (Test Report, Security Report).
    *   Duyệt Pull Request và tiến hành Deploy Docker container lên môi trường Live.
*   **Vai trò:** **Human-in-the-loop quyết định 100%**.

### Phase 8: Monitor ➜ Feedback ➜ Iterate (Bảo trì & Tối ưu) `[MỞ RỘNG]`
*   **Mục tiêu:** Thu thập phản hồi từ thực tế để liên tục tối ưu hóa hệ thống.
*   **Hoạt động:**
    *   Theo dõi logs, thời gian chạy SQL thực tế để phát hiện lỗi chậm chạp.
    *   Thiết lập Feedback Loop: Lấy lỗi runtime của SQL gửi lại làm ngữ cảnh (Few-shot learning) cho SQL Agent sửa lỗi tự động trong các câu hỏi sau.
*   **AI Agent phụ trách:** DevOps Agent (Monitor) ➜ Feedback loop ➜ Planning Agent (Iterate).

---

## 3. Tiêu chuẩn Phê duyệt (Quality Gates Checklist)

Mọi tính năng trước khi sáp nhập (Merge) vào nhánh chính phải hoàn thành bảng kiểm checklist sau:

| # | Tiêu chuẩn chất lượng | Công cụ kiểm tra | Trạng thái bắt buộc |
| :--- | :--- | :--- | :--- |
| 1 | API Contract matching | Pytest / Integration | **Bắt buộc** |
| 2 | Zero Critical Vulnerabilities | Trivy Scan | **Bắt buộc** |
| 3 | Read-only SQL compliance | AST Parser / SQLi check | **Bắt buộc** |
| 4 | Performance Latency < 500ms | k6 load test | **Khuyến nghị** |
| 5 | Non-root User container | Docker Inspect | **Bắt buộc** |
