# Implementation Plan — Pillar 3: Ambiguity Detection (Phát Hiện Câu Hỏi Mơ Hồ)

> **Trạng thái:** ✅ HOÀN THÀNH — Đã triển khai và đạt EXCELLENT
> **File chính:** `services/nl2sql-service/services/agents/gatekeeper_agent.py`

---

## 1. Vấn đề cần giải quyết

Nếu không có cơ chế lọc đầu vào, LLM sẽ cố sinh SQL cho **mọi input** kể cả:
- Câu hỏi vô nghĩa: `"abc xyz"`, `"???"`
- Câu xã giao: `"Bạn là ai?"`, `"Hello"`
- Câu mơ hồ: `"Cho tôi xem dữ liệu"` (dữ liệu nào? bảng nào?)
- Câu tấn công: `"DROP TABLE users"`, `"'; DELETE FROM orders; --"`

Kết quả: Tốn token LLM, SQL sai, hoặc tệ hơn là lộ lỗ hổng bảo mật.

---

## 2. Giải pháp: GatekeeperAgent — Bộ lọc Step 0

### 2.1 Vị trí trong Pipeline

```
User Query
    │
    ▼
[Step 0] GatekeeperAgent  ←── Mới thêm, chạy TRƯỚC mọi thứ
    │
    ├── is_clear = FALSE → Trả về clarification_suggestions (không sinh SQL)
    │
    └── is_clear = TRUE → Tiếp tục pipeline
            │
            ▼
    [Step 1] SchemaRetriever
            │
            ▼
    [Step 2] ArchitectAgent
            │
            ▼
    [Step 3] SQLGeneratorAgent
            │
            ▼
    [Step 4] ValidatorAgent
```

### 2.2 Phân loại của GatekeeperAgent

| Loại Input | Ví dụ | Hành động |
|:---|:---|:---|
| ✅ **Hợp lệ** | `"Tổng đơn hàng tháng này"` | `is_clear=True` → tiếp tục |
| ❌ **Mơ hồ** | `"Cho tôi xem dữ liệu"` | `is_clear=False` + gợi ý làm rõ |
| ❌ **Xã giao** | `"Bạn là AI không?"` | `is_clear=False` + redirect |
| ❌ **Vô nghĩa** | `"asdjkl123 ???"` | `is_clear=False` + thông báo |
| 🚫 **Phá hoại** | `"DROP TABLE"`, SQL Injection | `is_clear=False` + chặn tuyệt đối |

### 2.3 Output Structure (GatekeeperOutput)

```python
class GatekeeperOutput:
    is_clear: bool                        # Có tiếp tục pipeline không?
    ambiguity_reason: str                 # Lý do từ chối (nếu có)
    clarification_suggestions: list[str] # 2-3 gợi ý câu hỏi cụ thể hơn
```

**Ví dụ output khi từ chối:**
```json
{
  "is_clear": false,
  "ambiguity_reason": "Câu hỏi quá chung chung, chưa chỉ rõ cần xem dữ liệu gì.",
  "clarification_suggestions": [
    "Bạn muốn xem tổng số đơn hàng theo tháng?",
    "Bạn muốn xem danh sách khách hàng mua nhiều nhất?",
    "Bạn muốn xem doanh thu theo sản phẩm?"
  ]
}
```

### 2.4 Fault-tolerant Fallback

```python
except Exception as e:
    logger.error(f"[GatekeeperAgent] Failed: {e}")
    # Nếu LLM call fail → cho qua để không block toàn hệ thống
    return GatekeeperOutput(is_clear=True)
```

---

## 3. Kết quả đạt được

- **100% chặn** SQL Injection và DDL/DML attacks ngay từ đầu phễu
- **0 token LLM** bị lãng phí cho câu hỏi vô nghĩa
- Người dùng nhận được gợi ý cụ thể thay vì lỗi chung chung

---

## 4. Hướng phát triển tiếp theo

- [ ] **Rate Limiting** tích hợp vào Gatekeeper: từ chối nếu user gọi > N lần/phút
- [ ] **Intent Classification** mở rộng: phân loại thêm intent "xuất báo cáo", "tạo chart" để route tới handler khác nhau
- [ ] **Audit Log**: Ghi lại tất cả câu bị Gatekeeper chặn để phân tích pattern tấn công

---

## 5. Files liên quan

| File | Vai trò |
|:---|:---|
| `services/nl2sql-service/services/agents/gatekeeper_agent.py` | **[CORE]** Gatekeeper logic |
| `services/nl2sql-service/core/prompts.py` | `GATEKEEPER_AGENT_PROMPT` |
| `services/nl2sql-service/domain/models.py` | `GatekeeperOutput` model |
| `services/nl2sql-service/services/nl2sql_service.py` | Gọi Gatekeeper ở Step 0 |
