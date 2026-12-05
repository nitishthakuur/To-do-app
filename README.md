# Daymark

Daymark is a full-stack task management app for organizing everyday work. Users can create an account, manage tasks and categories, search and filter their task list, and choose a light or dark theme.

## Features

- Account registration, sign-in, and protected task routes
- Task creation, editing, completion, deletion, priority, and due dates
- User-owned categories that can be assigned to tasks
- Search, status/priority/category filters, due-date ranges, sorting, and pagination
- Responsive dashboard and persisted light/dark theme

## Architecture

```text
React + TypeScript web app (Vite)
              |
              | JSON API requests with bearer tokens
              v
Express + TypeScript API
              |
              | Prisma ORM
              v
        PostgreSQL database
```

The repository is a pnpm monorepo:

- `apps/web` — React, TypeScript, Vite, Tailwind CSS, and Vitest
- `apps/api` — Express, TypeScript, Prisma, PostgreSQL, and Jest/Supertest
- `packages/shared` — shared TypeScript package
- `docker-compose.yml` — local PostgreSQL service

## Prerequisites

- Node.js 22 LTS or newer
- pnpm 10
- Docker Desktop with Docker Compose

Enable the pnpm version declared by the repository, if needed:

```powershell
corepack enable
corepack prepare pnpm@10.0.0 --activate
```

## Local setup

Run these commands from the repository root.

1. Install dependencies:

   ```powershell
   pnpm install
   ```

2. Create local environment files:

   ```powershell
   Copy-Item apps\api\.env.example apps\api\.env
   Copy-Item apps\web\.env.example apps\web\.env
   ```

3. Generate a strong JWT secret and replace the placeholder value for `JWT_SECRET` in `apps/api/.env`:

   ```powershell
   node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Start PostgreSQL:

   ```powershell
   docker compose up -d postgres
   ```

   The local database is published on port `5433` to avoid conflicting with a PostgreSQL service already using port `5432`. The connection string in `apps/api/.env.example` matches this port. If you change the published port, update `DATABASE_URL` to match.

5. Generate the Prisma client and apply the existing migrations:

   ```powershell
   pnpm --filter @todo-app/api prisma:generate
   pnpm --filter @todo-app/api prisma:migrate
   ```

6. Start the API and web app in separate terminals:

   ```powershell
   pnpm --filter @todo-app/api dev
   ```

   ```powershell
   pnpm --filter web dev
   ```

   The API defaults to `http://localhost:5000`; Vite defaults to `http://localhost:5173`. If Vite selects a different port, update `WEB_ORIGIN` in `apps/api/.env` to that origin.

The API health endpoints are `GET /api/health` and `GET /api/health/database`.

## Environment variables

API settings are read from `apps/api/.env`:

| Variable | Purpose | Local default |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | API listening port | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | Local Docker database on port `5433` |
| `JWT_SECRET` | Secret used to sign access tokens | Must be replaced with a random secret |
| `JWT_EXPIRES_IN` | Access-token lifetime | `1h` |
| `WEB_ORIGIN` | Allowed browser origin for CORS | `http://localhost:5173` |

The web app reads `VITE_API_URL` from `apps/web/.env`; it defaults to `http://localhost:5000/api`.

Never commit `.env` files or production credentials. The Compose credentials are for local development only.

## Tests and checks

The API integration tests use Supertest and the configured PostgreSQL database. The web tests use Vitest, jsdom, and Testing Library.

```powershell
pnpm --filter @todo-app/api test
pnpm --filter web test
pnpm build
pnpm lint
```

Start the local PostgreSQL service before running API integration tests. Test records use unique identifiers and are cleaned up after each suite.

## Database lifecycle

The PostgreSQL data is stored in the named Docker volume `todo_app_postgres`. To stop the service while preserving data:

```powershell
docker compose down
```

`docker compose down -v` also deletes the database volume and its data; use it only when you intentionally want to reset the local database.

## Security notes

- Access tokens are stored in browser `sessionStorage` and are cleared from this browser tab on sign-out. As with other JavaScript-readable storage, an XSS issue could expose a token.
- Use a unique, randomly generated `JWT_SECRET` and managed secrets for any hosted environment.
- Do not use the local Docker Compose database credentials in production.
