---
name: wren_skill
description: "Hướng dẫn sử dụng WrenAI — kiến trúc 3-service (UI / AI Service / Core), MDL Semantic Layer, 5-skill CLI workflow (onboarding → generate-mdl → usage → dlt-connector), 6-bước query pipeline (Recall → Context → SQL → DryPlan → Execute → Store), error recovery 3 phase. Áp dụng khi tích hợp WrenAI vào hệ thống, xây dựng NL2SQL pipeline, hoặc dùng Wren CLI với AI coding agent."
metadata:
  author: antigravity
  version: "2.0.0"
  source: "https://docs.getwren.ai/oss/overview/how_wrenai_works, https://docs.getwren.ai/oss/reference/skills"
  inspired_by: "WrenAI OSS (Apache 2.0)"
---

# WrenAI — Kiến trúc & Hướng dẫn Tích hợp

## 1. Kiến trúc 3-Service

WrenAI tách biệt hoàn toàn 3 tầng — đây là nguyên tắc thiết kế cốt lõi:

```
[Wren UI]              ← Giao diện người dùng: kết nối datasource, hỏi, xem kết quả
      ↓
[Wren AI Service]      ← Retrieval + Prompting + SQL Generation + Validation
      ↓
[Wren AI Core]         ← Metadata, business definitions, SQL translation (Semantic Layer)
      ↓
[Database / Datasource]
```

| Service | Trách nhiệm chính |
|---------|-------------------|
| **Wren UI** | User interaction, data source setup, question input, chart display |
| **Wren AI Service** | Chuyển câu hỏi tự nhiên → SQL workflow (không gửi raw prompt cho LLM) |
| **Wren AI Core** | MDL management, schema-to-business-context translation, SQL execution |

**Điểm quan trọng:** Wren AI Core có thể chạy **standalone** — tích hợp với AI coding agents, MCP clients, internal copilots mà không cần cả stack WrenAI.

---

## 2. MDL — Model Definition Language

MDL là "semantic schema" — agent viết SQL theo tên Model, Core tự xử lý JOIN/CTE thật.

### Cấu trúc MDL cơ bản

```json
{
  "models": [
    {
      "name": "Orders",
      "tableReference": { "schema": "public", "table": "orders" },
      "columns": [
        { "name": "id", "type": "INTEGER", "primaryKey": true },
        { "name": "user_id", "type": "INTEGER" },
        { "name": "total_amount", "type": "DECIMAL" },
        {
          "name": "revenue_after_tax",
          "type": "DECIMAL",
          "expression": "total_amount * 0.9"
        }
      ]
    },
    {
      "name": "Users",
      "tableReference": { "schema": "public", "table": "users" },
      "columns": [
        { "name": "id", "type": "INTEGER", "primaryKey": true },
        { "name": "name", "type": "VARCHAR" },
        { "name": "email", "type": "VARCHAR" }
      ]
    }
  ],
  "relationships": [
    {
      "name": "orders_users",
      "models": ["Orders", "Users"],
      "joinType": "MANY_TO_ONE",
      "condition": "Orders.user_id = Users.id"
    }
  ]
}
```

**Quy tắc agent khi viết SQL:**
- Luôn dùng tên Model (`Orders`, `Users`) — không dùng raw table (`orders`, `users`)
- Sử dụng calculated fields đã định nghĩa (`revenue_after_tax`) thay vì tính lại
- Không tự viết JOIN — để Semantic Layer tự xử lý qua relationship definitions

---

## 3. Wren CLI Skills — 4 Skills Chính thức

Theo tài liệu chính thức, WrenAI cung cấp 4 skills dạng **structured prompt guides** (không phải plugin hay extension):

### Cài đặt

```bash
# Tất cả skills
npx skills add Canner/WrenAI --skill '*'

# Hoặc dùng script
curl -fsSL https://raw.githubusercontent.com/Canner/WrenAI/main/skills/install.sh | bash

# Force update
curl -fsSL https://raw.githubusercontent.com/Canner/WrenAI/main/skills/install.sh | bash -s -- --force [skill-name]
```

Cài vào: `~/.claude/skills/` — phải **khởi động lại session** sau khi cài.

### 4 Skills và Mục đích

| Skill | Trigger kích hoạt | Mục đích |
|-------|-------------------|----------|
| **wren-onboarding** | "install wren", "set up wren engine", "connect a new database" | Setup môi trường, scaffolding project, cấu hình profile, chạy query đầu tiên |
| **wren-generate-mdl** | Khám phá schema lần đầu | 7-phase workflow: Connect → Discover → Normalize → Scaffold → Validate → Index → Iterate |
| **wren-usage** | Workflow hàng ngày | Recall lịch sử, fetch context, execute SQL, store kết quả |
| **wren-dlt-connector** | "connect HubSpot/Stripe/Salesforce data", "load data from REST API", "I have a .duckdb file" | SaaS API integration → DuckDB → auto-generate Wren project |

