"""Query service API router."""

from fastapi import APIRouter
from schemas.query_schemas import QueryExecuteRequest, QueryExecuteResponse, HealthResponse, SchemaRequest, SchemaResponse
from services.query_service import query_service
from core.database import db_manager

router = APIRouter()

@router.post("/schema", response_model=SchemaResponse)
async def get_schema(request: SchemaRequest):
    """Dynamically fetch the schema of the database."""
    try:
        connection_params = request.connection_params
        if not connection_params:
            return SchemaResponse(success=False, error="No connection params provided")
            
        if connection_params.get("db_type") == "mongodb":
            schema = db_manager.get_mongodb_schema(connection_params)
            return SchemaResponse(success=True, schema_text=schema)
        elif connection_params.get("db_type") == "postgresql":
            schema = db_manager.get_postgresql_schema(connection_params)
            return SchemaResponse(success=True, schema_text=schema)
        else:
            return SchemaResponse(success=False, error=f"Dynamic schema not implemented for db_type: {connection_params.get('db_type')}")
    except Exception as e:
        return SchemaResponse(success=False, error=str(e))


@router.post("/execute", response_model=QueryExecuteResponse)
async def execute_query(request: QueryExecuteRequest):
    """Execute a validated SQL SELECT query against the database."""
    result = query_service.execute(request.sql_query, connection_params=request.connection_params)
    return QueryExecuteResponse(
        success=result.success,
        columns=result.columns,
        rows=result.rows,
        row_count=result.row_count,
        duration_ms=result.duration_ms,
        truncated=result.truncated,
        error=result.error,
    )


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Check service and database health."""
    db_ok = query_service.health_check()
    return HealthResponse(
        status="healthy" if db_ok else "degraded",
        service="query-service",
        database_connected=db_ok,
    )
