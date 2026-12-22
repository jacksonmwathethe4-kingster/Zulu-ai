"use client";

import { useState } from "react";

type Provider = { id: string; name: string; configured: boolean; status?: string };
type Result = { providerId: string; provider: string; model: string; status: string; answer?: string; error?: string; durationMs: number };

export default function ModelCompare({ providers }: { providers: Provider[] }) {
  const [prompt, setPrompt] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState("");

  async function run(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected.length < 2 || !prompt.trim() || busy) return;
    setBusy(true); setError(""); setResults([]);
    try {
      const response = await fetch("/api/v1/provider/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, providerIds: selected })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Comparison failed.");
      setResults(data.results || []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Comparison failed.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
    <h2 className="font-medium">Model comparison</h2>
    <p className="mt-2 text-sm leading-6 text-zinc-400">Send one prompt to multiple connected providers and compare their answers and response times. This makes real API calls; paid providers may incur usage charges.</p>
    <form onSubmit={run} className="mt-4 space-y-3">
      <textarea value={prompt} onChange={event => setPrompt(event.target.value)} maxLength={3000} rows={3} placeholder="Enter a prompt to compare…" className="w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm outline-none focus:border-violet-400/50" />
      <div className="grid gap-2 sm:grid-cols-2">
        {providers.map(provider => <label key={provider.id} className={"flex items-center gap-2 rounded-lg border p-3 text-xs " + (provider.status === "verified" ? "border-emerald-300/20 text-zinc-200" : "border-white/[0.05] text-zinc-600")}>
          <input type="checkbox" disabled={!provider.configured || provider.status !== "verified" || busy} checked={selected.includes(provider.id)} onChange={event => setSelected(current => event.target.checked ? [...current, provider.id] : current.filter(id => id !== provider.id))} />
          <span>{provider.name}</span><span className="ml-auto">{provider.status === "verified" ? "Verified" : provider.status === "unavailable" ? "Unavailable" : provider.configured ? "Configured · unverified" : "Disconnected"}</span>
        </label>)}
      </div>
      <button disabled={busy || selected.length < 2 || !prompt.trim()} className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40">{busy ? "Comparing…" : "Compare selected models"}</button>
    </form>
    {error && <p role="alert" className="mt-3 text-xs text-rose-300">{error}</p>}
    {results.length > 0 && <div className="mt-5 grid gap-3">
      {results.map(result => <article key={result.providerId} className="rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{result.provider}</p><span className="text-[11px] text-zinc-500">{result.model} · {(result.durationMs / 1000).toFixed(1)}s · {result.status}</span></div>
        {result.answer && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{result.answer}</p>}
        {result.error && <p className="mt-3 text-xs text-rose-300">{result.error}</p>}
      </article>)}
    </div>}
  </section>;
}