### Cấu trúc file skill

```
skill-name/
├── SKILL.md              # Workflow chính + YAML frontmatter
└── references/           # Tài liệu tham chiếu (load on-demand)
    ├── memory.md
    └── wren-sql.md
└── scripts/              # Utility scripts (e.g., introspection)
```

SKILL.md frontmatter format:
```yaml
---
name: wren-usage
description: Daily workflow for querying with Wren
version: "1.0.0"
license: Apache-2.0
---
```

---

## 4. Query Workflow 6 Bước (Wren Pattern)

Quy trình **bắt buộc** mỗi khi agent xử lý câu hỏi dữ liệu:

```
[User Question]
      ↓
[1] RECALL      — Vector search: tìm câu hỏi tương tự trong lịch sử
      ↓
[2] CONTEXT     — Fetch schema phù hợp (models, columns, relationships)
      ↓
[3] COMPOSE SQL — Viết SQL dùng tên MDL Model
      ↓
[4] DRY-PLAN    — Validate (với query phức tạp)
      ↓
[5] EXECUTE     — Transform + chạy trên DB thật
      ↓
[6] STORE       — Lưu NL→SQL vào memory nếu thành công
```

### Bước 1: Recall

```python
def recall_queries(question: str, limit: int = 3) -> list[dict]:
    embedding = embed(question)
    return lancedb_table.search(embedding).limit(limit).to_list()
```

- Similarity > 0.9 → dùng SQL đó làm template
- Không skip dù câu hỏi đơn giản

### Bước 2: Fetch Context

```python
def fetch_context(question: str) -> dict:
    embedding = embed(question)
    items = schema_table.search(embedding).limit(10).to_list()
    return {
        "models": [i for i in items if i["type"] == "model"],
        "columns": [i for i in items if i["type"] == "column"],
        "relationships": [i for i in items if i["type"] == "relationship"]
    }
```

- Không bao giờ đoán tên model/column — luôn lấy từ fetch_context
- Nếu không đủ → gọi `list_models()` xem toàn bộ

### Bước 3: Compose SQL

```sql
-- ĐÚNG: MDL Model name
SELECT u.name, SUM(o.revenue_after_tax) as total_revenue
FROM Orders o
JOIN Users u ON o.user_id = u.id
WHERE o.status = 'completed'
GROUP BY u.name ORDER BY total_revenue DESC LIMIT 10

-- SAI: raw table name
SELECT u.name, SUM(o.total_amount * 0.9)
FROM raw_orders o JOIN users u ON o.user_id = u.id
```

### Bước 4: Dry-Plan

**Khi nào cần dry-plan:**
- Query có CTE hoặc subquery phức tạp
- JOIN > 2 models
- Window function hoặc aggregation lồng nhau
- Dùng expression/calculated column

```python
def dry_plan(sql: str) -> dict:
    try:
        expanded_sql = semantic_engine.transform(sql)
        return {"success": True, "expanded_sql": expanded_sql}
    except SemanticError as e:
        return {"success": False, "phase": e.phase, "message": str(e)}
```

**Wren AI Service cung cấp 2 tầng chẩn đoán:**
- `wren dry-plan` → lỗi MDL-level (schema, relationship)
- Execution failure → lỗi DB-level (type mismatch, permission)

### Bước 5: Execute

```python
def execute_query(sql: str, limit: int = 100) -> dict:
    expanded_sql = semantic_engine.transform(sql)
    results = connector.query(expanded_sql, limit=limit)
    return {"columns": results.columns, "rows": results.to_list()}
```

Hard limits: max **1000 rows**, output truncated at **16KB**.

### Bước 6: Store

| Tình huống | Hành động |
|-----------|-----------|
| Query thành công, user confirm đúng | **Store** |
| Query thành công, user không phản hồi | **Store** (default) |
| User nói kết quả sai | **KHÔNG store** |
| Query lỗi | **KHÔNG store** |
| `SELECT * LIMIT 5` (exploratory) | **KHÔNG store** |

---

## 5. Error Recovery — 3 Phase

WrenAI phân loại lỗi theo `phase` để agent biết chính xác sửa ở đâu:

### Phase 1: SQL_PARSING

```
Triệu chứng: dry-plan fails với syntax error
Nguyên nhân: SQL syntax sai, sai dialect
Cách sửa:
  1. Đọc error message (thường có dòng/vị trí lỗi)
  2. Kiểm tra: quotes, parentheses, comma
  3. Dùng ANSI SQL — không dùng dialect-specific functions
  4. Dry-plan lại
```

### Phase 2: METADATA_FETCHING

