# Kế hoạch Triển khai WrenAI vào Agent_SQL

> **Ngày tạo:** 2026-05-20  
> **Trạng thái hiện tại:** WrenAI chưa được tích hợp — chỉ có MDL Models và Prompt cơ bản  
> **Mục tiêu:** Biến Agent_SQL thành Semantic Engine hoàn chỉnh giống kiến trúc WrenAI

---

## 1. Tổng quan kiến trúc hiện tại

```
Frontend (Next.js :3000)
    │
    ▼
API Gateway (:8000) ──► Kafka ──► nl2sql-service (:8002)
    │                                   │
    │                                   │  [LLM generates Semantic SQL]
    │                                   ▼
    └──────────────────────── query-service (:8001)
                                        │
                                        │  [CURRENTLY: raw SQL goes straight to DB]
                                        ▼
                              External Database
                         (PostgreSQL / MySQL / MongoDB / ...)
```

---

## 2. Trạng thái đã triển khai (Đã làm ✅)

| Thành phần | File | Trạng thái |
|---|---|---|
| MDL Pydantic Models | `services/query-service/schemas/mdl.py` | ✅ Xong |
| MDL Pydantic Models | `services/import-service/schemas/mdl.py` | ✅ Xong |
| PostgreSQL `generate_mdl()` | `services/import-service/adapters/postgresql.py` | ✅ Xong |
| MongoDB `generate_mdl()` | `services/import-service/adapters/mongodb.py` | ✅ Xong (test_import_mdl.py) |
| NL2SQL Prompts (Semantic Layer) | `services/nl2sql-service/core/prompts.py` | ✅ Xong |
| Architect/Generator/Validator Agent | `services/nl2sql-service/services/agents/` | ✅ Xong |
| SQL Repair Agent | `services/nl2sql-service/core/prompts.py` | ✅ Xong |
| Gatekeeper Agent | `services/nl2sql-service/services/agents/gatekeeper_agent.py` | ✅ Xong |
| External DB Executor | `services/query-service/core/external_executor.py` | ✅ Xong |
| Active Connection Fetcher | `services/query-service/core/active_connection.py` | ✅ Xong |

---

## 3. Những gì CHƯA làm (Gap Analysis ❌)

| Thành phần | Vấn đề |
|---|---|
| **MDL Storage** | Khi generate_mdl() chạy, kết quả không được lưu vào DB/Redis |
| **MDL Endpoint** | Không có endpoint nào trả về MDL JSON của active connection |
| **Semantic SQL → Dialect SQL** | query-service chạy thẳng SQL từ LLM xuống DB, không qua bước dịch |
| **sqlglot / wren-core-py** | Chưa cài đặt trong query-service |
| **MySQL/SQLite/DuckDB `generate_mdl()`** | Chỉ PostgreSQL và MongoDB có generate_mdl() |
| **Schema Format cho nl2sql** | schema_cache.py fetch markdown schema, không phải MDL JSON |
| **MongoDB SQL-to-MQL Adapter** | Nếu dùng Semantic SQL, cần bước dịch SQL→MongoDB Pipeline |

---

## 4. Kiến trúc đích (Target Architecture)

```
Frontend (Next.js :3000)
    │
    ▼
API Gateway (:8000) ──► Kafka ──► nl2sql-service (:8002)
    │                                   │
    │                                   │  [Fetch MDL Manifest]
    │                                   │       │
    │                                   │  ◄────┘ import-service MDL endpoint
    │                                   │
    │                            [LLM + MDL → Semantic SQL]
    │                                   │  (dot notation: Model.Rel.column)
    │                                   │
    │                                   ▼
    └──────────────────────── query-service (:8001)
                                        │
                                        │  [Fetch MDL Manifest for active conn]
                                        │
                              ┌─────────▼──────────┐
                              │  Semantic Translator │
                              │  (sqlglot engine)   │
                              │                     │
                              │  Semantic SQL        │
                              │  ──────────────────►│
                              │  Dialect SQL (PG/    │
                              │  MySQL/SQLite/Duck)  │
                              └─────────┬───────────┘
                                        │
                                        ▼
                              External Database
```

