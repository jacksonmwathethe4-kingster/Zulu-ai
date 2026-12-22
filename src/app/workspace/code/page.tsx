"use client";

import Link from "next/link";
import { buildLineDiff } from "@/lib/unified-diff";
import { useEffect, useState } from "react";

type Repository = {
  repository: string; url: string; description: string | null;
  defaultBranch: string; files: { path: string; size: number; sha: string }[];
  truncated: boolean; totalListed: number;
};
type Change = { path: string; summary: string; original: string; proposed: string };
type Proposal = {
  proposalToken: string; repository: string; baseBranch: string; baseSha: string;
  branch: string; provider: string; model: string; expiresInSeconds: number; changes: Change[];
};
type Applied = { branchUrl: string; commitUrl: string; branch: string; commitSha: string; changedFiles: string[] };
type PullRequest = { url: string; number: number; draft: boolean };
type CheckResult = { branch: string; headSha: string; status: string; conclusion: string | null; message?: string; failureDiagnostics?: string; run?: { id: number; name?: string; event?: string; runNumber?: number; url?: string }; jobs?: Array<{ name?: string; status?: string; conclusion?: string | null; steps?: Array<{ name?: string; status?: string; conclusion?: string | null }> }> };

export default function CodeWorkspace() {
  const [repository, setRepository] = useState<Repository | null>(null);
  const [task, setTask] = useState("");
  const [plan, setPlan] = useState("");
  const [filesReviewed, setFilesReviewed] = useState<string[]>([]);
  const [provider, setProvider] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [applied, setApplied] = useState<Applied | null>(null);
  const [pullRequest, setPullRequest] = useState<PullRequest | null>(null);
  const [checks, setChecks] = useState<CheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [creatingPr, setCreatingPr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/v1/agent/repository", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Connect GitHub and select a repository first.");
        setRepository(data);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load repository."));
  }, []);

  async function generatePlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || task.trim().length < 5) return;
    setBusy(true); setError(""); setPlan(""); setProposal(null); setApplied(null);
    try {
      const response = await fetch("/api/v1/agent/plan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: task.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate a coding plan.");
      setPlan(data.plan); setFilesReviewed(data.filesReviewed || []);
      setProvider(data.provider + " · " + data.model);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not generate a coding plan.");
    } finally { setBusy(false); }
  }

  async function generateProposal(useFailureContext = false) {
    if (busy || task.trim().length < 5) return;
    setBusy(true); setError(""); setProposal(null); setApplied(null); setPlan("");
    try {
      const response = await fetch("/api/v1/agent/propose", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: task.trim(), ...(useFailureContext && checks?.failureDiagnostics ? { failureContext: checks.failureDiagnostics } : {}) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create a change proposal.");
      setProposal(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create a change proposal.");
    } finally { setBusy(false); }
  }

  async function approveAndCreateBranch() {
    if (!proposal || applying) return;
    const confirmed = window.confirm(
      "Approve these exact file replacements and create the isolated branch " + proposal.branch +
      "? The default branch will not be changed. Review the files before confirming."
    );
    if (!confirmed) return;
    setApplying(true); setError("");
    try {
      const response = await fetch("/api/v1/agent/apply", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalToken: proposal.proposalToken, approved: true })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create the approved branch.");
      setApplied(data);
      setProposal(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the approved branch.");
    } finally { setApplying(false); }
  }

  async function checkAutomatedTests() {
    if (!applied || checking) return;
    setChecking(true); setError("");
    try {
      const response = await fetch("/api/v1/agent/checks?branch=" + encodeURIComponent(applied.branch), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not read GitHub Actions status.");
      setChecks(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read GitHub Actions status.");
    } finally { setChecking(false); }
  }
  async function createDraftPullRequest() {
    if (!applied || creatingPr) return;
    if (!window.confirm("Create a DRAFT pull request for " + applied.branch + "? It will not be merged automatically.")) return;
    setCreatingPr(true); setError("");
    try {
      const response = await fetch("/api/v1/agent/pull-request", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branch: applied.branch })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create a draft pull request.");
      setPullRequest(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create a draft pull request.");
    } finally { setCreatingPr(false); }
  }

  return <main className="zulu-page zulu-world-code min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-5xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <div className="mt-8">
        <p className="text-xs tracking-[0.2em] text-violet-300">PORTAL 04 / ENGINEERING</p>
        <h1 className="mt-2 text-3xl font-semibold">Coding agent</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Inspect a real repository, plan work, and review complete file changes before approving an isolated GitHub branch.</p>
      </div>

      {repository ? <section className="mt-7 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.035] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs text-emerald-300">SELECTED REPOSITORY</p><a href={repository.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-lg font-medium text-zinc-100 underline decoration-white/20">{repository.repository} ↗</a></div>
          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400">{repository.defaultBranch}</span>
        </div>
        {repository.description && <p className="mt-2 text-sm text-zinc-400">{repository.description}</p>}
        <p className="mt-3 text-xs text-zinc-500">{repository.totalListed} files indexed for browsing{repository.truncated ? " · GitHub tree was truncated" : ""}</p>
        <details className="mt-4">
          <summary className="cursor-pointer text-xs text-violet-200">View repository file list</summary>
          <div className="mt-3 max-h-56 overflow-auto rounded-xl border border-white/10 bg-black/20 p-3">
            {repository.files.map(file => <p key={file.path} className="py-1 font-mono text-[11px] text-zinc-400">{file.path}</p>)}
          </div>
        </details>
      </section> : <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <p className="text-sm text-zinc-300">GitHub repository not ready.</p>
        <p className="mt-2 text-xs leading-5 text-zinc-500">Connect GitHub and select a public repository in Connections & intelligence before using the coding agent.</p>
        <Link href="/workspace/settings" className="mt-4 inline-flex rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-medium text-white">Open GitHub connection →</Link>
      </section>}

      <section className="mt-6 rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-5">
        <label className="block text-sm font-medium" htmlFor="coding-task">What should ZULU AI work on?</label>
        <textarea id="coding-task" value={task} onChange={event => { setTask(event.target.value); setProposal(null); setApplied(null); }} maxLength={1500} rows={5} placeholder="Example: Add a responsive settings page with clear loading, empty and error states. Keep existing design conventions." className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-violet-400/50"/>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy || !repository || task.trim().length < 5} onClick={() => generateProposal()} className="rounded-xl bg-violet-500 px-5 py-2.5 text-xs font-medium text-white disabled:opacity-40">{busy ? "Working…" : "Generate file changes →"}</button>
        </div>
        <p className="mt-3 text-[11px] text-zinc-500">Proposal limits: up to 5 existing source files, 16 KB per file. No code is written until you approve the preview.</p>
        <form onSubmit={generatePlan} className="mt-3">
          <button disabled={busy || !repository || task.trim().length < 5} className="text-xs text-violet-200 underline underline-offset-4 disabled:opacity-40">{busy ? "Inspecting…" : "Create a read-only implementation plan instead"}</button>
        </form>
      </section>

      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}

      {proposal && <section className="mt-6 rounded-2xl border border-amber-300/25 bg-amber-300/[0.035] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><p className="text-xs text-amber-200">REVIEW REQUIRED · NOTHING WRITTEN YET</p><h2 className="mt-1 text-lg font-semibold">Proposed changes</h2></div>
          <span className="text-[11px] text-zinc-400">{proposal.provider} · {proposal.model}</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-zinc-400">Base: {proposal.baseBranch} · Preview expires in 15 minutes · {proposal.changes.length} file(s)</p>
        <div className="mt-4 space-y-3">
          {proposal.changes.map(change => { const diff = buildLineDiff(change.original, change.proposed); return <article key={change.path} className="rounded-xl border border-white/10 bg-black/20 p-3">
            <p className="font-mono text-xs text-violet-200">{change.path}</p>
            <p className="mt-2 text-xs text-zinc-400">{change.summary}</p>
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-violet-200">Review line-by-line diff</summary>
              {diff ? <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-white/10 bg-[#080a10] p-2 font-mono text-[10px] leading-5">{diff.map((line, index) => <div key={index} className={"grid grid-cols-[2.5rem_2.5rem_1rem_minmax(0,1fr)] gap-1 whitespace-pre-wrap break-all px-1 " + (line.kind === "add" ? "bg-emerald-400/10 text-emerald-200" : line.kind === "remove" ? "bg-rose-400/10 text-rose-200" : "text-zinc-500")}><span className="text-right opacity-60">{line.oldLine ?? ""}</span><span className="text-right opacity-60">{line.newLine ?? ""}</span><span>{line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}</span><span>{line.text || " "}</span></div>)}</div> : <p className="mt-3 text-xs text-zinc-500">This file is too large for an in-browser line diff. Use the full before/after comparison below.</p>}
            </details>
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-zinc-300">Inspect exact before and proposed file contents</summary>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <div><p className="mb-2 text-[10px] uppercase tracking-wider text-rose-200">Before</p><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-[10px] leading-5 text-zinc-400">{change.original}</pre></div>
                <div><p className="mb-2 text-[10px] uppercase tracking-wider text-emerald-200">Proposed</p><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-[10px] leading-5 text-zinc-200">{change.proposed}</pre></div>
              </div>
            </details>
          </article>; })}
        </div>
        <div className="mt-5 rounded-xl border border-amber-300/20 p-3">
          <p className="text-xs leading-5 text-amber-100">Approving creates a new branch and one commit. It does not merge, deploy, or modify the default branch. Review the branch and run tests before opening a pull request.</p>
          <button type="button" disabled={applying} onClick={approveAndCreateBranch} className="mt-3 rounded-xl bg-amber-300 px-5 py-3 text-xs font-semibold text-zinc-950 disabled:opacity-50">{applying ? "Creating approved branch…" : "Approve changes & create branch"}</button>
        </div>
      </section>}

      {applied && <section className="mt-6 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.035] p-5">
        <p className="text-xs text-emerald-200">BRANCH CREATED</p>
        <h2 className="mt-1 text-lg font-semibold">{applied.branch}</h2>
        <p className="mt-2 text-xs text-zinc-400">{applied.changedFiles.length} file(s) committed. The default branch was not changed.</p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm"><a className="text-emerald-200 underline" href={applied.branchUrl} target="_blank" rel="noreferrer">Review branch ↗</a><a className="text-emerald-200 underline" href={applied.commitUrl} target="_blank" rel="noreferrer">View commit ↗</a></div>
        <p className="mt-3 break-all font-mono text-[10px] text-zinc-500">{applied.commitSha}</p>
        {!pullRequest ? <button type="button" disabled={creatingPr} onClick={createDraftPullRequest} className="mt-4 rounded-xl border border-emerald-300/30 px-4 py-2.5 text-xs text-emerald-100 disabled:opacity-50">{creatingPr ? "Creating draft PR…" : "Create draft pull request"}</button> : <p className="mt-4 text-sm text-emerald-100">Draft PR #{pullRequest.number} created · <a className="underline" href={pullRequest.url} target="_blank" rel="noreferrer">Review on GitHub ↗</a></p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" disabled={checking} onClick={checkAutomatedTests} className="rounded-xl border border-violet-300/30 px-4 py-2.5 text-xs text-violet-100 disabled:opacity-50">{checking ? "Checking GitHub Actions…" : "Check automated tests"}</button>
          {checks?.run?.url && <a className="text-xs text-violet-200 underline" href={checks.run.url} target="_blank" rel="noreferrer">Open workflow run ↗</a>}
        </div>
        {checks && <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-200">Automated verification</p>
            <span className="rounded-full px-2.5 py-1 text-[10px] text-zinc-300">{checks.conclusion || checks.status.replaceAll("_", " ")}</span>
          </div>
          {checks.message && <p className="mt-2 text-xs leading-5 text-zinc-400">{checks.message}</p>}
          {checks.conclusion === "failure" && <div className="mt-3 rounded-lg border border-rose-400/20 p-3"><p className="text-xs text-rose-200">Checks failed. ZULU can use the bounded, redacted job log to prepare a correction proposal.</p><button type="button" disabled={busy || !checks.failureDiagnostics} onClick={() => generateProposal(true)} className="mt-3 rounded-lg bg-rose-400/15 px-3 py-2 text-xs text-rose-100 disabled:opacity-40">{busy ? "Preparing proposal…" : "Ask ZULU to propose a fix"}</button>{!checks.failureDiagnostics && <p className="mt-2 text-[10px] text-zinc-500">No readable job log was returned. Open the GitHub run for full details.</p>}</div>}
          {checks.run && <p className="mt-2 text-[11px] text-zinc-500">{checks.run.name || "GitHub Actions"} · Run #{checks.run.runNumber || checks.run.id} · {checks.run.event || "workflow"}</p>}
          {checks.jobs?.map((job, index) => <div key={(job.name || "job") + index} className="mt-3 border-t border-white/5 pt-3">
            <div className="flex items-center justify-between gap-2 text-xs"><span className="text-zinc-300">{job.name || "Job"}</span><span className="text-zinc-400">{job.conclusion || job.status}</span></div>
            {job.steps?.map((step, stepIndex) => <div key={(step.name || "step") + stepIndex} className="mt-1 flex justify-between gap-3 text-[10px] text-zinc-500"><span>{step.name}</span><span>{step.conclusion || step.status}</span></div>)}
          </div>)}
          <p className="mt-3 text-[10px] text-zinc-500">Results come directly from GitHub Actions. ZULU AI does not claim tests passed until GitHub reports success.</p>
        </div>}
      </section>}

      {plan && <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-medium">Implementation plan</h2><span className="text-[11px] text-zinc-500">{provider}</span></div>
        <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-zinc-300">{plan}</div>
        <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs text-zinc-500">Files inspected</p><div className="mt-2 flex flex-wrap gap-2">{filesReviewed.map(path => <span key={path} className="rounded-lg border border-white/10 px-2 py-1 font-mono text-[10px] text-zinc-400">{path}</span>)}</div></div>
        <p className="mt-4 text-xs text-amber-200">Read-only: no repository changes were made.</p>
      </section>}
    </div>
  </main>;
}
