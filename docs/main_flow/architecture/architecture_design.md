# Phase 2: Architecture Design - Agent SQL

Tài liệu này đặc tả thiết kế kiến trúc hệ thống, sơ đồ luồng dữ liệu, cấu trúc cơ sở dữ liệu và các giao diện API (API Contract) cho dự án **Agent SQL**. Đây là bản vẽ kỹ thuật (Blueprint) làm căn cứ cho việc phát triển mã nguồn và kiểm thử.

---

## 1. Sơ đồ Kiến trúc Tổng thể (System Architecture)

Hệ thống được thiết kế theo kiến trúc **Microservices hướng sự kiện (Event-Driven Microservices)** sử dụng **Kafka** làm trục tin nhắn (Message Bus), kết hợp với REST APIs đồng bộ để tối ưu hiệu năng và khả năng mở rộng.

```mermaid
graph TB
    subgraph Client Layer [Frontend / Client]
        FE["🖥️ Next.js Web App<br>(Glassmorphism UI, React)"]
    end

    subgraph Gateway Layer [API Gateway]
        GW["⚡ FastAPI API Gateway<br>(Orchestration & History)"]
    end

    subgraph Message Bus [Message Queue]
        KF["📦 Kafka Message Bus<br>(KRaft mode)"]
    end

    subgraph Service Layer [Backend Microservices]
        NL2SQL["🧠 NL2SQL Service<br>(3-Agent Pipeline)"]
        QS["🛡️ Query Service<br>(SQL/MQL Exec & Safety)"]
    end

    subgraph Data Layer [Database & Target Sources]
        DB_META[("⚡ Supabase (PostgreSQL)<br>- Meta, History, Auth -")]
        
        subgraph Target Databases [User Target Databases]
            DB_PG[("🐘 Target Postgres DB")]
            DB_MONGO[("🍃 Target MongoDB")]
        end
    end

    %% Connections
    FE <-->|"REST API (HTTP/JSON)"| GW
    GW <-->|"Read/Write Metadata"| DB_META
    
    %% Asynchronous flow via Kafka
    GW <-->|"Publish/Subscribe Tasks"| KF
    KF <-->|"Consume Questions & Output SQL/MQL"| NL2SQL
    KF <-->|"Consume & Execute Queries"| QS
    
    %% Direct target DB connections
    QS -->|"Safe SQL (SELECT)"| DB_PG
    QS -->|"Safe MQL (JSON Aggregate)"| DB_MONGO

    style FE fill:#cce6ff,stroke:#333,stroke-width:2px
    style GW fill:#d9f2d9,stroke:#333,stroke-width:2px
    style KF fill:#ffe6cc,stroke:#333,stroke-width:2px
    style NL2SQL fill:#f9f,stroke:#333,stroke-width:2px
    style QS fill:#f9f,stroke:#333,stroke-width:2px
    style DB_META fill:#e6ccff,stroke:#333,stroke-width:2px
```

---

## 2. Luồng Dữ liệu & Biểu đồ Tuần tự (Sequence Diagram)

Quy trình xử lý một câu hỏi ngôn ngữ tự nhiên thành mã truy vấn an sau và trả về kết quả dạng trực quan:

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng cuối (Business User)
    participant FE as Frontend UI (Next.js)
    participant GW as API Gateway (FastAPI)
    participant KF as Kafka Bus
    participant NL as NL2SQL Service (FastAPI)
    participant QS as Query Service (FastAPI)
    participant DB as Target Database (Postgres/Mongo)

    User->>FE: Nhập câu hỏi: "Doanh thu tháng trước là bao nhiêu?"
    FE->>GW: POST /api/v1/ask {"connection_id": 1, "question": "..."}
    Note over GW: Gateway xác thực & lấy Metadata Schema từ Supabase
    GW->>KF: Publish "nl2sql_task" Event
    
    KF->>NL: Consume "nl2sql_task"
    Note over NL: 3-Agent Pipeline xử lý:<br>Architect ➜ Generator ➜ Validator
    NL->>KF: Publish "query_execution_task" (SQL/MQL sinh ra)
    
    KF->>QS: Consume "query_execution_task"
    Note over QS: Chạy validate_sql (chống SQLi, chặn DML/DDL)<br>Tự động thêm LIMIT & cấu hình Timeout
    QS->>DB: Thực thi truy vấn Read-only (SELECT / find)
    DB-->>QS: Trả về kết quả thô (Raw Rows / JSON Documents)
    QS-->>KF: Publish "query_result" Event (Kèm cấu trúc biểu đồ gợi ý)
    
    KF-->>GW: Consume "query_result"
    Note over GW: Lưu lịch sử truy vấn vào Supabase
    GW-->>FE: HTTP Response {"status": "success", "data": [...], "sql": "...", "chart_type": "bar"}
    FE-->>User: Hiển thị Bảng kết quả + Biểu đồ Bar Chart sống động
