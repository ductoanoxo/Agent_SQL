"""API Gateway orchestration service — communicates via Kafka."""

import logging
import uuid
from datetime import datetime, timezone
from core.config import get_settings
from core.history import history_manager
from core.kafka_producer import request
from domain.models import GatewayResult

logger = logging.getLogger(__name__)
settings = get_settings()


class GatewayService:
    """Orchestrates calls between NL2SQL and Query services over Kafka."""

    async def ask(self, question: str) -> GatewayResult:
        """Full pipeline: NL → SQL → Execute → Response."""
        logger.info(f"[Gateway] Processing question: '{question}'")
        correlation_id = str(uuid.uuid4())

        # Step 1: NL2SQL via Kafka
        try:
            nl2sql_data = await request(
                topic="nl2sql.requests",
                payload={"correlation_id": correlation_id, "query": question},
                timeout=60.0,
            )
        except Exception as e:
            logger.error(f"[Gateway] NL2SQL error: {e}")
            return GatewayResult(success=False, error=f"NL2SQL service unavailable: {e}")

        if not nl2sql_data.get("success"):
            error = nl2sql_data.get("error", "SQL generation failed")
            history_manager.log_query(question, "", "", False)
            return GatewayResult(
                success=False,
                error=error,
                metadata={"intermediate_steps": nl2sql_data.get("intermediate_steps", [])},
            )

        sql_query = nl2sql_data["sql_query"]
        explanation = nl2sql_data["explanation"]
        selected_tables = nl2sql_data.get("selected_tables", [])
        intermediate_steps = nl2sql_data.get("intermediate_steps", [])

        # Step 2: Execute SQL via Kafka
        try:
            query_data = await request(
                topic="query.requests",
                payload={"correlation_id": correlation_id, "sql_query": sql_query},
                timeout=30.0,
            )
        except Exception as e:
            logger.error(f"[Gateway] Query service error: {e}")
            history_manager.log_query(question, sql_query, explanation, False)
            return GatewayResult(
                success=False,
                sql_query=sql_query,
                explanation=explanation,
                error=f"Query service unavailable: {e}",
                metadata={"selected_tables": selected_tables, "intermediate_steps": intermediate_steps},
            )

        if not query_data.get("success"):
            error = query_data.get("error", "Query execution failed")
            history_manager.log_query(question, sql_query, explanation, False)
            return GatewayResult(
                success=False,
                sql_query=sql_query,
                explanation=explanation,
                error=error,
                metadata={"selected_tables": selected_tables, "intermediate_steps": intermediate_steps},
            )

        row_count = query_data.get("row_count", 0)
        history_manager.log_query(question, sql_query, explanation, True, row_count)

        return GatewayResult(
            success=True,
            sql_query=sql_query,
            explanation=explanation,
            data={
                "columns": query_data.get("columns", []),
                "rows": query_data.get("rows", []),
                "row_count": row_count,
            },
            metadata={
                "correlation_id": correlation_id,
                "selected_tables": selected_tables,
                "intermediate_steps": intermediate_steps,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    async def explain(self, sql_query: str) -> dict:
        """Explain a SQL query — still calls NL2SQL via Kafka."""
        correlation_id = str(uuid.uuid4())
        try:
            result = await request(
                topic="nl2sql.requests",
                payload={"correlation_id": correlation_id, "action": "explain", "sql_query": sql_query},
                timeout=30.0,
            )
            return result
        except Exception as e:
            return {"success": False, "error": str(e)}


gateway_service = GatewayService()
