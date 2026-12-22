"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
type Source = { id: number; title: string; url: string; excerpt: string };
type Result = { query: string; answer: string | null; sources: Source[]; aiStatus: string; message?: string; model?: string };
export default function ResearchPage() {
  const [query,setQuery]=useState("");
  const [result,setResult]=useState<Result|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function search(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!query.trim()||busy)return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response=await fetch("/api/v1/research",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Research request failed.");
      setResult(data);
    } catch(err) {setError(err instanceof Error?err.message:"Research request failed.");}
    finally {setBusy(false);}
  }
  return <main className="min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <h1 className="mt-8 text-3xl font-semibold">Research</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Quick source-backed research using Wikipedia article excerpts. ZULU AI shows the sources it retrieved and distinguishes unavailable AI synthesis from verified retrieval.</p>
      <form onSubmit={search} className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-3">
        <textarea value={query} onChange={event=>setQuery(event.target.value)} rows={3} maxLength={400} placeholder="What would you like to research?" className="w-full resize-none bg-transparent p-3 text-sm outline-none placeholder:text-zinc-600"/>
        <div className="flex items-center justify-between px-2 pb-1"><span className="text-xs text-zinc-600">Wikipedia quick research</span><button disabled={busy||query.trim().length<2} className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40">{busy?"Researching…":"Research"}</button></div>
      </form>
      {error&&<p role="alert" className="mt-5 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {result&&<section className="mt-8 space-y-6">
        <div className="flex items-center justify-between gap-3"><h2 className="font-medium">Research brief</h2><span className="text-xs text-zinc-500">{result.model||"Sources only"}</span></div>
        {result.answer?<article className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-sm leading-7 text-zinc-200">{result.answer}</article>:<p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4 text-sm text-amber-100">{result.message||"AI synthesis is not available."}</p>}
        <div><h3 className="mb-3 font-medium">Retrieved sources ({result.sources.length})</h3><div className="space-y-3">{result.sources.map(source=><article key={source.id} className="rounded-xl border border-white/10 p-4"><a href={source.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-violet-200 hover:underline">[{source.id}] {source.title} ↗</a><p className="mt-2 text-xs leading-6 text-zinc-400">{source.excerpt}</p></article>)}</div></div>
        <p className="text-xs text-zinc-600">This is a quick Wikipedia-based brief, not exhaustive web research. Check the original pages before relying on important claims.</p>
      </section>}
    </div>
  </main>;
}
