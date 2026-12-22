import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getProviderCatalogue } from "@/lib/ai-providers";

const modules = [
  { n: "01", glyph: "◌", title: "Projects", label: "CONTEXT", desc: "Spaces for focused work, instructions and conversations.", href: "/workspace/projects" },
  { n: "02", glyph: "⌕", title: "Research", label: "DISCOVERY", desc: "Source-backed exploration across public indexes.", href: "/workspace/research" },
  { n: "03", glyph: "✳", title: "Image Studio", label: "CREATION", desc: "A portal for original visual experiments.", href: "/workspace/create" },
  { n: "04", glyph: "⟡", title: "Coding Agent", label: "ENGINEERING", desc: "Inspect repositories and propose reviewed changes.", href: "/workspace/code" },
  { n: "05", glyph: "◈", title: "Model Intelligence", label: "PROVIDERS", desc: "Configure, test and compare your AI connections.", href: "/workspace/settings" },
  { n: "06", glyph: "◎", title: "Trust Panel", label: "TRANSPARENCY", desc: "Inspect measured service status and privacy controls.", href: "/workspace/trust" },
  { n: "07", glyph: "✣", title: "Memory", label: "PERSONAL CONTEXT", desc: "Control what ZULU is allowed to remember.", href: "/workspace/memory" },
  { n: "08", glyph: "⌘", title: "Settings", label: "CONTROL ROOM", desc: "Account, integrations, privacy and editor setup.", href: "/workspace/settings" }
];

export default async function Workspace() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const providers = getProviderCatalogue();
  const configuredProviders = providers.filter(provider => provider.configured);
  return (
    <main className="min-h-screen overflow-hidden px-5 pb-20 pt-6 sm:px-9">
      <header className="mx-auto flex max-w-7xl items-center justify-between border-b border-white/[.08] pb-5">
        <Link href="/" className="text-lg font-semibold tracking-[-.04em]">ZULU <span className="text-violet-300">AI</span></Link>
        <div className="flex items-center gap-4">
          <Link href="/workspace/trust" className="hidden text-[10px] tracking-[.15em] text-zinc-500 transition hover:text-violet-200 sm:block">SYSTEM STATUS ↗</Link>
          <form action="/api/v1/auth/logout" method="post"><button className="min-h-10 rounded-full border border-white/10 px-4 text-xs text-zinc-400 transition hover:border-violet-300/30 hover:text-zinc-100">Sign out</button></form>
        </div>
      </header>

      <section className="mx-auto max-w-7xl pt-12 sm:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="zulu-kicker">THE OBSERVATORY / PRIVATE ACCESS</p>
            <h1 className="zulu-display mt-4 text-5xl leading-none sm:text-7xl">Welcome back<span className="text-violet-300">.</span></h1>
            <p className="mt-4 text-sm text-zinc-400">Your space for thinking, discovering, creating and building.</p>
          </div>
          <div className="zulu-glass-panel min-w-[210px] rounded-2xl px-4 py-3">
            <p className="zulu-kicker">PROVIDER SIGNAL</p>
            <div className="mt-2 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,.5)]"/><span className="text-xs text-amber-100">{configuredProviders.length} configured · verification needed</span></div>
            <Link href="/workspace/settings" className="mt-2 inline-block text-[10px] text-violet-200 underline decoration-violet-300/30 underline-offset-4">Open Model Intelligence →</Link>
          </div>
        </div>

        <Link href="/workspace/chat" className="zulu-glass-panel group relative mt-9 flex min-h-[190px] flex-col justify-between overflow-hidden rounded-[26px] p-6 transition hover:border-violet-300/35 sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border border-violet-300/15 shadow-[0_0_100px_rgba(91,33,245,.1)] transition duration-700 group-hover:scale-110"/>
          <div className="relative flex items-start justify-between gap-4">
            <div><p className="zulu-kicker">PORTAL 00 / CORE INTELLIGENCE</p><h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">Enter the conversation.</h2><p className="mt-2 max-w-lg text-xs leading-6 text-zinc-400">Continue a thought, start a new thread or work with the model you choose.</p></div>
            <span className="text-3xl text-violet-200 transition group-hover:translate-x-1 group-hover:-translate-y-1">↗</span>
          </div>
          <span className="relative mt-6 inline-flex w-fit items-center gap-2 text-xs font-semibold text-violet-200">Open intelligence <span>→</span></span>
        </Link>

        <div className="mb-5 mt-12 flex flex-wrap items-end justify-between gap-3">
          <div><p className="zulu-kicker">EXPLORE THE DIMENSIONS</p><h2 className="mt-2 text-xl font-semibold text-zinc-100">Your universe, your tools.</h2></div>
          <span className="text-[10px] tracking-wider text-zinc-600">08 DESTINATIONS</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map(item => <Link key={item.n} href={item.href} className="zulu-module group min-h-[178px] rounded-2xl p-5">
            <div className="flex items-center justify-between"><span className="font-mono text-[9px] tracking-[.18em] text-violet-300/70">{item.n} / {item.label}</span><span className="text-lg text-violet-200/70 transition group-hover:-translate-y-1 group-hover:rotate-12 group-hover:text-cyan-200">{item.glyph}</span></div>
            <h3 className="mt-9 text-base font-medium text-zinc-100">{item.title}</h3>
            <p className="mt-2 max-w-[250px] text-xs leading-5 text-zinc-500">{item.desc}</p>
            <span className="absolute bottom-5 right-5 text-xs text-violet-200/45 transition group-hover:translate-x-1 group-hover:text-violet-200">↗</span>
          </Link>)}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[.07] pt-5 text-[10px] tracking-wider text-zinc-600">
          <span>SESSION: {user.name || "ZULU MEMBER"}</span><span>PRIVATE EARLY ACCESS · BUILDING IN PUBLIC, SAFELY</span>
        </div>
      </section>
    </main>
  );
}
