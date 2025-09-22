"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function OpSubNav() {
  const p = usePathname();
  const base = "/boh/ops";
  const tabs = [
    { href: `${base}`, label: "Overview" },
    { href: `${base}/tasks`, label: "Tasks" },
    { href: `${base}/templates`, label: "Templates" },
    { href: `${base}/sops`, label: "SOPs" },
    { href: `${base}/logs`, label: "Logs" },
  ];
  return (
    <nav className="mb-4 flex flex-wrap gap-2">
      {tabs.map(t => {
        const active = p === t.href;
        return (
          <Link key={t.href} href={t.href}
            className={`text-xs rounded-full px-3 py-1 border ${active ? "bg-black text-white border-black" : "bg-white"}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}