---

## 5. Kế hoạch triển khai chi tiết

### Phase 1: Hoàn thiện MDL Generation cho tất cả adapters

**Mục tiêu:** Đảm bảo mọi loại DB đều generate được MDL manifest.

#### 1.1 MySQL Adapter — thêm `generate_mdl()`

**File:** `services/import-service/adapters/mysql.py`

```python
def generate_mdl(self) -> dict:
    """Generate WrenAI MDL Manifest from MySQL schema."""
    self._connect()
    models = []
    relationships = []
    
    with self._conn.cursor() as cur:
        # Lấy danh sách bảng
        cur.execute("""
            SELECT TABLE_NAME, TABLE_ROWS
            FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = %s AND TABLE_TYPE = 'BASE TABLE'
        """, (self._params['database'],))
        tables = cur.fetchall()
        
        for table_name, _ in tables:
            # Lấy columns
            cur.execute("""
                SELECT COLUMN_NAME, DATA_TYPE, COLUMN_KEY
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s
                ORDER BY ORDINAL_POSITION
            """, (self._params['database'], table_name))
            cols = cur.fetchall()
            
            primary_key = next((c[0] for c in cols if c[2] == 'PRI'), None)
            model_cols = [{"name": c[0], "type": c[1], "is_calculated": False} for c in cols]
            models.append({
                "name": table_name,
                "table_reference": {"catalog": "", "schema": self._params['database'], "table": table_name},
                "columns": model_cols,
                "primary_key": primary_key
            })
        
        # Lấy Foreign Keys
        cur.execute("""
            SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = %s AND REFERENCED_TABLE_NAME IS NOT NULL
        """, (self._params['database'],))
        for fk in cur.fetchall():
            relationships.append({
                "name": f"{fk[0]}_{fk[2]}",
                "models": [fk[0], fk[2]],
                "join_type": "many_to_one",
                "condition": f"{fk[0]}.{fk[1]} = {fk[2]}.{fk[3]}"
            })
    
    return {
        "catalog": "my_catalog",
        "schema": self._params['database'],
        "data_source": "MYSQL",
        "models": models,
        "relationships": relationships
    }
```

#### 1.2 SQLite Adapter — thêm `generate_mdl()`

**File:** `services/import-service/adapters/sqlite_adapter.py`

```python
def generate_mdl(self) -> dict:
    """Generate WrenAI MDL Manifest from SQLite schema."""
    import sqlite3
    conn = sqlite3.connect(self._db_path)
    models = []
    relationships = []
    
    try:
        cur = conn.cursor()
        cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [r[0] for r in cur.fetchall()]
        
        for table in tables:
            cur.execute(f"PRAGMA table_info('{table}')")
            cols = cur.fetchall()
            primary_key = next((c[1] for c in cols if c[5] == 1), None)
            model_cols = [{"name": c[1], "type": c[2], "is_calculated": False} for c in cols]
            models.append({
                "name": table,
                "table_reference": {"catalog": "", "schema": "main", "table": table},
                "columns": model_cols,
                "primary_key": primary_key
            })
            
            # Foreign Keys
            cur.execute(f"PRAGMA foreign_key_list('{table}')")
            for fk in cur.fetchall():
                relationships.append({
                    "name": f"{table}_{fk[2]}",
                    "models": [table, fk[2]],
                    "join_type": "many_to_one",
                    "condition": f"{table}.{fk[3]} = {fk[2]}.{fk[4]}"
                })
    finally:
        conn.close()
    
    return {
        "catalog": "my_catalog",
        "schema": "main",
        "data_source": "SQLITE",
        "models": models,
        "relationships": relationships
    }
```

