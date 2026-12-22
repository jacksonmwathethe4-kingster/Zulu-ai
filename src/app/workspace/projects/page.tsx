"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Project = {
  id: string;
  name: string;
  instructions: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { conversations: number };
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/v1/projects", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load projects.");
    setProjects(data.projects || []);
    setEditing(Object.fromEntries((data.projects || []).map((p: Project) => [p.id, p.instructions || ""])));
  }

  useEffect(() => { load().catch(e => setError(e.message)); }, []);

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/v1/projects", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), instructions })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create project.");
      setName(""); setInstructions(""); setNotice("Project created.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create project."); }
    finally { setBusy(false); }
  }

  async function saveInstructions(project: Project) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/v1/projects", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: project.id, instructions: editing[project.id] || "" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save instructions.");
      setNotice("Project instructions saved.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save instructions."); }
    finally { setBusy(false); }
  }

  async function renameProject(project: Project) {
    const next = window.prompt("New project name", project.name);
    if (!next?.trim() || next.trim() === project.name) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/v1/projects", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: project.id, name: next.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not rename project.");
      setNotice("Project renamed."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not rename project."); }
    finally { setBusy(false); }
  }

  async function deleteProject(project: Project) {
    if (!window.confirm("Delete this project? Its conversations will remain in your chat history, but will no longer belong to a project.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/v1/projects?id=" + encodeURIComponent(project.id), { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete project.");
      setNotice("Project deleted."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete project."); }
    finally { setBusy(false); }
  }

  return (
    <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs tracking-[0.2em] text-violet-300">PORTAL 01 / PROJECT CONTEXT</p><h1 className="mt-2 text-3xl font-semibold">Projects</h1><p className="mt-2 text-sm text-zinc-400">Give each project its own instructions and conversations.</p></div>
          <Link href="/workspace/chat" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-200 hover:bg-white/5">Open intelligence →</Link>
        </div>

        <form onSubmit={createProject} className="mt-8 rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-5">
          <h2 className="font-medium">Create a project</h2>
          <label className="mt-4 block text-xs text-zinc-400">Project name</label>
          <input value={name} onChange={e => setName(e.target.value)} maxLength={100} required placeholder="e.g. My startup" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-violet-400/50"/>
          <label className="mt-4 block text-xs text-zinc-400">Project instructions <span className="text-zinc-600">(optional)</span></label>
          <textarea value={instructions} onChange={e => setInstructions(e.target.value)} maxLength={4000} rows={3} placeholder="Tell ZULU AI what this project is about, your goals, preferences and constraints…" className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none focus:border-violet-400/50"/>
          <button disabled={busy || !name.trim()} className="mt-4 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40">{busy ? "Working…" : "Create project"}</button>
        </form>

        {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 p-3 text-sm text-rose-200">{error}</p>}
        {notice && <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>}

        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-medium">Your projects</h2><span className="text-xs text-zinc-500">{projects.length} total</span></div>
          {projects.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center"><p className="text-sm text-zinc-400">No projects yet.</p><p className="mt-1 text-xs text-zinc-600">Create one above to give your conversations a shared context.</p></div> :
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map(project => <article key={project.id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                <div className="flex items-start justify-between gap-3"><div><h3 className="font-medium">{project.name}</h3><p className="mt-1 text-xs text-zinc-500">{project._count?.conversations || 0} conversations</p></div><span className="rounded-full border border-violet-400/20 px-2.5 py-1 text-[10px] text-violet-200">PRIVATE</span></div>
                <label className="mt-5 block text-xs text-zinc-400">Project instructions</label>
                <textarea value={editing[project.id] ?? ""} onChange={e => setEditing(current => ({ ...current, [project.id]: e.target.value }))} maxLength={4000} rows={4} placeholder="What should ZULU AI know when working in this project?" className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-violet-400/50"/>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link href={"/workspace/chat?projectId=" + encodeURIComponent(project.id)} className="rounded-xl bg-violet-500 px-3 py-2 text-xs font-medium text-white">Chat in project →</Link>
                  <button onClick={() => saveInstructions(project)} disabled={busy} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-300 disabled:opacity-40">Save instructions</button>
                  <button onClick={() => renameProject(project)} disabled={busy} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-400 disabled:opacity-40">Rename</button>
                  <button onClick={() => deleteProject(project)} disabled={busy} className="rounded-xl border border-rose-400/20 px-3 py-2 text-xs text-rose-300 disabled:opacity-40">Delete</button>
                </div>
              </article>)}
            </div>
          }
        </section>
      </div>
    </main>
  );
}
