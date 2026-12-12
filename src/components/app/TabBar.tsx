"use client";
// iOS-style bottom tab bar on phones.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { t as tr, useLang } from "@/lib/i18n";

const TABS = [
  { href: "/today", label: "Today", d: "M4 12.5 12 5l8 7.5V20a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z" },
  { href: "/family", label: "Family", d: "M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.5 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM2.5 20c0-3.6 2.7-6 6-6s6 2.4 6 6m1-5.6c2.9-.4 6 1.6 6 5.6" },
  { href: "/rewards", label: "Rewards", d: "M7 4h10v5a5 5 0 0 1-10 0Zm0 1.5H4c0 3 1.5 4.5 3.5 5M17 5.5h3c0 3-1.5 4.5-3.5 5M12 14v3.5M8 21h8l-1-3.5H9Z" },
  { href: "/tools", label: "Tools", d: "M5 4h5v5H5Zm9 0h5v5h-5ZM5 15h5v5H5Zm9 2.5h5M16.5 15v5" },
  { href: "/blog", label: "Learn", d: "M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5ZM12 6v13.5" },
];

export default function TabBar() {
  useLang();
  const path = usePathname() ?? "/";
  return (
    <nav className="tabbar" aria-label={tr("App")}>
      {TABS.map((t) => {
        const active = path === t.href || path.startsWith(`${t.href}/`) || (t.href === "/tools" && (path.startsWith("/calories") || path.startsWith("/tracker")));
        return (
          <Link key={t.href} href={t.href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={t.d} />
            </svg>
            <span>{tr(t.label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
