"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
type Status = { configured: boolean; provider: string; model: string | null; checks: { apiKey: string; accountId: string; model: string } };
export default function SettingsPage() {
  const [status,setStatus]=useState<Status|null>(null);
  const [database,setDatabase]=useState("checking");
  const [testing,setTesting]=useState(false);
  const [testResult,setTestResult]=useState("");
  const [testError,setTestError]=useState("");
  useEffect(()=>{
    fetch("/api/v1/provider/status",{cache:"no-store"}).then(r=>r.json()).then(setStatus).catch(()=>setStatus(null));
    fetch("/api/v1/health",{cache:"no-store"}).then(r=>r.json()).then(data=>setDatabase(data.database)).catch(()=>setDatabase("unavailable"));
  },[]);
  async function testProvider() {
    setTesting(true); setTestResult(""); setTestError("");
    try {
      const response=await fetch("/api/v1/provider/test",{method:"POST"});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Provider test failed.");
      setTestResult(data.reply+" · "+data.model);
    } catch(error) {
      setTestError(error instanceof Error?error.message:"Provider test failed.");
    } finally { setTesting(false); }
  }
  const rows=[
    ["CLOUDFLARE_ACCOUNT_ID",status?.checks.accountId||"checking","Your Cloudflare account identifier."],
    ["CLOUDFLARE_API_TOKEN",status?.checks.apiKey||"checking","Workers AI token. Keep it secret."],
    ["AI_MODEL",status?.checks.model||"default","Defaults to @cf/zai-org/glm-4.7-flash for Cloudflare."],
    ["DATABASE_URL",database==="ok"?"connected":database,"Neon PostgreSQL connection."]
  ];
  return <main className="min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <h1 className="mt-8 text-3xl font-semibold">Connections & intelligence</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">ZULU AI keeps provider secrets on the server. They are never entered into this page or sent to the browser.</p>
      <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="font-medium">Primary AI provider</h2><span className={"text-xs "+(status?.configured?"text-emerald-300":"text-amber-200")}>{status?.configured?"CONFIGURED":"NEEDS CONFIGURATION"}</span></div>
        <p className="mt-2 text-sm text-zinc-500">{status?.provider||"Checking provider…"}{status?.model?" · "+status.model:""}</p>
        <div className="mt-5 space-y-4">
          {rows.map(([key,state,description])=><div key={key} className="flex items-start justify-between gap-4 border-t border-white/[0.07] pt-4">
            <div><p className="font-mono text-xs text-zinc-200">{key}</p><p className="mt-1 text-xs text-zinc-500">{description}</p></div>
            <span className={"shrink-0 text-xs "+(state==="configured"||state==="connected"?"text-emerald-300":"text-amber-200")}>{state}</span>
          </div>)}
        </div>
        <button onClick={testProvider} disabled={testing||!status?.configured} className="mt-6 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40">{testing?"Testing model…":"Run live AI connection test"}</button>
        {testResult&&<p className="mt-3 text-sm text-emerald-300">Verified: {testResult}</p>}
        {testError&&<p role="alert" className="mt-3 text-sm text-rose-300">{testError}</p>}
      </section>
      <section className="mt-5 rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-5">
        <h2 className="font-medium">Cloudflare Workers AI — first provider</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">The first model is GLM-4.7-Flash. Cloudflare lists reasoning, function calling and a 131k context window. The Workers Free plan includes 10,000 Neurons per day; requests stop when the free limit is reached. No paid upgrade is required for this initial setup.</p>
        <a href="https://developers.cloudflare.com/workers-ai/get-started/rest-api/" target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-xl border border-white/10 px-4 py-2.5 text-sm text-violet-200">Cloudflare setup guide ↗</a>
      </section>
      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Where to add keys</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Open the ZULU AI service in Render → Environment. Add CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN and DATABASE_URL, then save and deploy. Keep the token private; never put it in GitHub or chat.</p>
        <a href="https://dashboard.render.com/web/srv-dcl2mek0916s73cii1v0" target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium text-white">Open ZULU AI on Render ↗</a>
      </section>
      <p className="mt-6 text-xs text-zinc-600">Configured does not mean tested. ZULU AI will only mark the provider WORKING after a successful live model request.</p>
    </div>
  </main>;
}
