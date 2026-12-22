"use client";

import { useEffect, useState } from "react";

type Repository = {
  id: number; fullName: string; description: string | null;
  defaultBranch: string; url: string; canPush: boolean; private: boolean;
};
type ConnectionState = {
  connected: boolean; login?: string; selectedRepository?: string | null;
  repositories?: Repository[]; error?: string;
};

export default function GitHubConnection() {
  const [state, setState] = useState<ConnectionState | null>(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/v1/integrations/github/repositories", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load GitHub connection.");
    setState(data);
    setSelected(data.selectedRepository || "");
  }

  useEffect(() => {
    load().catch(error => setState({ connected: false, error: error.message }));
    const params = new URLSearchParams(window.location.search);
    const result = params.get("github");
    if (result) {
      const messages: Record<string, string> = {
        connected: "GitHub connected successfully.",
        setup_required: "Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to Render first.",
        invalid_state: "GitHub connection expired or could not be verified. Try again.",
        token_failed: "GitHub did not issue an access token.",
        profile_failed: "Could not verify the GitHub account.",
        connection_failed: "GitHub connection failed. Try again."
      };
      setNotice(messages[result] || "");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  async function chooseRepository() {
    if (!selected || busy) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/v1/integrations/github/repositories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: selected })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not select repository.");
      setNotice("Repository selected: " + data.selectedRepository);
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not select repository.");
    } finally { setBusy(false); }
  }

  async function disconnect() {
    if (busy || !window.confirm("Disconnect GitHub from ZULU AI?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/v1/integrations/github/repositories", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not disconnect GitHub.");
      setState({ connected: false, repositories: [] }); setSelected("");
      setNotice("GitHub disconnected.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not disconnect GitHub."); }
    finally { setBusy(false); }
  }

  return <section className="mt-5 rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs tracking-[0.18em] text-violet-300">CODING AGENT</p><h2 className="mt-2 font-medium">GitHub connection</h2></div>
      <span className={"text-xs " + (state?.connected ? "text-emerald-300" : "text-zinc-500")}>{state?.connected ? "CONNECTED" : "NOT CONNECTED"}</span>
    </div>
    <p className="mt-3 text-sm leading-6 text-zinc-400">Connect GitHub to let ZULU AI inspect a repository you choose. The first connection supports public repositories only. Repository changes will require a separate review and approval.</p>
    {state?.connected ? <>
      <p className="mt-4 text-sm text-zinc-200">Connected as <strong>@{state.login}</strong></p>
      <label className="mt-4 block text-xs text-zinc-400">Select a public repository where you have write access</label>
      <select value={selected} onChange={event => setSelected(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-3 text-sm text-zinc-100">
        <option value="">Choose repository…</option>
        {(state.repositories || []).filter(repo => repo.canPush).map(repo => <option key={repo.id} value={repo.fullName}>{repo.fullName}</option>)}
      </select>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={chooseRepository} disabled={busy || !selected} className="rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-medium text-white disabled:opacity-40">{busy ? "Working…" : "Use this repository"}</button>
        <button onClick={disconnect} disabled={busy} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-zinc-400 disabled:opacity-40">Disconnect</button>
      </div>
      {state.selectedRepository && <p className="mt-3 text-xs text-emerald-300">Selected: {state.selectedRepository}</p>}
    </> : <a href="/api/v1/integrations/github/connect" className="mt-4 inline-flex rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-medium text-white">Connect GitHub →</a>}
    {notice && <p role="status" className="mt-3 text-xs text-violet-200">{notice}</p>}
    {state?.error && <p role="alert" className="mt-3 text-xs text-rose-300">{state.error}</p>}
    <a href="https://github.com/jacksonmwathethe4-kingster/Zulu-ai/blob/main/docs/GITHUB_SETUP.md" target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-violet-300 underline">GitHub OAuth setup instructions ↗</a>
    <p className="mt-4 text-[11px] leading-5 text-zinc-500">Access token is encrypted at rest and never returned to the browser. Initial access is limited to public repositories; ZULU AI will not push code without a separate explicit approval.</p>
  </section>;
}
