import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
export default async function Home() {
  const user = await getCurrentUser();
  const destination = user ? "/workspace" : "/login";
  return (
    <main className="min-h-screen px-5 py-8 sm:px-10">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <Link href="/" className="text-xl font-semibold tracking-tight">ZULU <span className="text-violet-400">AI</span></Link>
        <div className="text-xs text-zinc-500">PRIVATE EARLY ACCESS</div>
      </header>
      <section className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center">
        <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/5 px-3 py-1.5 text-xs text-violet-200">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-400" /> A new kind of AI workspace
        </div>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] sm:text-7xl">
          Think beyond the limits of <span className="bg-gradient-to-r from-violet-300 to-blue-300 bg-clip-text text-transparent">one model.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
          Conversation, research, creation and code — brought together in one intelligent workspace.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href={destination} className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-400">
            {user ? "Open workspace" : "Tester sign in"}
          </Link>
          <a href="#modules" className="rounded-xl border border-white/10 px-5 py-3 text-sm text-zinc-200 hover:bg-white/5">Explore the workspace</a>
        </div>
        <div id="modules" className="mt-20 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[["01","Intelligence","A focused space for conversations."],["02","Research","Evidence-led discovery and reports."],["03","Create","A home for generated visuals."],["04","Code","A thoughtful software companion."]].map(([number,title,description]) => (
            <article key={number} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
              <div className="text-xs text-violet-300">{number}</div>
              <h2 className="mt-8 text-lg font-medium">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-500">{description}</p>
            </article>
          ))}
        </div>
        <p className="mt-8 text-xs text-zinc-600">Private early access · A growing workspace for conversation, research, creation and code.</p>
      </section>
    </main>
  );
}
