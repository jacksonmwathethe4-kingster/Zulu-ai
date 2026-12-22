import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUserFromRequest } from "@/lib/session";
import { decryptGitHubToken, githubRequest } from "@/lib/github-connection";

export const runtime = "nodejs";

type GitHubTreeEntry = { path: string; type: string; size?: number; sha: string };
type GitHubTree = { tree?: GitHubTreeEntry[]; truncated?: boolean };

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (!connection?.selectedRepoFullName || !connection.selectedRepoDefaultBranch) {
    return NextResponse.json({ connected: Boolean(connection), error: "Connect GitHub and select a repository first." }, { status: 409 });
  }

  try {
    const token = decryptGitHubToken(connection.accessTokenEncrypted);
    const [repoData, treeData] = await Promise.all([
      githubRequest(token, "/repos/" + connection.selectedRepoFullName),
      githubRequest(token, "/repos/" + connection.selectedRepoFullName + "/git/trees/" + encodeURIComponent(connection.selectedRepoDefaultBranch) + "?recursive=1")
    ]);
    const tree = treeData as GitHubTree;
    const files = (tree.tree || []).filter(entry => entry.type === "blob")
      .filter(entry => !/(^|\/)(\.git|node_modules|\.next|dist|build|coverage|vendor)(\/|$)/.test(entry.path))
      .filter(entry => !/(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$/.test(entry.path))
      .slice(0, 250)
      .map(entry => ({ path: entry.path, size: entry.size || 0, sha: entry.sha }));
    return NextResponse.json({
      repository: connection.selectedRepoFullName,
      url: repoData.html_url,
      description: repoData.description,
      defaultBranch: connection.selectedRepoDefaultBranch,
      files,
      truncated: Boolean(tree.truncated),
      totalListed: files.length
    });
  } catch {
    return NextResponse.json({ error: "Could not inspect the selected GitHub repository. Reconnect GitHub and try again." }, { status: 502 });
  }
}