---

### Phase 2: Lưu trữ MDL Manifest (MDL Storage)

**Mục tiêu:** Khi user connect/import DB, MDL manifest được auto-generate và lưu vào Supabase.

#### 2.1 Thêm cột `mdl_manifest` vào bảng `saved_connections`

```sql
-- Chạy trong Supabase SQL Editor
ALTER TABLE public.saved_connections 
ADD COLUMN IF NOT EXISTS mdl_manifest JSONB;
```

#### 2.2 Cập nhật `connection_service.py` để lưu MDL khi save connection

**File:** `services/import-service/services/connection_service.py`

```python
async def save_connection(self, payload: SaveConnectionPayload) -> dict:
    """Save connection + auto-generate and store MDL manifest."""
    # 1. Test connection trước
    adapter = _build_adapter(payload)
    if not adapter.test_connection():
        raise ValueError("Cannot connect to database")
    
    # 2. Generate MDL Manifest
    mdl_manifest = None
    try:
        mdl_manifest = adapter.generate_mdl()
        logger.info(f"MDL generated: {len(mdl_manifest.get('models', []))} models")
    except Exception as e:
        logger.warning(f"MDL generation failed (non-blocking): {e}")
    finally:
        adapter.close()
    
    # 3. Lưu connection + MDL vào Supabase
    row = {
        "db_type": payload.db_type,
        "host": payload.host,
        "port": payload.port,
        "database_name": payload.database,
        "username": payload.username,
        "password": encrypt(payload.password),  # TODO: encrypt
        "connection_string": payload.connection_string,
        "mdl_manifest": mdl_manifest,  # ← Lưu MDL
        "is_active": True,
    }
    # ... upsert to Supabase
```

#### 2.3 Thêm endpoint `/connections/active/mdl` trong import-service

**File:** `services/import-service/routers/connection_router.py`

```python
@router.get("/connections/active/mdl")
async def get_active_mdl():
    """Return the MDL manifest for the currently active connection."""
    conn = await connection_service.get_active_connection()
    if not conn:
        raise HTTPException(status_code=404, detail="No active connection")
    
    mdl = conn.get("mdl_manifest")
    if not mdl:
        # Regenerate on-the-fly nếu chưa có
        try:
            adapter = _build_adapter_from_conn(conn)
            mdl = adapter.generate_mdl()
            adapter.close()
            # Update vào DB
            await connection_service.update_mdl(conn["id"], mdl)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"MDL generation failed: {e}")
    
    return {"mdl_manifest": mdl, "db_type": conn.get("db_type")}
```

---

### Phase 3: Cập nhật nl2sql-service để dùng MDL JSON thay vì Markdown Schema

**Mục tiêu:** `schema_cache.py` fetch MDL manifest dưới dạng JSON và format thành MDL text cho LLM.

#### 3.1 Cập nhật `schema_cache.py`

**File:** `services/nl2sql-service/core/schema_cache.py`

