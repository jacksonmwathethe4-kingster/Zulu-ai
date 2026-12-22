# ZULU AI — Build Status
Updated: 2026-12-22

## Live foundation
- Production app: https://zulu-ai.onrender.com
- Backend: Next.js App Router, TypeScript, Prisma and Neon PostgreSQL.
- Login and a real Cloudflare Workers AI chat response were confirmed by the owner on a phone.
- Cloudflare Workers AI / GLM-4.7-Flash is the only provider currently configured and confirmed working.
- Invite-only auth, server-side secrets, conversation persistence and opt-in memory are implemented.
- Original scribble octopus artwork is not present in the repository; retain the text wordmark until supplied.
- Latest production commit: 89bc6348a3726398bb4e22a62cf114023b9e3093 (LIVE on Render).

## Intelligence

| Capability | Status | Notes |
|---|---|---|
| Chat with Cloudflare | WORKING — owner-confirmed | Actual live response confirmed. |
| Streaming adapters | IMPLEMENTED — acceptance pending | SSE adapters exist; verify token streaming on phone. |
| Provider registry | IMPLEMENTED | Cloudflare, OpenAI, Anthropic and Gemini adapters; only Cloudflare configured. |
| Task-based Auto routing | IMPLEMENTED | Server allowlist defaults to Cloudflare only; paid providers are not auto-enabled. |
| Safe provider fallback | IMPLEMENTED | Fallback is attempted before visible output; actual provider metadata is returned. |
| Model catalogue | IMPLEMENTED — official IDs checked, CI verified | OpenAI GPT-6 IDs, Anthropic 5.5/Fable 5.2 IDs, and Gemini 4 Argon / 3.8 Flash / 3.5 Flash IDs are checked against current provider documentation. Live account-level access still requires provider tests. |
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

## Coding agent — repository integration and approved changes

DEPLOYED — OWNER ACCEPTANCE TEST PENDING.

- GitHub OAuth integration uses read:user and public_repo; private repositories are intentionally excluded in v1.
- OAuth access tokens are encrypted at rest with AES-256-GCM using a key derived from server-only SESSION_SECRET.
- Repository selection verifies public visibility and write permission.
- Read-only repository inspection and AI implementation planning are available.
- Change proposals are signed, owner-bound and expire after 15 minutes.
- Proposal scope is limited to up to five existing text/source files, 16 KB per file and 45 KB total.
- File-path validation blocks traversal, secret-like files, workflows, lockfiles, generated/vendor folders and migrations.
- Proposal source selection excludes symlinks and executable files.
- The UI previews each complete original file and proposed replacement before approval.
- A separate explicit approval creates one commit on a new zulu-ai/agent-* branch.
- Apply rechecks that the selected base branch still points to the exact commit used for the preview; stale proposals are rejected.
- The default branch is never updated by the agent. It does not merge or deploy changes.
- A separate explicit action can create a DRAFT pull request; it is never merged automatically.
- Plan, proposal, branch-creation and draft-PR endpoints are rate-limited.
- Unit tests for path restrictions and signed proposal integrity have been added; test execution and live owner acceptance remain pending.

Limitations:
- The current proposal generator only replaces existing inspected files; it does not add or delete files.
- The preview is before/after file content, not yet a compact unified diff.
- The agent does not execute repository code or run tests. Review the branch and run checks before opening or merging a PR.
- GitHub OAuth/repository selection and the end-to-end proposal-to-branch flow still require owner acceptance on a phone.

## Next coding-agent work
1. Owner verifies GitHub shows connected and the selected public repository loads in Workspace → Code.
2. Test a small harmless change proposal and inspect every before/after file.
3. Approve only if the preview is correct; verify the new branch exists and the default branch is unchanged.
4. Create a draft PR using the separate action; review and run tests manually.
5. Add isolated test execution and verified CI results before expanding to multi-file creation/deletion or broader repository access.

## Other modules

