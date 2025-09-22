"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { app } from "../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";

type Stat = { label: string; value: number; href?: string };

const CANDY = ["#E01E36", "#FFD400", "#00AEF0", "#00A651", "#FF6A00", "#6B3D2E"];

export default function Page() {
  const db = getFirestore(app);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Top stats
  const [stats, setStats] = useState<Stat[]>([
    { label: "Orders Today", value: 0, href: "/orders" },
    { label: "KDS Tickets (Queued)", value: 0, href: "/kds" },
    { label: "New Catering Leads", value: 0, href: "/catering/leads" },
  ]);

  // “Today at a glance”
  const [loading, setLoading] = useState(true);
  const [tasksToday, setTasksToday] = useState<{ total: number; done: number }>({
    total: 0,
    done: 0,
  });
  const [kdsByStation, setKdsByStation] = useState<Record<string, number>>({});
  const [nextEvent, setNextEvent] = useState<{ id: string; name: string; date?: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        // Orders today
        const oSnap = await getDocs(collection(db, "orders"));
        const ordersToday = oSnap.docs
          .map((d) => d.data() as any)
          .filter((o) => String(o.fulfillment?.slot || "").slice(0, 10) === today).length;

        // KDS queued tickets (+ per-station breakdown)
        const kSnap = await getDocs(query(collection(db, "stations"), where("status", "==", "queued")));
        const kdsQueued = kSnap.size;
        const byStation: Record<string, number> = {};
        kSnap.docs.forEach((d) => {
          const st = (d.data() as any).station || "General";
          byStation[st] = (byStation[st] || 0) + 1;
        });

        // New catering leads
        const lSnap = await getDocs(collection(db, "cateringLeads"));
        const newLeads = lSnap.docs
          .map((d) => d.data() as any)
          .filter((l) => (l.status || "new") === "new").length;

        setStats([
          { label: "Orders Today", value: ordersToday, href: "/orders" },
          { label: "KDS Tickets (Queued)", value: kdsQueued, href: "/kds" },
          { label: "New Catering Leads", value: newLeads, href: "/catering/leads" },
        ]);
        setKdsByStation(byStation);

        // Ops tasks for today
        const tSnap = await getDocs(query(collection(db, "opsTasks"), where("forDate", "==", today)));
        const tRows = tSnap.docs.map((d) => d.data() as any);
        setTasksToday({
          total: tRows.length,
          done: tRows.filter((r) => r.status === "done").length,
        });

        // Next pop event (published, soonest date >= today)
        const eSnap = await getDocs(
          query(collection(db, "popEvents"), orderBy("date", "asc"), limit(10))
        );
        const ev = eSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as any) }))
          .filter((e) => (e.status || "draft") === "published" && String(e.date || "") >= today)[0];
        setNextEvent(ev ? { id: ev.id, name: ev.name || ev.id, date: ev.date } : null);
      } catch {
        // keep UI safe on any error
      } finally {
        setLoading(false);
      }
    })();
  }, [db, today]);

  const tiles = [
    { href: "/menu", title: "Menu", desc: "Items, images, modifiers." },
    { href: "/orders", title: "Orders", desc: "Track & update status." },
    { href: "/kds", title: "KDS", desc: "Live station tickets board." },
    { href: "/catering", title: "Catering", desc: "Leads • quotes • packages." },
    { href: "/preorders", title: "Preorders", desc: "Campaigns & capacity." },
    { href: "/boh", title: "BOH", desc: "Production • stations • labels • inventory." },
  ];

  // small helpers
  const checklistUrl = `/api/ops/checklist/pdf?date=${encodeURIComponent(today)}`;
  const opsTasksToday = `/boh/ops/tasks?date=${encodeURIComponent(today)}`;
  const stationQr = (station: string) =>
    `/api/qr?type=svg&text=${encodeURIComponent(
      (typeof window !== "undefined" ? location.origin : "") +
        `/boh/ops/tasks?station=${encodeURIComponent(station)}&date=${today}`
    )}`;

  return (
    <main>
      {/* hero */}
      {/* hero (decluttered) */}
<section className="relative overflow-hidden rounded-3xl border mb-3">
  <div className="hero-bg h-40 sm:h-52 w-full" />
  <div className="beam" />
  <div className="absolute inset-0 flex items-center">
    <div className="w-full p-5 sm:p-7">
      {/* brand plaque */}
      <div className="inline-flex items-center gap-3 rounded-2xl bg-black/25 backdrop-blur-sm px-3 py-2 text-white shadow">
        <div className="h-9 w-9 rounded-xl bg-white/95 flex items-center justify-center shadow">
          <img src="/logo/3lb-birds-cake.png" alt="Three Little Birds" className="h-7" />
        </div>
        <div className="leading-tight">
          <div className="text-lg sm:text-xl font-black tracking-wide">Three Little Birds — Admin</div>
          <div className="text-[11px] sm:text-xs opacity-95">colorful, fast, unmistakable</div>
        </div>
      </div>
    </div>
  </div>
</section>

{/* stat capsules (unchanged) */}
<div className="bg-white/95 border-t rounded-2xl overflow-hidden mb-6">
  <div className="grid grid-cols-1 sm:grid-cols-3">
    {stats.map((s, i) =>
      s.href ? (
        <Link
          key={s.label}
          href={s.href}
          className="px-5 py-4 sm:py-5 border-t sm:border-l first:sm:border-l-0 border-white/70 hover:bg-white transition"
          aria-label={s.label}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm opacity-70">{s.label}</span>
            <span className="stat-pill" style={{ backgroundColor: CANDY[i % CANDY.length] }}>
              {s.value}
            </span>
          </div>
        </Link>
      ) : (
        <div key={s.label} className="px-5 py-4 sm:py-5 border-t sm:border-l first:sm:border-l-0 border-white/70">
          <div className="flex items-center justify-between">
            <span className="text-sm opacity-70">{s.label}</span>
            <span className="stat-pill" style={{ backgroundColor: CANDY[i % CANDY.length] }}>
              {s.value}
            </span>
          </div>
        </div>
      )
    )}
  </div>
</div>

      {/* Today at a glance */}
      <section className="rounded-2xl border p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Today at a glance</h3>
          <div className="flex gap-2">
            <Link href={opsTasksToday} className="text-xs rounded border px-2 py-1">
              Open Tasks
            </Link>
            <a href={checklistUrl} target="_blank" rel="noopener noreferrer" className="text-xs rounded border px-2 py-1">
              Print Checklist
            </a>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded border p-3">
                <div className="h-4 w-24 bg-zinc-200 rounded mb-2 animate-pulse" />
                <div className="h-6 w-16 bg-zinc-200 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Tasks today */}
            <div className="rounded border p-3">
              <div className="text-xs opacity-70">Ops Tasks Today</div>
              <div className="text-xl font-semibold">
                {tasksToday.done}/{tasksToday.total}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href={opsTasksToday} className="text-xs rounded border px-2 py-1">
                  Go to Tasks
                </Link>
              </div>
            </div>

            {/* KDS by station */}
            <div className="rounded border p-3">
              <div className="text-xs opacity-70">KDS Queued by Station</div>
              <ul className="mt-1 text-sm">
                {Object.keys(kdsByStation).length ? (
                  Object.entries(kdsByStation)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([k, v]) => (
                      <li key={k} className="flex items-center justify-between">
                        <span>{k}</span>
                        <span className="text-xs rounded-full px-2 py-0.5 border">{v}</span>
                      </li>
                    ))
                ) : (
                  <li className="text-xs opacity-70">No queued tickets.</li>
                )}
              </ul>
              {/* Quick QR for busiest station */}
              {Object.keys(kdsByStation).length ? (
                <div className="mt-2 flex gap-2 items-center">
                  <span className="text-xs opacity-70">Quick QR:</span>
                  {Object.entries(kdsByStation)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 1)
                    .map(([st]) => (
                      <a key={st} href={stationQr(st)} target="_blank" rel="noopener noreferrer" className="text-xs rounded border px-2 py-1">
                        {st}
                      </a>
                    ))}
                </div>
              ) : null}
            </div>

            {/* Next event */}
            <div className="rounded border p-3">
              <div className="text-xs opacity-70">Next Event</div>
              {nextEvent ? (
                <>
                  <div className="text-sm font-medium">{nextEvent.name}</div>
                  <div className="text-xs opacity-70">{nextEvent.date || "—"}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Link href={`/catering/events/${nextEvent.id}`} className="text-xs rounded border px-2 py-1">
                      Open Event
                    </Link>
                    <Link href={`/catering/events/${nextEvent.id}/live`} className="text-xs rounded border px-2 py-1">
                      Live Board
                    </Link>
                  </div>
                </>
              ) : (
                <div className="text-xs opacity-70">No upcoming published events.</div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Quick links */}
      <h2 className="text-xl font-bold mb-2" style={{ color: "var(--brand-text,#1A202C)" }}>
        Welcome
      </h2>
      <p className="text-sm opacity-70">
        Use the navigation to manage menu, orders, KDS, catering, preorders, and back-of-house.
      </p>

      <ul className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3">
        {tiles.map((t, i) => (
          <li key={t.href} className="rounded-2xl p-[2px] bg-white/70 shadow-sm hover:shadow-md transition">
            <div className="rounded-2xl p-4 h-full" style={{ background: "linear-gradient(135deg, rgba(0,0,0,.02), rgba(0,0,0,.05))" }}>
              <Link href={t.href} className="block" aria-label={t.title}>
                <div className="flex items-center justify-between">
                  <div className="font-semibold">{t.title}</div>
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CANDY[i % CANDY.length] }} />
                </div>
                <div className="text-sm opacity-70 mt-1">{t.desc}</div>
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {/* Candy bar footer accent */}
      <div className="mt-10 h-2 rounded-full overflow-hidden">
        <div className="h-full w-full animate-candybar" />
      </div>

      {/* styled-jsx (animations/styles) */}
      <style jsx>{`
        .hero-bg{
          background: linear-gradient(135deg, #E01E36 0%, #FFD400 20%, #00AEF0 40%, #00A651 60%, #FF6A00 80%, #6B3D2E 100%);
          filter: saturate(1.1);
          background-size: 180% 100%;
          animation: heroShift 22s linear infinite;
        }
        @keyframes heroShift { 0%{background-position:0% 0%} 100%{background-position:-80% 0%} }

        .beam{
          position:absolute; inset:0;
          background:
            radial-gradient(1200px 200px at 40% -10%, rgba(255,255,255,.35), transparent 60%),
            radial-gradient(900px 160px at 75% -10%, rgba(255,255,255,.25), transparent 60%);
          mix-blend-mode: soft-light; pointer-events:none;
        }

        .cta{
          padding:10px 14px; border-radius:999px; font-weight:700; font-size:12px; letter-spacing:.2px;
          border:1px solid rgba(255,255,255,.85);
          transition: transform 120ms ease, background 120ms ease, color 120ms ease;
        }
        .cta:hover{ transform: translateY(-1px); }
        .cta--white{ background:#fff; color:#111; }
        .cta--ghost{ background:rgba(255,255,255,.1); color:#fff; }

        .stat-pill{
          min-width:44px; height:28px; padding:0 10px; border-radius:999px; color:#fff; font-weight:800;
          display:inline-flex; align-items:center; justify-content:center;
          box-shadow: 0 1px 0 rgba(0,0,0,.2), inset 0 1px 0 rgba(255,255,255,.35);
        }

        .candy-dot{
          position:absolute; border-radius:999px; opacity:.18;
          box-shadow: inset 0 1px 2px rgba(255,255,255,.35);
          animation: float 9s ease-in-out infinite;
        }
        @keyframes float{
          0%{ transform:translateY(0) rotate(0); opacity:.12 }
          50%{ transform:translateY(-18px) rotate(8deg); opacity:.22 }
          100%{ transform:translateY(0) rotate(0); opacity:.12 }
        }

        .spark{
          position:absolute; width:28px; height:2px;
          background:linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.85), rgba(255,255,255,0));
          border-radius:2px; filter: blur(.2px);
          animation: dash 3.6s ease-in-out infinite;
        }
        @keyframes dash{
          0%{ transform: translateX(-12px) rotate(var(--r,0)); opacity:0 }
          15%{opacity:1}
          50%{ transform: translateX(18px) rotate(var(--r,0)) }
          85%{opacity:1}
          100%{ transform: translateX(36px) rotate(var(--r,0)); opacity:0 }
        }

        .animate-candybar{
          background: linear-gradient(90deg,#E01E36 0%,#FFD400 16.6%,#00AEF0 33.3%,#00A651 50%,#FF6A00 66.6%,#6B3D2E 83.3%,#E01E36 100%);
          background-size: 200% 100%;
          animation: slide 6s linear infinite; filter: saturate(1.1);
        }
        @keyframes slide{ 0%{ background-position:0% 0% } 100%{ background-position:-100% 0% } }

        .dock{
          display:flex; gap:10px; justify-content:center; padding:8px; border-radius:999px;
          background: rgba(255,255,255,.9); border:1px solid rgba(0,0,0,.06); box-shadow: 0 6px 24px rgba(0,0,0,.08);
        }
        .dock-btn{
          font-size:12px; font-weight:700; padding:8px 12px; border-radius:999px; border:1px solid rgba(0,0,0,.12);
          background:#fff; color:#111; transition:transform 120ms ease, box-shadow 120ms ease;
        }
        .dock-btn:hover{ transform: translateY(-1px); box-shadow: 0 6px 14px rgba(0,0,0,.12); }

        .tilt{ transform: rotate(-3deg); }
        .candy-bob{ animation: bob 4.8s ease-in-out infinite }
        @keyframes bob{ 0%{ transform: translateY(0) } 50%{ transform: translateY(-6px) } 100%{ transform: translateY(0) } }
        /* compact action chips */
.act{
  background:#fff;
  color:#111;
  border:1px solid rgba(17,17,17,.12);
  border-radius:9999px;
  padding:8px 12px;
  font-weight:700;
  font-size:12px;
  transition:transform 120ms ease, box-shadow 120ms ease;
}
.act:hover{ transform: translateY(-1px); box-shadow: 0 6px 14px rgba(0,0,0,.08); }
.act--primary{ background:#111; color:#fff; border-color:#111; }
      `}</style>
    </main>
  );
}

