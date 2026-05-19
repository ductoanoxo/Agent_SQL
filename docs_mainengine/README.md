# docs_mainengine — Tổng quan thư mục

Thư mục này chứa **tài liệu kỹ thuật và học tập** cho **Main Engine (NL2SQL Core)** của dự án Agent SQL.

---

## 📁 Cấu trúc

```
docs_mainengine/
│
├── TONG_HOP_THUYET_TRINH.md          ← 🌟 ĐỌC FILE NÀY TRƯỚC
│                                         (Tổng hợp đầy đủ để học & thuyết trình)
│
├── implementplan/                     ← Implementation Plans chi tiết cho 6 Pillars
│   ├── 01_schema_linking.md           ← Pillar 1: Chọn đúng bảng/cột
│   ├── 02_value_profiling.md          ← Pillar 2: Hiểu giá trị thực tế
│   ├── 03_ambiguity_detection.md      ← Pillar 3: Lọc câu hỏi mơ hồ
│   ├── 04_generation_trace.md         ← Pillar 4: Truy vết AI suy nghĩ gì
│   ├── 05_retry_repair.md             ← Pillar 5: Tự sửa lỗi động
│   └── 06_evaluation_suite.md         ← Pillar 6: Bộ kiểm thử hồi quy
│
├── skills/                            ← Playbooks (cách làm) cho AI Agent
│   ├── nl2sql-6pillars/
│   │   └── SKILL.md                   ← Hướng dẫn vận hành 6 Pillars
│   └── semantic-layer/
│       └── SKILL.md                   ← Hướng dẫn xây dựng Semantic Layer
│
└── agents/
    └── sql-agent.md                   ← Định nghĩa SQL Agent (Main Engine Agent)
```

---

## 🎯 Mục đích từng loại tài liệu

| Loại | Dùng khi |
|:---|:---|
| **TONG_HOP** | Học tổng quan, chuẩn bị thuyết trình |
| **implementplan/** | Tìm hiểu chi tiết kỹ thuật từng Pillar |
| **skills/** | AI Agent đọc khi thực hiện task |
| **agents/** | Định nghĩa vai trò & nhiệm vụ của Agent |

---

## 🔗 Code tương ứng trong dự án

```
docs_mainengine/          ←→   services/nl2sql-service/
├── Pillar 1, 2           ←→   core/schema_retriever.py
├── Pillar 3              ←→   services/agents/gatekeeper_agent.py
├── Pillar 4              ←→   services/agents/ (architect, generator, validator)
├── Pillar 5              ←→   services/agents/sql_repair_agent.py
│                         ←→   services/query-service/query_service.py
└── Pillar 6              ←→   test_pipeline.py + test_report.json
```