| Module | Status |
|---|---|
| Image generation | IMPLEMENTED — owner live acceptance pending |
| VS Code extension | SOURCE + CI PACKAGING PRESENT — installation acceptance pending |
| Trust Panel | IMPLEMENTED — measured DB/provider latency and per-account provider-reported token usage ledger; no monetary cost estimator |
| Export and full account deletion | NOT COMPLETE |
| Living Universe visual redesign | DEPLOYED — owner/device acceptance pending |
| Production spending cap | NOT BUILT |

## Next work
1. Complete owner acceptance tests for research and the coding-agent screens on a phone.
2. Configure the GitHub OAuth App and connect the public ZULU AI repository.
3. Verify repository listing and a real read-only coding plan.
4. Build the approved-diff and branch-only code editing workflow.
5. Verify provider API model IDs and test streaming on a phone.
6. Complete the intelligence acceptance tests before beginning the full visual redesign.

Never label a feature WORKING until its relevant live test passes. Never commit secrets, execute unapproved code, or expose private user data.

## 2026-12-22 status reconciliation

This section supersedes older presentation-status rows above where they conflict.

### Living Universe release
- **WORKING — deployed:** the Living Universe visual redesign is live on Render at `https://zulu-ai.onrender.com`; latest verified live commit is `38ef4d7c6a370b3c27ebb8c64033d73dee7231a9`.
- **IMPLEMENTED — owner/device acceptance pending:** persistent Three.js/R3F observatory scene, full 3D ZULU AI wordmark, touch interactions, reduced-motion safeguards, High/Balanced/Lite quality modes, responsive navigation, redesigned chat surface, and portal styling.
- **IMPLEMENTED — owner acceptance pending:** Image Studio generation interface and local IndexedDB history (latest 12 images). The generation endpoint calls Cloudflare FLUX Schnell; actual image generation still needs a successful live owner test and applicable account-owner cost approval.
- Original scribble octopus artwork remains absent; do not substitute generated artwork.

### Provider intelligence
- **WORKING — owner-confirmed:** Cloudflare Workers AI is the only provider confirmed live.
- **NEEDS CONFIGURATION:** OpenAI (`OPENAI_API_KEY`), Anthropic (`ANTHROPIC_API_KEY`), and Gemini (`GOOGLE_AI_API_KEY`) have adapters and connection-test flows, but no successful live verification is recorded. Keys must be added server-side by the adult account owner; never paste them into chat or commit them.
- **IMPLEMENTED — CI verified, not yet in production:** PR #14 aligns Anthropic with the documented Sonnet 5.5 / Opus 5.5 / Haiku 5.5 / Fable 5.2 catalogue and removes invented 5.6 IDs. It also aligns Gemini's catalogue with documented model IDs. The production branch remains unchanged until the draft PR is reviewed and approved.
- Automatic routing remains restricted to the server allow-list (Cloudflare by default). Do not enable paid providers for automatic routing without explicit account-owner approval.

### Remaining validation and limitations
- **PENDING:** owner checks at 360px, 768px and 1440px; touch-device drag/throw/gravity testing; measured FPS and lazy 3D chunk size; live Image Studio generation; and live connection tests for any newly configured providers.
- Trust Panel now reports a live database probe and measured database latency, latest provider-test model/latency/timestamps, and a 30-day per-account ledger of provider-reported input/output/total tokens. Token rows are exported with account data. Monetary costs remain intentionally unestimated because provider pricing, tiers and discounts vary; some streaming APIs omit usage metadata, so token totals may be incomplete. Never display invented cost or usage figures.
- VS Code extension source and CI packaging workflow exist; installation and end-to-end acceptance remain pending.
- Full account deletion and a production hard daily spending cap remain incomplete.



## VS Code local workspace bridge — 2026-12-22
- Added a separate **Apply Approved Proposal to Local VS Code Workspace** command to the companion extension.
- It applies only the exact reviewed proposal after a second modal confirmation.
- Before writing, it checks every local file still matches the proposal's original content, rejects traversal/absolute paths, secret directories, symlinks and non-regular files, and ensures resolved paths remain inside the selected workspace.
- Multi-file writes attempt rollback if a write fails. The extension does not run terminal commands or execute project code; local edits are not auto-committed or pushed.
- VSIX packaging and installation acceptance are still pending CI and owner installation.
