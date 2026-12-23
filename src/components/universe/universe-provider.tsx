"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function UniverseProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const inWorkspace = pathname.startsWith("/workspace");
  const links = [
    { href: "/workspace/chat", label: "Chat", icon: "◌" },
    { href: "/workspace/create", label: "Images", icon: "✳" },
    { href: "/workspace/code", label: "Code", icon: "⌘" }
  ];
  const moreLinks = [
    { href: "/workspace/research", label: "Research" },
    { href: "/workspace/memory", label: "Memory" },
    { href: "/workspace/settings", label: "Settings" }
  ];

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [moreOpen]);

  return (
    <div className="zulu-universe-root">
      <div className="zulu-universe-content">{children}</div>
      {inWorkspace && (
        <>
          {moreOpen && (
            <div id="zulu-more-destinations" className="zulu-more-sheet zulu-simple-more" role="menu" aria-label="More workspace destinations">
              {moreLinks.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                >
                  {item.label}
                  <span aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          )}
          <nav className="zulu-simple-nav" aria-label="Main navigation">
            {links.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={pathname === item.href || (item.href !== "/workspace/chat" && pathname.startsWith(item.href)) ? "is-active" : ""}
                aria-current={pathname === item.href || (item.href !== "/workspace/chat" && pathname.startsWith(item.href)) ? "page" : undefined}
              >
                <span aria-hidden="true">{item.icon}</span>{item.label}
              </Link>
            ))}
            <button
              type="button"
              className={moreOpen || moreLinks.some(item => pathname.startsWith(item.href)) ? "is-active" : ""}
              aria-expanded={moreOpen}
              aria-controls="zulu-more-destinations"
              onClick={() => setMoreOpen(value => !value)}
            >
              <span aria-hidden="true">···</span>More
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
