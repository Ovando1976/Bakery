"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation"; // ✅ use App Router params
import { app } from "../../../../../lib/firebase";
import {
  getFirestore,
  doc,
  onSnapshot,
  collection,
  query,
  where,
  orderBy,
  getDoc,
  getDocs,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

type Order = {
  id: string;
  total?: number;
  status?: string;
  items?: any[];
  eventId?: string;
  createdAt?: any;
  updatedAt?: any;
};

type EventDoc = {
  id: string;
  name: string;
  date: string;
  startHHmm: string;
  endHHmm: string;
  status: "draft" | "published" | "closed";
  capacityPer15?: number;
  paused?: boolean;
};

export default function Live() {
  const db = getFirestore(app);
  const { id } = useParams<{ id: string }>(); // ✅ read [id] from route
  const eventId = String(id || ""); // normalize to string

  const [ev, setEv] = useState<EventDoc | null>(null);
  const [rows, setRows] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // HR coverage
  const [staff, setStaff] = useState<any[]>([]);

  // ---- HR: load staff for coverage ----
  useEffect(() => {
    (async () => {
      if (!eventId) return;
      const s = await getDocs(collection(db, "staff"));
      setStaff(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
    })();
  }, [db, eventId]);

  // ---- load event + live orders ----
  useEffect(() => {
    if (!eventId) return; // ✅ guard first render
    (async () => {
      const snap = await getDoc(doc(db, "popEvents", eventId));
      if (snap.exists()) setEv({ id: snap.id, ...(snap.data() as any) });
    })();

    const q = query(
      collection(db, "orders"),
      where("eventId", "==", eventId),
      orderBy("updatedAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
      setLoading(false);
    });
    return () => unsub();
  }, [db, eventId]);

  const totals = useMemo(
    () => ({
      orders: rows.length,
      revenue: rows.reduce((s, o) => s + Number(o.total || 0), 0),
    }),
    [rows]
  );

  async function patchEvent(p: Partial<EventDoc>) {
    if (!eventId) return;
    await updateDoc(doc(db, "popEvents", eventId), {
      ...p,
      updatedAt: serverTimestamp(),
    } as any);
    setEv((e) => (e ? { ...e, ...p } : e));
  }

  // ---- capacity view (15-min buckets) ----
  function slotKey(d: Date) {
    const m = d.getMinutes();
    const b = m - (m % 15);
    return `${d.toISOString().slice(0, 10)}T${String(d.getHours()).padStart(
      2,
      "0"
    )}:${String(b).padStart(2, "0")}`;
  }
  const capacityView = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((o) => {
      const t =
        (o.createdAt?.toDate?.() as Date) ||
        new Date(o.updatedAt || Date.now());
      const k = slotKey(t);
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [rows]);

  // ---- HR coverage calculation (availability + skills) ----
  function hhmmToMin(t?: string) {
    if (!t) return null;
    const [h, m] = t.split(":").map((n) => +n || 0);
    return h * 60 + m;
  }
  const now = new Date();
  const dayIdx = now.getDay(); // 0..6
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const onNow = useMemo(() => {
    return staff.filter((s) => {
      if (s.status && s.status !== "active") return false;
      const av = s.availability?.[dayIdx]; // { start, end }
      if (!av) return false;
      const start = hhmmToMin(av.start);
      const end = hhmmToMin(av.end);
      if (start == null || end == null) return false;
      return nowMin >= start && nowMin <= end;
    });
  }, [staff, dayIdx, nowMin]);

  const coverageByStation = useMemo(() => {
    const by: Record<string, string[]> = {};
    onNow.forEach((s) => {
      const skills: string[] = Array.isArray(s.skills) ? s.skills : [];
      // If no skills listed, treat as General helper
      (skills.length ? skills : ["General"]).forEach((k) => {
        (by[k] ||= []).push(String(s.name || s.id));
      });
    });
    // sort names in each bucket for stable UI
    Object.keys(by).forEach((k) => by[k].sort((a, b) => a.localeCompare(b)));
    return by;
  }, [onNow]);

  if (loading || !ev) return <main className="p-6">Loading…</main>;

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{ev.name} — Live</h1>
          <div className="text-sm opacity-70">
            {ev.date} • {ev.startHHmm}-{ev.endHHmm} • Status: {ev.status}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* ✅ all links use eventId */}
          <Link
            href={`/catering/events/${eventId}`}
            className="text-xs rounded border px-2 py-1"
          >
            Event
          </Link>
          <Link
            href={`/catering/events/${eventId}/poster`}
            className="text-xs rounded border px-2 py-1"
          >
            Poster (QR)
          </Link>
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={() => patchEvent({ paused: !ev.paused })}
          >
            {ev.paused ? "Resume Orders" : "Pause Orders"}
          </button>
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={() =>
              patchEvent({ capacityPer15: (ev.capacityPer15 || 0) + 10 })
            }
          >
            + Capacity
          </button>
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={() =>
              patchEvent({
                capacityPer15: Math.max(0, (ev.capacityPer15 || 0) - 10),
              })
            }
          >
            − Capacity
          </button>
        </div>
      </header>

      {/* Now summary */}
      <section className="rounded border p-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">Now</div>
          <div className="text-sm opacity-70">
            Orders: <b>{totals.orders}</b> • Revenue:{" "}
            <b>${totals.revenue.toFixed(2)}</b>
          </div>
        </div>
        <ul className="divide-y">
          {rows.slice(0, 50).map((o) => (
            <li
              key={o.id}
              className="p-2 text-sm flex items-center justify-between"
            >
              <div>
                #{o.id.slice(0, 6)} • {o.status || "queued"} •{" "}
                {o.items?.[0]?.name || "Order"}
                {o.items && o.items.length > 1 ? ` +${o.items.length - 1}` : ""}
              </div>
              <div>${Number(o.total || 0).toFixed(2)}</div>
            </li>
          ))}
          {!rows.length && (
            <li className="p-3 text-sm opacity-70">No orders yet.</li>
          )}
        </ul>
      </section>

      {/* Staff coverage (HR) */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Staff coverage (now)</div>
        {Object.keys(coverageByStation).length ? (
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {Object.entries(coverageByStation)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([station, names]) => (
                <li
                  key={station}
                  className="border rounded p-2 text-sm flex items-center justify-between"
                >
                  <span className="font-semibold">{station}</span>
                  <span className="text-xs opacity-70 truncate">
                    {names.join(", ")}
                  </span>
                </li>
              ))}
          </ul>
        ) : (
          <div className="text-sm opacity-70">
            No staff with active availability right now.
          </div>
        )}
      </section>

      {/* Capacity heat */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">
          Capacity per 15 minutes{" "}
          {ev.capacityPer15 ? `(limit ${ev.capacityPer15})` : ""}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {capacityView.map(([k, count]) => (
            <div
              key={k}
              className={`rounded border p-2 text-sm ${
                ev.capacityPer15 && count > ev.capacityPer15
                  ? "bg-rose-50 border-rose-200"
                  : ""
              }`}
            >
              <div className="opacity-60">{k.slice(11, 16)}</div>
              <div className="font-semibold">{count}</div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}