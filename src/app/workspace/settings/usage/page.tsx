"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Budget = {
  dailyCapUsd: number;
  reservedUsd: number;
  globalReservedUsd: number;
  requests: number;
  globalRequests: number;
  resetAt: string;
  timezone: string;
  capSource: string;
};

export default function UsagePage() {
  const [budget, setBudget] = useState<Budget | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/v1/account/budget", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load usage.");
        setBudget(data);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Could not load usage."));
  }, []);

  const cap = budget?.dailyCapUsd || 0;
  const used = budget?.globalReservedUsd || 0;
  const percentage = cap > 0 ? Math.min(100, (used / cap) * 100) : 100;
  const reset = budget ? new Date(budget.resetAt).toLocaleString() : "—";

  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace/settings" className="text-sm text-zinc-500">← Connections & settings</Link>
      <p className="zulu-kicker mt-8">PORTAL 06 / RESOURCE CONTROL</p>
      <h1 className="mt-2 text-3xl font-semibold">Usage & daily limit</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">ZULU AI reserves an estimated maximum cost before starting each model or image request. New requests are blocked when the server-wide daily limit would be exceeded.</p>
      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-400/20 bg-rose-400/[.06] p-4 text-sm text-rose-200">{error}</p>}
      {budget && <section className="mt-7 rounded-2xl border border-white/10 bg-white/[.025] p-5">
        <div className="flex items-end justify-between gap-3">
          <div><p className="text-xs text-zinc-500">GLOBAL RESERVED ESTIMATE TODAY</p><p className="mt-2 text-3xl font-semibold tabular-nums">${used.toFixed(4)}</p></div>
          <p className="text-right text-sm text-zinc-400">of ${cap.toFixed(2)} daily cap</p>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-violet-400" style={{ width: percentage + "%" }} /></div>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-zinc-500">
          <span>{budget.globalRequests} AI requests reserved today · your share: ${budget.reservedUsd.toFixed(4)}</span>
          <span>{Math.max(0, cap - used).toFixed(4)} USD remaining</span>
        </div>
        <div className="mt-5 border-t border-white/10 pt-4 text-xs text-zinc-500">
          <p>Daily reset: {reset} ({budget.timezone}).</p>
          <p className="mt-2">The cap is configured by the adult account owner in Render Environment as <code className="text-violet-200">{budget.capSource}</code>. Do not change paid provider keys or billing settings without adult approval.</p>
        </div>
      </section>}
      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[.025] p-5">
        <h2 className="font-medium">How the protection works</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-400">
          <li>Each request reserves an estimated cost using published provider rates and the maximum output allowance.</li>
          <li>Concurrent requests share one atomic daily cap; unknown model prices are blocked rather than guessed.</li>
          <li>Failed requests keep their reservation for the day because the provider may have received the request.</li>
          <li>Estimates are protective, not invoices. Actual billing can differ due to provider-side tokenization, taxes, discounts, image processing and pricing changes.</li>
        </ul>
      </section>
    </div>
  </main>;
}
