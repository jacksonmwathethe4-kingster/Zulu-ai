import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

const destinations = [
  { number: "01", icon: "◌", title: "Intelligence", detail: "A conversation space for thinking across models.", href: "/workspace/chat", tag: "CHAT" },
  { number: "02", icon: "⌘", title: "Projects", detail: "Give your work its own context and memory.", href: "/workspace/projects", tag: "WORKSPACES" },
  { number: "03", icon: "⌕", title: "Research", detail: "Explore ideas with traceable source records.", href: "/workspace/research", tag: "DISCOVERY" },
  { number: "04", icon: "✳", title: "Image Studio", detail: "Turn imagination into original visual work.", href: "/workspace/create", tag: "CREATE" },
  { number: "05", icon: "⟡", title: "Coding Agent", detail: "Inspect repositories and review changes safely.", href: "/workspace/code", tag: "BUILD" },
  { number: "06", icon: "◈", title: "Model Intelligence", detail: "Choose providers, test connections and compare.", href: "/workspace/settings", tag: "CONTROL" },
  { number: "07", icon: "◎", title: "Trust & Privacy", detail: "See real system status and manage your data.", href: "/workspace/trust", tag: "TRANSPARENCY" },
  { number: "08", icon: "✣", title: "Memory", detail: "Keep only the details you deliberately save.", href: "/workspace/memory", tag: "PERSONAL" }
];

export default async function Home() {
  const user = await getCurrentUser();
  const destination = user ? "/workspace" : "/login";
  return (
    <main className="min-h-screen overflow-hidden px-5 pb-20 pt-6 sm:px-9">
      <header className="mx-auto flex max-w-7xl items-center justify-between">
        <Link href="/" className="text-lg font-semibold tracking-[-0.04em]">ZULU <span className="text-violet-300">AI</span></Link>
        <div className="flex items-center gap-4">
          <span className="hidden text-[10px] tracking-[.22em] text-zinc-600 sm:block">INTELLIGENCE · IN MOTION</span>
          <Link href={destination} className="rounded-full border border-violet-300/25 bg-violet-300/[.07] px-4 py-2.5 text-xs font-medium text-violet-100 transition hover:border-violet-300/50 hover:bg-violet-300/[.12]">{user ? "Enter workspace ↗" : "Sign in ↗"}</Link>
        </div>
      </header>

      <section className="relative mx-auto flex min-h-[74vh] max-w-7xl flex-col justify-center py-16 sm:py-24">
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[min(78vw,700px)] w-[min(78vw,700px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-300/[.07] shadow-[0_0_140px_rgba(91,33,245,.09)]" />
        <div className="zulu-kicker flex items-center gap-3"><span className="h-px w-8 bg-violet-300/70" /> THE LIVING INTELLIGENCE UNIVERSE <span className="h-px w-8 bg-violet-300/30" /></div>
        <h1 className="zulu-display mt-7 max-w-5xl text-[clamp(3.4rem,11vw,8.8rem)] leading-[.88]">
          Think in<br/><span className="bg-gradient-to-r from-violet-200 via-indigo-200 to-cyan-200 bg-clip-text text-transparent">another dimension.</span>
        </h1>
        <p className="mt-8 max-w-xl text-sm leading-7 text-zinc-300/75 sm:text-base">
          One universe for conversation, research, creation and code. Move between intelligence tools without losing the thread of your work.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link href={destination} className="zulu-action">{user ? "Enter ZULU AI" : "Enter the universe"} <span aria-hidden="true">↗</span></Link>
          <a href="#universe-map" className="inline-flex min-h-[46px] items-center rounded-[14px] border border-white/10 bg-white/[.035] px-5 text-xs text-zinc-300 transition hover:border-violet-300/30 hover:bg-white/[.07]">Explore the universe ↓</a>
        </div>
        <div className="mt-16 flex flex-wrap items-center gap-x-8 gap-y-3 text-[9px] tracking-[.2em] text-zinc-600">
          <span>01 / THINK</span><span>02 / DISCOVER</span><span>03 / CREATE</span><span>04 / BUILD</span>
          <span className="ml-auto flex items-center gap-2 text-cyan-200/70"><i className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" /> INTERACTIVE WORLD</span>
        </div>
      </section>

      <section id="universe-map" className="mx-auto max-w-7xl scroll-mt-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="zulu-kicker">THE OBSERVATORY</p><h2 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">Choose your destination.</h2></div>
          <p className="max-w-sm text-xs leading-6 text-zinc-500">Every portal opens a real workspace. Availability and provider status are shown honestly inside each section.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map(item => <Link key={item.number} href={user ? item.href : "/login"} className="zulu-module group min-h-[190px] rounded-2xl p-5">
            <div className="flex items-center justify-between"><span className="font-mono text-[10px] text-violet-300/70">{item.number} / {item.tag}</span><span className="text-lg text-violet-200/70 transition duration-300 group-hover:-translate-y-1 group-hover:rotate-12 group-hover:text-cyan-200">{item.icon}</span></div>
            <h3 className="mt-10 text-base font-medium text-zinc-100">{item.title}</h3>
            <p className="mt-2 text-xs leading-5 text-zinc-500">{item.detail}</p>
            <span className="absolute bottom-5 right-5 text-xs text-violet-200/50 transition group-hover:translate-x-1 group-hover:text-violet-200">↗</span>
          </Link>)}
        </div>
      </section>
      <footer className="mx-auto mt-16 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-white/[.07] pt-6 text-[10px] tracking-wider text-zinc-600">
        <span>ZULU AI · A LIVING INTELLIGENCE WORKSPACE</span><span>PRIVATE EARLY ACCESS</span>
      </footer>
    </main>
  );
}
