"use client";
import Link from "next/link";
import ModelCompare from "./model-compare";
import GitHubConnection from "./github-connection";
import { useEffect, useState } from "react";
type Provider = { id: string; name: string; configured: boolean; defaultModel: string; models: {id:string;label:string}[]; status?: string; verifiedAt?: string | null; lastCheckedAt?: string | null; latencyMs?: number | null };
type Status = { configured: boolean; provider: string; model: string | null; checks: { apiKey: string; accountId: string; model: string }; providers: Provider[] };
export default function SettingsPage() {
  const [status,setStatus]=useState<Status|null>(null);
  const [database,setDatabase]=useState("checking");
  const [testingProvider,setTestingProvider]=useState("");
  const [testResults,setTestResults]=useState<Record<string,string>>({});
  const [testErrors,setTestErrors]=useState<Record<string,string>>({});
  useEffect(()=>{
    fetch("/api/v1/provider/status",{cache:"no-store"}).then(r=>r.json()).then(setStatus).catch(()=>setStatus(null));
    fetch("/api/v1/health",{cache:"no-store"}).then(r=>r.json()).then(data=>setDatabase(data.database)).catch(()=>setDatabase("unavailable"));
  },[]);
  async function testProvider(providerId: string) {
    setTestingProvider(providerId);
    setTestResults(current=>({ ...current, [providerId]: "" }));
    setTestErrors(current=>({ ...current, [providerId]: "" }));
    try {
      const response=await fetch("/api/v1/provider/test",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({providerId})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Provider test failed.");
      setTestResults(current=>({ ...current, [providerId]: data.reply+" · "+data.model }));
    } catch(error) {
      setTestErrors(current=>({ ...current, [providerId]: error instanceof Error?error.message:"Provider test failed." }));
    } finally {
      setTestingProvider("");
      fetch("/api/v1/provider/status", { cache: "no-store" }).then(r => r.json()).then(setStatus).catch(() => undefined);
    }
  }
  const rows=[
    ["CLOUDFLARE_ACCOUNT_ID",status?.checks.accountId||"checking","Your Cloudflare account identifier."],
    ["CLOUDFLARE_API_TOKEN",status?.checks.apiKey||"checking","Workers AI token. Keep it secret."],
    ["AI_MODEL",status?.checks.model||"default","Defaults to GLM-4.7-Flash for Cloudflare."],
    ["DATABASE_URL",database==="ok"?"connected":database,"Neon PostgreSQL connection."]
  ];
  const setup=[
    ["OpenAI","OPENAI_API_KEY","OPENAI_MODEL"],
    ["Anthropic Claude","ANTHROPIC_API_KEY","ANTHROPIC_MODEL"],
    ["Google Gemini","GOOGLE_AI_API_KEY","GOOGLE_AI_MODEL"]
  ];
  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <p className="zulu-kicker mt-8">PORTAL 05 / MODEL INTELLIGENCE</p>
      <h1 className="mt-2 text-3xl font-semibold">Connections & intelligence</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">Connect multiple AI providers. Every key stays on the server and is never sent to the browser.</p>
      <section className="zulu-model-orbit mt-7" aria-label="Provider network visualization">
        <div className="zulu-orbit-core"><span>Z</span><small>INTELLIGENCE CORE</small></div>
        <div className="zulu-orbit-track zulu-orbit-track-one" />
        <div className="zulu-orbit-track zulu-orbit-track-two" />
        <div className="zulu-orbit-nodes" role="list" aria-label="Provider status list">
          {(status?.providers || []).map((provider,index) => <div key={provider.id} role="listitem" className={"zulu-provider-node zulu-provider-node-" + index}>
            <span className={"zulu-provider-node-dot " + (provider.status === "verified" ? "is-verified" : provider.status === "unavailable" ? "is-unavailable" : provider.configured ? "is-configured" : "")} />
            <span>{provider.name}</span>
            <small>{provider.status === "verified" ? "VERIFIED" : provider.status === "unavailable" ? "UNAVAILABLE" : provider.configured ? "CONFIGURED · UNVERIFIED" : "DISCONNECTED"}</small>
          </div>)}
        </div>
        <p className="zulu-orbit-caption">PROVIDER NETWORK / REAL SERVER CONFIGURATION</p>
      </section>
      <section id="providers" className="mt-8 scroll-mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="font-medium">Provider connections</h2><span className="text-xs text-emerald-300">{status?.providers.filter(provider => provider.status === "verified").length || 0} verified providers</span></div>
        <div className="mt-5 space-y-4">
          {(status?.providers||[]).map(provider=><div key={provider.id} className="flex items-center justify-between gap-4 border-t border-white/[0.07] pt-4">
            <div><p className="text-sm font-medium">{provider.name}</p><p className="mt-1 text-xs text-zinc-500">{provider.configured?provider.defaultModel:"Add the server key below to activate"}</p>{provider.status==="verified"&&provider.verifiedAt&&<p className="mt-1 text-[10px] text-emerald-300/80">Verified {new Date(provider.verifiedAt).toLocaleString()} · {provider.latencyMs ?? "—"} ms</p>}{provider.status==="unavailable"&&<p className="mt-1 text-[10px] text-rose-300/80">Last live test failed · retry the connection test</p>}</div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <span className={"text-xs "+(provider.status==="verified"?"text-emerald-300":provider.status==="unavailable"?"text-rose-300":provider.configured?"text-amber-200":"text-zinc-500")}>{provider.status==="verified"?"VERIFIED":provider.status==="unavailable"?"UNAVAILABLE":provider.configured?"CONFIGURED · UNVERIFIED":"DISCONNECTED"}</span>
              {provider.configured&&<button onClick={()=>testProvider(provider.id)} disabled={Boolean(testingProvider)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-violet-200 disabled:opacity-40">{testingProvider===provider.id?"Testing…":"Test connection"}</button>}
            </div>
            {testResults[provider.id]&&<p className="mt-2 w-full text-xs text-emerald-300">Verified: {testResults[provider.id]}</p>}
            {testErrors[provider.id]&&<p role="alert" className="mt-2 w-full text-xs text-rose-300">{testErrors[provider.id]}</p>}
          </div>)}
        </div>
        <p className="mt-5 text-xs leading-5 text-zinc-500">Configured means a server key exists. A provider is only verified after a successful live request. Choose among configured providers and their models directly in the chat screen.</p>
        <p className="mt-5 text-xs text-zinc-500">Use each provider&apos;s Test connection button to verify its actual API key and model. Testing a paid provider may incur usage charges.</p>
      </section>
      <section className="mt-5 rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-5">
        <h2 className="font-medium">Add more providers securely</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">An adult account owner must create and manage any external provider accounts, approve applicable usage costs, and add each secret directly in Render → ZULU AI → Environment. Do not create provider accounts or add paid credentials yourself. Never paste keys into ZULU chat, VS Code, or GitHub.</p>
        <div className="mt-4 space-y-4">
          {setup.map(([name,key,model])=><div key={key} className="border-t border-white/10 pt-4">
            <p className="text-sm font-medium">{name}</p>
            <p className="mt-1 font-mono text-xs text-violet-200">{key}</p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">{model} (optional model override)</p>
          </div>)}
        </div>
      </section>
            <ModelCompare providers={status?.providers || []} />
      <div id="integrations" className="scroll-mt-8"><GitHubConnection /></div>
      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-medium">Usage & spending limit</h2><p className="mt-1 text-xs text-zinc-500">Review your reserved AI usage and the daily server cap.</p></div>
          <Link href="/workspace/settings/usage" className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-violet-200">Open usage & limits →</Link>
        </div>
      </section>
      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-medium">Privacy & data</h2><p className="mt-1 text-xs text-zinc-500">Download a copy of your account data and review memory controls.</p></div>
          <Link href="/workspace/settings/privacy" className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-violet-200">Open privacy settings →</Link>
        </div>
      </section>
      <section className="mt-5 rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-medium">Visual Studio Code</h2><p className="mt-1 text-xs text-zinc-500">Connect the repository coding agent to your editor with a scoped token.</p></div>
          <Link href="/workspace/settings/vscode" className="rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-medium text-white">Set up VS Code →</Link>
        </div>
      </section>
      <section id="settings" className="mt-5 scroll-mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <h2 className="font-medium">Current infrastructure</h2>
        <div className="mt-4 space-y-4">
          {rows.map(([key,state,description])=><div key={key} className="flex items-start justify-between gap-4 border-t border-white/[0.07] pt-4">
            <div><p className="font-mono text-xs text-zinc-200">{key}</p><p className="mt-1 text-xs text-zinc-500">{description}</p></div>
            <span className={"shrink-0 text-xs "+(state==="configured"||state==="connected"||state==="ok"?"text-emerald-300":"text-amber-200")}>{state}</span>
          </div>)}
        </div>
        <a href="https://dashboard.render.com/web/srv-dcl2mek0916s73cii1v0" target="_blank" rel="noreferrer" className="mt-5 inline-flex rounded-xl border border-white/10 px-4 py-2.5 text-sm text-violet-200">Open Render environment ↗</a>
      </section>
      <p className="mt-6 text-xs text-zinc-600">Provider readiness is based on the latest successful server-side connection test. Verified providers can be selected in chat; configured providers remain unverified until a live test succeeds.</p>
    </div>
  </main>;
}
