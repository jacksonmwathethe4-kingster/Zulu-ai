import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

export default async function Home() {
  const user = await getCurrentUser();
  const destination = user ? "/workspace/chat" : "/login";
  const tools = [
    { href: "/workspace/chat", icon: "◌", title: "Chat & intelligence", description: "Ask questions, think through ideas and research the web." },
    { href: "/workspace/create", icon: "✳", title: "Make images", description: "Turn your ideas into original images." },
    { href: "/workspace/code", icon: "⌘", title: "Build with code", description: "Work on code, projects and repositories." }
  ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 pb-16 pt-6 sm:px-8">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-lg font-semibold tracking-[-.04em] text-zinc-100">ZULU <span className="text-violet-300">AI</span></Link>
        <Link href={destination} className="rounded-full border border-violet-300/25 bg-violet-300/[.08] px-4 py-2.5 text-xs font-medium text-violet-100 transition hover:bg-violet-300/[.14]">{user ? "Open ZULU AI ↗" : "Sign in ↗"}</Link>
      </header>

      <section className="flex flex-1 flex-col justify-center py-20">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-300">Your AI assistant</p>
        <h1 className="mt-5 max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-.065em] text-white sm:text-7xl">
          One place for <span className="bg-gradient-to-r from-violet-200 to-blue-300 bg-clip-text text-transparent">everything you create.</span>
        </h1>
        <p className="mt-6 max-w-xl text-sm leading-7 text-zinc-400 sm:text-base">
          Talk, research, make images and build software. Simple tools, one conversation-first workspace.
        </p>
        <div className="mt-9">
          <Link href={destination} className="zulu-action">{user ? "Start chatting" : "Get started"} <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="ZULU AI tools">
        {tools.map((tool, index) => (
          <Link key={tool.href} href={user ? tool.href : "/login"} className="group rounded-2xl border border-white/[.09] bg-white/[.025] p-5 transition hover:-translate-y-1 hover:border-violet-300/30 hover:bg-violet-300/[.045]">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-violet-300/20 bg-violet-300/[.08] text-lg text-violet-200">{tool.icon}</span>
            <h2 className="mt-7 text-base font-semibold text-zinc-100">{tool.title}</h2>
            <p className="mt-2 text-xs leading-6 text-zinc-500">{tool.description}</p>
            <span className="mt-5 block text-xs text-violet-200/70 transition group-hover:text-violet-100">Open tool ↗</span>
          </Link>
        ))}
      </section>
      <footer className="mt-12 border-t border-white/[.07] pt-5 text-[10px] text-zinc-600">ZULU AI · Chat, images and code.</footer>
    </main>
  );
}
