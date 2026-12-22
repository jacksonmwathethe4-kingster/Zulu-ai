# ZULU AI — Status
Updated: 2026-12-22 — Project workspace implementation pushed; production verification pending

## Live foundation and intelligence
- Render deployment and Neon migrations previously verified live.
- User has now confirmed a successful real AI response in the live chat.
- Cloudflare Workers AI / GLM-4.7-Flash is the currently verified chat provider.
- Authentication, server-side provider secrets, conversation persistence and opt-in memory are implemented.
- The original scribble octopus artwork is still absent from the repository; keep the text wordmark until supplied.

## Projects and shared context — implementation pushed, verification pending

| Feature | Status |
|---|---|
| Projects list/create UI | IMPLEMENTED — awaiting live deployment and phone test |
| Rename and delete project | IMPLEMENTED — awaiting live test |
| Project instructions editor | IMPLEMENTED — awaiting live test |
| Project ownership checks | IMPLEMENTED in API — cross-account isolation test pending |
| Link conversations to projects | IMPLEMENTED in schema/API — migration and live test pending |
| Project instructions included in chat context | IMPLEMENTED in API — live acceptance pending |
| Project selector in chat | IMPLEMENTED — awaiting live deployment and phone test |

Migration added: `202612220004_project_context`. It adds nullable `Conversation.projectId`, an index, and a foreign key that preserves conversations if a project is deleted.

## Multi-model intelligence — NOT BUILT

The live engine currently uses the configured Cloudflare provider. A multi-provider registry, model catalogue, manual model picker, task-based routing, fallback, provider connection management and side-by-side model comparison are still NOT BUILT.

Target provider families: OpenAI, Anthropic, Google Gemini, Cloudflare Workers AI and compatible OpenAI-style endpoints. Each adapter must be tested separately; a provider must not appear WORKING until a real request succeeds. Provider secrets must remain server-side. Do not add paid services or billing without explicit approval. Users must be able to select a model manually; Auto routing must be transparent and disclose the actual model used.

## Remaining modules

- Deep multi-source research with validated citations: NOT BUILT (current research is a Wikipedia preview).
- Image generation: NOT BUILT.
- Coding workspace and repository agent: NOT BUILT.
- Trust Panel with measured model/tools/sources/latency/cost: NOT BUILT.
- VS Code extension: NOT BUILT.
- Additional provider adapters, task routing, fallback and Model Compare: NOT BUILT.
- Production hardening, spending limits, export and account deletion: NOT COMPLETE.

## Immediate next steps

1. Wait for Render to deploy the project changes and confirm migration `202612220004_project_context` succeeds.
2. Test project create, rename, instructions save, project chat context, and delete on a phone.
3. Run automated typecheck, lint and tests; fix any regressions before marking Projects WORKING.
4. Build the multi-provider registry and model selection only after the project context gate passes.
5. Continue to prefer free tiers; no paid plan or billing change is authorized.

Never label a feature WORKING until the relevant live test passes. Never commit secrets or expose private user data.
