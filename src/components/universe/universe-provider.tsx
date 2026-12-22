"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Component, useEffect, useRef, useState } from "react";

type Quality = "high" | "balanced" | "lite";
const Scene = dynamic(() => import("./universe-scene"), { ssr: false, loading: () => null });
const primary = [
  { href: "/workspace/chat", icon: "◌", label: "Chat" },
  { href: "/workspace/projects", icon: "⌘", label: "Projects" },
  { href: "/workspace/research", icon: "⌕", label: "Research" },
  { href: "/workspace/create", icon: "✳", label: "Image Studio" }
];
type BoundaryProps = { children: React.ReactNode; onError: () => void };
class UniverseBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const secondary = [
  { href: "/workspace/code", label: "Coding Agent" },
  { href: "/workspace/settings#providers", label: "Model Intelligence" },
  { href: "/workspace/settings#integrations", label: "Integrations" },
  { href: "/workspace/memory", label: "Memory" },
  { href: "/workspace/trust", label: "Trust & Privacy" },
  { href: "/workspace/settings#settings", label: "Settings" }
];

const mobilePrimary = [
  { href: "/workspace/chat", icon: "◌", label: "Chat" },
  { href: "/workspace/research", icon: "⌕", label: "Research" },
  { href: "/workspace/create", icon: "✳", label: "Create" },
  { href: "/workspace/code", icon: "⟡", label: "Code" }
];

const mobileMore = [
  { href: "/workspace/projects", label: "Projects" },
  ...secondary
];

