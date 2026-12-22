"use client";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id?: string; role: string; content: string; meta?: string };
type Project = { id: string; name: string };
type Provider = { id: string; name: string; configured: boolean; defaultModel: string; models: { id: string; label: string }[]; status?: string };
type ProviderStatus = { providers: Provider[]; provider: string; model: string | null };
type StreamEvent = { error?: string; meta?: { provider?: string; model?: string; taskType?: string }; choices?: Array<{ delta?: { content?: string | Array<{ text?: string }> } }> };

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
  const [historyOpen, setHistoryOpen] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const activeProvider = providers.find(provider => provider.id === selectedProviderId);

  async function loadConversations() {
    const response = await fetch("/api/v1/chat", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    setConversations(data.conversations || []);
  }

  async function openConversation(id: string) {
    setError("");
    const response = await fetch("/api/v1/chat?conversationId=" + encodeURIComponent(id), { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Could not open conversation."); return; }
    setConversationId(id);
    setMessages(data.conversation.messages || []);
    setSelectedProjectId(data.conversation.projectId || "");
    setHistoryOpen(false);
  }

  function newConversation() {
    abort.current?.abort();
    setConversationId("");
    setMessages([]);
    setInput("");
    setError("");
    setSelectedProjectId("");
    setHistoryOpen(false);
  }

  useEffect(() => {
    loadConversations().catch(() => setError("Could not load chat history."));
    fetch("/api/v1/projects", { cache: "no-store" }).then(response => response.json()).then(data => setProjects(data.projects || [])).catch(() => undefined);
    fetch("/api/v1/provider/status", { cache: "no-store" }).then(response => response.json()).then((data: ProviderStatus) => {
      setProviders(data.providers || []);
      setSelectedProviderId("auto");
    }).catch(() => setError("Could not load model connections."));
    const projectId = new URLSearchParams(window.location.search).get("projectId");
    if (projectId) setSelectedProjectId(projectId);
  }, []);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || busy) return;
    setInput("");
    setError("");
    setBusy(true);
    setMessages(current => [...current, { role: "user", content }, { role: "assistant", content: "" }]);
    const controller = new AbortController();
    abort.current = controller;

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
        signal: controller.signal
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "ZULU AI could not respond. Please try again.");
      }
      const id = response.headers.get("X-Conversation-Id");
      if (id) setConversationId(id);
      const headerMeta = [
        response.headers.get("X-Zulu-Provider"),
        response.headers.get("X-Zulu-Model")
      ].filter(Boolean).join(" · ");
      if (headerMeta) setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, meta: headerMeta } : item));
      if (!response.body) throw new Error("The AI provider returned an empty response.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      const applyEvent = (payload: string) => {
        if (!payload || payload === "[DONE]") return;
        let data: StreamEvent;
        try { data = JSON.parse(payload); } catch { return; }
        if (data.error) throw new Error(data.error);
        if (data.meta) {
          const meta = [data.meta.provider, data.meta.model].filter(Boolean).join(" · ");
          if (meta) setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, meta } : item));
        }
        const delta = data.choices?.[0]?.delta?.content;
        const text = typeof delta === "string" ? delta : Array.isArray(delta) ? delta.map(part => part.text || "").join("") : "";
        if (text) {
          answer += text;
          setMessages(current => current.map((item, index) => index === current.length - 1 ? { ...item, content: answer } : item));
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        buffer = buffer.replace(/\r\n/g, "\n");
        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          for (const line of block.split("\n")) if (line.startsWith("data:")) applyEvent(line.slice(5).trim());
          boundary = buffer.indexOf("\n\n");
        }
        if (done) break;
      }
      if (!answer.trim()) throw new Error("The selected model returned no readable answer. Check the provider connection and model.");
      await loadConversations();
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") setError(err.message);
      setMessages(current => current.filter((item, index) => !(index === current.length - 1 && item.role === "assistant" && !item.content)));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  const composer = (centered = false) => (
    <form onSubmit={send} className={"zulu-composer w-full " + (centered ? "max-w-[780px]" : "max-w-[820px]")}>
      {error && <p role="alert" className="mb-3 rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-4 py-3 text-left text-sm text-rose-200">{error}</p>}
      <div className="zulu-chat-composer-wrap rounded-[24px] p-3 sm:p-4">
        <textarea
          value={input}
          onChange={event => { setInput(event.target.value); if (event.target.value.trim()) window.dispatchEvent(new Event("zulu:typing")); }}
          onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }}
          rows={centered ? 3 : 2}
          maxLength={12000}
          aria-label="Message ZULU AI"
          placeholder="Message ZULU AI…"
          className="w-full resize-none bg-transparent px-2 py-2 text-[15px] leading-6 text-zinc-100 outline-none placeholder:text-zinc-500"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] pt-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="zulu-provider">AI provider</label>
            <select id="zulu-provider" value={selectedProviderId} onChange={event => {
              const provider = providers.find(item => item.id === event.target.value);
              setSelectedProviderId(event.target.value);
              setSelectedModelId(provider?.defaultModel || "");
            }} className="zulu-chat-pill max-w-[190px] rounded-xl px-3 py-2 text-xs text-zinc-200">
              <option value="auto">Auto · recommended</option>
              {providers.filter(provider => provider.configured).map(provider => <option key={provider.id} value={provider.id}>{provider.name} · {provider.status === "verified" ? "verified" : "unverified"}</option>)}
            </select>
            {activeProvider && <>
              <label className="sr-only" htmlFor="zulu-model">Model</label>
              <select id="zulu-model" value={selectedModelId || activeProvider.defaultModel} onChange={event => setSelectedModelId(event.target.value)} className="zulu-chat-pill max-w-[190px] rounded-xl px-3 py-2 text-xs text-zinc-300">
                {activeProvider.models.map(model => <option key={model.id} value={model.id}>{model.label}</option>)}
              </select>
            </>}
            {projects.length > 0 && <select aria-label="Project context" value={selectedProjectId} onChange={event => { setSelectedProjectId(event.target.value); if (conversationId) newConversation(); }} className="zulu-chat-pill max-w-[150px] rounded-xl px-3 py-2 text-xs text-zinc-400">
              <option value="">No project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>}
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[10px] text-zinc-600 sm:block">↵ Send · ⇧↵ New line</span>
            {busy && <button type="button" onClick={() => abort.current?.abort()} className="rounded-xl border border-rose-300/20 px-3 py-2 text-xs text-rose-200">Stop</button>}
            <button disabled={busy || !input.trim()} className="zulu-action min-h-10 rounded-xl px-5 text-xs disabled:opacity-40">{busy ? "Thinking…" : "Send ↗"}</button>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] text-zinc-600">ZULU AI can make mistakes. Check important information.</p>
    </form>
  );

  return (
    <main className="zulu-chat-shell relative flex min-h-[100svh] w-full flex-col overflow-hidden">
      <header className="zulu-chat-header relative z-20 flex h-[66px] shrink-0 items-center justify-between border-b border-white/[.07] px-4 sm:px-7">
        <div className="flex items-center gap-3">
          <Link href="/workspace" className="flex items-center gap-2 text-base font-semibold tracking-[-.04em] text-zinc-100"><span className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[.08] text-violet-200">Z</span> ZULU <span className="text-violet-300">AI</span></Link>
          <span className="hidden text-xs text-zinc-600 sm:inline">/</span>
          <span className="hidden text-xs text-zinc-400 sm:inline">{messages.length ? "Conversation" : "Your AI space"}</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setHistoryOpen(true)} className="rounded-xl border border-white/[.09] bg-white/[.025] px-3 py-2 text-xs text-zinc-300 transition hover:border-violet-300/30 hover:text-white">History</button>
          <Link href="/workspace/settings#providers" className="rounded-xl border border-white/[.09] bg-white/[.025] px-3 py-2 text-xs text-zinc-300 transition hover:border-violet-300/30 hover:text-white">Models</Link>
          <button type="button" onClick={newConversation} className="rounded-xl bg-violet-300/[.12] px-3 py-2 text-xs font-medium text-violet-100 transition hover:bg-violet-300/[.2]">＋ New chat</button>
        </div>
      </header>

      {messages.length === 0 ? (
        <section className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-10 pt-8 sm:px-8">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/[.08] text-xl text-violet-200 shadow-[0_0_55px_rgba(139,92,246,.14)]">✳</div>
            <p className="zulu-kicker justify-center">THE LIVING INTELLIGENCE UNIVERSE</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-.045em] text-zinc-50 sm:text-5xl">What can I help with?</h1>
            <p className="mt-3 text-sm text-zinc-400">Ask anything. Think, explore, create and build — all in one place.</p>
          </div>
          {composer(true)}
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {["Explain a difficult idea","Help me write something","Plan a project"].map(prompt => <button key={prompt} type="button" onClick={() => setInput(prompt)} className="rounded-full border border-white/[.09] bg-white/[.025] px-4 py-2 text-xs text-zinc-400 transition hover:border-violet-300/30 hover:text-violet-100">{prompt}</button>)}
          </div>
        </section>
      ) : (
        <>
          <section className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-8 sm:px-8">
            <div className="mx-auto max-w-[820px] space-y-8 pb-8">
              {messages.map((item, index) => <article key={item.id || index} className={item.role === "user" ? "ml-auto max-w-[90%] rounded-2xl border border-violet-300/[.14] bg-violet-300/[.08] px-4 py-3 sm:max-w-[82%]" : "zulu-chat-assistant max-w-full px-1 py-2"}>
                <p className="mb-2 text-[11px] font-semibold text-violet-300">{item.role === "user" ? "You" : "ZULU AI"}</p>
                <div className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200">{item.content || (busy ? <span className="zulu-thinking-indicator" role="status" aria-label="ZULU AI is thinking"><i/><i/><i/><span>Thinking</span></span> : "")}</div>
                {item.meta && <p className="mt-2 text-[10px] text-zinc-500">{item.meta}</p>}
              </article>)}
              <div ref={bottom}/>
            </div>
          </section>
          <footer className="relative z-10 shrink-0 px-4 pb-5 pt-3 sm:px-8">{composer(false)}</footer>
        </>
      )}

      {historyOpen && <div className="fixed inset-0 z-50 flex">
        <button type="button" aria-label="Close conversation history" onClick={() => setHistoryOpen(false)} className="absolute inset-0 bg-black/65 backdrop-blur-sm"/>
        <aside className="relative z-10 flex h-full w-[min(360px,88vw)] flex-col border-r border-white/10 bg-[#0b0a13]/95 p-4 shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-zinc-100">Your conversations</h2><button type="button" onClick={() => setHistoryOpen(false)} className="rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-white/5" aria-label="Close">✕</button></div>
          <button type="button" onClick={newConversation} className="mt-5 rounded-xl border border-violet-300/20 bg-violet-300/[.08] px-4 py-3 text-left text-sm text-violet-100">＋ Start a new conversation</button>
          <nav className="mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto">
            {conversations.length ? conversations.map(item => <button key={item.id} type="button" onClick={() => openConversation(item.id)} className={"w-full rounded-xl px-3 py-3 text-left text-sm transition " + (item.id === conversationId ? "bg-violet-300/[.12] text-violet-100" : "text-zinc-400 hover:bg-white/[.05] hover:text-zinc-100")}><span className="block truncate">{item.title}</span><span className="mt-1 block text-[10px] text-zinc-600">{new Date(item.updatedAt).toLocaleDateString()}</span></button>) : <p className="px-2 py-4 text-xs text-zinc-500">Your saved conversations will appear here.</p>}
          </nav>
          <Link href="/workspace/settings" className="border-t border-white/[.08] pt-4 text-xs text-zinc-400 hover:text-violet-200">Settings & connections ↗</Link>
        </aside>
      </div>}
    </main>
  );
}
