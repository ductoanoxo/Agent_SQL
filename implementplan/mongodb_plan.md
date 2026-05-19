# Kế hoạch Triển khai Tích hợp MongoDB (NoSQL) vào Agent_SQL
*(Cập nhật: 🟢 TOÀN BỘ KẾ HOẠCH ĐÃ ĐƯỢC THỰC THI HOÀN TẤT)*

Tài liệu này chi tiết hóa các thay đổi cần thiết trong mã nguồn của 3 dịch vụ (`import-service`, `nl2sql-service`, `query-service`) để hỗ trợ đầy đủ luồng kết nối, dịch ngôn ngữ tự nhiên thành MQL (MongoDB Query Language) và thực thi truy vấn trên MongoDB.

> **💡 Lưu ý Cập nhật:** Quá trình triển khai thực tế đã hoàn thành 100% các Phase bên dưới. Đồng thời, hệ thống còn được nâng cấp khả năng **quét tự động đa-database** (Cross-database Schema Generation) và tự động bóc tách tiền tố Database trong lúc truy vấn, vượt qua thiết kế ban đầu.

---

## 📌 Phân tích Kiến trúc & Luồng dữ liệu cho MongoDB

Khác với các RDBMS (PostgreSQL, MySQL, SQLite) sử dụng lớp dịch `wren-core-py` (chuyển đổi Semantic SQL -> Dialect SQL), đối với MongoDB, LLM sẽ được chỉ dẫn để **sinh trực tiếp MQL JSON** (Aggregation Pipeline). 

Do đó, luồng xử lý MongoDB được thiết kế chuyên biệt như sau:
1. **Import Service**: Lấy mẫu (sample) các collection để tự động tạo ra schema MDL JSON thô.
2. **NL2SQL Service**: Phân tích kiểu DB là `mongodb` để tự động hoán đổi các prompt template tương ứng (`MONGO_ARCHITECT`, `MONGO_GENERATOR`, `MONGO_VALIDATOR`).
3. **Query Service**: Nhận MQL JSON, bỏ qua bộ kiểm tra an toàn SQL (`validate_sql`), tiến hành validate cấu trúc JSON MQL và thực thi thông qua `pymongo`.

---

## 🛠️ Đề xuất Thay đổi Chi tiết

### Phase 1: Tạo Schema MDL cho MongoDB trong Import Service

#### [MODIFY] `services/import-service/adapters/mongodb.py`
Bổ sung phương thức `generate_mdl` để tự động quét toàn bộ collection phi hệ thống, lấy mẫu document đầu tiên của mỗi collection để xác định cấu trúc dữ liệu và ánh xạ thành MDL Manifest định dạng JSON.

```python
    def generate_mdl(self) -> Dict[str, Any]:
        """Generate a WrenAI MDL Manifest from MongoDB collections."""
        models = []
        db_name = self._database or "test"
        db = self._client[db_name]
        
        # Chỉ lấy các collection do người dùng tạo (bỏ qua system.namespaces...)
        collections = sorted([c for c in db.list_collection_names() if not c.startswith("system.")])
        
        for coll_name in collections:
            sample = db[coll_name].find_one()
            columns = []
            
            if sample:
                # Sử dụng hàm _flatten_doc có sẵn để làm phẳng các document lồng nhau
                flat = _flatten_doc(sample)
                for k, v in flat.items():
                    columns.append({
                        "name": k,
                        "type": type(v).__name__.upper(),
                        "is_calculated": False
                    })
            else:
                # Dự phòng cho collection trống
                columns.append({
                    "name": "_id",
                    "type": "OBJECTID",
                    "is_calculated": False
                })
                
            models.append({
                "name": coll_name,
                "table_reference": {
                    "catalog": "mongodb",
                    "schema": db_name,
                    "table": coll_name
                },
                "columns": columns,
                "primary_key": "_id"
            })
            
        return {
            "catalog": "mongodb",
            "schema": db_name,
            "data_source": "MONGODB",
            "models": models,
            "relationships": [] # MongoDB không có khóa ngoại chuẩn
        }
```

