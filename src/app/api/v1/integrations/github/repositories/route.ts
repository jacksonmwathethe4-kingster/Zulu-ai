import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { decryptGitHubToken, githubRequest } from "@/lib/github-connection";

export const runtime = "nodejs";
const selectSchema = z.object({ fullName: z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/).max(200) });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (!connection) return NextResponse.json({ connected: false, repositories: [] });

  try {
    const data = await githubRequest(decryptGitHubToken(connection.accessTokenEncrypted), "/user/repos?visibility=public&affiliation=owner%2Ccollaborator&sort=updated&per_page=100");
    const repositories = Array.isArray(data) ? data.map((repo: { id: number; full_name: string; description: string | null; default_branch: string; html_url: string; permissions?: { push?: boolean }; private: boolean }) => ({
      id: repo.id, fullName: repo.full_name, description: repo.description,
      defaultBranch: repo.default_branch, url: repo.html_url,
      canPush: Boolean(repo.permissions?.push), private: Boolean(repo.private)
    })).filter(repo => !repo.private) : [];
    return NextResponse.json({
      connected: true, login: connection.login,
      selectedRepository: connection.selectedRepoFullName,
      repositories
    });
  } catch {
    return NextResponse.json({ error: "Could not load GitHub repositories. Reconnect GitHub and try again." }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = selectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid GitHub repository." }, { status: 400 });
  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (!connection) return NextResponse.json({ error: "Connect GitHub first." }, { status: 409 });

  try {
    const repo = await githubRequest(decryptGitHubToken(connection.accessTokenEncrypted), "/repos/" + parsed.data.fullName);
    if (repo.private || !repo.permissions?.push || typeof repo.default_branch !== "string") {
      return NextResponse.json({ error: "Choose a public repository where your GitHub account has write access." }, { status: 403 });
    }
    await db.gitHubConnection.update({
      where: { ownerId: user.id },
      data: { selectedRepoFullName: repo.full_name, selectedRepoDefaultBranch: repo.default_branch }
    });
    return NextResponse.json({ selectedRepository: repo.full_name, defaultBranch: repo.default_branch });
  } catch {
    return NextResponse.json({ error: "GitHub could not verify write access to that repository." }, { status: 502 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (connection && process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    try {
      const basic = Buffer.from(process.env.GITHUB_CLIENT_ID + ":" + process.env.GITHUB_CLIENT_SECRET).toString("base64");
      await fetch("https://api.github.com/applications/" + process.env.GITHUB_CLIENT_ID + "/grant", {
        method: "DELETE",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Basic " + basic,
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ access_token: decryptGitHubToken(connection.accessTokenEncrypted) }),
        signal: AbortSignal.timeout(10000)
      });
    } catch { /* Local credentials are still deleted if remote revocation is unavailable. */ }
  }
  await db.gitHubConnection.deleteMany({ where: { ownerId: user.id } });
  return NextResponse.json({ disconnected: true });
}
