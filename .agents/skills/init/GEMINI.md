# Agent SQL: Multi-Agent NL2SQL System

Agent SQL is a robust multi-agent system designed to translate natural language into precise SQL queries and execute them directly on various databases, with a primary focus on Supabase (PostgreSQL). It features a modern microservices architecture optimized for performance, scalability, and security.

## Project Overview

- **Core Functionality:** Translates natural language questions into SQL, repairs failing queries, and visualizes results.
- **Architecture:** Microservices-based (FastAPI backends, Next.js frontend, Kafka for messaging).
- **Key Services:**
  - `api-gateway`: Central entry point and orchestrator.
  - `nl2sql-service`: AI Engine with a multi-agent pipeline (Architect, Generator, Validator, Repairer).
  - `query-service`: Secure database executor.
  - `import-service`: Universal data import handler (PostgreSQL, MySQL, MongoDB, SQLite, DuckDB, Files).
- **Primary Tech Stack:**
  - **Backend:** Python 3.10+ (FastAPI, Pydantic, Psycopg2).
  - **Frontend:** Next.js (TypeScript), React, TailwindCSS.
  - **Messaging:** Kafka (KRaft mode).
  - **AI:** OpenRouter (GPT-4o Mini), Google Gemini.
  - **Infrastructure:** Docker, Docker Compose.

## Building and Running

The project is designed to run in Docker with hot-reload enabled.

### Development Mode
```powershell
# Start all services
docker compose up --build

# Start test databases only
docker compose -f docker-compose.test.yml up -d
```

### Key Ports
- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **API Gateway:** [http://localhost:8000](http://localhost:8000)
- **Kafka UI:** [http://localhost:8080](http://localhost:8080)
- **NL2SQL Service:** [http://localhost:8002](http://localhost:8002)
- **Query Service:** [http://localhost:8001](http://localhost:8001)
- **Import Service:** [http://localhost:8003](http://localhost:8003)

## Development Conventions

### Code Structure
- **Backend Services:** Follow a domain-driven structure: `core/`, `domain/`, `routers/`, `schemas/`, `services/`, `tests/`.
- **Frontend:** Next.js `app/` router with specialized `components/`, `lib/` for API utilities, and `context/` for state management.
- **Agents/Skills:** The `.agents/` directory contains markdown-based instructions and "skills" for AI agents (QA, Backend, Frontend, etc.).

### Testing
- **Integration Tests:** Located in `tests/integration/`. Run them to verify the full flow (e.g., file upload to query).
- **Service Tests:** Each service has its own `tests/` directory.
- **Scripts:** Utility scripts in `scripts/` handle database seeding and test case generation.

### AI Agent Pipeline
The `nl2sql-service` employs a sophisticated agentic workflow:
1. **Gatekeeper:** Validates user intent.
2. **Architect:** Analyzes schema and plans the query.
3. **Generator:** Produces the SQL.
4. **Validator:** Checks for syntax and security issues.
5. **Repairer:** Attempts to fix SQL if execution fails.

## Key Files & Directories
- `docker-compose.yml`: Main orchestration file for production/dev.
- `docker-compose.test.yml`: Orchestration for test databases.
- `.agents/`: Instructional context for AI agents (Skills & Agent definitions).
- `services/`: Backend microservices.
- `frontend/`: Next.js frontend application.
- `database/`: SQL scripts for database initialization and seeding.
- `docs/`: Technical documentation (PRD, Architecture, Implementation Plans).
- `.env`: Global environment configuration.

## Contributing Guidelines
1. **Environment:** Ensure `.env` files are correctly configured based on `.env.example` in each service.
2. **Hot Reload:** Leverage Docker volumes for immediate feedback during development.
3. **Agents:** If modifying agent behavior, update the corresponding markdown in `.agents/`.
4. **Validation:** Always verify changes by running the relevant service tests and integration tests.