```python
import json
import logging
import time
import httpx
from core.config import get_settings

logger = logging.getLogger(__name__)

_CACHE_TTL = 30

_cached_schema: str = ""
_cached_mdl: dict = {}
_cached_db_type: str = ""
_cached_at: float = 0.0


def _mdl_to_schema_text(mdl: dict) -> str:
    """Convert MDL manifest dict to human-readable schema text for LLM prompts."""
    lines = [f"## Database Schema ({mdl.get('data_source', 'Unknown')} — Semantic Layer)\n"]
    
    for model in mdl.get("models", []):
        lines.append(f"### Model: {model['name']}")
        lines.append(f"| Column | Type | Notes |")
        lines.append(f"|--------|------|-------|")
        for col in model.get("columns", []):
            notes = []
            if col.get("relationship"):
                notes.append(f"FK → {col['relationship']}")
            if col.get("is_calculated"):
                notes.append("calculated")
            if model.get("primary_key") == col["name"]:
                notes.append("PRIMARY KEY")
            lines.append(f"| {col['name']} | {col['type']} | {', '.join(notes)} |")
        lines.append("")
    
    if mdl.get("relationships"):
        lines.append("### Relationships (use dot notation in Semantic SQL)")
        for rel in mdl["relationships"]:
            lines.append(f"- **{rel['name']}**: {rel['models'][0]} → {rel['models'][1]}")
            lines.append(f"  - Join: {rel['join_type']}, Condition: `{rel['condition']}`")
        lines.append("")
    
    return "\n".join(lines)


def invalidate_cache():
    global _cached_at
    _cached_at = 0.0


def get_schema() -> str:
    global _cached_schema, _cached_mdl, _cached_db_type, _cached_at

    now = time.monotonic()
    if _cached_schema and (now - _cached_at) < _CACHE_TTL:
        return _cached_schema

    settings = get_settings()
    
    # Thử lấy MDL manifest từ import-service trước
    try:
        resp = httpx.get(f"{settings.IMPORT_SERVICE_URL}/connections/active/mdl", timeout=5.0)
        if resp.status_code == 200:
            data = resp.json()
            mdl = data.get("mdl_manifest", {})
            _cached_mdl = mdl
            _cached_db_type = data.get("db_type", "")
            _cached_schema = _mdl_to_schema_text(mdl)
            _cached_at = now
            logger.info(f"Schema cache refreshed from MDL manifest (db_type: {_cached_db_type})")
            return _cached_schema
    except Exception as e:
        logger.warning(f"MDL fetch failed, falling back to query-service: {e}")
    
    # Fallback: lấy schema từ query-service (markdown format cũ)
    try:
        resp = httpx.get(f"{settings.QUERY_SERVICE_URL}/schema", timeout=5.0)
        resp.raise_for_status()
        data = resp.json()
        _cached_schema = data.get("schema", "")
        _cached_db_type = data.get("db_type", "")
        _cached_at = now
        logger.info(f"Schema cache refreshed from query-service (db_type: {_cached_db_type})")
    except Exception as e:
        logger.warning(f"Could not fetch schema from query-service: {e}")

    return _cached_schema


def get_mdl() -> dict:
    """Return cached MDL manifest dict."""
    get_schema()
    return _cached_mdl


def get_db_type() -> str:
    get_schema()
    return _cached_db_type
```

---

### Phase 4: Semantic SQL Translator trong query-service

**Mục tiêu:** Thêm bước dịch Semantic SQL (dot notation) → Dialect SQL trước khi chạy trên DB.

#### 4.1 Cài đặt sqlglot

**File:** `services/query-service/requirements.txt`

```
# Thêm vào requirements.txt
sqlglot==25.0.0
```

> **Lý do chọn sqlglot thay vì wren-core-py:**  
> `wren-core-py` là Rust bindings, khó build trên Windows. `sqlglot` là Python thuần,  
> có thể parse AST và transpile SQL sang nhiều dialect (PostgreSQL, MySQL, SQLite, DuckDB).

#### 4.2 Tạo Semantic Translator

**File:** `services/query-service/core/semantic_translator.py` *(file mới)*

