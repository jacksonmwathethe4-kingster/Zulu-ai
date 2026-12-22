# ZULU AI API v1

All application endpoints are versioned under `/api/v1`.

## Health
- `GET /api/v1/health`
- Returns app status, database status and timestamp. It does not expose secrets or database errors.

## Authentication
- `POST /api/v1/auth/register` — invite-only registration. JSON: `{ "email", "password", "name?", "inviteCode" }`.
- `POST /api/v1/auth/login` — JSON: `{ "email", "password" }`.
- `POST /api/v1/auth/logout` — invalidates the current server-side session and clears its cookie.

Sessions use an HTTP-only cookie. Passwords are hashed. Registration fails closed if INVITE_CODE is not configured. Never send secrets to client code.

## Not yet implemented
Chat, projects CRUD, files, research, image generation, provider connections, usage, compare, memory and VS Code endpoints are not built. Do not assume an endpoint exists because it appears in the product specification.
