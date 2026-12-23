# StockFlow V7 — AI-Powered Inventory & Commercial Management

**Full-stack inventory and commercial management platform with predictive stock analytics.**

StockFlow brings inventory operations, commercial workflows, role-based dashboards and demand forecasting together in a single web application. It is designed around a React interface, a secure Spring Boot REST API, PostgreSQL and a dedicated Python machine learning service.

**Project status:** working local Docker staging environment; full end-to-end forecast and role-authorization validation is in progress. This project is a portfolio and development project, not a production-ready hosted service.

## Features

| Module | Capabilities |
| --- | --- |
| Authentication | JWT-based authentication and role-based access control |
| Inventory | Products, categories, suppliers, stock movements, warehouse stock and transfers |
| Purchasing | Purchase orders, receipts and supplier payment tracking |
| Sales | Sales orders, invoices and customer payment tracking |
| Dashboards | Dedicated ADMIN, MANAGER and EMPLOYEE views; operational and commercial KPIs |
| Reporting | Commercial reports and Excel/CSV exports |
| Predictive inventory | Warehouse/product demand forecasts, stockout risk and suggested replenishment |
| Deployment | Docker Compose, private service networking, health checks and an Nginx gateway |

### Role-based experiences

- **ADMIN:** administration, user management, inventory, commercial workflows and predictive analytics.
- **MANAGER:** operational and commercial management, reporting and stock forecasting.
- **EMPLOYEE:** operational stock workflows and permitted inventory forecasts; restricted access to management-only financial information.

The backend enforces authorization independently of frontend navigation. Forecasting access is designed for all three operational roles.

## Application screenshots

The four screenshots below illustrate the existing login and role-specific dashboards. Add the actual PNG captures to the repository using these relative paths; do not include real customer records or credentials.

### Admin Dashboard

![StockFlow admin dashboard](screenshots/admin-dashboard.png)

### Manager Dashboard

![StockFlow manager dashboard](screenshots/manager-dashboard.png)

### Employee Dashboard

![StockFlow employee dashboard](screenshots/employee-dashboard.png)

### Secure Login

![StockFlow login page](screenshots/login.png)

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, TanStack Query, Axios |
| Backend | Java 21 target, Spring Boot, Spring Security, Spring Data JPA, Maven |
| Database | PostgreSQL 16 in staging, Flyway migrations |
| AI service | Python 3.12, FastAPI, scikit-learn, Uvicorn |
| Infrastructure | Docker Compose, Nginx |
| Quality assurance | JUnit, Testcontainers, JaCoCo, Vitest, Playwright |

## Architecture

```mermaid
flowchart LR
    U["Browser"] -->|"127.0.0.1:8089"| W["Nginx + React"]
    W -->|"REST /api; JWT"| B["Spring Boot API"]
    B -->|"JPA / Flyway / SQL"| D[("PostgreSQL")]
    B -->|"Private HTTP + service token"| A["FastAPI + scikit-learn"]
```

The browser communicates with Spring Boot through Nginx. Spring Boot owns authentication, authorization, inventory data and sales-history aggregation. The AI service receives only the operational quantities required for inference. It does not have direct database access, and the AI service token is never sent to the browser.

In the V7 staging configuration, only the web gateway is exposed to the host (loopback port 8089). The web gateway and Spring Boot use the application network; Spring Boot, PostgreSQL and FastAPI also use a separate private data network. PostgreSQL, Spring Boot and FastAPI are not exposed as public services.

## AI stock forecasting

The AI feature estimates future demand by warehouse and product over **7, 30 or 90 days**.

1. Spring Boot aggregates confirmed sales during the previous 90 complete calendar days.
2. The Python service compares a moving-average baseline (MA28) and a Ridge regression model using chronological validation.
3. The selected model estimates demand, projected stock, stockout risk and a suggested replenishment quantity.
4. React displays the forecast, historical demand, risk indicators and validation metrics.

A product needs at least 28 observable days and at least four days with sales in the historical window to be eligible for a prediction. Insufficient history is reported rather than being presented as predicted zero demand.

Forecasts are decision-support estimates, not guaranteed outcomes. Recommendations do not automatically create purchase orders. They do not account for every real-world factor, such as pending purchases, supplier lead times or future promotions.

## Repository layout

```text
StockFlow-AI/
├── backend/                 Spring Boot REST API and Flyway migrations
├── stockflow-frontend/      React application and frontend QA
├── stockflow-ai/            FastAPI forecasting service
├── deploy-v7/               Docker Compose, gateway and validation scripts
├── screenshots/             Sanitized application screenshots
├── .gitignore
└── README.md
```

The previous V6 deployment (`deploy/`), if retained, is separate from V7.

## Getting started

### Prerequisites