```python
"""
Semantic SQL Translator
Dịch Semantic SQL (dot notation: Model.Relationship.column) thành Dialect SQL.

Cách hoạt động:
1. Parse Semantic SQL bằng sqlglot
2. Tìm các column reference dạng "ModelA.RelName.column"
3. Lookup relationship trong MDL manifest
4. Rewrite thành JOIN SQL chuẩn
5. Transpile sang target dialect (postgres, mysql, sqlite, duckdb)
"""

import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)

DIALECT_MAP = {
    "postgresql": "postgres",
    "mysql": "mysql",
    "sqlite": "sqlite",
    "duckdb": "duckdb",
}


def translate_semantic_sql(semantic_sql: str, mdl_manifest: dict, db_type: str) -> str:
    """
    Dịch Semantic SQL → Dialect SQL.
    
    Args:
        semantic_sql: SQL với dot notation (e.g. SELECT orders.users.name FROM orders)
        mdl_manifest: MDL manifest dict từ import-service
        db_type: 'postgresql' | 'mysql' | 'sqlite' | 'duckdb'
    
    Returns:
        Dialect SQL ready để chạy trên external DB
    """
    try:
        import sqlglot
        import sqlglot.expressions as exp
    except ImportError:
        logger.warning("sqlglot not installed, returning semantic_sql as-is")
        return semantic_sql

    dialect = DIALECT_MAP.get(db_type, "postgres")
    
    # Bước 1: Build relationship lookup từ MDL
    rel_lookup = _build_relationship_lookup(mdl_manifest)
    
    # Bước 2: Nếu không có dot notation phức tạp, chỉ transpile dialect
    if not _has_semantic_dot_notation(semantic_sql, rel_lookup):
        try:
            return sqlglot.transpile(semantic_sql, read="postgres", write=dialect)[0]
        except Exception as e:
            logger.warning(f"Dialect transpilation failed: {e}")
            return semantic_sql
    
    # Bước 3: Rewrite dot notation → explicit JOINs
    try:
        rewritten = _rewrite_semantic_joins(semantic_sql, rel_lookup, mdl_manifest)
        result = sqlglot.transpile(rewritten, read="postgres", write=dialect)[0]
        logger.info(f"Semantic SQL translated: {semantic_sql[:80]}... → {result[:80]}...")
        return result
    except Exception as e:
        logger.error(f"Semantic translation failed: {e}, falling back to original")
        return semantic_sql


def _build_relationship_lookup(mdl_manifest: dict) -> dict:
    """Build dict: rel_name → {source_table, target_table, condition}"""
    lookup = {}
    for rel in mdl_manifest.get("relationships", []):
        models = rel.get("models", [])
        if len(models) >= 2:
            lookup[rel["name"]] = {
                "source": models[0],
                "target": models[1],
                "condition": rel.get("condition", ""),
                "join_type": rel.get("join_type", "many_to_one"),
            }
    return lookup


def _has_semantic_dot_notation(sql: str, rel_lookup: dict) -> bool:
    """Check if SQL contains relationship dot notation like TableA.RelName.column."""
    # Pattern: word.word.word (3-level dot notation)
    pattern = r'\b(\w+)\.(\w+)\.(\w+)\b'
    matches = re.findall(pattern, sql)
    for table, rel_or_col, col in matches:
        if rel_or_col in rel_lookup:
            return True
    return False


def _rewrite_semantic_joins(sql: str, rel_lookup: dict, mdl: dict) -> str:
    """
    Rewrite Semantic SQL dot notation to explicit SQL JOINs.
    
    Example:
      SELECT orders.users.name, COUNT(*) FROM orders GROUP BY orders.users.name
      →
      SELECT users.name, COUNT(*) FROM orders 
      JOIN users ON orders.user_id = users.id 
      GROUP BY users.name
    """
    joins_needed = {}  # rel_name → join clause
    
    def replace_dot_ref(match):
        source_table = match.group(1)
        rel_name = match.group(2)
        column = match.group(3)
        
        if rel_name in rel_lookup:
            rel = rel_lookup[rel_name]
            target = rel["target"]
            condition = rel["condition"]
            
            # Register join
            joins_needed[rel_name] = f"JOIN {target} ON {condition}"
            
            # Replace reference
            return f"{target}.{column}"
        
        return match.group(0)
    
    # Replace all 3-level dot references
    pattern = r'\b(\w+)\.(\w+)\.(\w+)\b'
    rewritten_sql = re.sub(pattern, replace_dot_ref, sql)
    
    # Inject JOINs into FROM clause
    if joins_needed:
        join_clauses = " ".join(joins_needed.values())
        # Insert JOINs after FROM table_name
        from_pattern = r'(FROM\s+\w+)'
        rewritten_sql = re.sub(
            from_pattern,
            lambda m: m.group(0) + " " + join_clauses,
            rewritten_sql,
            count=1,
            flags=re.IGNORECASE
        )
    
    logger.debug(f"Rewritten SQL: {rewritten_sql}")
    return rewritten_sql
```

