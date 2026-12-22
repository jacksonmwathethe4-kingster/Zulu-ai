"use client";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
type Memory = { id: string; content: string; updatedAt: string };
export default function MemoryPage() {
  const [enabled,setEnabled]=useState(false);
  const [items,setItems]=useState<Memory[]>([]);
  const [content,setContent]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [editingId,setEditingId]=useState("");
  const [editingContent,setEditingContent]=useState("");
  async function refresh() {
    const response=await fetch("/api/v1/memory",{cache:"no-store"});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"Could not load memory.");
    setEnabled(data.enabled); setItems(data.memories||[]);
  }
  useEffect(()=>{refresh().catch(error=>setMessage(error.message));},[]);
  async function toggle(value:boolean) {
    setBusy(true); setMessage("");
    try {
      const response=await fetch("/api/v1/memory/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled:value})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Could not update memory.");
      setEnabled(data.enabled);
    } catch(error) {setMessage(error instanceof Error?error.message:"Could not update memory.");}
    finally {setBusy(false);}
  }
  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!content.trim()||busy||!enabled)return;
    setBusy(true); setMessage("");
    try {
      const response=await fetch("/api/v1/memory",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Could not save memory.");
      setContent(""); await refresh(); setMessage("Saved. ZULU AI can use this when memory is enabled.");
    } catch(error) {setMessage(error instanceof Error?error.message:"Could not save memory.");}
    finally {setBusy(false);}
  }
  async function saveEdit(id:string) {
    setBusy(true); setMessage("");
    try {
      const response=await fetch("/api/v1/memory",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,content:editingContent})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Could not update memory.");
      setEditingId(""); setEditingContent(""); await refresh();
    } catch(error) {setMessage(error instanceof Error?error.message:"Could not update memory.");}
    finally {setBusy(false);}
  }
  async function remove(id:string) {
    setBusy(true); setMessage("");
    try {
      const response=await fetch("/api/v1/memory",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Could not delete memory.");
      setItems(current=>current.filter(item=>item.id!==id));
    } catch(error) {setMessage(error instanceof Error?error.message:"Could not delete memory.");}
    finally {setBusy(false);}
  }
  return <main className="zulu-page min-h-screen px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/workspace" className="text-sm text-zinc-500">← Workspace</Link>
      <p className="zulu-kicker mt-8">PORTAL 06 / PERSONAL CONTEXT</p>
      <h1 className="mt-2 text-3xl font-semibold">Your memory</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-400">Memory is optional and starts off. ZULU AI only stores something when you deliberately save it here. It never silently turns chat messages into long-term memory.</p>
      <section className="mt-7 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex items-center justify-between gap-4">
          <div><h2 className="font-medium">Use saved memory in conversations</h2><p className="mt-1 text-xs text-zinc-500">Turn off to stop adding saved items to AI context.</p></div>
          <button disabled={busy} onClick={()=>toggle(!enabled)} className={"rounded-xl px-4 py-2 text-sm font-medium "+(enabled?"bg-emerald-500/15 text-emerald-200":"bg-white/10 text-zinc-300")}>{enabled?"ON":"OFF"}</button>
        </div>
      </section>
      <form onSubmit={save} className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <label className="text-sm font-medium" htmlFor="memory-content">Save something for ZULU AI to remember</label>
        <textarea id="memory-content" value={content} onChange={event=>setContent(event.target.value)} maxLength={1000} rows={3} placeholder="Example: I prefer short, practical explanations." className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm outline-none focus:border-violet-400"/>
        <div className="mt-3 flex items-center justify-between"><span className="text-xs text-zinc-600">{content.length}/1000</span><button disabled={busy||!enabled||!content.trim()} className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40">Save memory</button></div>
        {!enabled&&<p className="mt-3 text-xs text-amber-200">Turn memory on before saving.</p>}
      </form>
      <section className="mt-7">
        <h2 className="font-medium">Saved items ({items.length})</h2>
        <div className="mt-3 space-y-3">
          {items.length===0?<p className="rounded-xl border border-white/10 p-4 text-sm text-zinc-500">Nothing saved yet.</p>:items.map(item=><article key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            {editingId===item.id?<><textarea value={editingContent} onChange={event=>setEditingContent(event.target.value)} maxLength={1000} rows={3} className="w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm"/><div className="mt-3 flex justify-end gap-3"><button type="button" onClick={()=>setEditingId("")} className="text-xs text-zinc-400">Cancel</button><button type="button" disabled={busy||!editingContent.trim()} onClick={()=>saveEdit(item.id)} className="text-xs text-violet-200">Save changes</button></div></>:<div className="flex items-start justify-between gap-4"><p className="whitespace-pre-wrap text-sm leading-6 text-zinc-200">{item.content}</p><div className="flex shrink-0 gap-3"><button disabled={busy} onClick={()=>{setEditingId(item.id);setEditingContent(item.content);}} className="text-xs text-violet-200">Edit</button><button disabled={busy} onClick={()=>remove(item.id)} className="text-xs text-rose-300">Delete</button></div></div>}
          </article>) }
        </div>
      </section>
      {message&&<p role="status" className="mt-5 text-sm text-zinc-300">{message}</p>}
    </div>
  </main>;
}