```

---

## 3. Thiết kế Cơ sở Dữ liệu Metadata (Supabase ERD)

Supabase đóng vai trò quản trị lưu trữ thông tin cấu hình kết nối, siêu dữ liệu (Metadata) cho AI học, lịch sử truy vấn và cấu hình widget dashboard.

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email
        string role "admin | user"
    }

    DB_CONNECTIONS {
        int id PK
        string name "Tên kết nối"
        string db_type "postgresql | mysql | mongodb"
        string connection_string "Mã hóa AES-256"
        text schema_mdl "MDL Manifest dạng JSON"
        timestamp created_at
    }

    QUERY_HISTORY {
        uuid id PK
        int connection_id FK
        uuid user_id FK
        text question "Câu hỏi tự nhiên"
        text query_generated "SQL hoặc MQL"
        text explanation "AI giải thích bằng tiếng Việt"
        string chart_suggested "line | bar | pie"
        int execution_time_ms
        timestamp created_at
    }

    DASHBOARDS {
        uuid id PK
        string title
        uuid created_by FK
        timestamp created_at
    }

    WIDGETS {
        uuid id PK
        uuid dashboard_id FK
        string title
        text sql_query
        string chart_type
        json layout_config "Tọa độ drag & drop"
        timestamp created_at
    }

    USERS ||--o{ QUERY_HISTORY : "hỏi"
    USERS ||--o{ DASHBOARDS : "sở hữu"
    DB_CONNECTIONS ||--o{ QUERY_HISTORY : "thực thi trên"
    DASHBOARDS ||--o{ WIDGETS : "chứa"
```

---

## 4. Giao diện Lập trình Ứng dụng (API Contract)

### 4.1 Khối Nghiệp vụ Trí tuệ Nhân tạo (AI & Core Engine)

#### ⚡ `POST /api/v1/ask`
* **Mô tả:** Nhận câu hỏi tự nhiên, điều phối qua pipeline xử lý, sinh SQL/MQL an toàn và thực thi lấy kết quả.
* **Request Header:** `Authorization: Bearer <token>`
* **Request Body:**
```json
{
  "connection_id": 12,
  "question": "Liệt kê 5 khách hàng có tổng giá trị đơn hàng cao nhất năm 2026",
  "temperature": 0.0
}
```
* **Response Body (200 OK):**
```json
{
  "task_id": "ask_8f9g1h2j_3k4l",
  "status": "completed",
  "query_type": "postgresql",
  "query": "SELECT c.name, SUM(o.total_amount) AS total_val FROM customers c JOIN orders o ON c.id = o.customer_id WHERE EXTRACT(YEAR FROM o.order_date) = 2026 GROUP BY c.name ORDER BY total_val DESC LIMIT 5;",
  "explanation": "Câu truy vấn thực hiện liên kết (JOIN) bảng khách hàng và đơn hàng, lọc theo năm 2026, nhóm theo tên khách hàng, tính tổng tiền và lấy ra 5 người đứng đầu.",
  "columns": ["name", "total_val"],
  "data": [
    {"name": "Công ty Công nghệ A", "total_val": 150000000},
    {"name": "Tập đoàn B", "total_val": 120000000}
  ],
  "chart_suggestion": {
    "type": "bar",
    "x": "name",
    "y": "total_val"
  },
  "execution_time_ms": 345
}
```

