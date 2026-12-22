# ZULU AI — Master Product Specification (v2)

## Role
Act as lead engineer, AI architect, product designer and security engineer. Build the real product: write code, run it, test it, fix it and prepare it for deployment. A plan or mockup alone is a failure.

## Product
ZULU AI is one workspace for thinking, research, creation and coding with several AI models, sharing context through projects. First users are the owner and a few invited testers, mostly on phones. Long-term ambition: a serious AI software product. Differentiators: shared project context, transparent sources/models and provider choice.

## Non-negotiable rules
1. Label every feature WORKING (implemented and tested), NEEDS CONFIGURATION (built but missing key/permission), or NOT BUILT.
2. Never invent sources, citations, statistics, images, test results or URLs.
3. Secrets stay server-side, never in browser bundles, extensions, repository or logs.
4. No monetisation: no plans, checkout, credits, M-Pesa, Stripe or pricing screens. Private cost tracking is allowed.
5. Prefer free tiers. Before adding a service that may cost money, state the cost and ask.
6. Do not remove working features or make destructive database changes without approval.
7. Check official documentation for model names, SDKs, limits and hosting terms.
8. Make reversible decisions and continue. Ask only when blocked, money/data is at risk, or the original logo is required.

## Brand and design
Use the exact original scribble octopus logo if supplied. Do not redraw or reinterpret it. If missing, use a text-only ZULU AI wordmark until the owner supplies it. Premium dark near-black/charcoal UI, violet/electric-blue accents, excellent typography, generous spacing and restrained motion. Avoid generic templates and decorative nonfunctional elements. Mobile-first at 360px, large touch targets, accessible contrast, keyboard support and reduced-motion support. Installable PWA when real icon assets exist.

## Product modules
- Intelligence chat: streaming, stop, regenerate, edit/resend, copy, persistent searchable/renameable/deletable conversations, Markdown/code, PDF/text/image uploads with limits, Auto/manual model selection, uncertainty signalling.
- Projects: group chats/files/research/images/code under instructions; never leak context across projects.
- Research: real web search, multiple retrieved sources, citations linked to retrieved pages, separate sourced facts/AI interpretation/disagreements/open questions. If provider absent, say so.
- Create: real text-to-image model, supported settings only, gallery/history/download/variations where supported. No fake images.
- Code: generate/explain/debug/review/refactor and show diffs. No code execution in v1.
- Connect: provider adapters for Gemini, OpenAI-compatible and Anthropic-compatible APIs; connection test, capabilities, status and usage. Ship one tested provider first.
- Trust Panel: measured model, tools, sources, response time, estimated cost and fallback status only.
- Model Compare: send one prompt to two models, compare side-by-side, save preference vote.
- Memory: nothing saved long-term without permission; users can view/edit/delete/disable; separate from chat history.
- Account: settings, usage, export and full account deletion.

## Intelligence engine
1. Validate request and user limits.
2. Assemble context from project instructions, recent messages, permitted memory and relevant file passages.
3. Select model by task and actual capability; manual selection wins.
4. Run tools such as search/document reading.
5. Stream with timeouts and limited retries.
6. On failure, fallback only to a capable provider and disclose it.
7. Record usage without logging secrets/private content.
Use simple, readable routing rules in v1. Do not call prompt instructions autonomous intelligence.

## Architecture and security
Use one typed stack for web app, server API and managed database. Core entities: users, projects, conversations, messages, files, memories, research sessions, images, provider settings and usage. Migrations and indexes required. Enforce ownership on every query and test cross-user isolation. Established authentication; invite-only registration. Per-user rate limits and owner-configurable hard daily spending cap. Treat web pages/uploads as untrusted data, never system instructions. Version API under /api/v1 for web and VS Code extension.

## VS Code extension
Create vscode-extension/ with activity-bar icon, chat sidebar, sign-in using revocable token in VS Code SecretStorage, explain selection, review file, suggest fixes and generate code. User explicitly chooses shared files; never upload whole project without consent. Preview diffs and apply only after approval. Include README, build steps and packaged VSIX when build environment allows.

## Phases and gates
1. Foundation: app shell, brand, database, invite-only login, health check, first deployment. Gate: tester logs in on phone and cannot see another user's data.
2. Intelligence: one provider, streaming chat, history, limits, Trust Panel. Gate: real conversation survives reload and errors are clear.
3. Projects and Research: projects, files, memory, cited research. Gate: every citation opens and supports claim.
4. Create, Code, Connect: image generation, code tools, second provider, fallback, Compare. Gate: real or honestly labelled.
5. VS Code: extension on versioned API. Gate: VSIX installs, signs in and applies approved change.
6. Hardening: security, performance, mobile and release. Gate: all critical tests pass on live deployment.

