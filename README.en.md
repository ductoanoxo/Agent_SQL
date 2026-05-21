<div align="right">
  <a href="README.md">
    <img src="https://img.shields.io/badge/🇻🇳_Tiếng_Việt-Xem_bản_Tiếng_Việt-red?style=flat-square" alt="Vietnamese Version" />
  </a>
</div>

# 🤖 Agent SQL: Multi-Agent NL2SQL System

Agent SQL is a powerful Multi-Agent system designed to convert natural language into accurate SQL queries and execute them directly on a Supabase database. The project is built with a modern microservices architecture, optimized for performance and scalability.

---

## 🏗️ System Architecture

The system consists of 4 main components (Microservices):

1.  **🚀 API Gateway (Port 8000)**: The central entry point, responsible for orchestrating data flow between the Frontend and Backend services, and managing query history.
2.  **🧠 NL2SQL Service (Port 8002)**: A Multi-Agent Pipeline using LLMs (OpenRouter/Gemini) to:
    *   Analyze user intent.
    *   Inspect the database schema.
    *   Generate optimized SQL statements.
3.  **🗄️ Query Service (Port 8001)**: Handles secure connections to Supabase PostgreSQL and executes vetted SQL statements.
4.  **🌐 Frontend (Port 3000)**: A modern user interface built with Next.js, providing an intuitive and smooth Dashboard experience.

---

## 🛠️ Tech Stack

*   **Backend**: Python (FastAPI, Pydantic, Psycopg2).
*   **Frontend**: Next.js, React, TailwindCSS.
*   **AI Engine**: OpenRouter (GPT-4o Mini), Google Gemini.
*   **Database**: Supabase (PostgreSQL), MySQL, MongoDB, Redis, SQLite, DuckDB with Connection Pooling.
*   **DevOps**: Docker, Docker Compose (with Hot Reload support for all services).

---

## 🚀 Installation Guide

### 1. System Requirements
*   Docker & Docker Compose.
*   API Key from OpenRouter or Google Gemini.
*   A Supabase database with existing tables.

### 2. Environment Configuration
Create `.env` files based on the `.env.example` files in each service directory:

*   **NL2SQL Service**: Configure `OPENROUTER_API_KEY` and `LLM_PROVIDER`.
*   **Query Service**: Configure Supabase connection details (use the Pooler Host for IPv4 support).

### 3. Run with Docker
Use a single command to start the entire system in development mode (Hot Reload):

```bash
docker compose up --build
```

