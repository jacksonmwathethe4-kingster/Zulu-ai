# ZULU AI — Architecture Decisions

## 2026-12-22: Initial foundation
- Stack: Next.js App Router + TypeScript + Tailwind CSS for one typed web/API codebase; Prisma ORM + PostgreSQL for relational persistence and migrations.
- Rationale: one deployable app reduces operational complexity for the initial tester group; typed routes and Prisma provide a maintainable base for projects, chats, usage and ownership. PostgreSQL is portable across managed hosts.
- Authentication: invite-only credentials with password hashing and signed HTTP-only sessions. Secrets only through environment variables.
- Registration: require a server-side invite code; never expose it to client code.
- Brand: original scribble octopus was not present in repository files inspected; use text-only ZULU AI wordmark until owner supplies the artwork.
- Hosting: Render + Neon free tiers for early testing. This is not an always-on production guarantee. No paid service is approved.
- Monetisation: disabled. No payment, subscription or pricing features.
- Scope: implement and verify each phase; never label a feature working without live tests.

## 2026-12-22: First AI provider
- Primary first-provider candidate: Cloudflare Workers AI, using its OpenAI-compatible Chat Completions endpoint.
- Default model: `@cf/zai-org/glm-4.7-flash`, selected for reasoning, function calling, multilingual dialogue and long context.
- Rationale: it fits the existing provider adapter without exposing keys to the browser and has a documented Workers Free daily allocation. The app defaults to this model only when a Cloudflare account ID and API token are configured.
- Cost guardrail: remain on Workers Free. Its published free allocation is 10,000 Neurons/day; do not upgrade, add billing, or select paid-only models without explicit approval.
- Safety: keep AI responses age-appropriate and treat uploaded/quoted content as untrusted. Add stronger moderation, reporting and privacy controls before opening the product to wider users.
- Status: adapter, readiness screen and user-triggered connection test are implemented in code. No provider credentials are configured and no live model request has passed yet.