```
Triệu chứng: "model 'X' not found" | "column 'Y' not found in model 'X'"
Nguyên nhân: Tên model/column không khớp MDL
Cách sửa:
  1. fetch_context("X") với threshold=0 → xem toàn bộ
  2. Hoặc list_models() → danh sách đầy đủ
  3. Sửa tên trong SQL → retry
Rule: Không bao giờ đoán tên. Phải fetch để xác nhận.
```

### Phase 3: SQL_EXECUTION

```
Triệu chứng: dry-plan OK nhưng execute fail (DB-level)
Nguyên nhân: Type mismatch, unsupported function, permission, timeout
Cách sửa:
  1. Lấy expanded_sql từ dry-plan result — đây là SQL thực sự chạy trên DB
  2. Đối chiếu error với expanded_sql
  3. Patterns phổ biến:
     - Type mismatch → thêm CAST
     - Timeout → thêm WHERE filter, tăng LIMIT thấp hơn, giảm JOIN
     - Permission denied → kiểm tra DB user/role
```

---

## 6. wren-onboarding Rules

Theo tài liệu chính thức — áp dụng khi setup môi trường:

- **Một bước mỗi lần** — không làm nhiều bước cùng lúc (tránh overwhelming)
- **Credentials qua `.env` file** — không bao giờ yêu cầu credentials trong chat
- Luôn verify connection field names: `wren docs connection-info`
- MDL phải được tạo **trước** khi chạy bất kỳ database query nào

---

## 7. wren-dlt-connector Invariants

Hai ràng buộc không thể phá vỡ:

1. **DuckDB catalog naming** phải khớp filename stem:
   - `stripe_data.duckdb` → catalog `stripe_data`
2. **Type conversion** bắt buộc dùng `wren.type_mapping.parse_type()` — không hardcode type mappings

```bash
# Type normalization
wren utils parse-type --type "character varying(255)" --dialect postgres
```

wren-dlt-connector workflow: **Extract → Model → Build & Verify → Handoff**

---

## 8. Tích hợp vào Multi-Agent Pipeline

Theo Wren pattern, thêm **Context Layer** vào pipeline hiện có:

```
[User Question]
      ↓
[Architect Agent]     ← phân tích intent, chọn models
      ↓
[Memory Recall]       ← few-shot examples từ query history   ← NEW
      ↓
[Schema Fetcher]      ← columns/relationships của models     ← NEW
      ↓
[Generator Agent]     ← viết SQL với đầy đủ context
      ↓
[Dry-Plan Validator]  ← validate trước khi chạy             ← NEW
      ↓
[Validator Agent]     ← correctness + safety check
      ↓
[Executor]            ← chạy SQL
      ↓
[Memory Store]        ← lưu NL→SQL nếu thành công           ← NEW
```

### System Prompt Template (Wren-style)

```python
SYSTEM_PROMPT = """
Bạn là SQL Agent. Viết SQL qua Semantic Layer — luôn dùng tên Model, không dùng raw table.

## Models khả dụng
{available_models}

## Quy trình bắt buộc
1. Dùng few-shot examples từ recall làm template
2. Dùng schema context để xác nhận tên column/relationship
3. Viết SQL theo tên Model trong MDL
4. Query phức tạp: dry-plan trước khi execute

## Tuyệt đối không được
- Đoán tên model/column — phải lấy từ context
- Dùng raw table name thay vì Model name
- Store query thất bại hoặc sai vào memory

## Few-shot examples (từ recall)
{recall_examples}

## Schema context (từ fetch_context)
{schema_context}
"""
```

---

## 9. Những kỹ thuật quan trọng cần học từ WrenAI

| Kỹ thuật | Vấn đề giải quyết | Cách áp dụng |
|----------|-------------------|--------------|
| **Separation of concerns** (3 services) | UI / AI logic / Data tách biệt | Không để agent biết cấu trúc DB thật |
| **Dynamic prompt** | Workflow thay đổi theo tools | Generate prompt từ tool list, không hardcode |
| **Structured errors** (`phase` + `message`) | Agent biết chính xác sửa ở đâu | Return `{"phase": "METADATA_FETCHING", "message": "..."}` |
| **Seed queries** | Memory trống khi mới setup | Auto-generate NL→SQL pairs từ MDL khi khởi động |
| **CTE rewriter** | Translated SQL dễ đọc, debug được | Rewrite models thành CTE thay vì inline subquery |
| **Hard limits** (16KB, 1000 rows) | Tránh OOM, tránh agent ngập context | Truncate output trước khi trả về agent |
| **`instructions.md`** | Domain-specific rules per project | Team thêm business rules mà không sửa code |
| **Skills as prompt guides** | Workflow nhất quán cho AI agents | Skill = SKILL.md + references/ + scripts/ |
