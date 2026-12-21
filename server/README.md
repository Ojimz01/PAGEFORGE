# PAGEFORGE backend

Express API for PAGEFORGE. It uses Neon PostgreSQL / Drizzle, Managed Better Auth JWT verification for protected admin API routes, and a safe health endpoint. Content editing and publishing are still planned for later stages.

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
| `NEON_AUTH_BASE_URL` | Yes for admin API access | Managed Better Auth URL for the same Neon branch as the client. |
| `NEON_AUTH_JWKS_URL` | Yes for admin API access | Managed Better Auth JWKS URL for that branch. |

The backend reads `server/.env` first, then the repository-root `.env.local` written by `neon init`. Hosted environment variables take precedence over both.

When `DATABASE_URL` is missing, the server still starts, but `GET /api/health` reports `database.status: "not_configured"` with HTTP `503`.

## Admin authentication

The client uses Managed Better Auth for Google sign-in. Only the verified `ojimadaniel2013@gmail.com` account can enter `/admin` or `/admin/editor`. The API protects every route mounted under `/api/admin` by verifying the Managed Better Auth EdDSA token against the configured JWKS URL, issuer and audience, and the same administrator email allowlist.

`GET /api/admin/session` is a protected session check. It requires `Authorization: Bearer <token>` and returns `401` when signed out, `403` for a non-admin or unverified account, and `503` if auth keys are not configured or unavailable. New admin API routes must be mounted under `/api/admin` to receive the same protection.

Copy `client/.env.example` to `client/.env.local` and set `VITE_NEON_AUTH_URL` to the same branch's Managed Better Auth base URL. Set `VITE_NEON_AUTH_URL` in the Vercel project environment as well, then redeploy the client. Set the two `NEON_AUTH_*` values in the server host. Add the production frontend origin (`https://pageforge-kappa.vercel.app`) as a trusted domain on that Neon Auth branch.

The linked branch currently has Google's shared OAuth credentials. Neon documents shared Google keys for development only; production sign-in should use your own Google OAuth client configured in Neon Auth. Its authorized redirect URI must be `{NEON_AUTH_BASE_URL}/callback/google`.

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
- Managed Better Auth protects client admin routes and server `/api/admin` routes for the authorized email.
- Website records, content editing and publishing are not connected yet.
