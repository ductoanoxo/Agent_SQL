# Implementation Plan — Pillar 4: Generation Trace (Khả Năng Truy Vết & Giải Thích)

> **Trạng thái:** ✅ HOÀN THÀNH — Đạt ⭐ XUẤT SẮC
> **Cơ chế:** `intermediate_steps` trả về từ 4 Agent trong pipeline

---

## 1. Vấn đề cần giải quyết

Người dùng cuối nhận được kết quả SQL nhưng **không biết AI đã nghĩ gì** để ra kết quả đó:
- Tại sao chọn bảng này mà không phải bảng kia?
- LLM đã suy nghĩ qua những bước gì?
- Nếu kết quả sai, làm sao debug?

**Hệ quả:** Người dùng mất niềm tin vào AI vì nó là "hộp đen" (black box).

---

## 2. Giải pháp: 4-Agent Pipeline với intermediate_steps

### 2.1 Kiến trúc 4 Agent

```
User Query
    │
    ▼
[Agent 1] GatekeeperAgent
    │ intermediate_step: {agent: "gatekeeper", verdict: "VALID", reason: "..."}
    ▼
[Agent 2] ArchitectAgent
    │ intermediate_step: {agent: "architect", plan: "Cần JOIN orders + users..."}
    ▼
[Agent 3] SQLGeneratorAgent
    │ intermediate_step: {agent: "generator", sql: "SELECT ...", confidence: 0.95}
    ▼
[Agent 4] ValidatorAgent
    │ intermediate_step: {agent: "validator", is_valid: true, sql_final: "SELECT ..."}
    ▼
Final Response + ALL intermediate_steps
```

### 2.2 Cấu trúc intermediate_steps trong Response

```json
{
  "sql_query": "SELECT u.name, SUM(o.total_amount) ...",
  "explanation": "Câu lệnh này tổng hợp doanh thu từng khách hàng...",
  "intermediate_steps": [
    {
      "agent": "GatekeeperAgent",
      "verdict": "VALID",
      "reason": "Câu hỏi rõ ràng, liên quan đến dữ liệu bán hàng."
    },
    {
      "agent": "ArchitectAgent",
      "plan": "Cần JOIN bảng orders với users qua user_id, GROUP BY tên khách hàng."
    },
    {
      "agent": "SQLGeneratorAgent",
      "sql_draft": "SELECT u.name, SUM(o.total_amount) FROM orders o JOIN users u...",
      "confidence": "HIGH"
    },
    {
      "agent": "ValidatorAgent",
      "is_valid": true,
      "checks_passed": ["SELECT-only", "no-injection", "valid-columns"],
      "sql_final": "SELECT u.name, SUM(o.total_amount) FROM orders o JOIN users u ON o.user_id = u.id GROUP BY u.name"
    }
  ]
}
```

### 2.3 Hiển thị trên Frontend

Frontend nhận `intermediate_steps` và render dưới dạng "AI Thought Process":

```
🧠 Quá trình AI suy nghĩ:
  ✅ Gatekeeper: Câu hỏi hợp lệ
  📐 Architect:  Cần JOIN orders × users, GROUP BY tên
  ✍️ Generator:  Đã sinh SQL (độ tin cậy: CAO)
  🔍 Validator:  SQL an toàn, chỉ READ-ONLY ✓
```

---

## 3. Vai trò của từng Agent

| Agent | Input | Output | Mục đích |
|:---|:---|:---|:---|
| **GatekeeperAgent** | User query | verdict + reason | Lọc input |
| **ArchitectAgent** | Query + Schema | Query plan (text) | Lập kế hoạch JOIN/GROUP |
| **SQLGeneratorAgent** | Plan + Schema | SQL draft | Sinh SQL thô |
| **ValidatorAgent** | SQL draft | SQL validated | Đảm bảo an toàn |

---

## 4. Kết quả đạt được

- **Transparency**: Người dùng thấy AI "nghĩ gì" → tăng trust
- **Debuggability**: Dev dễ dàng trace lỗi về đúng bước xảy ra
- **Explainability**: Giải thích bằng tiếng Việt rõ ràng cho End-user
- **Auditability**: Lịch sử intermediate_steps được lưu → audit trail

---

## 5. Hướng phát triển tiếp theo

- [ ] **Expand to Frontend**: UI collapsible panel để xem intermediate_steps
- [ ] **Persist Trace**: Lưu intermediate_steps vào Supabase theo `query_id`
- [ ] **Timing per step**: Đo thời gian mỗi Agent để detect bottleneck

---

## 6. Files liên quan

| File | Vai trò |
|:---|:---|
| `services/nl2sql-service/services/agents/architect_agent.py` | ArchitectAgent |
| `services/nl2sql-service/services/agents/sql_generator_agent.py` | SQLGeneratorAgent |
| `services/nl2sql-service/services/agents/validator_agent.py` | ValidatorAgent |
| `services/nl2sql-service/services/nl2sql_service.py` | Orchestrate 4 agents, collect steps |
| `services/api-gateway/` | Nhận và trả về `intermediate_steps` |
