"use client";
import React from "react";
import Link from "next/link";

export default function BOH() {
  const tiles = [
    { href: "/boh/production", title: "Production Planner", desc: "Build prep tasks from today's orders by station & slot." },
    { href: "/boh/stations",   title: "Stations Board",     desc: "Claim & advance station tickets (queued → in_production → done)." },
    { href: "/boh/labels",     title: "Labels",             desc: "Print item labels per pickup/delivery day & slot." },
    { href: "/boh/inventory",  title: "Inventory",          desc: "On-hand, par, and receiving." },

    // NEW
    { href: "/boh/ops",        title: "Operations",         desc: "Daily/weekly tasks, SOPs, templates, checklists." },
    { href: "/boh/marketing",   title: "Marketing",          desc: "Campaigns & social calendar, assets, promos." },
    { href: "/boh/hr",         title: "HR",                 desc: "Team, availability, time off, onboarding." },
    { href: "/boh/expenses",   title: "Expenses",           desc: "Vendors, spend, categories, monthly totals." },
  ];
  async function toggleStatus(t:Task){
    const next = t.status==="done" ? "todo" : "done";
    // if completing AND task has consume lines, post consumption first
    if (next==="done" && Array.isArray((t as any).consume) && (t as any).consume.length){
      await fetch("/api/inventory/consume-lines", {
        method:"POST", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ lines: (t as any).consume })
      });
    }
    await updateDoc(doc(db,"opsTasks", t.id), { status: next, updatedAt: serverTimestamp() } as any);
    setTasks(prev=>prev.map(x=> x.id===t.id ? { ...x, status:next } : x));
  }
  return (
    <main className="max-w-4xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-semibold">Back of House</h1>

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {tiles.map((t) => (
          <Tile key={t.href} href={t.href} title={t.title} desc={t.desc} />
        ))}
      </ul>
    </main>
  );
}

function Tile({
  href,
  title,
  desc,
}: {
  href: string;
  title: string;
  desc: string;
}) {
  return (
    <li className="rounded border p-4 hover:bg-zinc-50">
      <Link href={href} className="block">
        <div className="text-lg font-medium">{title}</div>
        <div className="text-sm opacity-70 mt-1">{desc}</div>
      </Link>
    </li>
  );
}