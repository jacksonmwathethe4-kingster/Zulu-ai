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


## 2026-12-22 final release reconciliation — PRs #39 and #40

This section supersedes older status statements above where they conflict.

### Latest live release
- PR #39 merged as commit `63e8c438d476563f5170b8a5b7c057f1fcb66cd6`; Render deployment `dep-dclcuvg473hc73a4c1dg` reached live.
- PR #40 merged as commit `78f0f3f296e6d701d51c4c6e30919d796b0e178a`; Render deployment `dep-dclda2lbedkc73bb8710` reached live.
- Main CI run `51154339812` passed on the PR #40 merge commit.
- The coding agent now uses import-aware repository context and can read bounded, redacted GitHub Actions failure diagnostics to prepare a targeted correction proposal. It still requires explicit user approval and does not auto-merge or execute repository code.

### Android installation
- **APK BUILD PASSED:** GitHub Actions run `51154339842` built the Android Capacitor wrapper from the live main commit and uploaded artifact `17588290834`.
- Artifact: `https://github.com/jacksonmwathethe4-kingster/Zulu-ai/actions/runs/51154339842/artifacts/17588290834`.
- The APK is debug-signed for direct Android testing, not a production Play Store release. It loads `https://zulu-ai.onrender.com` in a native Capacitor shell and requires an internet connection. It is not an offline bundle.
- The Android adaptive launcher icon uses a text-only ZULU AI wordmark because the exact original scribble-octopus artwork is not in the repository or the searched Library assets.
- The app must still be installed and tested on the owner's Android phone. No device installation or hands-on mobile acceptance test has been performed by the build pipeline.

### Account and model controls
- **IMPLEMENTED — owner acceptance pending:** `POST /api/v1/account/delete` requires the current password and exact confirmation phrase, is rate-limited, destroys the active session and deletes the user row with related user-owned records through Prisma cascades.
- The account deletion flow removes the app's stored GitHub connection record and token ciphertext. It does not independently revoke the user's OAuth grant at GitHub; the owner may need to revoke the ZULU AI app grant in GitHub account settings.
- Privacy settings now expose account export, memory settings and permanent account deletion.
- PWA manifest and text-only app icon are present.
- Gemini catalogue was corrected to use the documented `gemini-3.6-flash` ID rather than the retired `gemini-3.5-flash` ID. The other provider model IDs remain subject to live account-level connection tests.

### Remaining requirements from SPEC.md
- **NOT BUILT:** Google sign-in. Current account flow remains invite-only email/password.
- **PARTIAL:** chat accepts up to three small text/source files. PDF and image attachments are not implemented.
- **NOT BUILT:** an owner-configurable hard daily monetary spending cap. Existing per-user request rate limits are not a spending cap.
- **IMPLEMENTED — live acceptance pending:** image generation endpoint and Image Studio; a successful owner-approved real generation test is still required.
- **IMPLEMENTED — installation acceptance pending:** VS Code extension source and packaging workflow; the VSIX has not yet been installed and exercised by the owner.
- **PARTIAL:** coding agent can inspect, plan, propose, branch, check GitHub Actions and use failed-check diagnostics. It does not run arbitrary repository code or tests in an isolated sandbox.
- **PENDING:** phone acceptance for chat streaming, projects, research source/citation quality, memory controls, account export/deletion, image generation and the coding-agent workflow.
- **PENDING:** 360px/768px/1440px layout review, touch/drag behavior, measured 3D performance, accessibility review and app installation test.
- **NEEDS OWNER ASSET:** exact original scribble-octopus logo; do not redraw it. Text-only wordmark remains the approved fallback.
- **NOT BUILT:** production keystore / release-signed APK. The current downloadable APK is debug-signed and suitable for testing only.

Do not describe the product as fully complete until these remaining requirements are either implemented or explicitly removed from the accepted product scope, and the critical phone acceptance tests pass.


## 2026-12-22 continued implementation — PRs #42–#46

### Merged and deployed / deployment state
- PR #42 refreshed the Gemini catalogue, removed deprecated Gemini 4 Argon and defaults to Gemini 3.8 Flash. CI passed; main branch merged.
- PR #43 prepared VS Code extension version 0.1.1 and added install instructions. VSIX package artifact was produced; owner installation/sign-in test remains pending.
- PR #44 added bounded line-by-line diff review to coding-agent proposals. CI passed and change merged.
- PR #45 added persistent private PDF/image attachments and multimodal provider mappings for OpenAI, Anthropic and Gemini. CI passed; Render deployment `dep-dcldrf17lnhs73cpnjt0` reached live. Live provider upload acceptance still pending.
- PR #46 added atomic daily AI spend reservations and Usage & Daily Limit page. Main CI run `51166552319` passed; Render deployment `dep-dcle55oae00c73dcvsj0` is building/updating and must be rechecked before claiming live.