#### 4.3 Tích hợp Semantic Translator vào query_service execute pipeline

**File:** `services/query-service/services/query_service.py` (hoặc `core/kafka_worker.py`)

Tìm hàm execute query và thêm bước dịch trước khi gọi `execute_on_external()`:

```python
from core.semantic_translator import translate_semantic_sql
from core.active_connection import get_active_connection
import httpx

def _get_mdl_manifest(import_service_url: str) -> dict:
    """Fetch MDL manifest for active connection from import-service."""
    try:
        resp = httpx.get(f"{import_service_url}/connections/active/mdl", timeout=5.0)
        if resp.status_code == 200:
            return resp.json().get("mdl_manifest", {})
    except Exception as e:
        logger.warning(f"Could not fetch MDL manifest: {e}")
    return {}


def execute_query(sql: str, settings) -> dict:
    """Execute SQL with Semantic Translation step."""
    conn = get_active_connection()
    if not conn:
        return {"success": False, "error": "No active connection"}
    
    db_type = conn.get("db_type", "postgresql")
    
    # Bước 1: Lấy MDL manifest
    mdl_manifest = _get_mdl_manifest(settings.IMPORT_SERVICE_URL)
    
    # Bước 2: Dịch Semantic SQL → Dialect SQL
    if mdl_manifest and db_type in ("postgresql", "mysql", "sqlite", "duckdb"):
        try:
            dialect_sql = translate_semantic_sql(sql, mdl_manifest, db_type)
            logger.info(f"Semantic translation: OK (db_type={db_type})")
        except Exception as e:
            logger.warning(f"Translation failed, using original SQL: {e}")
            dialect_sql = sql
    else:
        dialect_sql = sql
    
    # Bước 3: Thực thi Dialect SQL
    from core.external_executor import execute_on_external, is_sql_type
    from core.storage_executor import execute_on_storage
    
    if is_sql_type(db_type):
        return execute_on_external(conn, dialect_sql)
    elif db_type == "mongodb":
        # MongoDB vẫn dùng MQL pipeline từ LLM (xem Phase 5)
        return _execute_mongodb(conn, sql)
    else:
        return execute_on_storage(dialect_sql)
```

---

### Phase 5: MongoDB — SQL-to-MQL Adapter

**Mục tiêu:** Nếu active connection là MongoDB, dịch ANSI SQL → MongoDB Aggregation Pipeline.

> **Lưu ý:** WrenAI gốc không support MongoDB. Cách tiếp cận của Agent_SQL là dùng LLM riêng (MONGO_GENERATOR_AGENT_PROMPT) để sinh MQL JSON trực tiếp. Phase này chỉ cần đảm bảo flow MongoDB không bị ảnh hưởng bởi bước Semantic Translation.

**File:** `services/query-service/core/semantic_translator.py`

```python
def is_mongo_query(sql_or_mql: str) -> bool:
    """Check if the 'sql' is actually a MongoDB MQL JSON string."""
    import json
    try:
        parsed = json.loads(sql_or_mql)
        return "collection" in parsed and "pipeline" in parsed
    except (json.JSONDecodeError, TypeError):
        return False
```

**Cập nhật execute pipeline:**

