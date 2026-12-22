import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { encryptGitHubToken } from "@/lib/github-connection";

export const runtime = "nodejs";

function settingsRedirect(request: NextRequest, result: string) {
  return NextResponse.redirect(new URL("/workspace/settings?github=" + result, request.url));
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get("zulu_github_oauth_state")?.value;
  if (!code || !state || !storedState || state !== storedState) return settingsRedirect(request, "invalid_state");

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) return settingsRedirect(request, "setup_required");
  const callbackUrl = process.env.GITHUB_CALLBACK_URL || new URL("/api/v1/integrations/github/callback", request.url).toString();

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: callbackUrl }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || typeof tokenData.access_token !== "string") return settingsRedirect(request, "token_failed");

    const profileResponse = await fetch("https://api.github.com/user", {
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + tokenData.access_token, "X-GitHub-Api-Version": "2022-11-28" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    });
    if (!profileResponse.ok) return settingsRedirect(request, "profile_failed");
    const profile = await profileResponse.json();
    if (typeof profile.id !== "number" || typeof profile.login !== "string") return settingsRedirect(request, "profile_failed");

    await db.gitHubConnection.upsert({
      where: { ownerId: user.id },
      create: {
        ownerId: user.id,
        githubUserId: String(profile.id),
        login: profile.login,
        accessTokenEncrypted: encryptGitHubToken(tokenData.access_token),
        scopes: typeof tokenData.scope === "string" ? tokenData.scope : "public_repo read:user"
      },
      update: {
        githubUserId: String(profile.id),
        login: profile.login,
        accessTokenEncrypted: encryptGitHubToken(tokenData.access_token),
        scopes: typeof tokenData.scope === "string" ? tokenData.scope : "public_repo read:user"
      }
    });
    const response = settingsRedirect(request, "connected");
    response.cookies.delete("zulu_github_oauth_state");
    return response;
  } catch {
    return settingsRedirect(request, "connection_failed");
  }
}
