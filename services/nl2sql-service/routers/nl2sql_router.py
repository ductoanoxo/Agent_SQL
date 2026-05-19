"""NL2SQL service API router."""

from fastapi import APIRouter
from schemas.nl2sql_schemas import (
    NL2SQLRequest, NL2SQLResponse, AgentStep,
    ExplainRequest, ExplainResponse,
    InsightRequest, InsightResponse,
    SuggestQuestionsRequest, SuggestQuestionsResponse,
    OptimizeSqlRequest, OptimizeSqlResponse,
)
from services.nl2sql_service import nl2sql_service
from core.schema_cache import invalidate_cache

router = APIRouter()


@router.post("/generate-sql", response_model=NL2SQLResponse)
async def generate_sql(request: NL2SQLRequest):
    """Convert natural language to SQL using multi-agent pipeline."""
    result = nl2sql_service.generate_sql(request.query, history=request.history)

    steps = [
        AgentStep(
            agent=s["agent"],
            input_summary=s["input_summary"],
            output_summary=s["output_summary"],
            raw_output=s.get("raw_output"),
        )
        for s in result.intermediate_steps
    ]

    return NL2SQLResponse(
        success=result.success,
        sql_query=result.sql_query,
        explanation=result.explanation,
        selected_tables=result.selected_tables,
        intermediate_steps=steps,
        error=result.error,
    )


@router.post("/schema/refresh")
async def refresh_schema():
    """Force-invalidate schema cache so next query fetches fresh schema."""
    invalidate_cache()
    return {"success": True, "message": "Schema cache invalidated"}


@router.post("/explain", response_model=ExplainResponse)
async def explain_sql(request: ExplainRequest):
    """Explain a SQL query in natural language."""
    try:
        explanation = nl2sql_service.explain_sql(request.sql_query)
        return ExplainResponse(success=True, explanation=explanation)
    except Exception as e:
        return ExplainResponse(success=False, error=str(e))


@router.post("/generate-insight", response_model=InsightResponse)
async def generate_insight(request: InsightRequest):
    """Generate short narrative insights from a query result sample."""
    try:
        narrative = nl2sql_service.generate_insight(
            user_query=request.user_query,
            sql_query=request.sql_query,
            data_sample=request.data_sample,
            row_count=request.row_count,
        )
        return InsightResponse(success=True, narrative=narrative)
    except Exception as e:
        return InsightResponse(success=False, error=str(e))


@router.post("/suggest-questions", response_model=SuggestQuestionsResponse)
async def suggest_questions(request: SuggestQuestionsRequest):
    """Generate suggested questions based on a database schema (Phase 1)."""
    try:
        questions = nl2sql_service.suggest_questions(
            schema_text=request.schema_text,
            db_type=request.db_type,
        )
        return SuggestQuestionsResponse(success=True, questions=questions)
    except Exception as e:
        return SuggestQuestionsResponse(success=False, error=str(e))


@router.post("/optimize-sql", response_model=OptimizeSqlResponse)
async def optimize_sql(request: OptimizeSqlRequest):
    """Analyze a SQL query and suggest performance optimizations (Phase 4)."""
    try:
        result = nl2sql_service.optimize_sql(
            user_query=request.user_query,
            sql_query=request.sql_query,
            execution_plan=request.execution_plan,
            schema=request.schema_hint,
        )
        return OptimizeSqlResponse(**result)
    except Exception as e:
        return OptimizeSqlResponse(success=False, error=str(e))

