import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUserFromRequest } from "@/lib/session";
import { decryptGitHubToken, githubRequest } from "@/lib/github-connection";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";
import { allowedAgentPath, readProposalToken } from "@/lib/agent-proposal";

export const runtime = "nodejs";
const schema = z.object({ proposalToken: z.string().min(30).max(200000), approved: z.literal(true) });

type RefResponse = { object?: { sha?: string } };
type BlobResponse = { sha?: string };
type TreeResponse = { sha?: string };
type CommitResponse = { sha?: string; tree?: { sha?: string } };

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rate = await consumeDistributedRateLimit("agent-apply:" + user.id, 2, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Branch creation limit reached. Try again in a minute." }, { status: 429, headers: { "Retry-After": String(Math.ceil(rate.retryAfterMs / 1000)) } });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Explicit approval of a valid proposal is required." }, { status: 400 });
  const proposal = readProposalToken(parsed.data.proposalToken);
  if (!proposal || proposal.ownerId !== user.id) return NextResponse.json({ error: "This proposal is invalid, expired, or belongs to another account. Generate a new proposal." }, { status: 410 });

  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (!connection || connection.selectedRepoFullName !== proposal.repository || connection.selectedRepoDefaultBranch !== proposal.baseBranch) {
    return NextResponse.json({ error: "The selected repository changed. Generate a new proposal before applying." }, { status: 409 });
  }
  if (proposal.changes.some(change => !allowedAgentPath(change.path) || change.content.length > 16000) ||
      proposal.changes.reduce((sum, change) => sum + change.content.length, 0) > 45000) {
    return NextResponse.json({ error: "The proposal failed server-side safety validation." }, { status: 422 });
  }

  try {
    const token = decryptGitHubToken(connection.accessTokenEncrypted);
    const repoPath = "/repos/" + proposal.repository;
    const branchPath = proposal.baseBranch.split("/").map(encodeURIComponent).join("/");
    const currentRef = await githubRequest(token, repoPath + "/git/ref/heads/" + branchPath) as RefResponse;
    if (currentRef.object?.sha !== proposal.baseSha) {
      return NextResponse.json({ error: "The base branch changed since this preview. Nothing was written. Generate a fresh proposal." }, { status: 409 });
    }

    const baseCommit = await githubRequest(token, repoPath + "/git/commits/" + proposal.baseSha) as CommitResponse;
    const baseTreeSha = baseCommit.tree?.sha;
    if (!baseTreeSha) throw new Error("GitHub did not return the base tree.");

    const entries: Array<{ path: string; mode: "100644"; type: "blob"; sha: string }> = [];
    for (const change of proposal.changes) {
      const blob = await githubRequest(token, repoPath + "/git/blobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: change.content, encoding: "utf-8" })
      }) as BlobResponse;
      if (!blob.sha) throw new Error("GitHub did not return a file object.");
      entries.push({ path: change.path, mode: "100644", type: "blob", sha: blob.sha });
    }

    const tree = await githubRequest(token, repoPath + "/git/trees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base_tree: baseTreeSha, tree: entries })
    }) as TreeResponse;
    if (!tree.sha) throw new Error("GitHub did not create the proposed file tree.");

    const commit = await githubRequest(token, repoPath + "/git/commits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "ZULU AI: approved coding-agent changes",
        tree: tree.sha,
        parents: [proposal.baseSha]
      })
    }) as CommitResponse;
    if (!commit.sha) throw new Error("GitHub did not create the proposed commit.");

    await githubRequest(token, repoPath + "/git/refs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: "refs/heads/" + proposal.branch, sha: commit.sha })
    });

    return NextResponse.json({
      applied: true,
      repository: proposal.repository,
      baseBranch: proposal.baseBranch,
      branch: proposal.branch,
      commitSha: commit.sha,
      branchUrl: "https://github.com/" + proposal.repository + "/tree/" + proposal.branch,
      commitUrl: "https://github.com/" + proposal.repository + "/commit/" + commit.sha,
      changedFiles: proposal.changes.map(change => change.path),
      nextStep: "Review the branch and open a pull request. The default branch was not changed."
    });
  } catch {
    return NextResponse.json({ error: "GitHub could not create the approved branch. Check repository permissions and try again with a fresh proposal." }, { status: 502 });
  }
}