```python
from core.semantic_translator import translate_semantic_sql, is_mongo_query

def execute_query(sql: str, settings) -> dict:
    conn = get_active_connection()
    db_type = conn.get("db_type", "postgresql")
    
    # MongoDB: bypass Semantic Translation, dùng MQL trực tiếp
    if db_type == "mongodb" or is_mongo_query(sql):
        return _execute_mongodb_mql(conn, sql)
    
    # SQL databases: Semantic Translation → Dialect SQL
    mdl_manifest = _get_mdl_manifest(settings.IMPORT_SERVICE_URL)
    dialect_sql = translate_semantic_sql(sql, mdl_manifest, db_type)
    return execute_on_external(conn, dialect_sql)
```

---

### Phase 6: Error Recovery (3-Phase Error Handling)

**Mục tiêu:** Khi SQL thực thi lỗi, tự động gọi SQL Repair Agent và retry.

**Cơ chế hiện tại:** `SQL_REPAIR_AGENT_PROMPT` đã được định nghĩa trong prompts.py nhưng chưa được gọi tự động.

#### 6.1 Tạo Error Recovery Flow

**File:** `services/query-service/core/kafka_worker.py` (hoặc nơi xử lý query)

```python
async def execute_with_retry(
    semantic_sql: str,
    user_query: str,
    conn: dict,
    mdl_manifest: dict,
    nl2sql_service_url: str,
    max_retries: int = 1,
) -> dict:
    """
    3-Phase Error Recovery:
    Phase 1: Translate + Execute
    Phase 2: If error → call Repair Agent → get fixed SQL
    Phase 3: Re-translate + Re-execute fixed SQL
    """
    db_type = conn.get("db_type", "postgresql")
    
    # Phase 1: Normal execution
    dialect_sql = translate_semantic_sql(semantic_sql, mdl_manifest, db_type)
    result = execute_on_external(conn, dialect_sql)
    
    if result.get("success", True) and not result.get("error"):
        return result
    
    # Phase 2: Error detected → call Repair Agent
    if max_retries > 0:
        logger.warning(f"Query failed: {result.get('error')}. Calling Repair Agent...")
        
        try:
            repair_resp = httpx.post(
                f"{nl2sql_service_url}/repair",
                json={
                    "user_query": user_query,
                    "failed_sql": semantic_sql,
                    "error_message": result.get("error", ""),
                    "db_type": db_type,
                },
                timeout=30.0
            )
            repaired = repair_resp.json()
            repaired_sql = repaired.get("sql_query", semantic_sql)
            
            # Phase 3: Re-execute with repaired SQL
            return await execute_with_retry(
                repaired_sql, user_query, conn, mdl_manifest,
                nl2sql_service_url, max_retries=0
            )
        except Exception as e:
            logger.error(f"Repair Agent failed: {e}")
    
    return result
```

---

## 6. Lộ trình triển khai (Timeline)

```
Tuần 1: Phase 1 + 2
├── Thêm generate_mdl() cho MySQL, SQLite, DuckDB adapters
├── Thêm cột mdl_manifest vào saved_connections
├── Update connection_service.py để auto-generate + save MDL
└── Thêm endpoint /connections/active/mdl

Tuần 2: Phase 3 + 4 (Core)
├── Cập nhật schema_cache.py để fetch MDL JSON
├── Cài sqlglot vào query-service
├── Tạo semantic_translator.py
└── Tích hợp translator vào execute pipeline

Tuần 3: Phase 5 + 6
├── Đảm bảo MongoDB flow không bị ảnh hưởng
├── Implement 3-Phase Error Recovery
└── Thêm /repair endpoint trong nl2sql-service

Tuần 4: Testing + Polish
├── Unit test cho semantic_translator.py
├── Integration test: NL query → Semantic SQL → Dialect SQL → DB
├── Test các loại DB: PostgreSQL, MySQL, SQLite, MongoDB
└── Performance test schema cache với MDL
```

---

## 7. Checklist triển khai

### Phase 1: MDL Generation
- [ ] `mysql.py` — thêm `generate_mdl()`
- [ ] `sqlite_adapter.py` — thêm `generate_mdl()`
- [ ] `duckdb_adapter.py` — thêm `generate_mdl()`
- [ ] Verify `mongodb.py` `generate_mdl()` hoạt động

