# PAGEFORGE backend

Express API for PAGEFORGE. Stage 2 adds the Neon PostgreSQL / Drizzle database foundation and a safe health endpoint. Authentication, admin accounts, editing and publishing are still planned for later stages.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

3. Create a Neon PostgreSQL database and paste its **pooled** connection string into `DATABASE_URL` in `server/.env`.

   The value must look like:

   ```text
   postgresql://USER:PASSWORD@HOSTNAME.neon.tech/DATABASE?sslmode=require
   ```

   Do not commit `.env`. It is ignored by Git.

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

- Schema and migrations are defined.
- Environment validation is implemented.
- Database health checking is implemented.
- Real Neon connectivity and migration execution require your database credentials.
- Authentication and role-based access control are intentionally not implemented yet.
