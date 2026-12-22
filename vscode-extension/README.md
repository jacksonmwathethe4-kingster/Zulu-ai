# ZULU AI Companion for Visual Studio Code

The companion connects VS Code to the ZULU AI repository coding agent.

## Connect

1. Sign in to the ZULU AI web app.
2. Open **Connections & intelligence → Set up VS Code**.
3. Create a VS Code token. It is shown once; copy it immediately.
4. In VS Code, open the Command Palette and run **ZULU AI: Connect**.
5. Enter `https://zulu-ai.onrender.com` and paste the token.

The token is stored in VS Code SecretStorage. It expires after 90 days and can be revoked from ZULU AI settings. Creating a replacement token revokes the previous active token.

## Commands

- **ZULU AI: Inspect Connected Repository** — show the selected repository and indexed files.
- **ZULU AI: Plan a Coding Task** — read-only plan grounded in repository files.
- **ZULU AI: Generate and Review Changes** — generate a bounded proposal and open before/after diff tabs.
- **ZULU AI: Apply Approved Proposal to Local VS Code Workspace** — after review, explicitly apply the exact proposed contents to matching local files. It verifies every original file is unchanged, rejects path traversal and symlinks, and rolls back writes if an apply fails.
- **ZULU AI: Apply Approved Proposal to GitHub Branch** — separately approve creation of an isolated GitHub branch.
- **ZULU AI: Create Draft Pull Request** — separately create a draft PR.
- **ZULU AI: Check GitHub Actions** — display the actual workflow result for the created branch.
- **ZULU AI: Disconnect** — clear the token and pending proposal details from VS Code SecretStorage/state.

## Safety boundaries

- The token is scoped to ZULU AI coding-agent endpoints; it is not a general account API token.
- Only the token hash is stored by ZULU AI. The raw token is shown once.
- Repository edits are written to a new `zulu-ai/agent-*` GitHub branch after a separate approval.
- The default branch is not changed. Pull requests are drafts and are never merged automatically.
- Local edits require a separate modal approval, exact original-file matches, regular files inside the selected workspace, and no symlinks. Failed multi-file writes attempt rollback.
- The extension never runs terminal commands or repository code. Local edits are not automatically committed or pushed.
- Review generated changes and GitHub checks before using the branch.

## Install a packaged release

1. Download the `zulu-ai-vscode-extension` artifact from the successful **ZULU AI VS Code Extension** GitHub Actions run.
2. Extract the downloaded ZIP and locate the `.vsix` file.
3. In VS Code, open Extensions → `…` → **Install from VSIX…** and select the file.
4. Reload VS Code, run **ZULU AI: Connect**, and follow the connection steps above.

The extension is a companion to the hosted ZULU AI service; it does not bundle AI provider keys. Use the same ZULU AI account and keep the token private.

## Build

From this directory:

```sh
npm install
npm run check
npm run package
```

The package command creates a `.vsix` file. Install it in VS Code using **Extensions → … → Install from VSIX…**.
