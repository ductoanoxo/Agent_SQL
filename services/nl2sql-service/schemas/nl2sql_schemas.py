"""NL2SQL service Pydantic schemas."""

from pydantic import BaseModel, Field


class ChatTurn(BaseModel):
    user_query: str = Field(..., description="User question from a previous turn")
    sql_generated: str = Field(..., description="SQL generated for the previous turn")


class NL2SQLRequest(BaseModel):
    query: str = Field(..., description="Natural language query from the user")
    history: list[ChatTurn] = Field(
        default_factory=list,
        description="Recent conversation turns for multi-turn context",
    )


class AgentStep(BaseModel):
    agent: str
    input_summary: str
    output_summary: str
    raw_output: dict | str | None = None


class NL2SQLResponse(BaseModel):
    success: bool
    sql_query: str = ""
    explanation: str = ""
    selected_tables: list[str] = Field(default_factory=list)
    intermediate_steps: list[AgentStep] = Field(default_factory=list)
    error: str | None = None


class ExplainRequest(BaseModel):
    sql_query: str = Field(..., description="SQL query to explain")


class ExplainResponse(BaseModel):
    success: bool
    explanation: str = ""
    error: str | None = None


class InsightRequest(BaseModel):
    user_query: str = Field(..., description="Original user question")
    sql_query: str = Field(..., description="SQL query that produced the result")
    data_sample: list[dict] = Field(default_factory=list, description="Sample rows for analysis")
    row_count: int = Field(0, description="Total row count for the query")


class InsightResponse(BaseModel):
    success: bool
    narrative: str = ""
    error: str | None = None


# ── Phase 1: Auto-Suggest Questions ──────────────────────────────────────────

class SuggestQuestionsRequest(BaseModel):
    schema_text: str = Field(..., description="Database schema as text/MDL")
    db_type: str = Field(default="postgresql", description="Database type for context")


class SuggestQuestionsResponse(BaseModel):
    success: bool
    questions: list[str] = Field(default_factory=list)
    error: str | None = None


# ── Phase 4: SQL Self-Optimization ───────────────────────────────────────────

class OptimizeSqlRequest(BaseModel):
    user_query: str = Field(..., description="Original natural language question")
    sql_query: str = Field(..., description="SQL query to optimize")
    execution_plan: str = Field(default="", description="EXPLAIN ANALYZE output text")
    schema_hint: str = Field(default="", description="Relevant schema context")


class OptimizeSqlResponse(BaseModel):
    success: bool
    diagnosis: str = ""
    optimized_sql: str = ""
    index_suggestions: list[str] = Field(default_factory=list)
    explanation: str = ""
    error: str | None = None