---

### Phase 2: Sửa đổi Agents Prompt Switching trong NL2SQL Service

Cần điều chỉnh luồng truyền cờ `is_mongo` vào hàm `run()` của từng Agent để kích hoạt Prompt template phù hợp.

#### [MODIFY] `services/nl2sql-service/services/agents/architect_agent.py`
```python
# Import prompt Mongo
from core.prompts import ARCHITECT_AGENT_PROMPT, MONGO_ARCHITECT_AGENT_PROMPT

class ArchitectAgent:
    ...
    def run(self, user_query: str, schema: str | None = None, is_mongo: bool = False) -> ArchitectOutput:
        logger.info(f"[ArchitectAgent] Analyzing (is_mongo={is_mongo}): '{user_query}'")

        # Đổi prompt template động dựa trên kiểu dữ liệu
        prompt_template = MONGO_ARCHITECT_AGENT_PROMPT if is_mongo else ARCHITECT_AGENT_PROMPT
        prompt = prompt_template.format(
            schema=schema or get_schema(),
            user_query=user_query,
        )
        ...
```

#### [MODIFY] `services/nl2sql-service/services/agents/sql_generator_agent.py`
```python
# Import prompt Mongo
from core.prompts import SQL_GENERATOR_AGENT_PROMPT, MONGO_GENERATOR_AGENT_PROMPT

class SQLGeneratorAgent:
    ...
    def run(self, user_query: str, architect_output: ArchitectOutput, schema: str | None = None, is_mongo: bool = False) -> GeneratorOutput:
        logger.info(f"[SQLGeneratorAgent] Generating (is_mongo={is_mongo}) for: '{user_query}'")
        ...
        prompt_template = MONGO_GENERATOR_AGENT_PROMPT if is_mongo else SQL_GENERATOR_AGENT_PROMPT
        prompt = prompt_template.format(
            schema=schema or get_schema(),
            user_query=user_query,
            architect_output=json.dumps(architect_dict, indent=2),
        )
        ...
```

#### [MODIFY] `services/nl2sql-service/services/agents/validator_agent.py`
```python
# Import prompt Mongo
from core.prompts import VALIDATOR_AGENT_PROMPT, MONGO_VALIDATOR_AGENT_PROMPT

class ValidatorAgent:
    ...
    def run(self, user_query: str, sql_query: str, explanation: str, schema: str | None = None, is_mongo: bool = False) -> ValidatorOutput:
        logger.info(f"[ValidatorAgent] Validating (is_mongo={is_mongo}): {sql_query[:100]}...")

        # Thay thế hoàn toàn hardcode VALIDATOR_AGENT_PROMPT bằng prompt động
        prompt_template = MONGO_VALIDATOR_AGENT_PROMPT if is_mongo else VALIDATOR_AGENT_PROMPT
        prompt = prompt_template.format(
            schema=schema or get_schema(),
            user_query=user_query,
            sql_query=sql_query,
            explanation=explanation,
        )
        ...
```

#### [MODIFY] `services/nl2sql-service/services/nl2sql_service.py`
Truyền cờ `is_mongo` vào tất cả các lời gọi agent:
```python
            # ── Agent 1: Architect ──
            architect_output = self._architect.run(user_query, schema=schema, is_mongo=is_mongo)
            
            # ── Agent 2: SQL Generator ──
            generator_output = self._generator.run(user_query, architect_output, schema=schema, is_mongo=is_mongo)
            
            # ── Agent 3: Validator ──
            validator_output = self._validator.run(
                user_query,
                generator_output.sql_query,
                generator_output.explanation,
                schema=schema,
                is_mongo=is_mongo
            )
```

---

### Phase 3: Điều hướng và Thực thi MQL trong Query Service

#### [MODIFY] `services/query-service/services/query_service.py`
1. Đảm bảo cờ `db_type_active != "mongodb"` khi gọi `SessionContext` của `wren-core-py` để tránh dịch Semantic SQL lỗi.
2. Thêm nhánh riêng biệt để thực thi và validate JSON MQL đối với kết nối MongoDB.