### Phase 2: MDL Storage
- [ ] Chạy SQL migration: thêm cột `mdl_manifest JSONB`
- [ ] Cập nhật `connection_service.py` — save MDL khi connect
- [ ] Thêm endpoint `GET /connections/active/mdl`
- [ ] Thêm endpoint `PUT /connections/{id}/mdl` để refresh

### Phase 3: nl2sql Schema Update
- [ ] Cập nhật `schema_cache.py` — fetch MDL từ import-service
- [ ] Thêm `_mdl_to_schema_text()` converter
- [ ] Test LLM nhận đúng MDL format

### Phase 4: Semantic Translator
- [ ] Thêm `sqlglot` vào `query-service/requirements.txt`
- [ ] Tạo `services/query-service/core/semantic_translator.py`
- [ ] Tích hợp vào execute pipeline
- [ ] Unit test: `test_semantic_translator.py`

### Phase 5: MongoDB
- [ ] Verify MongoDB bypass Semantic Translation
- [ ] Test MQL JSON execution path

### Phase 6: Error Recovery
- [ ] Thêm `/repair` endpoint trong nl2sql-service
- [ ] Implement `execute_with_retry()` trong query-service
- [ ] Test 3-phase recovery flow

---

## 8. Cấu trúc file sau khi hoàn thiện

```
services/
├── import-service/
│   ├── adapters/
│   │   ├── postgresql.py        ✅ generate_mdl() xong
│   │   ├── mongodb.py           ✅ generate_mdl() xong
│   │   ├── mysql.py             ❌ Cần thêm generate_mdl()
│   │   ├── sqlite_adapter.py    ❌ Cần thêm generate_mdl()
│   │   └── duckdb_adapter.py    ❌ Cần thêm generate_mdl()
│   ├── routers/
│   │   └── connection_router.py ❌ Cần thêm /active/mdl endpoint
│   ├── schemas/
│   │   └── mdl.py               ✅ Xong
│   └── services/
│       └── connection_service.py ❌ Cần lưu MDL khi save connection
│
├── nl2sql-service/
│   ├── core/
│   │   ├── schema_cache.py      ❌ Cần update fetch MDL JSON
│   │   └── prompts.py           ✅ Semantic Layer prompts xong
│   └── services/agents/         ✅ 3 agents + Gatekeeper + Repair xong
│
└── query-service/
    ├── core/
    │   ├── external_executor.py  ✅ Xong
    │   ├── active_connection.py  ✅ Xong
    │   └── semantic_translator.py ❌ File mới cần tạo
    ├── schemas/
    │   └── mdl.py               ✅ Xong
    └── requirements.txt         ❌ Cần thêm sqlglot
```

---

## 9. Các rủi ro và cách giảm thiểu

| Rủi ro | Xác suất | Tác động | Giải pháp |
|---|---|---|---|
| `sqlglot` không parse được Semantic SQL dot notation | Trung bình | Cao | Implement regex rewriter riêng (Phase 4.2) như fallback |
| MDL generation chậm khi schema lớn (>100 tables) | Thấp | Trung bình | Cache MDL trong Supabase, chỉ regenerate khi connection thay đổi |
| LLM sinh ra SQL không đúng MDL model names | Trung bình | Cao | Validator Agent đã có rule kiểm tra model names |
| wren-core-py build failed trên Windows | Cao | Thấp | Đã chọn sqlglot thay thế |
| MongoDB MQL bị ảnh hưởng bởi Semantic Translator | Thấp | Cao | `is_mongo_query()` check bypass trước khi translate |

---

*Tài liệu này được tạo dựa trên phân tích source code thực tế của project Agent_SQL tại `C:\Users\ADMIN\Desktop\Agent_SQL`.*