export default function UniverseProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const inWorkspace = pathname.startsWith("/workspace");
  const section = pathname === "/" || pathname === "/workspace" ? "home" : pathname.replace("/workspace/", "").split("/")[0] || "home";
  // Keep the 3D universe alive throughout the authenticated workspace, not only on the landing route.
  const active = pathname === "/" || inWorkspace;
  const showWorkspaceNavigation = inWorkspace;
  const [quality, setQuality] = useState<Quality>("balanced");
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [motionReduced, setMotionReduced] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [typingPulse, setTypingPulse] = useState(0);
  const [introSkipped, setIntroSkipped] = useState(false);
  const [scrollDepth, setScrollDepth] = useState(0);
  const [transition, setTransition] = useState<{ label: string; exiting: boolean } | null>(null);
  const transitionTimer = useRef<number | null>(null);
  const pendingPath = useRef("");

  function beginTransition(label: string, destination: string) {
    pendingPath.current = destination;
    setTransition({ label, exiting: false });
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    transitionTimer.current = window.setTimeout(() => {
      setTransition(current => current ? { ...current, exiting: true } : null);
      transitionTimer.current = window.setTimeout(() => setTransition(null), 520);
    }, 2200);
  }

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMotionReduced(reduced);
    const lowMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const smallScreen = window.matchMedia("(max-width: 600px)").matches;
    if (reduced || (smallScreen && typeof lowMemory === "number" && lowMemory <= 4)) setQuality("lite");
    const timer = window.setTimeout(() => setReady(true), 650);
    const typing = () => setTypingPulse(value => value + 1);
    const skipIntro = () => setIntroSkipped(true);
    window.addEventListener("pointerdown", skipIntro, { once: true });
    window.addEventListener("keydown", skipIntro, { once: true });
    window.addEventListener("zulu:typing", typing);
    let scrollFrame = 0;
    const scroll = () => {
      setIntroSkipped(true);
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        setScrollDepth(Math.min(window.scrollY / 900, 1));
        scrollFrame = 0;
      });
    };
    window.addEventListener("scroll", scroll, { passive: true });
    const visibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("zulu:typing", typing); window.removeEventListener("pointerdown", skipIntro); window.removeEventListener("keydown", skipIntro); window.removeEventListener("scroll", scroll); if (scrollFrame) window.cancelAnimationFrame(scrollFrame); };
  }, []);

  useEffect(() => {
    if (!pendingPath.current || pathname !== pendingPath.current) return;
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    setTransition(current => current ? { ...current, exiting: true } : null);
    transitionTimer.current = window.setTimeout(() => setTransition(null), 520);
    pendingPath.current = "";
  }, [pathname]);

  useEffect(() => {
    const handleWorkspaceNavigation = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || !destination.pathname.startsWith("/workspace") || destination.pathname === window.location.pathname) return;
      const labels: Record<string, string> = { "/workspace/chat": "CHAT", "/workspace/research": "RESEARCH", "/workspace/create": "IMAGE STUDIO", "/workspace/code": "CODING AGENT", "/workspace/projects": "PROJECTS", "/workspace/memory": "MEMORY", "/workspace/trust": "TRUST & PRIVACY", "/workspace/settings": "MODEL INTELLIGENCE" };
      beginTransition(labels[destination.pathname] || "WORKSPACE", destination.pathname);
    };
    document.addEventListener("click", handleWorkspaceNavigation, true);
    return () => {
      document.removeEventListener("click", handleWorkspaceNavigation, true);
      if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [moreOpen]);

  function cycleQuality() {
    if (motionReduced) return;
    setQuality(current => current === "high" ? "balanced" : current === "balanced" ? "lite" : "high");
  }

  return (
    <div className="zulu-universe-root">
      {ready && <div className="zulu-universe-canvas" aria-hidden="true"><UniverseBoundary key={quality} onError={() => setQuality("lite")}><Scene quality={quality} active={active} section={section} typingPulse={typingPulse} scrollDepth={scrollDepth} skipIntro={introSkipped} paused={paused} onContextLoss={() => setQuality("lite")} onPerformanceDecline={() => setQuality(current => current === "high" ? "balanced" : "lite")} onNavigate={href => { const path = new URL(href, window.location.origin).pathname; const labels: Record<string, string> = { "/workspace/chat": "CHAT", "/workspace/research": "RESEARCH", "/workspace/create": "IMAGE STUDIO", "/workspace/code": "CODING AGENT" }; beginTransition(labels[path] || "WORKSPACE", path); router.push(href); }} /></UniverseBoundary></div>}
      <div className="zulu-universe-content">{children}</div>
      {transition && <div className={"zulu-spatial-transition" + (transition.exiting ? " is-exiting" : "")} aria-hidden="true">
        <div className="zulu-transition-core">
          <span className="zulu-transition-kicker">ENTERING DESTINATION</span>
          <strong>{transition.label}</strong>
          <span className="zulu-transition-caption">THE LIVING UNIVERSE</span>
        </div>
      </div>}
      {showWorkspaceNavigation && <>
        <nav className="zulu-side-rail" aria-label="Workspace navigation">
          <Link href="/workspace" className="zulu-rail-brand" aria-label="ZULU AI home">Z</Link>
          {primary.map(item => <Link key={item.href} href={item.href} title={item.label} aria-label={item.label} aria-current={pathname === item.href || (pathname === "/workspace/settings" && item.label === "Model Intelligence") ? "page" : undefined} className={"zulu-rail-link " + (pathname === item.href ? "is-active" : "")}><span>{item.icon}</span><small>{item.label}</small></Link>)}
          <div className="zulu-rail-divider"/>
          {secondary.map(item => <Link key={item.href} href={item.href} title={item.label} aria-label={item.label} aria-current={pathname === item.href || (pathname === "/workspace/settings" && item.label === "Model Intelligence") ? "page" : undefined} className={"zulu-rail-link " + (pathname === item.href || (pathname === "/workspace/settings" && item.label === "Model Intelligence") ? "is-active" : "")}><span>{item.label === "Coding Agent" ? "⟡" : item.label === "Model Intelligence" ? "◈" : item.label === "Integrations" ? "⌘" : item.label === "Memory" ? "✣" : item.label === "Settings" ? "⚙" : "◎"}</span><small>{item.label}</small></Link>)}
        </nav>
        <nav className="zulu-mobile-nav" aria-label="Main workspace navigation">
          {mobilePrimary.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={pathname === item.href ? "is-active" : ""}><span>{item.icon}</span><small>{item.label}</small></Link>)}
          <button type="button" onClick={() => setMoreOpen(value => !value)} aria-expanded={moreOpen} aria-label="More destinations" className={mobileMore.some(item => pathname === item.href.split("#")[0]) ? "is-active" : ""}><span>···</span><small>More</small></button>
        </nav>
        {moreOpen && <div className="zulu-more-sheet" role="dialog" aria-modal="true" aria-label="More workspace destinations">
          {mobileMore.map(item => <Link key={item.href} href={item.href} onClick={() => setMoreOpen(false)} aria-current={pathname === item.href || (pathname === "/workspace/settings" && item.label === "Model Intelligence") ? "page" : undefined}>{item.label}<span>↗</span></Link>)}
        </div>}
      </>}
      {(active || inWorkspace) && <button
        type="button"
        className="zulu-quality-control"
        onClick={cycleQuality}
        disabled={motionReduced}
        aria-label={motionReduced ? "Reduced motion is enabled; universe is fixed to Lite mode." : "Universe quality: " + quality + ". Activate to change quality."}
        title="Change universe quality"
      >
        <span className="zulu-quality-dot" /> {quality.toUpperCase()}
      </button>}
    </div>
  );
}
