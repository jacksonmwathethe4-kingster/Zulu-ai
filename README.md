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

## Chat attachments

The chat composer accepts up to 3 plain-text or source-code files per message (`.txt`, `.md`, `.json`, `.csv`, common source/config formats). Each file is limited to 12 KB and the combined attachment text to 30,000 characters. Files are read in the browser and included as untrusted reference text in the conversation; they are not separately uploaded or stored. PDFs, images, and binary files are not supported by this attachment flow.

## Health
GET /api/v1/health reports application and database status. An unconfigured database is reported honestly.

## Status
GitHub Actions runs install, Prisma generation, typecheck, lint, unit tests and production build. See STATUS.md for the latest verified results. For hosted testing, follow DEPLOY.md.
