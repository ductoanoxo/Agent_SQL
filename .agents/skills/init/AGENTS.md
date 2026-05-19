# Repository Guidelines

## Project Structure & Module Organization
This repository is a Docker-first monorepo for Agent SQL. Core application code lives in `frontend/` and `services/`. Use `frontend/src/app`, `frontend/src/components`, and `frontend/src/lib` for the Next.js UI. Backend microservices live in `services/api-gateway`, `services/nl2sql-service`, `services/query-service`, and `services/import-service`, each with its own `main.py`, `requirements.txt`, and Dockerfile. Shared database assets are in `database/`; test fixtures and sample files are in `test_data/`. Keep product and architecture notes in `docs/`.

## Build, Test, and Development Commands
Run the full stack with `docker compose up --build`; this starts the frontend, all FastAPI services, and Kafka with hot reload. Bring up disposable test databases with `docker compose -f docker-compose.test.yml up -d` and tear them down with `docker compose -f docker-compose.test.yml down -v`. For the frontend only, use `cd frontend && npm run dev`, `npm run build`, and `npm run lint`. For Python tests, run `pytest` from the repo root or scope to a service, for example `pytest services/query-service/tests` or `pytest tests/integration`.

## Coding Style & Naming Conventions
Python code uses 4-space indentation, snake_case modules, and clear service boundaries. Keep FastAPI routers, schemas, core utilities, and domain models separated as the current folders do. TypeScript/React files use PascalCase for components such as `DashboardPanel.tsx`, camelCase for helpers, and colocated styles like `page.module.css`. Follow the existing ESLint setup in `frontend/eslint.config.mjs`; no formatter config is checked in, so keep edits consistent with surrounding code.

## Testing Guidelines
Pytest is the primary backend test framework; place service-specific tests under each service’s `tests/` directory and broader flows in `tests/integration/`. Name files `test_*.py`. Performance checks live in `tests/performance/load_test.js` and use `k6`. Add or update tests whenever changing SQL validation, routing, import flows, or agent orchestration.

## Commit & Pull Request Guidelines
Recent history mixes short fixes (`fix no active database`) with brief generic subjects (`Update`) and merge commits. Prefer short, imperative commit messages that name the area changed, such as `query-service: tighten SQL validation`. Pull requests should include a clear summary, affected services, test evidence, linked issues, and screenshots for frontend changes.

## Security & Service Rules
Do not commit real secrets in `.env` files. Treat user prompts, SQL, and connection details as untrusted input. Before changing `services/nl2sql-service` or `services/query-service`, read their local `AGENTS.md` files and preserve the documented validation and safety constraints.