---

### 4.2 Khối Quản trị Kết nối (Data & Admin)

#### ⚡ `POST /api/v1/connections`
* **Mô tả:** Lưu cấu hình kết nối mới và kích hoạt Auto-Schema Crawler để đồng bộ siêu dữ liệu cho AI.
* **Request Body:**
```json
{
  "name": "Production Postgres Proxy",
  "db_type": "postgresql",
  "host": "postgres-prod.example.com",
  "port": 5432,
  "database": "sales_db",
  "username": "readonly_user",
  "password": "supersecretpassword"
}
```
* **Response Body (201 Created):**
```json
{
  "connection_id": 12,
  "status": "connected",
  "schema_status": "synchronized",
  "collections_scanned": 15,
  "message": "Quét schema thành công. Đã cấu hình 15 bảng vào Tầng ngữ nghĩa MDL."
}
```

---

### 4.3 Khối Điều khiển Dashboard (Widgets)

#### ⚡ `PUT /api/v1/dashboards/{id}/widgets/layout`
* **Mô tả:** Cập nhật vị trí kéo thả (Drag & Drop) của các widget trên giao diện Grid.
* **Request Body:**
```json
{
  "widgets": [
    {
      "widget_id": "wid_01h2j3k4",
      "x": 0,
      "y": 0,
      "w": 6,
      "h": 4
    },
    {
      "widget_id": "wid_05m6n7p8",
      "x": 6,
      "y": 0,
      "w": 6,
      "h": 4
    }
  ]
}
```
* **Response Body (200 OK):**
```json
{
  "status": "success",
  "message": "Bố cục dashboard đã được cập nhật thành công."
}
```

---

## 5. Kiến trúc Bảo mật (Security & Safety Isolation)

Nhằm đảm bảo **an toàn tuyệt đối** cho các nguồn dữ liệu gốc của doanh nghiệp, kiến trúc Agent SQL áp dụng 3 lá chắn bảo mật:

```mermaid
graph LR
    UserQuery["💬 Câu hỏi người dùng"]
    --> Gate1["🛡️ Lá chắn 1: Agent Validator<br>(Chặn prompt injection & DML keywords ở tầng AI)"]
    --> Gate2["🚧 Lá chắn 2: Query Service Proxy<br>(Regex parser + AST tree check lệnh ghi ở tầng Code)"]
    --> Gate3["🔒 Lá chắn 3: Read-Only DB User<br>(Ép quyền SELECT ở tầng Database)"]
    --> RealDB[("🛢️ Target Database")]

    style Gate1 fill:#ffcccc,stroke:#333,stroke-width:1px
    style Gate2 fill:#ff9999,stroke:#333,stroke-width:1px
    style Gate3 fill:#ff6666,stroke:#333,stroke-width:1px
```

1. **Lá chắn 1 (Tầng AI - Prompt Validator Agent):** Loại bỏ các truy vấn cố ý thay đổi hành vi của mô hình (Prompt Injection) và các từ khóa phá hoại.
2. **Lá chắn 2 (Tầng Proxy - Query Service AST Checking):** Sử dụng thư viện phân tích cú pháp SQL để phân tách cấu trúc cây cú pháp (Abstract Syntax Tree). Chỉ chấp nhận các node dạng `SelectStmt` hoặc `WithStmt`. Chặn đứng mọi lệnh `InsertStmt`, `DeleteStmt`, `UpdateStmt`, `DropStmt`.
3. **Lá chắn 3 (Tầng Hạ tầng - Isolation):** Toàn bộ các Service trong Docker được khởi chạy dưới tài khoản non-root `appuser` (UID 10001). Cấm sử dụng tài khoản `root` để giảm thiểu tối đa diện tấn công đặc quyền.
