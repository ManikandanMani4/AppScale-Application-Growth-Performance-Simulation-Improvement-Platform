# AppScale

**Application Growth, Performance Simulation & Improvement Platform**

> Predict Growth. Simulate Performance. Improve Applications.

AppScale is a full-stack application intelligence and growth simulation platform built with **React + Vite**, **FastAPI**, and **MySQL**. It helps developers register and statically inspect applications, discover similar public apps, compare features, generate actionable improvement recommendations, forecast growth & traffic, plan infrastructure capacity & cost, simulate auto-scaling & failures, track history, monitor authorized metrics, and export reports.

## Project Structure

```text
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint
│   │   ├── core/                # Config, logging
│   │   ├── database/            # MySQL connection pooling & helpers
│   │   ├── auth/                # JWT & bcrypt security utilities
│   │   ├── api/routes/          # REST API routers
│   │   ├── ai_engine/           # Static analyzer, embeddings, matching, comparison, recommendations
│   │   ├── discovery/           # Curated knowledge base & public GitHub discovery
│   │   ├── simulations/         # Growth, traffic, capacity, performance, cost, autoscaling, failure
│   │   ├── analytics/           # Historical & trend analysis
│   │   ├── monitoring/          # Authorized metrics collector & alerts
│   │   ├── services/            # Upload, GitHub, website, report services
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   └── utils/               # File validation & safe ZIP extraction
│   ├── sql/schema.sql           # MySQL DDL schema
│   ├── requirements.txt         # Pinned backend dependencies
│   └── tests/                   # Backend verification tests
├── frontend_app/                # React + Vite SaaS dashboard
├── data/                        # Knowledge base & local runtime directories
└── docs/                        # Architecture & phase status documentation
```

## Quick Start

### 1. Database Setup (MySQL)

Create the database and load the schema:

```sql
CREATE DATABASE IF NOT EXISTS appscale_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then run `backend/sql/schema.sql` against `appscale_db`.

### 2. Backend Setup

Copy `.env.example` to `backend/.env` and configure your MySQL credentials and `JWT_SECRET_KEY`.

```powershell
# Using the existing virtual environment
backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Interactive API docs: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

```powershell
cd frontend_app
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Security Principles

- Never executes uploaded application source code (AST & static inspection only).
- Validates ZIP archives (magic bytes, path traversal containment, symlink rejection, streaming byte limits against ZIP bombs).
- Stores passwords exclusively as bcrypt hashes; protects APIs with JWT authentication and per-user data isolation.
- Never commits `.env` credentials.
- Failure simulations and monitoring are strictly analytical/authorized — no unauthorized external probing.

## Development Status

- [x] Phase 1: Repository cleanup & dependency management
- [x] Phase 2: Backend architecture, database schema, & authentication
- [x] Phase 3: Security, ZIP validation, & application analysis engine
- [x] Phase 4: Frontend recovery & real authentication integration
- [x] Phase 5: Connect existing modules to backend APIs
- [x] Phase 6: Implement remaining discovery, comparison, recommendation, prediction, monitoring, simulation, & reporting modules
- [x] Phase 7: Complete testing, bug fixing, documentation, & production-readiness checks
