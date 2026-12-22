# ZULU AI

A mobile-first AI workspace for conversation, research, creation and coding.

## Current phase
Living Universe Phase 2 is deployed on Render; mobile/device acceptance and provider configuration checks remain. See SPEC.md, STATUS.md and PROGRESS.md for verified scope and outstanding gates.

## Stack
Next.js App Router, TypeScript, Tailwind CSS, Prisma and PostgreSQL.

## Requirements
- Node.js 20+
- PostgreSQL database

## Setup
1. Copy .env.example to .env.local.
2. Set DATABASE_URL, SESSION_SECRET (random, at least 32 characters), and INVITE_CODE.
3. Run npm install.
4. Run npm run db:generate.
5. Run npm run db:dev for local migration.
6. Run npm run dev.

Never commit real environment values. Registration is invite-only. No payment features are included.

## Health
GET /api/v1/health reports application and database status. An unconfigured database is reported honestly.

## Status
GitHub Actions runs install, Prisma generation, typecheck, lint, unit tests and production build. See STATUS.md for the latest verified results. For hosted testing, follow DEPLOY.md.
