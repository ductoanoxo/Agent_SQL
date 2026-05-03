"""API Gateway router."""

from fastapi import APIRouter
from schemas.gateway_schemas import (
    AskRequest, AskResponse,
    ExplainRequest, ExplainResponse,
    HistoryResponse,
)
from services.gateway_service import gateway_service
from core.history import history_manager

router = APIRouter()


@router.post("/ask", response_model=AskResponse)
async def ask_question(request: AskRequest):
    """Main endpoint: ask a question in natural language."""
    result = await gateway_service.ask(request.question)
    return AskResponse(
        success=result.success,
        sql_query=result.sql_query,
        explanation=result.explanation,
        data=result.data,
        metadata=result.metadata,
        error=result.error,
    )


@router.post("/explain", response_model=ExplainResponse)
async def explain_sql(request: ExplainRequest):
    """Explain a SQL query in natural language."""
    result = await gateway_service.explain(request.sql_query)
    return ExplainResponse(
        success=result.get("success", False),
        explanation=result.get("explanation", ""),
        error=result.get("error"),
    )


@router.get("/history", response_model=HistoryResponse)
async def get_history(limit: int = 20):
    """Get recent query history."""
    entries = history_manager.get_history(limit)
    return HistoryResponse(entries=entries)
