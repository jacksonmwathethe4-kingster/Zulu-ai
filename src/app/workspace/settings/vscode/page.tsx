"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Token = { id: string; name: string; tokenPrefix: string; lastUsedAt: string | null; expiresAt: string; revokedAt: string | null; createdAt: string };

export default function VSCodeSettingsPage() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [oneTimeToken, setOneTimeToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function refresh() {
    const response = await fetch("/api/v1/integrations/vscode/tokens", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load VS Code tokens.");
    setTokens(data.tokens || []);
  }

  useEffect(() => { refresh().catch(reason => setError(reason.message)); }, []);

  async function createToken() {
    if (busy) return;
    if (!window.confirm("Create a 90-day VS Code access token? Any existing active VS Code token will be revoked.")) return;
    setBusy(true); setError(""); setMessage(""); setOneTimeToken("");
    try {
      const response = await fetch("/api/v1/integrations/vscode/tokens", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create token.");
      setOneTimeToken(data.token);
      setMessage("Token created. Copy it now; ZULU AI will not show it again.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create token.");
    } finally { setBusy(false); }
  }

  async function revoke(id: string) {
    if (busy || !window.confirm("Revoke this VS Code token? The extension will stop working until you connect again.")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/v1/integrations/vscode/tokens", {
        method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not revoke token.");
      await refresh();
      setMessage("Token revoked.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not revoke token.");
    } finally { setBusy(false); }
  }

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(oneTimeToken);
      setMessage("Token copied. Paste it only into the ZULU AI VS Code extension connection prompt.");
    } catch {
      setError("Clipboard access was unavailable. Select and copy the token manually.");
    }
  }

  return <main className="min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace/settings" className="text-sm text-zinc-500">← Connections & intelligence</Link>
      <p className="mt-8 text-xs tracking-[0.2em] text-violet-300">ZULU AI · DEVELOPER TOOLS</p>
      <h1 className="mt-2 text-3xl font-semibold">VS Code connection</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">Connect the ZULU AI coding agent to Visual Studio Code using a scoped, revocable access token.</p>

      <section className="mt-7 rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-5">
        <h2 className="font-medium">Create a connection token</h2>
        <p className="mt-2 text-xs leading-5 text-zinc-400">The token can access only ZULU AI coding-agent endpoints. It is stored as a hash on the server, expires after 90 days and is shown once. Creating a new token revokes the previous active VS Code token.</p>
        <button type="button" disabled={busy} onClick={createToken} className="mt-4 rounded-xl bg-violet-500 px-5 py-3 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Working…" : "Create VS Code token"}</button>
        {oneTimeToken && <div className="mt-4 rounded-xl border border-amber-300/20 bg-black/20 p-4">
          <p className="text-xs font-medium text-amber-100">One-time token · copy now</p>
          <textarea readOnly value={oneTimeToken} rows={3} className="mt-3 w-full break-all rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-xs text-zinc-200" />
          <button type="button" onClick={copyToken} className="mt-3 rounded-lg border border-violet-300/30 px-4 py-2 text-xs text-violet-100">Copy token</button>
        </div>}
      </section>

      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {message && <p role="status" className="mt-4 text-sm text-emerald-200">{message}</p>}

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Token history</h2>
        <div className="mt-4 space-y-3">
          {tokens.length === 0 ? <p className="text-sm text-zinc-500">No VS Code tokens created.</p> : tokens.map(token => <article key={token.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
            <div><p className="font-mono text-xs text-zinc-200">{token.tokenPrefix}…</p><p className="mt-1 text-[11px] text-zinc-500">Expires {new Date(token.expiresAt).toLocaleDateString()} · {token.lastUsedAt ? "Last used " + new Date(token.lastUsedAt).toLocaleString() : "Not used yet"}</p></div>
            {token.revokedAt ? <span className="text-xs text-zinc-500">Revoked</span> : <button type="button" disabled={busy} onClick={() => revoke(token.id)} className="rounded-lg border border-rose-300/20 px-3 py-2 text-xs text-rose-200 disabled:opacity-50">Revoke</button>}
          </article>)}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Connect in VS Code</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-5 text-zinc-400">
          <li>First connect GitHub and select the repository in Connections & intelligence.</li>
          <li>Open the <a href="https://github.com/jacksonmwathethe4-kingster/Zulu-ai/actions/workflows/vscode-extension.yml" target="_blank" rel="noreferrer" className="text-violet-200 underline">VS Code Extension build workflow ↗</a>, open its latest successful run, and download the <span className="font-mono">zulu-ai-vscode-extension</span> artifact. Extract the VSIX file.</li>
          <li>In VS Code, open Extensions → … → Install from VSIX… and choose the extracted VSIX file. Then run “ZULU AI: Connect” from the Command Palette.</li>
          <li>Enter the ZULU AI server URL and paste the one-time token.</li>
          <li>Use the ZULU AI commands to inspect the repository, plan tasks, review proposed changes and check GitHub Actions.</li>
        </ol>
        <p className="mt-4 text-xs leading-5 text-amber-200">The extension can apply reviewed proposals to matching local VS Code files after a separate confirmation, or create an isolated GitHub branch and draft pull request after separate approvals. It never runs terminal commands or project code and never merges pull requests.</p>
        <a href="https://github.com/jacksonmwathethe4-kingster/Zulu-ai/tree/main/vscode-extension" target="_blank" rel="noreferrer" className="mt-4 inline-block text-xs text-violet-200 underline">View extension source ↗</a>
      </section>
    </div>
  </main>;
}
