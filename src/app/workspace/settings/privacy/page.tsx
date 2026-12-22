"use client";

import Link from "next/link";
import { useState } from "react";

export default function PrivacyPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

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
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Export failed.");
    } finally { setBusy(false); }
  }

  async function deleteAccount() {
    if (busy) return;
    if (confirmation !== "DELETE MY ACCOUNT" || !password) {
      setError("Enter your password and the exact confirmation phrase.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmation })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Account deletion failed.");
      window.location.assign("/login?accountDeleted=1");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Account deletion failed.");
      setBusy(false);
    }
  }

  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace/settings" className="text-sm text-zinc-500">← Connections & intelligence</Link>
      <p className="mt-8 text-xs tracking-[0.2em] text-violet-300">ZULU AI · ACCOUNT CONTROL</p>
      <h1 className="mt-2 text-3xl font-semibold">Privacy & data</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">Review what ZULU AI stores, export a copy, or permanently delete your account.</p>

      <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Download your data</h2>
        <p className="mt-2 text-xs leading-6 text-zinc-400">The export includes your account profile, projects, conversations and messages, saved memories, GitHub connection metadata, VS Code token metadata, and recorded AI usage.</p>
        <p className="mt-3 text-xs leading-5 text-zinc-500">For safety, it excludes your password hash, provider credentials, raw VS Code tokens and token hashes.</p>
        <button type="button" disabled={busy} onClick={exportData} className="mt-5 rounded-xl bg-violet-500 px-5 py-3 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Please wait…" : "Download account export ↓"}</button>
      </section>

      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Personal memory</h2>
        <p className="mt-2 text-xs leading-5 text-zinc-400">Personal memory is optional. It can be turned off and its saved entries can be managed from the Memory workspace.</p>
        <Link href="/workspace/memory" className="mt-4 inline-block text-xs text-violet-200 underline">Open Memory settings →</Link>
      </section>

      <section className="mt-5 rounded-2xl border border-rose-400/20 bg-rose-950/10 p-5">
        <h2 className="font-medium text-rose-100">Delete account permanently</h2>
        <p className="mt-2 text-xs leading-5 text-zinc-400">This permanently deletes your ZULU AI profile, sessions, projects, conversations, messages, memories, GitHub connection record, VS Code tokens and usage history. This cannot be undone. Export anything you want to keep first.</p>
        <label className="mt-5 block text-xs text-zinc-300" htmlFor="delete-password">Current password</label>
        <input id="delete-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-rose-300/50" />
        <label className="mt-4 block text-xs text-zinc-300" htmlFor="delete-confirmation">Type DELETE MY ACCOUNT to confirm</label>
        <input id="delete-confirmation" value={confirmation} onChange={event => setConfirmation(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm outline-none focus:border-rose-300/50" />
        <button type="button" disabled={busy || !password || confirmation !== "DELETE MY ACCOUNT"} onClick={deleteAccount} className="mt-5 rounded-xl border border-rose-300/30 bg-rose-500/15 px-5 py-3 text-xs font-semibold text-rose-100 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Processing…" : "Permanently delete account"}</button>
      </section>
      {error && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}
    </div>
  </main>;
}
