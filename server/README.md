# PAGEFORGE backend

Express API for PAGEFORGE. Stage 2 adds the Neon PostgreSQL / Drizzle database foundation and a safe health endpoint. Authentication, admin accounts, editing and publishing are still planned for later stages.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Provide environment values. If you ran `neon init`, the repository-root `.env.local` is already populated and the backend reads it automatically. Otherwise copy the template:

   ```bash
   cp .env.example .env
   ```

3. Set your Neon **pooled** connection string as `DATABASE_URL`. `server/.env` takes precedence over the repository-root `.env.local`.

   The value must look like:

   ```text
   postgresql://USER:PASSWORD@HOSTNAME.neon.tech/DATABASE?sslmode=require
   ```

   Do not commit `.env` or `.env.local`. Both are ignored by Git.

4. Validate and apply the schema:

   ```bash
   npm run db:validate
   npm run db:generate
   npm run db:migrate
   npm run db:check
   ```

5. Start the server:

   ```bash
   npm run dev
   ```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | HTTP port. Defaults to `5000`. |
| `NODE_ENV` | No | `development`, `test` or `production`. Defaults to `development`. |
| `CLIENT_ORIGIN` | Production | Exact frontend origin allowed by CORS. Example: `https://pageforge-kappa.vercel.app`. |
| `DATABASE_URL` | Yes for database operations | Neon PostgreSQL pooled connection string. Never expose this to the browser. |

The backend reads `server/.env` first, then the repository-root `.env.local` written by `neon init`. Hosted environment variables take precedence over both.

When `DATABASE_URL` is missing, the server still starts, but `GET /api/health` reports `database.status: "not_configured"` with HTTP `503`.

## Health endpoint

```http
GET /api/health
```

Successful response:

```json
{
  "status": "ok",
  "backend": "running",
  "database": { "status": "healthy" },
  "timestamp": "2026-12-21T00:00:00.000Z"
}
```

The response never includes the connection string, database name, server version or raw driver errors.

## Separate hosting

Vercel hosts the React frontend only. Deploy this Express app to a separate Node.js host and set the same environment variables there. Do not put `DATABASE_URL` in any `VITE_*` variable or in `client/`.

## Stage 2 status

- Schema and migrations are defined and applied to the linked Neon branch.
- Environment validation is implemented; the repository-root `.env.local` from `neon init` is read as a fallback.
- Database health checking is implemented and reports `healthy` when credentials are available.
- Authentication and role-based access control are intentionally not implemented yet.
