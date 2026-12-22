import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUserFromRequest } from "@/lib/session";
import { decryptGitHubToken, githubRequest } from "@/lib/github-connection";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";

export const runtime = "nodejs";
const querySchema = z.object({
  branch: z.string().regex(/^zulu-ai\/agent-[a-f0-9-]{6,40}$/)
});
type RefResponse = { object?: { sha?: string } };
type WorkflowRun = {
  id: number; name?: string; event?: string; status?: string; conclusion?: string | null;
  html_url?: string; head_sha?: string; head_branch?: string; run_number?: number;
  created_at?: string; updated_at?: string;
};
type RunsResponse = { workflow_runs?: WorkflowRun[] };
type JobsResponse = { jobs?: Array<{
  name?: string; status?: string; conclusion?: string | null;
  steps?: Array<{ name?: string; status?: string; conclusion?: string | null }>;
}> };

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rate = await consumeDistributedRateLimit("agent-checks:" + user.id, 20, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Check limit reached. Try again shortly." }, { status: 429 });
  const parsed = querySchema.safeParse({ branch: request.nextUrl.searchParams.get("branch") });
  if (!parsed.success) return NextResponse.json({ error: "Choose a valid ZULU AI agent branch." }, { status: 400 });

  const connection = await db.gitHubConnection.findUnique({ where: { ownerId: user.id } });
  if (!connection?.selectedRepoFullName) {
    return NextResponse.json({ error: "Connect GitHub and select a repository first." }, { status: 409 });
  }

  try {
    const token = decryptGitHubToken(connection.accessTokenEncrypted);
    const repoPath = "/repos/" + connection.selectedRepoFullName;
    const refPath = "/git/ref/heads/" + parsed.data.branch.split("/").map(encodeURIComponent).join("/");
    const ref = await githubRequest(token, repoPath + refPath) as RefResponse;
    const headSha = ref.object?.sha;
    if (!headSha) return NextResponse.json({ error: "GitHub did not return this branch's latest commit." }, { status: 502 });

    const runsData = await githubRequest(
      token,
      repoPath + "/actions/runs?branch=" + encodeURIComponent(parsed.data.branch) + "&per_page=10"
    ) as RunsResponse;
    const runs = (runsData.workflow_runs || [])
      .filter(run => run.head_sha === headSha || run.head_branch === parsed.data.branch)
      .sort((a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || ""));
    const latest = runs[0];
    if (!latest) {
      return NextResponse.json({
        branch: parsed.data.branch, headSha, status: "not_started", conclusion: null,
        message: "No automated workflow has run for this branch yet. Create a draft pull request to trigger the repository's pull-request checks.",
        runs: []
      });
    }

    let jobs: JobsResponse["jobs"] = [];
    if (latest.id && latest.status === "completed") {
      const jobData = await githubRequest(token, repoPath + "/actions/runs/" + latest.id + "/jobs?per_page=20") as JobsResponse;
      jobs = (jobData.jobs || []).map(job => ({
        name: job.name, status: job.status, conclusion: job.conclusion,
        steps: (job.steps || []).map(step => ({
          name: step.name, status: step.status, conclusion: step.conclusion
        }))
      }));
    }
    return NextResponse.json({
      branch: parsed.data.branch, headSha, status: latest.status || "unknown",
      conclusion: latest.conclusion || null, run: {
        id: latest.id, name: latest.name, event: latest.event, runNumber: latest.run_number,
        url: latest.html_url, createdAt: latest.created_at, updatedAt: latest.updated_at
      }, jobs
    });
  } catch {
    return NextResponse.json({
      error: "Could not read GitHub Actions status. Check that GitHub Actions is enabled and reconnect GitHub if permissions changed."
    }, { status: 502 });
  }
}
