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
type JobsResponse = { jobs?: Array<{\n  id?: number;
  id?: number; name?: string; status?: string; conclusion?: string | null;
  steps?: Array<{ name?: string; status?: string; conclusion?: string | null }>;
}> };


async function readFailureLog(token: string, repoPath: string, jobId: number) {
  const response = await fetch("https://api.github.com" + repoPath + "/actions/jobs/" + jobId + "/logs", {
    headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "ZULU-AI" },
    cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(12000)
  });
  if (!response.ok || !response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";
  try {
    while (result.length < 12000) {
      const { done, value } = await reader.read();
      if (done) break;
      result += decoder.decode(value, { stream: true });
    }
  } finally { await reader.cancel().catch(() => undefined); }
  return result.slice(0, 12000);
}
function redactFailureLog(value: string) {
  return value
    .replace(/(authorization\s*:\s*bearer\s+)[^\s]+/gi, "$1[REDACTED]")
    .replace(/(token|secret|password|api[_-]?key|client[_-]?secret)(\s*[=:]\s*)["']?[^\s"'&,]+/gi, "$1$2[REDACTED]")
    .replace(/\b(gh[pousr]_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,})\b/g, "[REDACTED_TOKEN]")
    .replace(/https?:\/\/[^\s"'<>]+/g, match => { try { const url = new URL(match); return url.origin + url.pathname; } catch { return "[URL]"; } })
    .slice(-10000);
}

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

    let jobs: JobsResponse["jobs"] = [];\n    let jobDataForLogs: JobsResponse["jobs"] = [];
    if (latest.id && latest.status === "completed") {
      const jobData = await githubRequest(token, repoPath + "/actions/runs/" + latest.id + "/jobs?per_page=20") as JobsResponse;\n      jobDataForLogs = jobData.jobs || [];
      jobs = (jobData.jobs || []).map(job => ({\n        id: job.id,
        name: job.name, status: job.status, conclusion: job.conclusion,
        steps: (job.steps || []).map(step => ({
          name: step.name, status: step.status, conclusion: step.conclusion
        }))
      }));
    }
    let failureDiagnostics = "";
    if (latest.status === "completed" && latest.conclusion === "failure") {
      const failedJobs = (jobDataForLogs || []).filter(job => job.id && job.conclusion === "failure").slice(0, 2);
      for (const job of failedJobs) {
        if (failureDiagnostics.length >= 10000) break;
        try {
          const log = await readFailureLog(token, repoPath, job.id!);
          if (log) failureDiagnostics += "\n### " + (job.name || "Failed job") + "\n" + redactFailureLog(log).slice(0, 5000);
        } catch { /* Diagnostics are best-effort; status remains available. */ }
      }
      failureDiagnostics = failureDiagnostics.slice(0, 10000);
    }
    return NextResponse.json({
      branch: parsed.data.branch, headSha, status: latest.status || "unknown",
      conclusion: latest.conclusion || null, run: {
        id: latest.id, name: latest.name, event: latest.event, runNumber: latest.run_number,
        url: latest.html_url, createdAt: latest.created_at, updatedAt: latest.updated_at
      }, jobs, failureDiagnostics
    });
  } catch {
    return NextResponse.json({
      error: "Could not read GitHub Actions status. Check that GitHub Actions is enabled and reconnect GitHub if permissions changed."
    }, { status: 502 });
  }
}
