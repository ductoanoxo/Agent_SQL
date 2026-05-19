# Quy trình Phát triển Toàn dự án Agent SQL
> Vibe Coding Workflow — AI-Centric Software Development Process

---

## 🗺️ Bức tranh toàn cảnh

```mermaid
flowchart TD
    subgraph PHASE1["📋 Phase 1 — Định nghĩa Sản phẩm"]
        PRD["📄 PRD.md\n(What & Why)\n• Personas\n• Functional Req\n• Non-Functional Req\n• Security Req"]
        US["📝 user_story.md\n(Who & When done)\n• User Stories\n• Acceptance Criteria\n• Agent phụ trách"]
        ROAD["🗺️ ROADMAP.md\n(Phases & Priorities)\n• P1 → P4\n• DoD từng feature\n• Rủi ro & lưu ý"]
        PRD --> US --> ROAD
    end

    subgraph PHASE2["🏗️ Phase 2 — Lên Kế hoạch Kỹ thuật"]
        IMPL_OV["📊 implementplan_overview.md\n(Tổng hợp trạng thái)\n• Đã xong / Chưa làm\n• Ưu tiên cao/thấp"]
        IMPL_DT["📐 implementplan/\n(Chi tiết từng phần)\n• Backend plan\n• Frontend plan\n• Infra plan\n• Security plan"]
        ROAD --> IMPL_OV --> IMPL_DT
    end

    subgraph PHASE3["🤖 Phase 3 — Agent Execution"]
        RULES["📏 RULES.md\n(Agent Governance)\n• Routing rules\n• YAGNI principle\n• Git hygiene\n• Checklist DoD"]

        subgraph AGENTS["Agents thực thi"]
            SQL_AGENT["🧠 SQL Agent\n(Não bộ)\n• NL2SQL pipeline\n• Schema analysis\n• Validate SQL\n• Explain & Chart"]
            QA_AGENT["🕵️ QA Expert Agent\n(Người gác cổng)\n• Sinh Test Cases\n• API Integration Test\n• K6 Load Test\n• Test Report"]
            DEVSEC_AGENT["🛡️ DevSecOps Agent\n(Xương sống)\n• Docker Non-root\n• Trivy Security Scan\n• Secret leak check"]
        end

        IMPL_DT --> RULES
        RULES --> SQL_AGENT
        RULES --> QA_AGENT
        RULES --> DEVSEC_AGENT
    end

    subgraph PHASE4["🧰 Phase 4 — Skills (Reusable Capabilities)"]
        SK_SUPABASE["🗄️ Supabase Skill"]
        SK_FRONTEND["🖥️ Frontend Skill\n(Glassmorphism)"]
        SK_CONTEXT["🔗 LLM/AI Context Skill"]
        SK_SECURITY["🔒 Trivy Security Skill"]
        SK_TEST_GEN["📋 Test Case Generation Skill"]
        SK_API["🔌 API Integration Skill\n(Pytest + Httpx)"]
        SK_K6["⚡ K6 Performance Skill"]
        SK_REPORT["📊 Test Report Writing Skill"]
        SK_SUMMARY["📝 Summary Skill"]

        SQL_AGENT --> SK_SUPABASE & SK_FRONTEND & SK_CONTEXT
        QA_AGENT --> SK_TEST_GEN --> SK_API --> SK_K6 --> SK_REPORT
        DEVSEC_AGENT --> SK_SECURITY
    end

    subgraph PHASE5["✅ Phase 5 — Quality Gate"]
        API_RESULT["🟢 API Test Results\napi_test_results.md\n100% Pass?"]
        K6_RESULT["⚡ K6 Summary\nk6_summary.json\nP95 < threshold?"]
        TRIVY_RESULT["🛡️ Trivy Report\nNo CRITICAL vuln?\nNo secret leak?"]
        TEST_REPORT["📋 Test Report\ntest_report.md\nFinal Summary"]

        SK_REPORT --> TEST_REPORT
        SK_K6 --> K6_RESULT
        SK_API --> API_RESULT
        SK_SECURITY --> TRIVY_RESULT
        API_RESULT & K6_RESULT & TRIVY_RESULT --> TEST_REPORT
    end

    subgraph PHASE6["🚀 Phase 6 — Release Decision"]
        REVIEW{"👤 Human Review\nPass tất cả gate?"}
        DEPLOY["🚀 Deploy\n(Docker Compose)"]
        ITERATE["🔄 Iterate\nFix & Retry"]

        TEST_REPORT --> REVIEW
        REVIEW -- "✅ All Pass" --> DEPLOY
        REVIEW -- "❌ Fail" --> ITERATE
        ITERATE --> PHASE3
    end
```

---

## 📦 Chi tiết từng Phase

### Phase 1 — Định nghĩa Sản phẩm

