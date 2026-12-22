"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";

export default function CreatePage() {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [costApproved, setCostApproved] = useState(false);
  const [error, setError] = useState("");

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || prompt.trim().length < 5 || !costApproved) return;
    setBusy(true);
    setError("");
    setImage("");
    setModel("");
    try {
      const response = await fetch("/api/v1/images/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate this image.");
      setImage(data.imageDataUrl);
      setModel(data.provider + " · " + data.model);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <div className="mt-8">
        <p className="text-xs tracking-[0.2em] text-violet-300">ZULU AI · CREATIVE STUDIO</p>
        <h1 className="mt-2 text-3xl font-semibold">Image creation</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Turn a description into an original image using Cloudflare Workers AI.</p>
      </div>

      <form onSubmit={generate} className="mt-7 rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-5">
        <label htmlFor="image-prompt" className="text-sm font-medium">Describe your image</label>
        <textarea id="image-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} maxLength={2048} rows={5} placeholder="A cinematic editorial illustration of a futuristic coastal city at sunrise, elegant architecture, soft violet and amber light…" className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-violet-400/50" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">{prompt.length}/2048 characters · 4-step generation</span>
          <button disabled={busy || prompt.trim().length < 5 || !costApproved} className="rounded-xl bg-violet-500 px-5 py-3 text-xs font-semibold text-white disabled:opacity-40">{busy ? "Creating image…" : "Generate image →"}</button>
        </div>
        <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-amber-100/90"><input type="checkbox" checked={costApproved} onChange={event => setCostApproved(event.target.checked)} className="mt-1" /><span>I have confirmed that the Cloudflare account owner approves any applicable image-generation usage costs.</span></label>
        <p className="mt-2 text-[11px] leading-5 text-zinc-500">Image generation may use paid Cloudflare Workers AI capacity or account credits. Do not proceed without the account owner’s approval.</p>
      </form>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {busy && <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-10 text-center"><div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" /><p className="mt-4 text-sm text-zinc-400">Creating your image… This can take a little while.</p></div>}
      {image && <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]">
        <Image src={image} alt={prompt} width={1024} height={1024} unoptimized className="block h-auto w-full" />
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-[11px] text-zinc-500">{model}</p>
          <a href={image} download="zulu-ai-image.jpg" className="rounded-xl border border-violet-300/30 px-4 py-2.5 text-xs text-violet-100">Save image ↓</a>
        </div>
      </section>}
    </div>
  </main>;
}
