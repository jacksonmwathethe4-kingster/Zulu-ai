# ZULU AI deployment — Render + Neon

This is a free-tier testing deployment, not a production availability promise.

## Database
The Neon project `zulu-ai-production` is provisioned in AWS Singapore. The initial schema is applied. Obtain its pooled or direct PostgreSQL URL from the Neon console; keep it private.

## Render
1. Open https://dashboard.render.com/ and sign in.
2. Choose **New → Blueprint**.
3. Connect `jacksonmwathethe4-kingster/Zulu-ai`, branch `main`.
4. Review the `render.yaml` service and choose the Free plan.
5. Set `DATABASE_URL` to the Neon connection URL and set a strong random `INVITE_CODE`.
6. Keep the generated `SESSION_SECRET` private; do not paste secrets into GitHub or chat.
7. Deploy and wait for the service to become Live.
8. Open the service URL plus `/api/v1/health`; require both HTTP 200 and database `ok`.

Free Render web services sleep after 15 minutes idle and can take about a minute to wake. They are intended for testing, not always-on production use.

## Migration tracking
The schema was applied to the Neon project through a reviewed migration. Before using `prisma migrate deploy` on that database, mark the existing migration as applied with:
`npx prisma migrate resolve --applied 202612220001_init`
Do not run `prisma migrate dev` against production.

## Secrets
Never commit `.env.local`, connection strings, invite codes, session secrets, provider keys or credentials.
