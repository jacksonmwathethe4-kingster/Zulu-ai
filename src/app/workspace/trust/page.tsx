"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type TrustData = {
  checkedAt: string;
  app: string;
  database: string;
  databaseLatencyMs: number;
  memoryEnabled: boolean;
  usage: {
    windowDays: number;
    requests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    estimatedCostUsd: number | string | null;
    recent: { providerId: string; model: string; inputTokens: number | null; outputTokens: number | null; totalTokens: number | null; latencyMs: number; estimatedCostUsd: number | string | null; fallbackFrom: string | null; toolsUsed: string[]; sourcesCount: number; createdAt: string }[];
  };
  budget: { dailyCapUsd: number; reservedUsd30d: number; requests30d: number; recent: { providerId: string; model: string; reason: string; amountUsd: number | string; status: string; createdAt: string }[] };
  github: { connected: boolean; login: string | null; repository: string | null; branch: string | null };
  providers: { id: string; name: string; configured: boolean; model: string; status?: string; verifiedAt?: string | null; lastCheckedAt?: string | null; latencyMs?: number | null; testedModel?: string | null }[];
};

function Status({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={"rounded-full border px-2.5 py-1 text-[10px] " + (ok ? "border-emerald-300/20 bg-emerald-300/5 text-emerald-200" : "border-amber-300/20 bg-amber-300/5 text-amber-100")}>{children}</span>;
}

export default function TrustPage() {
  const [data, setData] = useState<TrustData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/trust", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load trust status.");
      setData(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load trust status.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.2em] text-violet-300">PORTAL 07 / TRUST & PRIVACY</p>
          <h1 className="mt-2 text-3xl font-semibold">Trust Panel</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">A live view of service connections, privacy controls and known limitations.</p>
        </div>
        <button type="button" onClick={refresh} disabled={loading} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-violet-200 disabled:opacity-50">{loading ? "Refreshing…" : "Refresh status"}</button>
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {data && <>
        <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-medium">Core services</h2><span className="text-[10px] text-zinc-500">Checked {new Date(data.checkedAt).toLocaleString()}</span></div>
          <div className="mt-4 divide-y divide-white/[0.07]">
            <div className="flex items-center justify-between gap-3 py-4"><div><p className="text-sm">Application</p><p className="mt-1 text-xs text-zinc-500">Authenticated Trust API responded</p></div><Status ok={data.app === "online"}>{data.app}</Status></div>
            <div className="flex items-center justify-between gap-3 py-4"><div><p className="text-sm">Neon database</p><p className="mt-1 text-xs text-zinc-500">Live SELECT 1 · {data.databaseLatencyMs} ms</p></div><Status ok={data.database === "connected"}>{data.database}</Status></div>
            <div className="flex items-center justify-between gap-3 py-4"><div><p className="text-sm">GitHub connection</p><p className="mt-1 text-xs text-zinc-500">{data.github.connected ? data.github.login + (data.github.repository ? " · " + data.github.repository : " · No repository selected") : "No GitHub account connected"}</p></div><Status ok={data.github.connected && Boolean(data.github.repository)}>{data.github.connected ? data.github.repository ? "connected" : "select a repository" : "not connected"}</Status></div>
            <div className="flex items-center justify-between gap-3 py-4"><div><p className="text-sm">Personal memory</p><p className="mt-1 text-xs text-zinc-500">Only used when enabled in Memory settings</p></div><Status ok={data.memoryEnabled}>{data.memoryEnabled ? "enabled" : "off"}</Status></div>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <h2 className="font-medium">AI provider configuration</h2>
          <p className="mt-2 text-xs leading-5 text-zinc-500">Configured means a server credential is present. It does not mean a live request has passed. Use Connections & intelligence to run a provider test.</p>
          <div className="mt-4 divide-y divide-white/[0.07]">
            {data.providers.map(provider => <div key={provider.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm">{provider.name}</p><p className="mt-1 font-mono text-[10px] text-zinc-500">{provider.model}</p>{provider.testedModel&&<p className="mt-1 text-[10px] text-zinc-500">Tested model: {provider.testedModel}</p>}{provider.latencyMs!==null&&provider.latencyMs!==undefined&&<p className="mt-1 text-[10px] text-zinc-500">Last test latency: {provider.latencyMs} ms</p>}{provider.lastCheckedAt&&<p className="mt-1 text-[10px] text-zinc-500">Last checked {new Date(provider.lastCheckedAt).toLocaleString()}</p>}{provider.verifiedAt&&<p className="mt-1 text-[10px] text-emerald-300/80">Last successful verification {new Date(provider.verifiedAt).toLocaleString()}</p>}</div><Status ok={provider.status === "verified"}>{provider.status === "verified" ? "verified" : provider.status === "unavailable" ? "unavailable" : provider.configured ? "configured · unverified" : "disconnected"}</Status></div>)}
          </div>
          <Link href="/workspace/settings" className="mt-4 inline-block text-xs text-violet-200 underline">Open provider settings →</Link>
          <Link href="/workspace/settings/usage" className="ml-4 mt-4 inline-block text-xs text-violet-200 underline">Open daily budget →</Link>
        </section>

        <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-medium">Measured AI usage</h2>
            <span className="text-[10px] text-zinc-500">Last {data.usage.windowDays} days</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-white/[0.07] p-3"><p className="text-[10px] text-zinc-500">Recorded requests</p><p className="mt-2 text-xl font-semibold tabular-nums">{data.usage.requests}</p></div>
            <div className="rounded-xl border border-white/[0.07] p-3"><p className="text-[10px] text-zinc-500">Input tokens</p><p className="mt-2 text-xl font-semibold tabular-nums">{data.usage.inputTokens===null?"—":data.usage.inputTokens.toLocaleString()}</p></div>
            <div className="rounded-xl border border-white/[0.07] p-3"><p className="text-[10px] text-zinc-500">Output tokens</p><p className="mt-2 text-xl font-semibold tabular-nums">{data.usage.outputTokens===null?"—":data.usage.outputTokens.toLocaleString()}</p></div>
            <div className="rounded-xl border border-white/[0.07] p-3"><p className="text-[10px] text-zinc-500">Total tokens</p><p className="mt-2 text-xl font-semibold tabular-nums">{data.usage.totalTokens===null?"—":data.usage.totalTokens.toLocaleString()}</p></div>
            <div className="rounded-xl border border-white/[0.07] p-3"><p className="text-[10px] text-zinc-500">Reserved estimate · 30d</p><p className="mt-2 text-xl font-semibold tabular-nums">{"$"+Number(data.usage.estimatedCostUsd || 0).toFixed(4)}</p></div>
            <div className="rounded-xl border border-white/[0.07] p-3"><p className="text-[10px] text-zinc-500">Daily server cap</p><p className="mt-2 text-xl font-semibold tabular-nums">{"$"+data.budget.dailyCapUsd.toFixed(2)}</p></div>
          </div>
          <p className="mt-3 text-xs leading-5 text-zinc-500">Token totals are provider-reported and may be incomplete. Reserved cost is a conservative pre-request estimate used by the daily spending guard, not an invoice; provider-side tokenization, pricing changes, taxes and discounts can make actual billing differ.</p>
          {data.budget.recent.length>0&&<div className="mt-4 divide-y divide-white/[0.07]"><p className="pb-2 text-[10px] tracking-wider text-zinc-500">RECENT RESERVED REQUESTS · {data.budget.requests30d} IN 30 DAYS</p>{data.budget.recent.map((item,index)=><div key={item.createdAt+"-budget-"+index} className="flex flex-wrap items-center justify-between gap-2 py-2"><div><p className="text-xs text-zinc-200">{item.reason} · {item.providerId}</p><p className="mt-1 text-[10px] text-zinc-500">{item.model} · {new Date(item.createdAt).toLocaleString()}</p></div><div className="text-right"><p className="text-xs tabular-nums text-zinc-300">{"$"+Number(item.amountUsd).toFixed(4)}</p><p className="mt-1 text-[10px] text-zinc-500">{item.status}</p></div></div>)}</div>}
          {data.usage.recent.length>0&&<div className="mt-4 divide-y divide-white/[0.07]">
            <p className="pb-2 text-[10px] tracking-wider text-zinc-500">RECENT RECORDED REQUESTS</p>
            {data.usage.recent.map((item,index)=><div key={item.createdAt+"-"+index} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div><p className="text-xs text-zinc-200">{item.providerId} · {item.model}</p><p className="mt-1 text-[10px] text-zinc-500">{new Date(item.createdAt).toLocaleString()}</p><p className="mt-1 text-[10px] text-zinc-500">Tools: {item.toolsUsed.length ? item.toolsUsed.join(", ") : "none"} · Sources: {item.sourcesCount}</p><p className="mt-1 text-[10px] text-zinc-500">Fallback: {item.fallbackFrom ? "from " + item.fallbackFrom : "none"}</p></div>
              <div className="text-right"><p className="text-xs tabular-nums text-zinc-300">{item.totalTokens===null?"Usage not reported":item.totalTokens.toLocaleString()+" tokens"}</p><p className="mt-1 text-[10px] text-zinc-500">{item.latencyMs.toLocaleString()} ms · {item.estimatedCostUsd===null ? "cost unavailable" : "$"+Number(item.estimatedCostUsd).toFixed(4)+" reserved"}</p></div>
            </div>)}
          </div>}
        </section>

        <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <h2 className="font-medium">Privacy and safety controls</h2>
          <ul className="mt-4 space-y-3 text-xs leading-5 text-zinc-400">
            <li>• Provider credentials remain on the server and are not returned by this panel.</li>
            <li>• GitHub OAuth tokens are encrypted at rest and are not sent to the browser.</li>
            <li>• Repository changes require a separate approval and are written to an isolated branch, not the default branch.</li>
            <li>• Personal memory is optional and can be managed in Memory settings.</li>
          </ul>
          <h3 className="mt-6 text-sm font-medium text-zinc-200">Known limitations</h3>
          <ul className="mt-3 space-y-3 text-xs leading-5 text-zinc-400">
            <li>• Daily AI requests use a server-wide pre-request spending reservation cap. The amount shown is an estimate and can differ from provider billing.</li>
            <li>• Provider configuration does not guarantee availability, quota or model access.</li>
            <li>• Research sources are public indexes; citations are not independently verified against every generated claim.</li>
            <li>• This panel reports live database latency and recorded provider-test latency; it does not run a fresh billable provider request during refresh.</li>
            <li>• Token usage is recorded only when the provider includes usage metadata in its stream. Reserved cost estimates are calculated before requests from configured model rates; they are not exact invoices.</li>
            <li>• This panel reports connection state, not an independent security audit.</li>
          </ul>
        </section>
      </>}
    </div>
  </main>;
}
