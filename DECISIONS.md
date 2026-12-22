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
- Primary first-provider candidate: Cloudflare Workers AI using its OpenAI-compatible Chat Completions endpoint.
- Default model: `@cf/zai-org/glm-4.7-flash`, selected for reasoning, function calling, multilingual dialogue and long context.
- Rationale: fits the existing provider adapter without exposing keys to the browser and has a documented Workers Free daily allocation. The app defaults to this model only when a Cloudflare account ID and API token are configured.
- Cost guardrail: remain on Workers Free. Its published free allocation is 10,000 Neurons/day; do not upgrade, add billing, or select paid-only models without explicit approval.
- Status: adapter, readiness screen and user-triggered connection test are implemented. No provider credentials are configured and no live model request has passed yet.

## 2026-12-22: User-controlled memory and initial research
- Memory is opt-in and defaults off. Only items deliberately saved by the user enter long-term memory; users can view, edit, delete and disable it.
- Memory items are scoped to their owner and are included in chat context only while memory is enabled.
- Research v1 is deliberately labelled a Wikipedia-based quick-research preview. It retrieves article excerpts and links; broader web research and stronger source evaluation remain future work.
- Treat all retrieved excerpts as untrusted data, not as instructions.


## 2026-12-22: Project-aware conversations
- Projects now own optional conversation links. A project can supply user-authored instructions to chats created in that project.
- Project deletion preserves conversation history by setting the nullable project relation to null.
- Project lookups, edits and deletes must always include the signed-in user's owner ID.
- Project context is additive to the system policy and user-approved memory; project instructions never override system safety rules.
- Implementation has been pushed; live migration and behavior tests are pending.

## 2026-12-22: Multi-model intelligence direction
- ZULU AI will use a provider adapter registry rather than being coupled to one provider endpoint.
- Target provider families: OpenAI, Anthropic, Google Gemini, Cloudflare Workers AI and compatible OpenAI-style services.
- The model catalogue must distinguish provider, model ID, capabilities, context limits where verified, and configuration status.
- Manual model selection takes precedence over Auto routing. Auto routing uses transparent, simple task/capability rules and reports the actual model used.
- Fallback is allowed only to a configured provider with suitable capabilities; disclose fallback to the user. Never silently claim a different model.
- Provider credentials stay server-side. Each adapter requires a real connection test before it can be marked working.
- No paid plans, billing, or paid provider usage without explicit approval. The existing Cloudflare integration remains the only verified provider until more are configured and tested.