| File | Mục đích | Trả lời câu hỏi |
|:---|:---|:---|
| [`docs/PRD.md`](file:///home/traductoan/Agent_SQL/docs/PRD.md) | Product Requirements | *What* cần làm & *Why* |
| [`docs/user_story.md`](file:///home/traductoan/Agent_SQL/docs/user_story.md) | User Stories + Personas | *Who* dùng & *When* gọi là xong |
| [`docs/ROADMAP.md`](file:///home/traductoan/Agent_SQL/docs/ROADMAP.md) | Phase & Priority | *Làm theo thứ tự nào* |

> [!IMPORTANT]
> PRD là **nguồn sự thật duy nhất (Single Source of Truth)**. Mọi decision trong project đều phải trace back về PRD.

---

### Phase 2 — Lên Kế hoạch Kỹ thuật

| File | Mục đích |
|:---|:---|
| [`implementplan/implementplan_overview.md`](file:///home/traductoan/Agent_SQL/implementplan/implementplan_overview.md) | Snapshot trạng thái toàn hệ thống — đã xong/chưa xong |
| `implementplan/backend/`, `frontend/`, `security/`, `infras/` | Chi tiết implementation từng layer |
| [`docs/software_development.md`](file:///home/traductoan/Agent_SQL/docs/software_development.md) | Quy trình phát triển chuẩn (6 giai đoạn) |

---

### Phase 3 — Agent Execution

Hệ thống sử dụng kiến trúc **Multi-Agent phân vai rõ ràng**, được điều phối bởi [`RULES.md`](file:///home/traductoan/Agent_SQL/.agents/RULES.md):

```
.agents/
├── RULES.md              ← Governance layer (bắt buộc đọc trước)
└── agents/
    ├── qa-expert.md      ← QA Expert Agent
    ├── security/         ← DevSecOps Agent
    └── test-reporting/   ← Output của QA Agent
```

| Agent | Vai trò | Kích hoạt khi |
|:---|:---|:---|
| 🧠 **SQL Agent** | Bộ não — NL2SQL core engine | Làm mọi logic truy vấn, schema, UI |
| 🕵️ **QA Expert** | Người gác cổng — Full testing pipeline | Có feature mới cần test |
| 🛡️ **DevSecOps** | Xương sống — Security & Docker | Đụng tới Docker/infra/security |

---

### Phase 4 — Skills (Reusable Capabilities)

Skills là các **module tái sử dụng** mà Agent gọi vào để thực hiện task cụ thể:

```
.agents/skills/
├── supabase/         ← Làm việc với Supabase DB
├── frontend/         ← Build UI (Glassmorphism standards)
├── context/          ← LLM/AI integration patterns
├── security/trivy/   ← Quét bảo mật
├── Summary/          ← Tóm tắt feature/workflow
└── testing/
    ├── test-case-generation/  ← Sinh test cases (JSON)
    ├── api-integration/       ← Pytest + Httpx
    ├── k6-performance/        ← Load testing
    └── test-reporting/        ← Tổng hợp báo cáo
```

> [!TIP]
> **Skills = Playbooks**. Agent không hardcode logic, chỉ đọc và làm theo SKILL.md. Đây là lý do workflow có thể tái sử dụng và chuẩn hóa.

---

### Phase 5 — Quality Gate (Cổng chất lượng bắt buộc)

Theo PRD §5.3 — **không có code nào lên Production nếu chưa pass gate này:**

```
QA Expert Agent Output:
├── test_cases.json              ← Input: danh sách test cases
├── api_test_results.md          ← Kết quả Pytest (phải 100% Pass)
├── k6_summary.json              ← Kết quả Load test (P95 < threshold)
└── test_report.md               ← Báo cáo tổng hợp cuối cùng

DevSecOps Agent Output:
└── Trivy Scan Report            ← Không có lỗi CRITICAL/HIGH
                                   Không có secret leak
```

| Gate | Tiêu chí Pass |
|:---|:---|
| API Integration | 100% test cases Pass |
| K6 Performance | P95 response time trong ngưỡng cho phép |
| Trivy Security | Không có lỗ hổng CRITICAL, không lộ secret |

---

### Phase 6 — Release Decision

```
Test Report ──► Human Review ──► Deploy (Docker)
                    │
                    └──► Fail ──► Iterate ──► Phase 3 (lặp lại)
```

Vòng lặp: **Plan → Build → Test → Review → Deploy → Improve**

---

## 🔄 Vòng lặp Knowledge Loop

```
Phát hiện pattern mới / Bug / Convention mới
            │
            ▼
    Cập nhật RULES.md hoặc SKILL.md
            │
            ▼
    Agent học lại ở lần request tiếp theo
```

> [!NOTE]
> Đây là điểm khác biệt lớn nhất của Agentic Development so với Vibe Coding thông thường: **Knowledge được tích lũy vào hệ thống file**, không chỉ nằm trong đầu người.

---

## 📊 Tổng kết quy trình

```
PRD (What/Why)
  ↓
User Story + Acceptance Criteria (Who/When done)
  ↓
ROADMAP (Priority + Phases)
  ↓
Implementation Plan (How — Architecture, Tech)
  ↓
RULES.md (Governance — Agent được làm gì, không làm gì)
  ↓
Skills (Playbooks — cách thực hiện cụ thể)
  ↓
Agents thực thi (SQL Agent / QA Agent / DevSecOps Agent)
  ↓
Quality Gate (Test Report + Trivy Scan)
  ↓
Human Review (Pass/Fail decision)
  ↓
Deploy → Collect Feedback → Update ROADMAP → Lặp lại
```

**Đây là Agentic SDLC** — Software Development Life Cycle với AI làm executor, con người làm architect và reviewer.