```python
    def execute(self, sql: str, connection_params: dict | None = None) -> QueryResult:
        active = connection_params if connection_params else get_active_connection()
        db_type_active = active.get("db_type", "") if active else ""
        mdl_manifest = active.get("mdl_manifest") if active else None

        # 1. Bỏ qua dịch wren-core-py đối với MongoDB
        if mdl_manifest and SessionContext and db_type_active != "mongodb":
            try:
                # (Logic dịch wren-core-py giữ nguyên...)
                ...
            except Exception as e:
                logger.warning(f"Semantic translation failed: {e}")

        # 2. Định tuyến thực thi riêng cho MongoDB (Bỏ qua bộ kiểm tra SQL truyền thống)
        if active and db_type_active == "mongodb":
            return self._exec_mongodb(sql, active)

        # 3. Phân nhánh SQL Validation cho RDBMS/File thông thường
        validation = validate_sql(sql)
        if not validation.is_valid:
            return QueryResult(success=False, error=validation.error_message)

        safe_sql = validation.sanitized_sql
        if active and active.get("db_type") == "file":
            return self._exec_imported_scope(safe_sql, active)
        if active and is_sql_type(active.get("db_type", "")):
            return self._exec_external(safe_sql, active)

        return QueryResult(success=False, error="No active dataset selected.")
        
    def _exec_mongodb(self, query_string: str, conn_row: dict) -> QueryResult:
        """Kiểm tra cú pháp JSON MQL và gọi db_manager để thực thi câu lệnh MongoDB."""
        import json
        # Validate cấu trúc JSON MQL cơ bản
        try:
            mql = json.loads(query_string)
            if not mql.get("collection") or "pipeline" not in mql:
                return QueryResult(
                    success=False, 
                    error="MQL JSON sai cấu trúc. Cần chứa các trường 'collection' và 'pipeline'."
                )
        except json.JSONDecodeError as e:
            return QueryResult(
                success=False, 
                error=f"Định dạng MQL không hợp lệ. Mong đợi chuỗi JSON. Lỗi: {e}"
            )

        # Gọi hàm execute_mongodb_query đã có sẵn trong db_manager
        try:
            start = time.perf_counter()
            result = db_manager.execute_mongodb_query(query_string, conn_row)
            duration_ms = int((time.perf_counter() - start) * 1000)
            logger.info(f"MongoDB query executed: {result['row_count']} rows")
            return QueryResult(
                columns=result["columns"],
                rows=result["rows"],
                row_count=result["row_count"],
                duration_ms=duration_ms,
                truncated=result.get("truncated", False),
                success=True,
            )
        except Exception as e:
            logger.exception("MongoDB execution failed")
            return QueryResult(success=False, error=str(e))
```

---

## 🧪 Kịch bản Kiểm thử & Xác minh (Verification Plan)

### 1. Kiểm thử Unit
* **Import MDL**: Gọi hàm `MongoDBAdapter.generate_mdl()` với một database MongoDB chứa các collection test. Đảm bảo cấu trúc MDL sinh ra hợp lệ (chứa tên collection trong `models` và các cột tương ứng).
* **NL2SQL Agent**: Gọi `NL2SQLService.generate_sql()` với `connection_params={"db_type": "mongodb"}`.
  * Xác minh luồng chạy qua `MONGO_ARCHITECT` và `MONGO_GENERATOR`.
  * Xác minh kết quả trả về là định dạng JSON MQL (chứa key `collection` và `pipeline`).

### 2. Kiểm thử Tích hợp (Integration Test)
* Gửi POST request tới `/execute` của `query-service` với payload:
  ```json
  {
    "sql_query": "{\"collection\": \"users\", \"pipeline\": [{\"$match\": {}}, {\"$limit\": 5}]}",
    "connection_params": {
      "db_type": "mongodb",
      "host": "localhost",
      "port": 27017,
      "database_name": "test"
    }
  }
  ```
* Kỳ vọng kết quả trả về mã trạng thái `200 OK` kèm danh sách cột và các dòng dữ liệu dạng JSON.
