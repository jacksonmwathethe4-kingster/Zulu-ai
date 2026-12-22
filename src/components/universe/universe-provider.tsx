"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Quality = "high" | "balanced" | "lite";
const Scene = dynamic(() => import("./universe-scene"), { ssr: false, loading: () => null });

export default function UniverseProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [quality, setQuality] = useState<Quality>("balanced");
  const [ready, setReady] = useState(false);
  const active = pathname === "/" || pathname === "/workspace";

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const smallScreen = window.matchMedia("(max-width: 600px)").matches;
    if (reduced || (smallScreen && typeof lowMemory === "number" && lowMemory <= 4)) setQuality("lite");
    const timer = window.setTimeout(() => setReady(true), 650);
    return () => window.clearTimeout(timer);
  }, []);

  function cycleQuality() {
    setQuality(current => current === "high" ? "balanced" : current === "balanced" ? "lite" : "high");
  }

  return (
    <div className="zulu-universe-root">
      {ready && <div className="zulu-universe-canvas" aria-hidden="true"><Scene quality={quality} active={active} /></div>}
      <div className="zulu-universe-content">{children}</div>
      {active && <button
        type="button"
        className="zulu-quality-control"
        onClick={cycleQuality}
        aria-label={"Universe quality: " + quality + ". Activate to change quality."}
        title="Change universe quality"
      >
        <span className="zulu-quality-dot" /> {quality.toUpperCase()}
      </button>}
    </div>
  );
}
