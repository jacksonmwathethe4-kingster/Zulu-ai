# Connect GitHub to ZULU AI

The first coding-agent integration supports public repositories only. It requests the GitHub OAuth scopes `read:user` and `public_repo`; it does not request access to private repositories.

## 1. Create a GitHub OAuth App

In GitHub, open Settings → Developer settings → OAuth Apps → New OAuth App.

- Application name: ZULU AI
- Homepage URL: `https://zulu-ai.onrender.com`
- Authorization callback URL: `https://zulu-ai.onrender.com/api/v1/integrations/github/callback`
- Enable Device Flow: off

Copy the Client ID and generate a Client Secret. Do not paste either value into chat or commit them to GitHub.

## 2. Add secrets to Render

Open the [ZULU AI Render environment](https://dashboard.render.com/web/srv-dcl2mek0916s73cii1v0/env) and add:

- `GITHUB_CLIENT_ID`: OAuth App Client ID
- `GITHUB_CLIENT_SECRET`: OAuth App Client Secret
- `GITHUB_CALLBACK_URL`: `https://zulu-ai.onrender.com/api/v1/integrations/github/callback`

Save the changes and wait for Render to redeploy.

## 3. Connect and choose a repository

Open ZULU AI → Workspace → Connections & intelligence → GitHub connection. Choose Connect GitHub, authorize the app, then select a public repository where your GitHub account has write access.

The OAuth access token is encrypted at rest using a key derived from the server-only `SESSION_SECRET`. It is never sent to the browser. Disconnecting removes the stored token.

## Safety boundary in this release

Repository connection and selection are the first step only. ZULU AI does not execute code, push commits, or modify repository files in this release. The coding agent must add task planning, diff preview, explicit per-change approval, and branch-only writes before it can make changes.
