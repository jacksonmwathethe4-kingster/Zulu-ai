"use client";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id?: string; role: string; content: string; meta?: string };
type Project = { id: string; name: string };
type Provider = { id: string; name: string; configured: boolean; defaultModel: string; models: {id:string;label:string}[]; status?: string };
type ProviderStatus = { providers: Provider[]; provider: string; model: string | null };

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState("auto");
  const [selectedModelId, setSelectedModelId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const activeProvider = providers.find(provider => provider.id === selectedProviderId);
  const activeModel = activeProvider?.models.find(model => model.id === selectedModelId);

  async function loadConversations() {
    const response = await fetch("/api/v1/chat", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    setConversations(data.conversations || []);
  }
  async function openConversation(id: string) {
    setError("");
    setConversationId(id);
    const response = await fetch("/api/v1/chat?conversationId=" + encodeURIComponent(id), { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Could not open conversation."); return; }
    setMessages(data.conversation.messages || []);
    setSelectedProjectId(data.conversation.projectId || "");
  }
  useEffect(() => {
    loadConversations().catch(() => setError("Could not load chat history."));
    fetch("/api/v1/projects", { cache: "no-store" }).then(r => r.json()).then(data => setProjects(data.projects || [])).catch(() => undefined);
    fetch("/api/v1/provider/status", { cache: "no-store" }).then(r => r.json()).then((data: ProviderStatus) => {
      setProviders(data.providers || []);
      setSelectedProviderId("auto");
      setSelectedModelId("");
    }).catch(() => setError("Could not load model catalogue."));
    const projectId = new URLSearchParams(window.location.search).get("projectId");
    if (projectId) setSelectedProjectId(projectId);
  }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || busy) return;
    if (!selectedProviderId) { setError("Choose Auto or a configured provider."); return; }
    setInput("");
    setError("");
    setBusy(true);
    setMessages(current => [...current, { role: "user", content }, { role: "assistant", content: "" }]);
    abort.current = new AbortController();
    try {
      const response = await fetch("/api/v1/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          providerId: selectedProviderId,
          ...(selectedProviderId !== "auto" && selectedModelId ? { modelId: selectedModelId } : {}),
          ...(conversationId ? { conversationId } : {}),
          ...(selectedProjectId ? { projectId: selectedProjectId } : {})
        }),
        signal: abort.current.signal
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "ZULU AI could not respond.");
      }
      const id = response.headers.get("X-Conversation-Id");
      if (id && id !== conversationId) setConversationId(id);
      const routeMeta = [
        response.headers.get("X-Zulu-Provider"),
        response.headers.get("X-Zulu-Model"),
        response.headers.get("X-Zulu-Route") === "manual" ? "manual selection" : response.headers.get("X-Zulu-Route")
      ].filter(Boolean).join(" · ");
      setMessages(current => current.map((item, index) =>
        index === current.length - 1 ? { ...item, meta: routeMeta } : item
      ));
      if (!response.body) throw new Error("The provider returned an empty response.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let split = buffer.indexOf("\n");
        while (split !== -1) {
          const line = buffer.slice(0, split).trim();
          buffer = buffer.slice(split + 1);
          if (line.startsWith("data:")) {
            const payload = line.slice(5).trim();
            if (payload && payload !== "[DONE]") {
              let data: { error?: string; meta?: { provider?: string; model?: string; taskType?: string }; choices?: Array<{ delta?: { content?: string } }> };
              try { data = JSON.parse(payload); } catch { continue; }
              if (typeof data.error === "string") throw new Error(data.error);
              if (data.meta) {
                const routeMeta = [data.meta.provider, data.meta.model, data.meta.taskType === "manual" ? "manual selection" : data.meta.taskType].filter(Boolean).join(" · ");
                setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, meta: routeMeta } : item));
              }
              const delta = data.choices?.[0]?.delta?.content;
              if (typeof delta === "string") {
                answer += delta;
                setMessages(current => current.map((item, index) =>
                  index === current.length - 1 ? { ...item, content: answer } : item
                ));
              }
            }
          }
          split = buffer.indexOf("\n");
        }
      }
      buffer += decoder.decode();
      const finalLine = buffer.trim();
      if (finalLine.startsWith("data:")) {
        const payload = finalLine.slice(5).trim();
        if (payload && payload !== "[DONE]") {
          let data: { error?: string; meta?: { provider?: string; model?: string; taskType?: string }; choices?: Array<{ delta?: { content?: string } }> };
          try { data = JSON.parse(payload); } catch { throw new Error("The response stream ended with an incomplete event. Please retry."); }
          if (typeof data.error === "string") throw new Error(data.error);
          if (data.meta) {
            const routeMeta = [data.meta.provider, data.meta.model, data.meta.taskType === "manual" ? "manual selection" : data.meta.taskType].filter(Boolean).join(" · ");
            setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, meta: routeMeta } : item));
          }
          const delta = data.choices?.[0]?.delta?.content;
          if (typeof delta === "string") {
            answer += delta;
            setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, content: answer } : item));
          }
        }
      }
      if (!answer.trim()) setError("The selected model returned no readable answer. Please retry.");
      await loadConversations();
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") setError(err.message);
      setMessages(current => current.filter((item, index) => !(index === current.length - 1 && item.role === "assistant" && !item.content)));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  return (
    <main className="zulu-chat-shell flex min-h-screen">
      <aside className="zulu-chat-sidebar hidden w-72 shrink-0 border-r border-white/10 bg-white/[0.02] p-4 md:flex md:flex-col">
        <Link href="/workspace" className="text-lg font-semibold">ZULU <span className="text-violet-400">AI</span></Link>
        <button onClick={() => { setConversationId(""); setMessages([]); setError(""); }} className="mt-8 rounded-xl border border-white/10 px-4 py-3 text-left text-sm hover:bg-white/5">＋ New conversation</button>
        <p className="mb-2 mt-8 text-[11px] uppercase tracking-widest text-zinc-500">Recent conversations</p>
        <nav className="space-y-1 overflow-y-auto">
          {conversations.map(item => <button key={item.id} onClick={() => openConversation(item.id)} className={"w-full truncate rounded-lg px-3 py-2 text-left text-sm " + (item.id === conversationId ? "bg-violet-500/15 text-violet-200" : "text-zinc-400 hover:bg-white/5")}>{item.title}</button>)}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4 text-xs text-zinc-500">Model: {selectedProviderId === "auto" ? "Automatic routing" : activeProvider?.name || "Not configured"}{activeModel ? " · " + activeModel.label : ""}</div>
      </aside>
      <section className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="zulu-chat-header flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-7">
          <div><Link href="/workspace" className="text-xs text-zinc-500 md:hidden">← Workspace</Link><p className="zulu-kicker text-[9px]">PORTAL 00 / CORE INTELLIGENCE</p><h1 className="mt-1 font-medium">Intelligence</h1></div>
          <Link href="/workspace/settings" className="text-xs text-violet-300">Connections ↗</Link>
        </header>
        <div className="zulu-chat-scroll flex-1 overflow-y-auto px-4 py-8 sm:px-8">
          {messages.length === 0 ? <div className="zulu-chat-empty mx-auto mt-16 max-w-2xl text-center">
            <div className="zulu-chat-empty-mark">✳</div>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight">What are we thinking about?</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-zinc-400">Choose a configured model, then ask ZULU AI anything. Your private chat history is saved.</p>
            <div className="mt-7 rounded-2xl border border-violet-400/20 bg-violet-400/[0.04] p-4 text-left text-sm text-violet-100/80">Your AI workspace is ready. Send a message to begin.</div>
          </div> : <div className="mx-auto max-w-3xl space-y-7">
            {messages.map((item,index) => <article key={item.id || index} className={item.role === "user" ? "zulu-chat-user ml-auto max-w-[88%] rounded-2xl px-4 py-3" : "zulu-chat-assistant max-w-full px-1 py-2"}>
              <p className="mb-2 text-xs font-medium text-violet-300">{item.role === "user" ? "You" : "ZULU AI"}</p>
              <div className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200">{item.content || (busy ? <span className="zulu-thinking-indicator" role="status" aria-label="ZULU AI is thinking"><i/><i/><i/><span>Thinking</span></span> : "")}</div>
              {item.meta && <p className="mt-2 text-[10px] text-zinc-500">Route: {item.meta}</p>}
            </article>)}
            <div ref={bottom}/>
          </div>}
          {error && <p role="alert" className="mx-auto mt-6 max-w-3xl rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-sm text-rose-200">{error}</p>}
        </div>
        <form onSubmit={send} className="mx-auto w-full max-w-4xl px-4 pb-5 sm:px-8">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <label htmlFor="model-provider" className="text-xs text-zinc-500">Provider</label>
            <select id="model-provider" value={selectedProviderId} onChange={event => {
              const provider = providers.find(item => item.id === event.target.value);
              setSelectedProviderId(event.target.value);
              setSelectedModelId(provider?.defaultModel || "");
            }} className="zulu-chat-pill max-w-[190px] rounded-lg px-3 py-2 text-xs text-zinc-200">
              <option value="auto">Auto · task-based</option>
              {providers.filter(provider => provider.configured).map(provider => <option key={provider.id} value={provider.id}>{provider.name} · {provider.status === "verified" ? "verified" : provider.status === "unavailable" ? "unavailable" : "unverified"}</option>)}
              {!providers.some(provider => provider.configured) && <option value="" disabled>No manual provider configured</option>}
            </select>
            <label htmlFor="model-choice" className="text-xs text-zinc-500">Model</label>
            <select id="model-choice" value={selectedModelId} onChange={event => setSelectedModelId(event.target.value)} disabled={!activeProvider} className="zulu-chat-pill max-w-[210px] rounded-lg px-3 py-2 text-xs text-zinc-200 disabled:opacity-50">
              {activeProvider?.models.map(model => <option key={model.id} value={model.id}>{model.label}</option>)}
            </select>
          </div>
          {projects.length > 0 && <div className="mb-2 flex items-center gap-2"><label htmlFor="project-context" className="text-xs text-zinc-500">Project context</label><select id="project-context" value={selectedProjectId} onChange={event => { setSelectedProjectId(event.target.value); setConversationId(""); setMessages([]); setError(""); }} className="zulu-chat-pill max-w-[230px] rounded-lg px-3 py-2 text-xs text-zinc-300"><option value="">No project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></div>}
          <div className="zulu-chat-composer-wrap p-2">
            <textarea value={input} onChange={event => { setInput(event.target.value); if (event.target.value.trim()) window.dispatchEvent(new Event("zulu:typing")); }} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={2} maxLength={12000} placeholder="Message ZULU AI…" className="w-full resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-zinc-600"/>
            <div className="flex items-center justify-between px-2 pb-1">
              <span className="text-[11px] text-zinc-600">Enter to send · Shift + Enter for a new line</span>
              <div className="flex items-center gap-2">{busy && <button type="button" onClick={() => abort.current?.abort()} className="min-h-9 rounded-xl border border-rose-300/20 px-3 text-xs text-rose-200">Stop</button>}<button disabled={busy || !input.trim() || !selectedProviderId} className="zulu-action min-h-9 rounded-xl px-4 text-xs disabled:opacity-40">{busy ? "Thinking…" : "Send ↗"}</button></div>
            </div>
          </div>
        </form>
      </section>
    </main>
  );
}
