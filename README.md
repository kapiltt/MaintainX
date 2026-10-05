# MaintainX — Enterprise Multi-Tenant Facility Management Platform (Phase 1)

MaintainX is an enterprise-grade, multi-tenant Building and Facility Maintenance Management SaaS platform. Phase 1 establishes the secure monorepo foundation, authentication/JWT lifecycle, multi-tenant organization isolation, role-based access control (RBAC), background job processing, and Dockerized development infrastructure.

## Monorepo Structure

```text
maintainx/
├── backend/            # Ruby on Rails 8 API-only application (PostgreSQL, Redis, Sidekiq, Pundit)
├── frontend/           # React + TypeScript + Vite + Tailwind CSS application
├── docs/               # Architecture, database design, API docs, and OpenAPI specification
├── infrastructure/     # Development Dockerfiles
├── docker-compose.yml  # Full-stack containerized orchestration
├── .env.example        # Environment variable template
└── README.md
```

## Prerequisites (Local Development)

- Ruby `3.4.7` (with Bundler)
- Node.js `22+` and npm
- PostgreSQL `16+`
- Redis `7+`
- Docker & Docker Compose (optional, for containerized startup)

## Quick Start with Docker Compose

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Start all services (`postgres`, `redis`, `backend`, `sidekiq`, `frontend`):
   ```bash
   docker compose up --build
   ```
3. Access the applications:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3000/api/v1/health
4. Stop all services:
   ```bash
   docker compose down
   ```
   To also remove persisted volumes:
   ```bash
   docker compose down -v
   ```

## Local Development Setup (Without Docker)

### 1. Environment Variables
```bash
cp .env.example .env
```

### 2. Backend (Rails 8 API)
```bash
cd backend
bundle install
bin/rails db:create db:migrate
bin/rails server -p 3000
```
Start Sidekiq in a separate terminal:
```bash
cd backend
bundle exec sidekiq
```

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

## Running Tests

### Backend (RSpec)
```bash
cd backend
bundle exec rspec
```

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm test
```

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [API Documentation](docs/api-documentation.md)
- [OpenAPI 3.0 Specification](docs/openapi.yaml)
