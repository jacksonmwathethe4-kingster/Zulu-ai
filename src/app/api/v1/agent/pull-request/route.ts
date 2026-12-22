import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUserFromRequest } from "@/lib/session";
import { decryptGitHubToken, githubRequest } from "@/lib/github-connection";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";

export const runtime = "nodejs";
const schema = z.object({ branch: z.string().regex(/^zulu-ai\/agent-[a-f0-9-]{6,40}$/) });
type CompareResponse = { ahead_by?: number; files?: Array<{ filename?: string }> };
type PullResponse = { html_url?: string; number?: number; draft?: boolean };

export async function POST(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rate = await consumeDistributedRateLimit("agent-pr:" + user.id, 2, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Draft pull request limit reached. Try again in a minute." }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid ZULU AI branch." }, { status: 400 });
  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (!connection?.selectedRepoFullName || !connection.selectedRepoDefaultBranch) return NextResponse.json({ error: "Connect GitHub and select a repository first." }, { status: 409 });

  try {
    const token = decryptGitHubToken(connection.accessTokenEncrypted);
    const repoPath = "/repos/" + connection.selectedRepoFullName;
    const comparison = await githubRequest(
      token,
      repoPath + "/compare/" + encodeURIComponent(connection.selectedRepoDefaultBranch) + "..." + encodeURIComponent(parsed.data.branch)
    ) as CompareResponse;
    if (!comparison.ahead_by || comparison.ahead_by < 1) return NextResponse.json({ error: "This branch has no commits ahead of the selected base branch." }, { status: 409 });
    const pull = await githubRequest(token, repoPath + "/pulls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "ZULU AI: review coding-agent changes",
        head: parsed.data.branch,
        base: connection.selectedRepoDefaultBranch,
        draft: true,
        maintainer_can_modify: false,
        body: "## ZULU AI coding-agent proposal\n\nThis draft pull request was created only after explicit approval in ZULU AI.\n\n- Please review every changed file.\n- Run the repository's tests and checks.\n- No tests are claimed to have run by the agent.\n- This PR is a draft and is not merged automatically."
      })
    }) as PullResponse;
    if (!pull.html_url || !pull.number) return NextResponse.json({ error: "GitHub did not return the draft pull request." }, { status: 502 });
    return NextResponse.json({ created: true, url: pull.html_url, number: pull.number, draft: Boolean(pull.draft) });
  } catch {
    return NextResponse.json({ error: "Could not create a draft pull request. The branch may already have a PR, or GitHub permissions may have changed." }, { status: 502 });
  }
}
