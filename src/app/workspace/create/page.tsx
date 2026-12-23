"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { deleteImageHistory, listImageHistory, saveImageHistory, type ImageHistoryEntry } from "@/lib/image-history";

export default function CreatePage() {
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [generationEnabled, setGenerationEnabled] = useState(false);
  const [availabilityChecked, setAvailabilityChecked] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<ImageHistoryEntry[]>([]);
  const [selectedImage, setSelectedImage] = useState<ImageHistoryEntry | null>(null);
  useEffect(() => { listImageHistory().then(setHistory).catch(() => setHistory([])); }, []);
  useEffect(() => {
    fetch("/api/v1/images/generate", { cache: "no-store" })
      .then(response => response.json())
      .then(data => setGenerationEnabled(data.enabled === true))
      .catch(() => setGenerationEnabled(false))
      .finally(() => setAvailabilityChecked(true));
  }, []);
  useEffect(() => {
    if (!selectedImage) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedImage(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedImage]);

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !generationEnabled || prompt.trim().length < 5) return;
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
      const entry: ImageHistoryEntry = { id: crypto.randomUUID(), prompt: prompt.trim(), model: data.provider + " · " + data.model, imageDataUrl: data.imageDataUrl, createdAt: Date.now() };
      try { await saveImageHistory(entry); setHistory(await listImageHistory()); } catch { /* Generation succeeds even when local history storage is unavailable. */ }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Image generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="zulu-page zulu-world-create min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <div className="mt-8">
        <p className="zulu-kicker">CREATE / IMAGE STUDIO</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Create an image.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Describe what you want to create. Image generation remains paused until the account owner verifies the Cloudflare plan and explicitly enables it.</p>
      </div>

      <form onSubmit={generate} className="zulu-studio-shell mt-7 p-5 sm:p-6">
        <label htmlFor="image-prompt" className="text-sm font-medium">Describe your image</label>
        <textarea id="image-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} maxLength={2048} rows={5} placeholder="A cinematic editorial illustration of a futuristic coastal city at sunrise, elegant architecture, soft violet and amber light…" className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-zinc-100 outline-none focus:border-violet-400/50" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-500">{prompt.length}/2048 characters · 4-step generation</span>
          <button disabled={busy || !availabilityChecked || !generationEnabled || prompt.trim().length < 5} className="rounded-xl bg-violet-500 px-5 py-3 text-xs font-semibold text-white disabled:opacity-40">{busy ? "Creating image…" : !availabilityChecked ? "Checking availability…" : !generationEnabled ? "Generation paused" : "Generate image →"}</button>
        </div>
        <p role="status" className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-5 text-zinc-400">{!availabilityChecked ? "Checking whether image generation has been enabled by the account owner…" : generationEnabled ? "Image generation is enabled by the account owner. Requests may consume Cloudflare account usage." : "Image generation is paused. The account owner must first verify the Cloudflare plan and billing settings, then enable it server-side. This app will not send image-generation requests while it is paused."}</p>
      </form>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {busy && <div className="zulu-studio-preview mt-6 p-10 text-center"><div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-violet-300/15 border-t-cyan-300" /><p className="zulu-studio-status mt-5 justify-center">REQUEST IN PROGRESS</p><p className="mt-2 text-sm text-zinc-400">Waiting for the image provider to finish. No estimated percentage is invented.</p></div>}
      {image && <section className="zulu-studio-preview mt-6">
        <Image src={image} alt={prompt} width={1024} height={1024} unoptimized className="block h-auto w-full" />
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-[11px] text-zinc-500">{model}</p>
          <a href={image} download="zulu-ai-image.jpg" className="rounded-xl border border-violet-300/30 px-4 py-2.5 text-xs text-violet-100">Save image ↓</a>
        </div>
      </section>}

      <section className="mt-9">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="zulu-kicker">YOUR LOCAL ARCHIVE</p><h2 className="mt-2 text-xl font-semibold">Image history</h2><p className="mt-1 text-xs text-zinc-500">The latest 12 generations are saved privately on this device.</p></div>
          <span className="text-[10px] text-zinc-500">{history.length} saved</span>
        </div>
        {history.length === 0 ? <p className="zulu-studio-preview mt-4 p-5 text-sm text-zinc-500">Your generated images will appear here.</p> : <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {history.map(entry => <button key={entry.id} type="button" onClick={() => setSelectedImage(entry)} className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] text-left transition hover:border-violet-300/40">
            <Image src={entry.imageDataUrl} alt={entry.prompt} width={480} height={480} unoptimized className="aspect-square w-full object-cover transition duration-300 group-hover:scale-[1.025]" />
            <span className="block p-3"><span className="block line-clamp-2 text-xs text-zinc-200">{entry.prompt}</span><span className="mt-2 block text-[10px] text-zinc-500">{new Date(entry.createdAt).toLocaleDateString()} · Open preview</span></span>
          </button>)}
        </div>}
      </section>
      {selectedImage && <div role="dialog" aria-modal="true" aria-label="Image preview" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl" onClick={() => setSelectedImage(null)}>
        <div className="relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-2xl border border-white/15 bg-[#0d0b17] p-3 sm:p-5" onClick={event => event.stopPropagation()}>
          <div className="mb-3 flex items-center justify-between gap-3"><p className="text-xs text-zinc-400">IMAGE STUDIO / PREVIEW</p><button type="button" onClick={() => setSelectedImage(null)} aria-label="Close preview" className="min-h-11 min-w-11 rounded-full border border-white/10 text-lg text-zinc-300">×</button></div>
          <Image src={selectedImage.imageDataUrl} alt={selectedImage.prompt} width={1024} height={1024} unoptimized className="mx-auto max-h-[68vh] w-auto max-w-full rounded-xl object-contain" />
          <p className="mt-4 text-sm leading-6 text-zinc-200">{selectedImage.prompt}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-[10px] text-zinc-500">{selectedImage.model} · {new Date(selectedImage.createdAt).toLocaleString()}</span><div className="flex gap-2"><button type="button" onClick={async () => { await deleteImageHistory(selectedImage.id); setHistory(await listImageHistory()); setSelectedImage(null); }} className="min-h-11 rounded-xl border border-rose-300/20 px-3 text-xs text-rose-200">Delete</button><a href={selectedImage.imageDataUrl} download="zulu-ai-image.png" className="inline-flex min-h-11 items-center rounded-xl border border-violet-300/30 px-4 text-xs text-violet-100">Download image ↓</a></div></div>
        </div>
      </div>}
    </div>
  </main>;
}
