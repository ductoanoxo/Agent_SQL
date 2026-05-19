"""NL2SQL orchestration service — runs the multi-agent pipeline."""

import json
import logging
from core.llm_client import create_llm_client, BaseLLMClient
from core.prompts import SQL_EXPLAIN_PROMPT, DATABASE_SCHEMA, MONGO_VALIDATOR_AGENT_PROMPT
from core.schema_cache import get_schema, get_db_type
from core.config import get_settings
from services.agents.architect_agent import ArchitectAgent
from services.agents.sql_generator_agent import SQLGeneratorAgent
from services.agents.validator_agent import ValidatorAgent
from services.agents.gatekeeper_agent import GatekeeperAgent
from services.agents.sql_repair_agent import SQLRepairAgent
from core.schema_retriever import SchemaRetriever
from domain.models import PipelineResult

logger = logging.getLogger(__name__)

class NL2SQLService:
    """Orchestrates the multi-agent NL2SQL pipeline."""

    def __init__(self):
        self._llm: BaseLLMClient | None = None
        self._architect: ArchitectAgent | None = None
        self._generator: SQLGeneratorAgent | None = None
        self._validator: ValidatorAgent | None = None
        self._gatekeeper: GatekeeperAgent | None = None
        self._repair_agent: SQLRepairAgent | None = None

    def _ensure_initialized(self):
        """Lazy initialization of LLM client and agents."""
        if self._llm is None:
            self._llm = create_llm_client()
            self._architect = ArchitectAgent(self._llm)
            self._generator = SQLGeneratorAgent(self._llm)
            self._validator = ValidatorAgent(self._llm)
            self._gatekeeper = GatekeeperAgent(self._llm)
            self._repair_agent = SQLRepairAgent(self._llm)
            logger.info("NL2SQL pipeline initialized")

    def _get_dynamic_schema(self, connection_params: dict | None) -> str:
        """Fetch schema from Query Service if available."""
        if not connection_params:
            return DATABASE_SCHEMA
            
        db_type = connection_params.get("db_type", "postgresql")
        try:
            import httpx
            settings = get_settings()
            resp = httpx.post(
                f"{settings.QUERY_SERVICE_URL}/schema", 
                json={"connection_params": connection_params}, 
                timeout=15.0
            )
            data = resp.json()
            if data.get("success") and data.get("schema_text"):
                logger.info(f"Dynamic schema fetched successfully for {db_type}")
                return data["schema_text"]
            else:
                error_msg = data.get("error", "Unknown error")
                logger.warning(f"Query Service failed to return schema for {db_type}: {error_msg}")
        except Exception as e:
            logger.warning(f"Failed to fetch dynamic schema for {db_type}: {e}")
            
        # Fallback: use MDL manifest from the stored connection if available
        mdl_manifest = connection_params.get("mdl_manifest")
        if mdl_manifest:
            import json as _json
            try:
                schema_str = _json.dumps(mdl_manifest, indent=2) if isinstance(mdl_manifest, dict) else str(mdl_manifest)
                logger.info(f"Using stored MDL manifest as schema for {db_type}")
                return schema_str
            except Exception:
                pass

        if db_type == "mongodb":
            return "## Database Schema (MongoDB)\n\n(Dynamic schema discovery failed. Please ensure your connection is correct.)"

        return DATABASE_SCHEMA

    def _format_history(self, history: list[dict] | None) -> str:
        """Format conversation history for prompt injection."""
        if not history:
            return "None"

        max_turns = 5
        lines: list[str] = []
        for idx, turn in enumerate(history[-max_turns:], start=1):
            user_query = str(turn.get("user_query", "")).strip()
            sql_generated = str(turn.get("sql_generated", "")).strip()
            if not user_query and not sql_generated:
                continue
            if sql_generated and len(sql_generated) > 800:
                sql_generated = f"{sql_generated[:800]}..."
            lines.append(f"{idx}. User: {user_query}")
            if sql_generated:
                lines.append(f"   SQL: {sql_generated}")

        return "\n".join(lines) if lines else "None"

    def generate_sql(
        self,
        user_query: str,
        connection_params: dict | None = None,
        history: list[dict] | None = None,
    ) -> PipelineResult:
        """Run the full multi-agent pipeline to convert NL to SQL or MQL."""
        self._ensure_initialized()
        steps = []
        logger.info(f"=== Pipeline Start: '{user_query}' ===")

        history_text = self._format_history(history)

        # Determine DB Type and Prompts
        db_type = connection_params.get("db_type") if connection_params else get_db_type()
        is_mongo = db_type == "mongodb"

        try:
            if connection_params:
                raw_schema = self._get_dynamic_schema(connection_params)
            else:
                raw_schema = get_schema()
                if not raw_schema.strip():
                    return PipelineResult(
                        success=False,
                        error="No active dataset schema found. Please import or select a data source before asking a question.",
                        intermediate_steps=steps,
                    )
            # Prune schema dynamically using SchemaRetriever
            schema = SchemaRetriever.retrieve_schema(raw_schema, user_query)
            # ── Agent 0: Gatekeeper ──
            logger.info("── Step 0: Gatekeeper Agent ──")
            gatekeeper_output = self._gatekeeper.run(user_query, schema=schema, history=history_text)
            steps.append({
                "agent": "Gatekeeper Agent",
                "input_summary": f"User query: '{user_query}'",
                "output_summary": f"Is clear: {gatekeeper_output.is_clear} | Reason: {gatekeeper_output.ambiguity_reason}",
                "raw_output": {
                    "is_clear": gatekeeper_output.is_clear,
                    "ambiguity_reason": gatekeeper_output.ambiguity_reason,
                    "clarification_suggestions": gatekeeper_output.clarification_suggestions,
                },
            })

            if not gatekeeper_output.is_clear:
                logger.warning(f"Pipeline stopped by Gatekeeper: {gatekeeper_output.ambiguity_reason}")
                return PipelineResult(
                    success=False,
                    error=f"Câu hỏi chưa rõ ràng hoặc không hợp lệ: {gatekeeper_output.ambiguity_reason}",
                    clarification_suggestions=gatekeeper_output.clarification_suggestions,
                    intermediate_steps=steps,
                )

            # ── Agent 1: Architect ──
            logger.info("── Step 1: Architect Agent ──")
            architect_output = self._architect.run(user_query, schema=schema, is_mongo=is_mongo, history=history_text)
            steps.append({
                "agent": "Architect Agent",
                "input_summary": f"User query: '{user_query}'",
                "output_summary": f"Intent: {architect_output.intent} | Tables: {architect_output.selected_tables}",
                "raw_output": {
                    "intent": architect_output.intent,
                    "selected_tables": architect_output.selected_tables,
                    "join_needed": architect_output.join_needed,
                    "aggregation": architect_output.aggregation,
                    "query_plan": architect_output.query_plan,
                },
            })

            # ── Agent 2: SQL Generator ──
            logger.info("── Step 2: SQL Generator Agent ──")
            generator_output = self._generator.run(user_query, architect_output, schema=schema, is_mongo=is_mongo, history=history_text)
            steps.append({
                "agent": "Generator Agent",
                "input_summary": f"Query + Architect plan for tables: {architect_output.selected_tables}",
                "output_summary": f"Generated {'MQL' if is_mongo else 'SQL'}: {generator_output.sql_query[:80]}...",
                "raw_output": {
                    "sql_query": generator_output.sql_query,
                    "explanation": generator_output.explanation,
                },
            })

            # ── Agent 3: Validator ──
            logger.info("── Step 3: Validator Agent ──")
            self._validator.schema = schema
            
            validator_output = self._validator.run(
                user_query,
                generator_output.sql_query,
                generator_output.explanation,
                schema=schema,
                is_mongo=is_mongo,
            )
            
            steps.append({
                "agent": "Validator Agent",
                "input_summary": f"Query to validate: {generator_output.sql_query[:80]}...",
                "output_summary": f"Valid: {validator_output.is_valid}, Safe: {validator_output.is_safe}",
                "raw_output": {
                    "is_valid": validator_output.is_valid,
                    "is_safe": validator_output.is_safe,
                    "issues": validator_output.issues,
                    "suggestions": validator_output.suggestions,
                    "safety_check": validator_output.safety_check,
                },
            })

            # ── Check validation result ──
            if not validator_output.is_safe:
                issues_str = "; ".join(validator_output.issues) if validator_output.issues else "Unknown"
                logger.warning(f"Pipeline rejected query for safety: {issues_str}")
                return PipelineResult(
                    success=False,
                    error=f"Query validation failed (Unsafe): {issues_str}",
                    intermediate_steps=steps,
                    selected_tables=architect_output.selected_tables,
                )

            # If the original query is invalid but we have a corrected version, we can recover
            can_recover = not validator_output.is_valid and validator_output.corrected_sql
            
            if not validator_output.is_valid and not can_recover:
                issues_str = "; ".join(validator_output.issues) if validator_output.issues else "Unknown"
                logger.warning(f"Pipeline rejected query (Invalid and could not correct): {issues_str}")
                return PipelineResult(
                    success=False,
                    error=f"Query validation failed: {issues_str}",
                    intermediate_steps=steps,
                    selected_tables=architect_output.selected_tables,
                )

            # Use corrected SQL if available, otherwise fallback to generator's SQL
            final_sql = validator_output.corrected_sql or generator_output.sql_query
            final_explanation = validator_output.corrected_explanation or generator_output.explanation

            if can_recover:
                logger.info(f"Pipeline successfully recovered using corrected SQL: {final_sql[:80]}...")


            logger.info(f"=== Pipeline Complete ===")
            return PipelineResult(
                success=True,
                sql_query=final_sql,
                explanation=final_explanation,
                selected_tables=architect_output.selected_tables,
                intermediate_steps=steps,
            )

        except Exception as e:
            logger.error(f"Pipeline error: {e}", exc_info=True)
            return PipelineResult(
                success=False,
                error=f"Pipeline execution failed: {str(e)}",
                intermediate_steps=steps,
            )

    def explain_sql(self, sql_query: str) -> str:
        """Explain a SQL query in natural language."""
        self._ensure_initialized()
        prompt = SQL_EXPLAIN_PROMPT.format(
            sql_query=sql_query,
            schema=get_schema(),
        )
        return self._llm.generate(prompt, temperature=0.3)

    def generate_insight(
        self,
        user_query: str,
        sql_query: str,
        data_sample: list[dict],
        row_count: int,
    ) -> str:
        """Generate short data insights from a query result sample."""
        self._ensure_initialized()
        if not data_sample or row_count == 0:
            return ""
        sample_size = len(data_sample)
        prompt = INSIGHT_PROMPT.format(
            user_query=user_query,
            sql_query=sql_query,
            data_sample=json.dumps(data_sample, ensure_ascii=False, indent=2),
            row_count=row_count,
            sample_size=sample_size,
        )
        result = self._llm.generate_json(prompt, temperature=0.2)
        narrative = result.get("narrative", "") if isinstance(result, dict) else ""
        return narrative.strip()

    def repair_sql(
        self,
        user_query: str,
        failed_sql: str,
        error_message: str,
        connection_params: dict | None = None,
    ) -> PipelineResult:
        """Automatically repair a query that failed execution on the database."""
        self._ensure_initialized()
        steps = []
        logger.info(f"=== Repair Pipeline Start: '{user_query}' (Failed: {failed_sql[:80]}) ===")

        # Determine DB Type and Prompts
        db_type = connection_params.get("db_type") if connection_params else get_db_type()
        is_mongo = db_type == "mongodb"

        try:
            if connection_params:
                raw_schema = self._get_dynamic_schema(connection_params)
            else:
                raw_schema = get_schema()
                if not raw_schema.strip():
                    return PipelineResult(
                        success=False,
                        error="No active dataset schema found for repair.",
                        intermediate_steps=steps,
                    )
            # Prune schema dynamically using SchemaRetriever
            schema = SchemaRetriever.retrieve_schema(raw_schema, user_query)

            # ── SQL Repair Agent ──
            logger.info("── SQL Repair Agent ──")
            repaired_output = self._repair_agent.run(
                user_query, failed_sql, error_message, schema=schema, is_mongo=is_mongo
            )
            steps.append({
                "agent": "SQL Repair Agent",
                "input_summary": f"Failed SQL: {failed_sql[:80]} | Error: {error_message[:80]}",
                "output_summary": f"Repaired SQL: {repaired_output.sql_query[:80]}...",
                "raw_output": {
                    "sql_query": repaired_output.sql_query,
                    "explanation": repaired_output.explanation,
                },
            })

            # Run through Validator to be absolutely sure the repaired SQL is correct & safe
            logger.info("── Step 3: Validator Agent (Post-Repair) ──")
            self._validator.schema = schema
            validator_output = self._validator.run(
                user_query,
                repaired_output.sql_query,
                repaired_output.explanation,
                schema=schema,
                is_mongo=is_mongo,
            )

            steps.append({
                "agent": "Validator Agent",
                "input_summary": f"Query to validate: {repaired_output.sql_query[:80]}...",
                "output_summary": f"Valid: {validator_output.is_valid}, Safe: {validator_output.is_safe}",
                "raw_output": {
                    "is_valid": validator_output.is_valid,
                    "is_safe": validator_output.is_safe,
                    "issues": validator_output.issues,
                    "suggestions": validator_output.suggestions,
                    "safety_check": validator_output.safety_check,
                },
            })

            if not validator_output.is_safe:
                return PipelineResult(
                    success=False,
                    error="Repaired query rejected for safety reasons.",
                    intermediate_steps=steps,
                )

            final_sql = validator_output.corrected_sql or repaired_output.sql_query
            final_explanation = validator_output.corrected_explanation or repaired_output.explanation

            logger.info(f"=== Repair Pipeline Complete ===")
            return PipelineResult(
                success=True,
                sql_query=final_sql,
                explanation=final_explanation,
                intermediate_steps=steps,
            )

        except Exception as e:
            logger.error(f"Repair pipeline error: {e}", exc_info=True)
            return PipelineResult(
                success=False,
                error=f"Repair pipeline execution failed: {str(e)}",
                intermediate_steps=steps,
            )

    # ── Phase 1: Auto-suggest Questions ──────────────────────────────────────

    def suggest_questions(self, schema_text: str, db_type: str = "postgresql") -> list[str]:
        """Generate sample questions based on a database schema using LLM."""
        self._ensure_initialized()
        from core.prompts import SUGGEST_QUESTIONS_PROMPT
        prompt = SUGGEST_QUESTIONS_PROMPT.format(
            schema=schema_text[:4000],  # Truncate to stay within context
            db_type=db_type,
        )
        try:
            result = self._llm.generate_json(prompt, temperature=0.7)
            questions = result.get("questions", []) if isinstance(result, dict) else []
            # Validate: ensure list of non-empty strings
            return [q for q in questions if isinstance(q, str) and q.strip()][:4]
        except Exception as e:
            logger.error(f"suggest_questions failed: {e}")
            return []

    # ── Phase 4: SQL Self-Optimization ───────────────────────────────────────

    def optimize_sql(
        self,
        user_query: str,
        sql_query: str,
        execution_plan: str = "",
        schema: str = "",
    ) -> dict:
        """Analyze a SQL query and return optimization suggestions."""
        self._ensure_initialized()
        from core.prompts import SQL_OPTIMIZER_PROMPT
        if not schema:
            schema = get_schema()

        prompt = SQL_OPTIMIZER_PROMPT.format(
            user_query=user_query,
            sql_query=sql_query,
            execution_plan=execution_plan or "(not available — analyze query structure only)",
            schema=schema[:3000],
        )
        try:
            result = self._llm.generate_json(prompt, temperature=0.2)
            if not isinstance(result, dict):
                return {"success": False, "error": "LLM returned invalid response"}
            return {
                "success": True,
                "diagnosis": result.get("diagnosis", ""),
                "optimized_sql": result.get("optimized_sql", ""),
                "index_suggestions": result.get("index_suggestions", []),
                "explanation": result.get("explanation", ""),
            }
        except Exception as e:
            logger.error(f"optimize_sql failed: {e}")
            return {"success": False, "error": str(e)}


nl2sql_service = NL2SQLService()

