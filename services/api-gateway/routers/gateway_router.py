"""API Gateway router."""

from fastapi import APIRouter
from schemas.gateway_schemas import (
    AskRequest, AskResponse,
    ExplainRequest, ExplainResponse,
    ManualQueryRequest,
    HistoryResponse,
)
from schemas.dashboard_schemas import (
    DashboardCreateRequest,
    DashboardUpdateRequest,
    DashboardResponse,
    DashboardListResponse,
)
from services.gateway_service import gateway_service
from services.dashboard_service import dashboard_service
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


@router.post("/query/manual", response_model=AskResponse)
async def manual_query(request: ManualQueryRequest):
    """Execute a user-edited SQL query."""
    result = await gateway_service.manual_query(
        sql_query=request.sql_query,
        question=request.question,
        sql_original=request.sql_original,
    )
    return AskResponse(
        success=result.success,
        sql_query=result.sql_query,
        explanation=result.explanation,
        data=result.data,
        metadata=result.metadata,
        error=result.error,
    )


@router.get("/history", response_model=HistoryResponse)
async def get_history(limit: int = 20):
    """Get recent query history."""
    entries = history_manager.get_history(limit)
    return HistoryResponse(entries=entries)


@router.post("/dashboards", response_model=DashboardResponse)
async def create_dashboard(request: DashboardCreateRequest):
    """Create a new dashboard."""
    try:
        dashboard = dashboard_service.create(
            name=request.name,
            owner_id=request.owner_id,
            description=request.description,
            widgets=[w.model_dump() for w in request.widgets],
        )
        return DashboardResponse(success=True, dashboard=dashboard)
    except Exception as e:
        return DashboardResponse(success=False, error=str(e))


@router.get("/dashboards", response_model=DashboardListResponse)
async def list_dashboards(owner_id: str = "public", limit: int = 20):
    """List dashboards for an owner."""
    try:
        dashboards = dashboard_service.list(owner_id=owner_id, limit=limit)
        return DashboardListResponse(success=True, dashboards=dashboards)
    except Exception as e:
        return DashboardListResponse(success=False, error=str(e))


@router.get("/dashboards/{dashboard_id}", response_model=DashboardResponse)
async def get_dashboard(dashboard_id: str):
    """Get a dashboard by id."""
    try:
        dashboard = dashboard_service.get(dashboard_id)
        if not dashboard:
            return DashboardResponse(success=False, error="Dashboard not found")
        return DashboardResponse(success=True, dashboard=dashboard)
    except Exception as e:
        return DashboardResponse(success=False, error=str(e))


@router.put("/dashboards/{dashboard_id}", response_model=DashboardResponse)
async def update_dashboard(dashboard_id: str, request: DashboardUpdateRequest):
    """Update a dashboard."""
    try:
        fields = request.model_dump(exclude_unset=True)
        if "widgets" in fields and fields["widgets"] is not None:
            fields["widgets"] = [w.model_dump() for w in fields["widgets"]]
        dashboard = dashboard_service.update(dashboard_id, fields)
        if not dashboard:
            return DashboardResponse(success=False, error="Dashboard not found")
        return DashboardResponse(success=True, dashboard=dashboard)
    except Exception as e:
        return DashboardResponse(success=False, error=str(e))