- JDK 21 or a compatible newer JDK, with `java`, `javac` and `jar` available.
- Maven Wrapper included in the backend.
- Node.js 22.15+ or compatible Node.js 24; npm.
- Docker Desktop or Docker Engine with Docker Compose v2, using Linux containers.
- Python 3.12 for optional native AI development; Docker is sufficient to run the integrated service.

Clone the repository and open its root directory. The commands below use Windows PowerShell. The source must contain the V7 backend, frontend, AI and deployment modules.

### 1. Build the backend

```powershell
cd backend
.\mvnw.cmd clean verify
cd ..
```

A successful verification produces the executable JAR in `backend/target/`. For an explicitly unvalidated local smoke run only, `clean package "-DskipTests"` can create a JAR without running tests. Docker must be available for Testcontainers integration tests.

### 2. Build the frontend

```powershell
cd stockflow-frontend
npm ci --include=dev
$env:VITE_API_URL = "/api"
npm run build
cd ..
```

When the V7 release-gate script and QA dependencies are installed, prefer `node scripts/prepare-release-v7.mjs` from the frontend directory. It additionally runs the frontend QA suites. The API base path is compiled into the Vite bundle; never put a service credential in a `VITE_*` variable.

### 3. Initialize staging secrets

```powershell
cd deploy-v7
node init-staging.mjs
```

Run the initialization command only on a new deployment, with no existing V7 database volume or secrets. It generates local configuration and private credentials. Keep those credentials and the existing database volume together; do not overwrite them on subsequent deployments.

### 4. Stage the build artifacts

```powershell
node stage-artifacts.mjs "..\backend\target\backend-0.0.1-SNAPSHOT.jar" "..\stockflow-frontend\dist"
```

Adjust the JAR name if required. Use `--replace` when updating existing staged artifacts; the script retains the previous artifacts. If `JAVA_HOME` is set, it must point to a JDK containing `bin/jar`.

### 5. Start the four services

```powershell
docker compose -p stockflow-v7-staging -f compose.yaml --env-file .env config --quiet
docker compose -p stockflow-v7-staging -f compose.yaml --env-file .env up -d --build --wait
docker compose -p stockflow-v7-staging -f compose.yaml --env-file .env ps
```

Open **[http://localhost:8089](http://localhost:8089)** on the machine running Docker.

The default local-bootstrap email is `admin@stockflow.local`. The generated password is stored in `deploy-v7/secrets/admin_password`; retrieve it privately on your own machine. If the account already exists, use its current password.

Create active warehouses, products and stock through the application before exercising forecasts. A newly initialized database does not automatically have eligible sales history. V7 uses its own persistent database volume; an existing V6 database is not automatically copied or migrated.

### Stop without deleting data

From `deploy-v7/`:

```powershell
docker compose -p stockflow-v7-staging -f compose.yaml --env-file .env stop
```

Use the same Compose project name to resume. Do not use `down -v` unless intentionally deleting the staging database.

## Testing & validation

From `deploy-v7/`:

```powershell
node verify-topology.mjs
node verify-staging.mjs http://127.0.0.1:8089
Get-Content -Raw .\verify-ai-container.py | docker compose -p stockflow-v7-staging -f compose.yaml --env-file .env exec -T ai python -
```

These checks cover deployment topology, routing and the AI service using synthetic data. Passing health checks alone does not prove that all role-protected application workflows succeed.

For a complete staging API check, create dedicated ADMIN, MANAGER and EMPLOYEE test accounts and an active warehouse with stock. Copy `qa-accounts.example.json` to `qa-accounts.local.json`, fill in the local test credentials privately and run:

```powershell
node --experimental-strip-types verify-staging.mjs http://127.0.0.1:8089 --full
```

The full check validates role access and the frontend forecast response contract. Use `--require-model` only when the staging dataset has sufficient real or clearly designated test sales history.

The remaining validation includes role authorization, authenticated forecasting with eligible history and full browser-based acceptance checks. Test results should be reported from actual runs, not inferred from successful image builds.

## Security and deployment notes

- Keep passwords, JWT signing keys, AI service tokens, database dumps and QA account files out of Git.
- Use environment-based configuration and local secret files; review tracked application properties and configuration before publishing.
- Preserve Flyway migrations and do not edit applied migrations to resolve checksum mismatches.
- Use representative, non-sensitive test data for public screenshots.
- The provided deployment is for local staging. Public hosting requires additional infrastructure hardening, TLS, production credentials and a reviewed access model.

## Roadmap

- [x] Inventory and commercial workflows
- [x] Role-based React dashboards
- [x] Dedicated AI forecasting module
- [x] Four-service local Docker staging startup
- [ ] Complete authenticated end-to-end and three-role forecast validation
- [ ] Improve forecasting on a representative historical dataset
- [ ] Harden deployment for a public environment

## Author

**Ghada Brahim** — Computer Science Engineering Student & Full Stack Developer.

Project developed to explore full-stack architecture, secure REST APIs, relational database design, machine learning integration and containerized delivery.
