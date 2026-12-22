"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Repository = {
  repository: string; url: string; description: string | null;
  defaultBranch: string; files: { path: string; size: number; sha: string }[];
  truncated: boolean; totalListed: number;
};

export default function CodeWorkspace() {
  const [repository, setRepository] = useState<Repository | null>(null);
  const [task, setTask] = useState("");
  const [plan, setPlan] = useState("");
  const [filesReviewed, setFilesReviewed] = useState<string[]>([]);
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState(false);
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
    setBusy(true); setError(""); setPlan(""); setFilesReviewed([]);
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

  return <main className="min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-5xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <div className="mt-8">
        <p className="text-xs tracking-[0.2em] text-violet-300">ZULU AI · SOFTWARE ENGINEERING</p>
        <h1 className="mt-2 text-3xl font-semibold">Coding agent</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Give ZULU AI a task. It will inspect your selected repository and prepare a plan grounded in the actual files.</p>
      </div>

      {repository ? <section className="mt-7 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.035] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs text-emerald-300">CONNECTED REPOSITORY</p><a href={repository.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-lg font-medium text-zinc-100 underline decoration-white/20">{repository.repository} ↗</a></div>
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

      <form onSubmit={generatePlan} className="mt-6 rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-5">
        <label className="block text-sm font-medium">What should ZULU AI work on?</label>
        <textarea value={task} onChange={event => setTask(event.target.value)} maxLength={1500} rows={5} placeholder="Example: Inspect the authentication flow, identify security gaps, and propose a safe fix without changing any files." className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-violet-400/50"/>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-zinc-500">Read-only planning · Up to 8 source files · No repository writes</p>
          <button disabled={busy || !repository || task.trim().length < 5} className="rounded-xl bg-violet-500 px-5 py-2.5 text-xs font-medium text-white disabled:opacity-40">{busy ? "Inspecting repository…" : "Inspect & create plan →"}</button>
        </div>
      </form>

      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {plan && <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-medium">Implementation plan</h2><span className="text-[11px] text-zinc-500">{provider}</span></div>
        <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-zinc-300">{plan}</div>
        <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs text-zinc-500">Files inspected</p><div className="mt-2 flex flex-wrap gap-2">{filesReviewed.map(path => <span key={path} className="rounded-lg border border-white/10 px-2 py-1 font-mono text-[10px] text-zinc-400">{path}</span>)}</div></div>
        <p className="mt-4 text-xs text-amber-200">This release only plans and inspects. It has not changed or tested your repository.</p>
      </section>}
    </div>
  </main>;
}