/* DOTS & SPARKS arrays (unchanged) */
const DOTS = [
  { x: "6%", y: "14%", s: 18, delay: 0 },
  { x: "16%", y: "8%", s: 22, delay: 400 },
  { x: "26%", y: "24%", s: 14, delay: 800 },
  { x: "34%", y: "6%", s: 20, delay: 1000 },
  { x: "44%", y: "18%", s: 16, delay: 1200 },
  { x: "56%", y: "10%", s: 22, delay: 1400 },
  { x: "64%", y: "22%", s: 14, delay: 1600 },
  { x: "74%", y: "12%", s: 20, delay: 1800 },
  { x: "84%", y: "20%", s: 16, delay: 2000 },
  { x: "12%", y: "30%", s: 14, delay: 2200 },
  { x: "22%", y: "34%", s: 18, delay: 2400 },
  { x: "32%", y: "28%", s: 16, delay: 2600 },
  { x: "52%", y: "30%", s: 14, delay: 2800 },
  { x: "62%", y: "34%", s: 18, delay: 3000 },
  { x: "72%", y: "28%", s: 16, delay: 3200 },
  { x: "88%", y: "32%", s: 14, delay: 3400 },
];
const SPARKS = [
  { x: "12%", y: "18%", d: 0, r: 12 },
  { x: "42%", y: "10%", d: 500, r: -8 },
  { x: "68%", y: "22%", d: 900, r: 5 },
  { x: "82%", y: "14%", d: 1300, r: -12 },
];