### Spending guard
- Default global cap is USD $0.25 per UTC day, configured by `ZULU_DAILY_SPEND_CAP_USD`.
- Reservations are made before chat, research, code planning/proposals, model comparison, provider verification and image-generation requests. Concurrent reservations are serialized in Postgres.
- Estimates use configured model rates and maximum output allowance; unknown model rates fail closed. Image generation reserves USD $0.05 per request. Failed requests retain reservations when provider receipt/billing is uncertain.
- The meter is an estimated protective guard, not a provider invoice or guarantee against provider pricing/tokenization changes. Adult account owner controls provider accounts and budget configuration.

### Remaining requirements and owner acceptance
- **NOT RUN:** 25-task live model quality evaluation. Fixtures and CI validator are being added; live runs require adult account-owner approval because they may incur provider usage.
- **PENDING:** test PDF/image uploads on a live configured multimodal provider; test actual image generation; verify all provider connection tests.
- **PENDING:** install the VSIX in VS Code and verify sign-in, selection explanation, reviewed local apply, GitHub branch and PR flow.
- **PENDING:** install the debug-signed Android APK on the owner's phone; test streaming, history, projects, research, image generation and usage settings.
- **PENDING:** responsive checks at 360px/768px/1440px, touch/drag, measured 3D performance and accessibility/reduced-motion acceptance.
- **NEEDS OWNER ASSET:** exact original scribble octopus artwork. Keep the text-only wordmark until supplied.
- **NOT BUILT:** production keystore / release-signed Play Store APK. Current APK is debug-signed and online-only.
- **PENDING:** verify account export and permanent account deletion end-to-end; GitHub OAuth grant revocation remains a separate GitHub account action.

Do not label the product fully complete until the live owner/device acceptance gates pass and remaining requirements are either implemented or explicitly removed from scope.


## 2026-12-23 verified production and acceptance status

- Latest main commit `897869f145633e5e120dadc6077b22a0e704d7fa` is deployed to Render; deploy `dep-dclm2obncjis7389lseg` reached **live**.
- Production schema diagnostic confirms `complete: true`, 11 migrations and no missing required tables.
- Main-branch CI run `51260084718` passed: Prisma generation, TypeScript typecheck, ESLint, unit tests, scorecard fixture validation and production build.
- PR #49 preserves the user's typed draft and selected attachments after failed sends.
- PR #50 adds safe production schema diagnostics.
- PR #51 adds privacy-safe chat failure classification (stage, provider/model IDs, error class and structured code); it does not log message text, attachments, tokens, credentials or raw provider response bodies.
- **Chat send root cause remains unconfirmed.** No authenticated chat POST failure is present in the production logs available for this check. The database schema is not the cause based on the live schema diagnostic. One real signed-in send is still required to produce a failure-stage record.
- A follow-up diagnostics correction is in review: reset the failure stage to `budget_reservation` before each automatic fallback candidate reserves budget, so a later candidate's reservation error cannot be mislabeled as a provider-stream error.
- The 25 scorecard fixtures passed structural validation only; no live model-quality run was performed.
- Still awaiting owner/device acceptance: phone install and streaming, image generation, VS Code extension installation, coding-agent end-to-end approval/branch/PR flow, responsive/touch/3D performance and accessibility checks.
- Live tests that may consume paid provider usage, production signing-key setup and account-owner-only configuration remain outside unattended verification. No secrets or signing keys should be shared in chat.



## Confirmed chat failure root cause — 2026-12-23

- User reproduced the chat failure in production. The exact Prisma error says it cannot deserialize PostgreSQL column type `void`.
- Root cause identified in `src/lib/ai-budget.ts`: both `reserveAiBudget` and `reserveFlatAiBudget` called `tx.$queryRaw` with `SELECT pg_advisory_xact_lock(84273910)`. PostgreSQL advisory transaction lock functions return `void`, which Prisma cannot deserialize as a raw result.
- Fix prepared in PR #53 branch: execute the advisory lock inside a materialized CTE and return only `TRUE AS locked`, a Prisma-supported boolean. The transaction-scoped lock and spending cap remain enabled; no lock or budget protection is bypassed.
- The same fix covers chat and flat-reservation workflows such as image generation.
- Prisma advisory-lock correction passed the full CI workflow on commit `25db71a01d6a946c17c423bb352cad78e4575b54` (Prisma generation, typecheck, lint, unit tests, scorecard fixture validation and production build). The final branch head also includes a documentation-only correction; production deployment and a successful signed-in chat retry are still required before declaring chat fixed. User must retry a short message after deployment to confirm end-to-end streaming.


## 2026-12-23 current verification and remaining gates

