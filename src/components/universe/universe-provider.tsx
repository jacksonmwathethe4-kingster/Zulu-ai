"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function UniverseProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inWorkspace = pathname.startsWith("/workspace");
  const links = [
    { href: "/workspace/chat", label: "Chat", icon: "◌" },
    { href: "/workspace/create", label: "Images", icon: "✳" },
    { href: "/workspace/code", label: "Code", icon: "⌘" }
  ];

  return (
    <div className="zulu-universe-root">
      <div className="zulu-universe-content">{children}</div>
      {inWorkspace && (
        <nav className="zulu-simple-nav" aria-label="Main navigation">
          {links.map(item => (
            <Link key={item.href} href={item.href} className={pathname === item.href ? "is-active" : ""} aria-current={pathname === item.href ? "page" : undefined}>
              <span aria-hidden="true">{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
