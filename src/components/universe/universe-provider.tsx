"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Component, useEffect, useState } from "react";

type Quality = "high" | "balanced" | "lite";
const Scene = dynamic(() => import("./universe-scene"), { ssr: false, loading: () => null });
type BoundaryProps = { children: React.ReactNode; onError: () => void };
class UniverseBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function UniverseProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inWorkspace = pathname.startsWith("/workspace");
  const section = pathname === "/" || pathname === "/workspace" ? "home" : pathname.replace("/workspace/", "").split("/")[0] || "home";
  // Keep the Living Universe alive on the landing page and as a quiet atmosphere inside workspaces.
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
      {ready && active && <div className="zulu-universe-canvas" aria-hidden="true"><UniverseBoundary key={quality} onError={() => setQuality("lite")}><Scene quality={quality} active={active} section={section} typingPulse={typingPulse} scrollDepth={scrollDepth} skipIntro={introSkipped} paused={paused} onContextLoss={() => setQuality("lite")} onPerformanceDecline={() => setQuality(current => current === "high" ? "balanced" : "lite")} onNavigate={href => window.location.assign(href)} /></UniverseBoundary></div>}
      <div className="zulu-universe-content">{children}</div>
      {showWorkspaceNavigation && <>
        <nav className="zulu-simple-nav" aria-label="Workspace navigation">
          <Link href="/workspace/chat" className={pathname === "/workspace/chat" ? "is-active" : ""}> <span aria-hidden="true">◌</span> Chat </Link>
          <button type="button" onClick={() => setMoreOpen(value => !value)} aria-expanded={moreOpen}> <span aria-hidden="true">···</span> More </button>
        </nav>
        {moreOpen && <div className="zulu-more-sheet zulu-simple-more" role="dialog" aria-modal="true" aria-label="More workspace tools">
          <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[.18em] text-zinc-500">Your tools</p>
          <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[.18em] text-zinc-500">Workspace</p>
          {[
            { href: "/workspace/research", label: "Research" },
            { href: "/workspace/projects", label: "Projects" },
            { href: "/workspace/create", label: "Create images" },
            { href: "/workspace/code", label: "Build with code" }
          ].map(item => <Link key={item.href} href={item.href} onClick={() => setMoreOpen(false)}>{item.label}<span>↗</span></Link>)}
          <div className="my-2 border-t border-white/[.08]" />
          <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[.18em] text-zinc-500">Account</p>
          {[
            { href: "/workspace/settings#providers", label: "AI models" },
            { href: "/workspace/memory", label: "Memory" },
            { href: "/workspace/trust", label: "Privacy & status" },
            { href: "/workspace/settings", label: "Settings" }
          ].map(item => <Link key={item.href} href={item.href} onClick={() => setMoreOpen(false)}>{item.label}<span>↗</span></Link>)}
        </div>}
      </>}
      {active && <button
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