Once complete, you can access:
*   Dashboard: [http://localhost:3000](http://localhost:3000)
*   API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📂 Directory Structure

```text
Seminar_Final/
├── frontend/               # Next.js Application
├── services/
│   ├── api-gateway/        # FastAPI Orchestrator
│   ├── nl2sql-service/     # AI Agent Engine
│   └── query-service/      # Database Executor
├── database/               # SQL Scripts & Seeds
└── docker-compose.yml      # Docker Orchestration
```

---

## 🧪 Test Connect Data Source Guide

### Start test databases

```bash
docker compose -f docker-compose.test.yml up -d
```

### Connection details

Open **http://localhost:3000** → Click **Connect Data Source** → enter the details below:

| Database | Host | Port | Database Name | Username | Password |
| --- | --- | --- | --- | --- | --- |
| **PostgreSQL** | `test-postgres` | `5432` | `shopdb` | `testuser` | `testpass` |
| **MySQL** | `test-mysql` | `3306` | `shopdb` | `testuser` | `testpass` |
| **MongoDB** | `test-mongodb` | `27017` | `shopdb` | _(leave blank)_ | _(leave blank)_ |
| **Redis** | `test-redis` | `6379` | `0` | _(leave blank)_ | _(leave blank)_ |
| **SQLite** | _(leave blank)_ | _(leave blank)_ | `/data/shopdb.db` | _(leave blank)_ | _(leave blank)_ |
| **DuckDB** | _(leave blank)_ | _(leave blank)_ | `/data/shopdb.duckdb` | _(leave blank)_ | _(leave blank)_ |

> **Note for SQLite / DuckDB**: File-based databases are stored in the Docker volume `/data`. `test-sqlite-init` and `test-duckdb-init` only run once to create the DB file and then exit (`Exited 0`) — this is **normal**, not an error.

### Available test data

Each database has 3 tables with the same content:
- **orders** — 15 orders (Electronics & Fashion, cities in Vietnam)
- **products** — 10 products with prices and stock
- **customers** — 8 customers

### Sample NL2SQL queries to test

After connecting, try these questions:
- *"Total revenue by category"*
- *"Top 5 best-selling products"*
- *"Revenue by city"*
- *"Compare revenue between January and February"*

### Remove test databases

```bash
docker compose -f docker-compose.test.yml down -v
```

---

## 💡 Key Features

*   **Multi-Agent Pipeline**: Separates SQL generation from execution to ensure safety and accuracy.
*   **Hot Reload Everywhere**: Any code change in Backend or Frontend is instantly reflected inside Docker containers.
*   **Supabase Integration**: Optimized connection via Session Pooler to overcome IPv6 limitations in Docker environments.
*   **Multi-Source Connect**: Supports connecting to 6 database types: PostgreSQL, MySQL, MongoDB, Redis, SQLite, and DuckDB.
*   **DuckDB Support**: Connect to file-based analytical database DuckDB — ideal for high-speed data analytics tasks.
*   **Rich UI/UX**: Premium Dashboard interface with the ability to display results as tables and charts.

---

## 📚 Reference Documents

[![Google Drive — Project Documentation](https://img.shields.io/badge/Google%20Drive-Project%20Documentation-4285F4?style=for-the-badge&logo=googledrive&logoColor=white)](https://drive.google.com/drive/folders/1qgKVr80o0nFWUocK1Axt9NFIHxybCy9N)

> **All official project documentation** — including reports, presentation slides, architecture diagrams, and reference resources — is stored on Google Drive below.

| Document Type | Description | Access |
| :---: | :--- | :---: |
| 📄 Reports & Docs | Project report, system description, architecture analysis | [View on Drive](https://drive.google.com/drive/folders/1qgKVr80o0nFWUocK1Axt9NFIHxybCy9N) |
| 🖼️ Presentation Slides | Seminar presentation, NL2SQL pipeline demo | [View on Drive](https://drive.google.com/drive/folders/1qgKVr80o0nFWUocK1Axt9NFIHxybCy9N) |
| 🗂️ Other Resources | System diagrams, demo screenshots, sample data | [View on Drive](https://drive.google.com/drive/folders/1qgKVr80o0nFWUocK1Axt9NFIHxybCy9N) |

[![Open Drive Folder](https://img.shields.io/badge/%F0%9F%93%82%20Open%20Drive%20Folder-Click%20Here-34A853?style=flat-square&logo=googledrive&logoColor=white)](https://drive.google.com/drive/folders/1qgKVr80o0nFWUocK1Axt9NFIHxybCy9N)

---

## 🔗 Authors & Github Accounts

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&height=120&section=header" alt="header" />
</p>

| | | | |
| :---: | :---: | :---: | :---: |
| <a href="https://github.com/ductoanoxo"><img src="https://github-readme-stats.vercel.app/api?username=ductoanoxo&show_icons=true&hide_title=true&hide=issues,contribs,prs&rank_icon=github&hide_border=true"/></a> | <a href="https://github.com/Kietnehi"><img src="https://github-readme-stats.vercel.app/api?username=Kietnehi&show_icons=true&hide_title=true&hide=issues,contribs,prs&rank_icon=github&hide_border=true"/></a> | <a href="https://github.com/phatle224"><img src="https://github-readme-stats.vercel.app/api?username=phatle224&show_icons=true&hide_title=true&hide=issues,contribs,prs&rank_icon=github&hide_border=true"/></a> | <a href="https://github.com/nhdotvn"><img src="https://github-readme-stats.vercel.app/api?username=nhdotvn&show_icons=true&hide_title=true&hide=issues,contribs,prs&rank_icon=github&hide_border=true"/></a> |
| <img src="https://github.com/ductoanoxo.png" width="80"/> | <img src="https://github.com/Kietnehi.png" width="80"/> | <img src="https://github.com/phatle224.png" width="80"/> | <img src="https://github.com/nhdotvn.png" width="80"/> |
| <b><a href="https://github.com/ductoanoxo">Duc Toan</a></b> | <b><a href="https://github.com/Kietnehi">Truong Phu Kiet</a></b> | <b><a href="https://github.com/phatle224">Phat Le</a></b> | <b><a href="https://github.com/nhdotvn">Le Ngoc Hiep</a></b> |
| Leader & Developer | AI Researcher | Data Engineer | AI Developer |
| <p align="center"><img src="https://img.shields.io/github/followers/ductoanoxo?style=for-the-badge"/> <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github-star-counter.workers.dev%2Fuser%2Fductoanoxo&query=%24.stars&style=for-the-badge&color=yellow&label=Stars&logo=github"/> <a href="https://github.com/ductoanoxo"><img src="https://img.shields.io/badge/Profile-GitHub-181717?style=for-the-badge&logo=github"/></a></p> | <p align="center"><img src="https://img.shields.io/github/followers/Kietnehi?style=for-the-badge"/> <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github-star-counter.workers.dev%2Fuser%2FKietnehi&query=%24.stars&style=for-the-badge&color=yellow&label=Stars&logo=github"/> <a href="https://github.com/Kietnehi"><img src="https://img.shields.io/badge/Profile-GitHub-181717?style=for-the-badge&logo=github"/></a></p> | <p align="center"><img src="https://img.shields.io/github/followers/phatle224?style=for-the-badge"/> <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github-star-counter.workers.dev%2Fuser%2Fphatle224&query=%24.stars&style=for-the-badge&color=yellow&label=Stars&logo=github"/> <a href="https://github.com/phatle224"><img src="https://img.shields.io/badge/Profile-GitHub-181717?style=for-the-badge&logo=github"/></a></p> | <p align="center"><img src="https://img.shields.io/github/followers/nhdotvn?style=for-the-badge"/> <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github-star-counter.workers.dev%2Fuser%2Fnhdotvn&query=%24.stars&style=for-the-badge&color=yellow&label=Stars&logo=github"/> <a href="https://github.com/nhdotvn"><img src="https://img.shields.io/badge/Profile-GitHub-181717?style=for-the-badge&logo=github"/></a></p> |

<p align="center">
  <a href="https://github.com/ductoanoxo/Agent_SQL">
    <img src="https://readme-typing-svg.herokuapp.com?font=Fira+Code&pause=1000&color=236AD3&center=true&vCenter=true&width=500&lines=Agent+SQL+Project;Multi-Agent+NL2SQL+System;SGU+Seminar+Chuyen+De" alt="Typing SVG" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/SGU-Sai_Gon_University-0056D2?style=flat-square" alt="SGU" />
  <img src="https://img.shields.io/badge/Base-Ho_Chi_Minh_City-FF4B4B?style=flat-square" alt="HCMC" />
</p>

### 🛠 Tech Stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=docker,python,react,nextjs,supabase,postgres,fastapi,git" alt="Tech Stack" />
</p>

### 📘 AGENT SQL

<p align="center">
  <a href="https://github.com/ductoanoxo/Agent_SQL">
    <img src="https://img.shields.io/github/stars/ductoanoxo/Agent_SQL?style=for-the-badge&color=yellow" alt="Stars" />
    <img src="https://img.shields.io/github/forks/ductoanoxo/Agent_SQL?style=for-the-badge&color=orange" alt="Forks" />
    <img src="https://img.shields.io/github/issues/ductoanoxo/Agent_SQL?style=for-the-badge&color=red" alt="Issues" />
  </a>
</p>

<!-- Dynamic Quote -->
<p align="center">
  <img src="https://quotes-github-readme.vercel.app/api?type=horizontal&theme=dark" alt="Daily Quote"/>
</p>

<p align="center">
  <i>Thank you for stopping by! Don't forget to give this repo a <b>⭐️ Star</b> if you find it useful.</i>
</p>

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&height=80&section=footer"/>
