# ZULU AI — Architecture Decisions

## 2026-12-22: Initial foundation
- Stack: Next.js App Router + TypeScript + Tailwind CSS for one typed web/API codebase; Prisma ORM + PostgreSQL for relational persistence and migrations.
- Rationale: one deployable app reduces operational complexity for the initial tester group; typed routes and Prisma provide a maintainable base for projects, chats, usage and ownership. PostgreSQL is portable across managed hosts.
- Authentication: invite-only credentials with password hashing and signed HTTP-only sessions. Secrets only through environment variables.
- Registration: require a server-side invite code; never expose it to client code.
- Brand: original scribble octopus was not present in repository files inspected; use text-only ZULU AI wordmark until owner supplies the artwork.
- Hosting: provider-neutral for now. Cloud Run is a target, not a completed deployment. Explain potential costs and obtain approval before selecting a paid service.
- Monetisation: disabled. No payment, subscription or pricing features.
- Scope: Phase 1 only; later modules must not be represented as functional before implementation and testing.
