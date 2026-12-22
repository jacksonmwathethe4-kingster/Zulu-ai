"use client";

import Link from "next/link";
import { useState } from "react";

export default function PrivacyPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function exportData() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/account/export", { cache: "no-store" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not export account data.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "zulu-ai-account-export.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Export failed.");
    } finally { setBusy(false); }
  }

  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace/settings" className="text-sm text-zinc-500">← Connections & intelligence</Link>
      <p className="mt-8 text-xs tracking-[0.2em] text-violet-300">ZULU AI · ACCOUNT CONTROL</p>
      <h1 className="mt-2 text-3xl font-semibold">Privacy & data</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">Review what ZULU AI stores and export a copy of your account data.</p>

      <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Download your data</h2>
        <p className="mt-2 text-xs leading-6 text-zinc-400">The export includes your account profile, projects, conversations and messages, saved memories, GitHub connection metadata, and VS Code token metadata.</p>
        <p className="mt-3 text-xs leading-5 text-zinc-500">For safety, it does not include your password hash, GitHub OAuth secret, provider credentials, raw VS Code tokens or token hashes.</p>
        <button type="button" disabled={busy} onClick={exportData} className="mt-5 rounded-xl bg-violet-500 px-5 py-3 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Preparing export…" : "Download account export ↓"}</button>
        {error && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}
      </section>

      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Personal memory</h2>
        <p className="mt-2 text-xs leading-5 text-zinc-400">Personal memory is optional. It can be turned off and its saved entries can be managed from the Memory workspace.</p>
        <Link href="/workspace/memory" className="mt-4 inline-block text-xs text-violet-200 underline">Open Memory settings →</Link>
      </section>
    </div>
  </main>;
}