### Verified from connected deployment and CI records
- Production service `zulu-ai` is on Render's **free** plan and auto-deploys from `main`.
- Commit `31a45d78b3bf529b0b8151fa90bf4d834a940267` is deployed; Render deployment `dep-dcltnqe7bikc73bim4fg` reached **live**.
- Render application logs repeatedly report database schema `complete: true`, 11 migrations and no missing required tables after that deployment.
- GitHub Actions CI run `51357433134` completed successfully. The single verify job passed dependency installation, Prisma generation, TypeScript typecheck, ESLint, unit tests, scorecard fixture validation and production build.
- The current chat reliability patch is deployed: SSE final-buffer flushing, reduced smooth-scroll work while streaming, preserving project context on new-chat flows, expanded attachment picker types, and 50,000-character input ceiling. The picker accepting PDF/image files does **not** mean the free-only Cloudflare chat can understand them; the API explicitly rejects binary attachments unless a configured multimodal provider is available.

### Free-only and cost safeguards
- Provider configuration in `src/lib/ai-providers.ts` exposes Cloudflare Workers AI only; OpenAI, Anthropic and Google are deliberately reported unconfigured even if credentials exist. Auto-routing defaults to Cloudflare.
- Auto routing selects GLM-4.7-Flash for everyday use and Gemma 4 26B for coding/research/reasoning. The user previously confirmed a real Cloudflare chat response; the Gemma-specific route has not been independently live-tested in this verification.
- The app's current AI budget code caps its **own estimated reservations** at USD $0.055 per UTC day across app users. This is an application-side estimate, not a Cloudflare account-level billing lock or guarantee against other account activity, pricing changes or estimation error. Do not claim that it guarantees zero charges.
- Image Studio's FLUX endpoint could consume Cloudflare account usage. It is now **server-side disabled by default** and requires `ZULU_IMAGE_GENERATION_ENABLED=true` to be deliberately set by the account owner after checking the Cloudflare plan and billing. The UI reflects the server flag; the API rejects requests while disabled. No image-generation request was made during this verification.

### Remaining acceptance / external gates
- A signed-in owner/device chat send is still required to verify live streaming end-to-end; no authenticated live chat POST was generated by this audit.
- Research uses public indexes and search sources; source coverage is not exhaustive and claim-to-source entailment is not fully machine-verified. Live quality evaluation was not run.
- GitHub coding agent requires the account owner's GitHub OAuth app configuration and a connected public repository; end-to-end plan/proposal/approval/branch/check/draft-PR has not been accepted on-device. It does not execute arbitrary repository code.
- VS Code extension source/package workflow exists, but installation and sign-in/local-apply acceptance remain pending.
- Android workflow builds an online-only debug APK, not a production-signed release. The latest chat-only commit did not trigger a new APK build. Phone installation and device testing remain pending.
- Responsive screenshots, measured 3D FPS/chunk size, touch physics, accessibility and reduced-motion acceptance require real browser/device testing and are not claimed complete.
- Account export/deletion routes exist; full owner acceptance is pending. Account deletion does not revoke the separate GitHub OAuth grant.
- No provider usage test, image generation test, paid-provider test, billing change, or production signing-key operation was performed as part of this audit.

Never mark a feature fully complete solely because its code exists or CI passes.

## 2026-12-23 free-mode UX and mobile artifact update
- Chat file picker now accepts only supported text/code formats in the free-only configuration. PDF and image selection is rejected with an explicit explanation instead of allowing an upload that the selected provider cannot understand.
- Removed an unused landing-page map index that produced a Next.js ESLint warning.
- Android APK workflow now rebuilds when app source changes, so a fresh installable shell artifact can be produced for the latest web app release.


## 2026-12-23 deployment migration reliability
- Render's pooled Neon `DATABASE_URL` caused Prisma migrate deploy to intermittently time out acquiring its session advisory lock (P1002), even when no schema changes were pending.
- The build now checks the applied migration ledger using the normal runtime connection and skips the migration runner when all repository migrations are already applied.
- If migrations are pending, the build requires `DIRECT_URL` and runs Prisma migrate deploy against that non-pooled Neon connection. It fails with an actionable message rather than bypassing or weakening migration locking.
- `DATABASE_URL` remains the pooled runtime connection. `DIRECT_URL` is optional until a schema migration is pending.


### Migration script CI correction
- The first CI run caught the migration helper using CommonJS imports, which violated the repository's ESLint rule. Converted it to native ESM; no database or budget safeguards were weakened.


## 2026-12-23 settings simplification
- Removed the decorative provider-orbit visualization from settings.
- Removed paid-provider setup prompts from the normal settings screen. The page now explains the free-only GLM/Gemma routing and that image generation remains paused pending account-owner billing verification.
- Provider comparison is hidden unless more than one approved provider is configured.
