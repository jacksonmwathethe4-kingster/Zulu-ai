import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
export default async function Workspace() {
  const user=await getCurrentUser();
  if(!user) redirect("/login");
  const modules=[
    ["Intelligence","NOT BUILT","AI conversations will live here."],
    ["Projects","NOT BUILT","Organise chats, files and context."],
    ["Research","NOT BUILT","Source-backed research workspace."],
    ["Create","NOT BUILT","Image generation workspace."],
    ["Code","NOT BUILT","Your software development workspace."],
    ["Connect","NOT BUILT","Configure model providers."]
  ];
  return (
    <main className="min-h-screen p-5 sm:p-8">
      <header className="flex items-center justify-between border-b border-white/10 pb-5">
        <Link href="/" className="text-xl font-semibold">ZULU <span className="text-violet-400">AI</span></Link>
        <form action="/api/v1/auth/logout" method="post"><button className="text-sm text-zinc-400">Sign out</button></form>
      </header>
      <section className="mx-auto max-w-5xl py-16">
        <p className="text-sm text-violet-300">PRIVATE WORKSPACE</p>
        <h1 className="mt-3 text-4xl font-semibold">Welcome{user.name ? ", "+user.name : ""}.</h1>
        <p className="mt-3 text-zinc-400">Your ZULU AI foundation is online. Intelligence features are being built in the next phase.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(([title,state,description])=>(
            <article key={title} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-medium">{title}</h2>
                <span className="text-[10px] tracking-wide text-zinc-500">{state}</span>
              </div>
              <p className="mt-3 text-sm text-zinc-500">{description}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
