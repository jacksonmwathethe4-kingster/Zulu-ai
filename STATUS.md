# ZULU AI — Build Status
Updated: 2026-12-22

## Live foundation
- Production app: https://zulu-ai.onrender.com
- Backend: Next.js App Router, TypeScript, Prisma and Neon PostgreSQL.
- Login and a real Cloudflare Workers AI chat response were confirmed by the owner on a phone.
- Cloudflare Workers AI / GLM-4.7-Flash is the only provider currently configured and confirmed working.
- Invite-only auth, server-side secrets, conversation persistence and opt-in memory are implemented.
- Original scribble octopus artwork is not present in the repository; retain the text wordmark until supplied.
- Latest production commit: e5794d5ba4f9fcbc8a57351a792e25e97c7f35ab (LIVE on Render).

## Intelligence

| Capability | Status | Notes |
|---|---|---|
| Chat with Cloudflare | WORKING — owner-confirmed | Actual live response confirmed. |
| Streaming adapters | IMPLEMENTED — acceptance pending | SSE adapters exist; verify token streaming on phone. |
| Provider registry | IMPLEMENTED | Cloudflare, OpenAI, Anthropic and Gemini adapters; only Cloudflare configured. |
| Task-based Auto routing | IMPLEMENTED | Server allowlist defaults to Cloudflare only; paid providers are not auto-enabled. |
| Safe provider fallback | IMPLEMENTED | Fallback is attempted before visible output; actual provider metadata is returned. |
| Model catalogue | IMPLEMENTED — provider IDs need verification | Revalidate API model IDs against current official provider documentation before enabling new providers. |
| Model Compare | IMPLEMENTED; production build passed | Same prompt to 2–4 configured providers, side-by-side results and latency; explicit user action only. Paid provider requests can incur charges. |
| Multi-source Research API | IMPLEMENTED; live deployment confirmed | Public indexes: Wikipedia, Crossref and OpenAlex. Up to 12 deduplicated records; AI synthesis cites source IDs and identifies missing abstracts. |
| Research interface update | DEPLOYED — owner acceptance pending | UI displays source type, authors, year and index availability. |
| Per-user AI endpoint limits | IMPLEMENTED | In-memory per-instance limits; not a distributed quota or hard spending cap. |

Research limitations: public-index coverage is not exhaustive. Citation IDs are prompted and shown but claim-level citation entailment is not independently verified. A publication title or record without an abstract must not be presented as proof of findings.

## Projects and context
- Projects list/create, rename/delete and project instructions are implemented.
- Project ownership checks are enforced in API queries.
- Conversations can be linked to projects; deleting a project preserves conversation history.
- Migration 202612220004_project_context was applied.
- Owner acceptance testing of all project flows remains pending.

## Coding agent — first foundation

DEPLOYED — OWNER ACCEPTANCE TEST PENDING.

- GitHub OAuth connection for the owner's account.
- Initial scope is read:user and public_repo; private repositories are intentionally excluded in v1.
- OAuth token is encrypted at rest with AES-256-GCM using a key derived from the server-only SESSION_SECRET.
- OAuth state uses a random value in an HTTP-only, SameSite=Lax cookie.
- Disconnect attempts GitHub token revocation and always deletes the local stored token.
- User can select a public repository where their account has write permission.
- Repository tree and selected text files can be inspected.
- Coding agent can generate an implementation plan grounded in up to eight repository files.
- AI-intensive coding-plan requests are rate-limited.
- Read-only only: it does not edit files, execute code, create commits or push changes.

Needs configuration before owner can connect:
- Create a GitHub OAuth App with callback URL https://zulu-ai.onrender.com/api/v1/integrations/github/callback.
- Add GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and GITHUB_CALLBACK_URL in Render Environment.
- Follow docs/GITHUB_SETUP.md. Never paste secrets into chat or commit them.

Next coding-agent phases: branch-based change proposals, exact diff preview, per-change approval, isolated tests and PR creation. No writes until those controls are implemented and tested.

## Other modules

| Module | Status |
|---|---|
| Image generation | NOT BUILT |
| VS Code extension | NOT BUILT |
| Trust Panel with measured sources/tools/latency/cost | NOT BUILT |
| Export and full account deletion | NOT COMPLETE |
| Full visual redesign away from SaaS appearance | NOT STARTED |
| Production spending cap | NOT BUILT |

## Next work
1. Complete owner acceptance tests for research and the coding-agent screens on a phone.
2. Configure the GitHub OAuth App and connect the public ZULU AI repository.
3. Verify repository listing and a real read-only coding plan.
4. Build the approved-diff and branch-only code editing workflow.
5. Verify provider API model IDs and test streaming on a phone.
6. Complete the intelligence acceptance tests before beginning the full visual redesign.

Never label a feature WORKING until its relevant live test passes. Never commit secrets, execute unapproved code, or expose private user data.
