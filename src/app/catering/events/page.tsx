"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { app } from "../../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

type EventDoc = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  startHHmm: string; // "10:00"
  endHHmm: string; // "16:00"
  location: { name?: string; address?: string };
  status: "draft" | "published" | "closed";
};

export default function EventsPage() {
  const db = getFirestore(app);
  const [rows, setRows] = useState<EventDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null); // for row actions UI

  const [draft, setDraft] = useState<Partial<EventDoc>>({
    name: "",
    date: new Date().toISOString().slice(0, 10),
    startHHmm: "10:00",
    endHHmm: "16:00",
    location: { name: "Pop-Up", address: "" },
    status: "draft",
  } as any);

  async function load() {
    setLoading(true);
    const snap = await getDocs(collection(db, "popEvents"));
    setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function create() {
    if (!draft.name || !draft.date) {
      alert("Name and date required");
      return;
    }
    setCreating(true);
    try {
      await addDoc(collection(db, "popEvents"), {
        name: String(draft.name),
        date: String(draft.date),
        startHHmm: draft.startHHmm || "10:00",
        endHHmm: draft.endHHmm || "16:00",
        location: draft.location || {},
        status: "draft",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDraft({ ...draft, name: "" });
      await load();
    } finally {
      setCreating(false);
    }
  }

  // Row actions that require a specific event
  async function createPromosFor(eventId: string) {
    setWorkingId(eventId);
    try {
      const res = await fetch("/api/marketing/event-promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((await res.text()) || "Failed");
      alert(`Created ${data.created} promo post(s).`);
    } catch (e: any) {
      alert(e?.message || e);
    } finally {
      setWorkingId(null);
    }
  }

  async function addEventTasksFor(eventId: string) {
    setWorkingId(eventId);
    try {
      const res = await fetch("/api/ops/event-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((await res.text()) || "Failed");
      alert(`Created ${data.created} Ops task(s) for this event.`);
    } catch (e: any) {
      alert(e?.message || e);
    } finally {
      setWorkingId(null);
    }
  }

  const counts = useMemo(() => {
    const published = rows.filter((r) => r.status === "published").length;
    const closed = rows.filter((r) => r.status === "closed").length;
    return { total: rows.length, published, closed };
  }, [rows]);

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Pop Events</h1>
        <div className="text-xs opacity-70">
          Total: <b>{counts.total}</b> • Published: <b>{counts.published}</b> •
          Closed: <b>{counts.closed}</b>
        </div>
      </div>

      {/* quick create */}
      <div className="rounded border p-3 grid grid-cols-1 md:grid-cols-6 gap-2">
        <input
          className="h-9 rounded border px-2 md:col-span-2"
          placeholder="Event name"
          value={draft.name as any}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
        <input
          className="h-9 rounded border px-2"
          type="date"
          value={draft.date as any}
          onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
        />
        <input
          className="h-9 rounded border px-2"
          type="time"
          value={draft.startHHmm as any}
          onChange={(e) =>
            setDraft((d) => ({ ...d, startHHmm: e.target.value }))
          }
        />
        <input
          className="h-9 rounded border px-2"
          type="time"
          value={draft.endHHmm as any}
          onChange={(e) => setDraft((d) => ({ ...d, endHHmm: e.target.value }))}
        />
        <input
          className="h-9 rounded border px-2 md:col-span-2"
          placeholder="Location name"
          value={draft.location?.name || ""}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              location: { ...(d.location || {}), name: e.target.value },
            }))
          }
        />
        <button
          className="text-xs rounded border px-2 py-1 md:col-span-6"
          onClick={create}
          disabled={creating}
        >
          {creating ? "Creating…" : "+ Create Event"}
        </button>
      </div>

      {/* list */}
      {loading ? (
        <div>Loading…</div>
      ) : (
        <ul className="divide-y rounded border">
          {rows
            .slice()
            .sort(
              (a, b) =>
                String(a.date || "").localeCompare(String(b.date || "")) ||
                String(a.name || "").localeCompare(String(b.name || ""))
            )
            .map((ev) => (
              <li
                key={ev.id}
                className="p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{ev.name}</div>
                  <div className="text-xs opacity-70">
                    {ev.date} • {ev.startHHmm}-{ev.endHHmm} •{" "}
                    {ev.location?.name || ""}
                  </div>
                  <div className="text-[11px] opacity-70">
                    Status: {ev.status}
                  </div>
                </div>

                {/* per-event actions */}
                <div className="shrink-0 flex flex-wrap gap-2">
                  <Link
                    href={`/catering/events/${ev.id}`}
                    className="text-xs rounded border px-2 py-1"
                  >
                    Open
                  </Link>
                  <Link
                    href={`/catering/events/${ev.id}/live`}
                    className="text-xs rounded border px-2 py-1"
                  >
                    Live
                  </Link>
                  <Link
                    href={`/catering/events/${ev.id}/poster`}
                    className="text-xs rounded border px-2 py-1"
                  >
                    Poster
                  </Link>
                  <button
                    className="text-xs rounded border px-2 py-1"
                    onClick={() => addEventTasksFor(ev.id)}
                    disabled={workingId === ev.id}
                    title="Create Ops checklist for this event"
                  >
                    {workingId === ev.id ? "Creating…" : "Event tasks"}
                  </button>
                  <button
                    className="text-xs rounded border px-2 py-1"
                    onClick={() => createPromosFor(ev.id)}
                    disabled={workingId === ev.id}
                    title="Create 3 promo posts around the event date"
                  >
                    {workingId === ev.id ? "Creating…" : "Promos"}
                  </button>
                  {/* Preview as customer (external route) */}
                  <a
                    href={`/event/${ev.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs rounded border px-2 py-1"
                  >
                    Preview
                  </a>
                </div>
              </li>
            ))}
          {!rows.length && (
            <li className="p-3 text-sm opacity-70">No events yet.</li>
          )}
        </ul>
      )}
    </main>
  );
}
