import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getProviderCatalogue } from "@/lib/ai-providers";
export default async function Workspace() {
  const user=await getCurrentUser();
  if(!user) redirect("/login");
  const providers=getProviderCatalogue();
  const readyProviders=providers.filter(provider=>provider.configured);
  const modules=[
    ["Projects","BETA","Organise chats, instructions and shared context.","/workspace/projects"],
    ["Research","PREVIEW","Wikipedia-based research with source links.","/workspace/research"],
    ["Create","BETA","Generate original images with Cloudflare Workers AI.", "/workspace/create"],
    ["Code","BETA","Inspect a connected repository and generate a source-grounded implementation plan.","/workspace/code"],
    ["Memory","OPTIONAL","User-controlled facts ZULU AI may remember.","/workspace/memory"],
    ["Connect",readyProviders.length?`${readyProviders.length} READY`:"NEEDS CONFIGURATION","Configure OpenAI, Claude, Gemini and Cloudflare providers.","/workspace/settings"],
    ["Trust","LIVE STATUS","Inspect service connections, privacy controls and known limitations.","/workspace/trust"]
  ] as const;
  return (
    <main className="min-h-screen p-5 sm:p-8">
      <header className="flex items-center justify-between border-b border-white/10 pb-5">
        <Link href="/" className="text-xl font-semibold">ZULU <span className="text-violet-400">AI</span></Link>
        <form action="/api/v1/auth/logout" method="post"><button className="text-sm text-zinc-400">Sign out</button></form>
      </header>
      <section className="mx-auto max-w-5xl py-12">
        <p className="text-sm text-violet-300">PRIVATE WORKSPACE</p>
        <h1 className="mt-3 text-4xl font-semibold">Welcome{user.name ? ", "+user.name : ""}.</h1>
        <p className="mt-3 text-zinc-400">A workspace for thinking, research, creation and code. Build status is shown honestly.</p>
        <Link href="/workspace/chat" className="mt-8 block rounded-2xl border border-violet-400/30 bg-violet-400/[0.07] p-6 transition hover:bg-violet-400/[0.12]">
          <div className="flex items-center justify-between"><h2 className="text-xl font-medium">Intelligence</h2><span className={"text-xs "+(readyProviders.length?"text-emerald-300":"text-amber-200")}>{readyProviders.length?`${readyProviders.length} PROVIDER READY`:"NEEDS CONFIGURATION"}</span></div>
          <p className="mt-2 text-sm text-zinc-400">Open the chat workspace with real model selection and private conversation history.</p>
          <span className="mt-4 inline-block text-sm text-violet-200">Open chat →</span>
        </Link>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(([title,state,description,path])=>{
            const card=<article className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 transition hover:border-violet-400/30">
              <div className="flex items-center justify-between gap-2"><h2 className="font-medium">{title}</h2><span className="text-[10px] tracking-wide text-zinc-500">{state}</span></div>
              <p className="mt-3 text-sm text-zinc-500">{description}</p>
            </article>;
            return path ? <Link key={title} href={path}>{card}</Link> : <div key={title}>{card}</div>;
          })}
        </div>
      </section>
    </main>
  );
}