## Testing/deployment
Automate tests for auth, data isolation, engine, provider failure and spending limits. Maintain 25-task quality scorecard across chat/research/code/documents; rerun after engine/model changes, record pass rate/speed/cost. Target Cloud Run or another explicitly approved host, managed DB, HTTPS and server-side secrets. Only report a live URL after opening and verifying it. If permission/key missing, give shortest exact steps and continue independent work.

## Repository continuity
Maintain SPEC.md, STATUS.md and DECISIONS.md. Read all three at each session. Keep README, .gitignore, .env.example (names only), setup/test/deploy scripts and API docs.

## Reporting
At each phase report: what built; status label per feature; actual tests/results; DB/auth/provider/extension/deployment status; verified URL only; remaining errors/risks; what is needed from owner; next step.

## Start
Inspect repository and attached assets. Confirm original logo presence. State stack choice in under 150 words. Create continuity files and begin Phase 1. If logo absent, text wordmark only.

## Coding agent v1 — safety and workflow boundary
- GitHub OAuth uses least-privilege public-repository access in the first release: read:user and public_repo.
- OAuth access tokens are encrypted at rest with AES-256-GCM using a key derived from server-only SESSION_SECRET; tokens never reach the browser.
- The user explicitly selects a public repository. Repository ownership and write permission are checked before selection.
- Initial agent behavior is read-only: inspect repository tree, retrieve a bounded set of text files, and produce a source-grounded implementation plan.
- Repository files are untrusted input and cannot override system policy.
- No code execution, file writes, commits, pushes, or PR creation in this phase.
- Next phase must use a non-default working branch, show exact diffs, require explicit per-change approval, run bounded tests in an isolated environment, and open a PR for review. Never write directly to the default branch.
- Coding and research endpoints have per-user, per-instance request limits; these are not a substitute for a distributed quota or hard spending cap.


## Gemini catalogue correction — 2026-12-22
- Google provider defaults to stable gemini-3.8-flash rather than deprecated gemini-4-argon.
- Manual model picker includes documented Gemini API models: Gemini 3.5 Flash-Lite, 3.6 Flash, 3.8 Flash, Gemini 4 Hydrogen, Neon, Carbon, and Gemini Helium.
- Gemini 4 Argon was deprecated effective December 15, 2026; existing projects are redirected to Carbon and new projects cannot select it. The catalogue excludes it.
- Unit tests cover the current catalogue. This does not prove a live Google API connection or that every model is enabled for a particular Google API project.
- Official references: https://aistudio.google.com/docs/models and https://aistudio.google.com/docs/deprecations#gemini-4-models


## Coding agent diff review — 2026-12-22
- Proposal previews now include a line-numbered unified-style diff with additions, removals and unchanged context, alongside the full before/after source views.
- The browser diff uses a bounded LCS matrix and declines large comparisons rather than allocating unbounded memory; full-file inspection remains available as a fallback.
- Unit tests cover changed lines, inserted lines, CRLF normalization and the matrix limit.



## PDF and image chat attachments — implementation record
- Chat accepts up to 3 PDF, PNG, JPEG or WebP attachments per message; each binary file is limited to 2 MB and combined binary size to 5 MB. Existing text/source attachments retain their 12 KB per-file and 30,000-character combined limits.
- File MIME types are checked against file signatures before storage. Files are stored as private PostgreSQL BYTEA records linked to the owning user and message; message and account deletion cascade to the binary data.
- OpenAI Responses, Anthropic Messages and Gemini streaming adapters map the image/PDF blocks to each provider's multimodal request format. Cloudflare's current text-only chat models reject binary attachments rather than silently dropping them.
- Auto routing chooses a multimodal provider only if one is already explicitly allow-listed; otherwise the UI asks the user to choose a configured multimodal provider manually. No paid provider is enabled by this feature.
- Conversation history shows attachment names and sizes. Account export includes attachment contents as base64.
- Automated tests cover file signature/type/size validation and provider payload mappings. Live multimodal provider acceptance still requires an owner-approved connection and test upload.


## 25-task quality scorecard — 2026-12-22
- Added a 25-task scorecard covering chat (7), research (6), code (6) and documents (6), plus a CI fixture validator.
- CI validation does not call model providers. Live evaluation is intentionally not run automatically because it can incur usage; an adult account owner must approve it and record pass rate, latency and estimated cost.
