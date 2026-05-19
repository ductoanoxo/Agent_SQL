# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Agent_SQL is a multi-agent NL2SQL system that converts natural language queries into SQL and executes them against multiple database types (PostgreSQL, MySQL, MongoDB, SQLite, DuckDB, Redis). It uses an event-driven microservices architecture with Kafka for async communication between services.

## Development Commands

```bash
# Start full stack (Kafka + all services + frontend)
docker compose up --build

# Start test databases only (Postgres, MySQL, MongoDB, SQLite, DuckDB)
docker compose -f docker-compose.test.yml up -d
docker compose -f docker-compose.test.yml down -v

# Frontend development (from frontend/)
npm run dev        # Start dev server on port 3000
npm run build      # Production build
npm run lint       # ESLint

# Run end-to-end pipeline test
python tests/test_pipeline.py

# Run MongoDB-specific flow test
python tests/test_mongodb_flow.py
```

**Service ports after startup:**
- Frontend: http://localhost:3000
- API Gateway + Swagger: http://localhost:8000/docs
- Query Service: http://localhost:8001
- NL2SQL Service: http://localhost:8002
- Import Service: http://localhost:8003
- Kafka UI: http://localhost:8080

## Architecture

### Microservices + Kafka Event Flow

A user query flows as follows:

```
Frontend → API Gateway → (Kafka: nl2sql.requests) → NL2SQL Service
                     ↓                                      ↓ (SQL generated)
                     ← (Kafka: nl2sql.responses) ←←←←←←←←←
                     ↓
                     → (Kafka: query.requests) → Query Service
                     ←                                      ↓ (SQL executed)
                     ← (Kafka: query.responses) ←←←←←←←←←←
                     ↓
                 Response to Frontend
```

Kafka runs in KRaft mode (no Zookeeper). Correlation IDs track async request-response pairs across topics.

### Services

**`services/api-gateway/`** (port 8000) — Central orchestrator. Routes requests via Kafka, handles auth (Supabase JWT), manages dashboards and query history, speech-to-text (Groq API).

**`services/nl2sql-service/`** (port 8002) — Multi-agent AI pipeline. Agents are in `services/`:
- `agents/architect_agent.py` — Schema analysis
- `agents/sql_generator_agent.py` — SQL generation
- `agents/validator_agent.py` — SQL validation
- `agents/gatekeeper_agent.py` — Security gate
- `agents/sql_repair_agent.py` — Fallback repair
- `llm_client.py` — Abstraction over Google Gemini / OpenAI
- `prompts.py` — All agent prompt templates (23KB)
- `schema_cache.py` — Caches DB schemas to reduce LLM calls

**`services/query-service/`** (port 8001) — SQL execution engine. Key files:
- `core/database.py` (22KB) — Multi-database executor with per-type drivers
- `core/active_connection.py` — Live connection state
- `services/query_service.py` — Query execution + read-only safety enforcement
- `schemas/mdl.py` — MDL (Model Definition Layer) Pydantic models
- Uses `wren-core-py==0.6.0` for semantic SQL translation via MDL

**`services/import-service/`** (port 8003) — Universal data connector. Handles connections to all DB types and file imports (CSV, Excel, JSON, Parquet, SQL dumps). Writes to Supabase file storage. Generates MDL manifests.

**`frontend/`** — Next.js 16 + React 19 + TypeScript + TailwindCSS. Uses Supabase for auth. Key packages: `recharts` (charts), `mermaid` (diagrams), `lucide-react` (icons).

### Semantic Layer (MDL)

The query-service and import-service both use a **Model Definition Layer (MDL)** — a Pydantic schema (`schemas/mdl.py`) that defines models, columns, and relationships abstractly. `wren-core-py` translates semantic SQL queries through the MDL before executing them against actual databases. MDL manifests are persisted in the `mdl_manifests` Supabase table.

### Authentication

Supabase Auth with JWT. The API Gateway validates tokens for all requests. `AUTH_REQUIRED` env var toggles enforcement. Connections and dashboards are scoped per user.

## Environment Configuration

Each service reads its own `.env` file. See `.env.example` in each service directory.

Key variables:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Frontend Supabase config
- `SUPABASE_SERVICE_ROLE_KEY` — Backend Supabase admin access
- `KAFKA_BOOTSTRAP_SERVERS` — Kafka broker address (default: `kafka:9092` in Docker)
- `GEMINI_API_KEY` / `OPENAI_API_KEY` — LLM provider keys for nl2sql-service
- `USE_GPU` — Toggle GPU support for Whisper speech-to-text
- `AUTH_REQUIRED` — Enable/disable JWT auth enforcement in api-gateway

## Testing

Test databases (seeded with orders/products/customers tables with sample Vietnamese city data):

```bash
docker compose -f docker-compose.test.yml up -d
# PostgreSQL: port 5433, MySQL: 3307, MongoDB: 27018, Redis: 6380
# SQLite: /data/shopdb.db, DuckDB: /data/shopdb.duckdb
```

Unit tests per service are in `services/<service>/tests/`. End-to-end tests are in `tests/`.

## Windows / Docker Notes

Services use `WATCHFILES_FORCE_POLLING=true` for hot reload on Windows. Docker Compose health checks are configured for all services. Startup order: Kafka → Query Service → NL2SQL Service → API Gateway → Frontend.
