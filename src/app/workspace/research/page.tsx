"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type Source = {
  id: number; title: string; url: string; excerpt: string;
  sourceType?: "web" | "encyclopedia" | "scholarly"; authors?: string[];
  year?: number; doi?: string; fullText?: string;
  contentDepth?: "full_page" | "search_snippet" | "encyclopedia_extract" | "scholarly_abstract" | "record_only";
};
type Result = {
  query: string; answer: string | null; sources: Source[];
  aiStatus: string; message?: string; model?: string; provider?: string;
  coverage?: { webSearch?: boolean; fullPageReads?: number; wikipedia: boolean; crossref: boolean; openAlex: boolean };
  citationAudit?: { citationIds: number[]; invalidCitationIds: number[]; uncitedClaimCount: number; formatChecked: boolean };
};

export default function ResearchPage() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim() || busy) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/v1/research", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || data.message || "Research request failed.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Research request failed.");
    } finally { setBusy(false); }
  }

  return <main className="zulu-page zulu-world-research min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-4xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <p className="zulu-kicker mt-8">PORTAL 02 / KNOWLEDGE ENGINE</p>
      <h1 className="mt-2 text-3xl font-semibold">Research</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">Search the live web alongside Wikipedia, Crossref and OpenAlex. ZULU AI synthesises retrieved pages and scholarly records, cites source IDs, and flags evidence gaps.</p>
      <form onSubmit={search} className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-3">
        <textarea value={query} onChange={event => setQuery(event.target.value)} rows={3} maxLength={400} placeholder="What would you like to research?" className="w-full resize-none bg-transparent p-3 text-sm outline-none placeholder:text-zinc-600"/>
        <div className="flex items-center justify-between px-2 pb-1">
          <span className="text-xs text-zinc-600">Live web search + public scholarly indexes · Up to 15 source records</span>
          <button disabled={busy || query.trim().length < 2} className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40">{busy ? "Researching…" : "Research"}</button>
        </div>
      </form>
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-200">{error}</p>}
      {result && <section className="mt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-medium">Research brief</h2>
          <span className="text-xs text-zinc-500">{result.provider ? result.provider + " · " : ""}{result.model || "Sources only"}</span>
        </div>
        {result.answer
          ? <article className="whitespace-pre-wrap rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-sm leading-7 text-zinc-200">{result.answer}</article>
          : <p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4 text-sm text-amber-100">{result.message || "AI synthesis is not available."}</p>}
        {result.citationAudit && <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
          <p className="text-xs font-medium text-zinc-200">Citation format check</p>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-zinc-400">
            <span>{result.citationAudit.citationIds.length} source ID(s) cited</span>
            <span>{result.citationAudit.uncitedClaimCount} likely factual sentence(s) without a citation marker</span>
            <span className={result.citationAudit.invalidCitationIds.length ? "text-rose-300" : "text-emerald-300"}>{result.citationAudit.invalidCitationIds.length ? "Invalid source IDs: " + result.citationAudit.invalidCitationIds.join(", ") : "No invalid source IDs detected"}</span>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-zinc-500">This checks citation formatting only. It does not prove that a cited source supports the claim or that the claim is true.</p>
        </div>}
        {result.coverage && <div className="flex flex-wrap gap-2">
          {([["Web search", result.coverage.webSearch ?? false], ["Wikipedia", result.coverage.wikipedia], ["Crossref", result.coverage.crossref], ["OpenAlex", result.coverage.openAlex]] as const).map(([name, available]) =>
            <span key={name} className={"rounded-full border px-3 py-1 text-[11px] " + (available ? "border-emerald-400/20 text-emerald-300" : "border-white/10 text-zinc-500")}>{name}: {available ? "reached" : "unavailable"}</span>
          )}
          <span className="rounded-full border border-cyan-300/20 px-3 py-1 text-[11px] text-cyan-200">Full pages read: {result.coverage.fullPageReads ?? 0} / 3</span>
        </div>}
        <div>
          <h3 className="mb-3 font-medium">Retrieved sources ({result.sources.length})</h3>
          <div className="space-y-3">
            {result.sources.map(source => <article key={source.id} className="rounded-xl border border-white/10 p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-400">{source.sourceType === "web" ? "WEB RESULT" : source.sourceType === "scholarly" ? "SCHOLARLY RECORD" : "ENCYCLOPEDIA"}</span>
                {source.year && <span className="text-[10px] text-zinc-500">{source.year}</span>}
              </div>
              <a href={source.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-violet-200 hover:underline">[{source.id}] {source.title} ↗</a>
              {source.authors?.length ? <p className="mt-1 text-[11px] text-zinc-500">{source.authors.join(", ")}</p> : null}
              <p className="mt-2 text-xs leading-6 text-zinc-400">{source.excerpt}</p>
              {source.fullText && <details className="mt-3 rounded-lg border border-cyan-300/15 bg-cyan-300/[.03] p-3">
                <summary className="cursor-pointer text-xs font-medium text-cyan-200">Read extracted publisher text ({source.fullText.length.toLocaleString()} characters)</summary>
                <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-zinc-300">{source.fullText}</p>
              </details>}
              <p className="mt-2 text-[10px] text-zinc-600">Evidence depth: {source.contentDepth === "full_page" ? "Publisher page retrieved" : source.contentDepth === "scholarly_abstract" ? "Scholarly abstract" : source.contentDepth === "encyclopedia_extract" ? "Encyclopedia extract" : source.contentDepth === "search_snippet" ? "Search snippet only" : "Metadata / record only"}</p>
            </article>)}
          </div>
        </div>
        <p className="text-xs leading-5 text-zinc-600">Full-page reading is best-effort and limited to the first three web results. Some publishers block automated retrieval or require sign-in, so those sources remain snippets. Retrieved text is extracted automatically and may omit page elements; open the original source and verify important claims. Coverage is not exhaustive.</p>
      </section>}
    </div>
  </main>;
}
