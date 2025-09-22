"use client";
import { useEffect, useState } from "react";
import { app } from "../../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

export default function LeadsList() {
  const db = getFirestore(app);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    guests: "",
    type: "",
    notes: "",
  });

  async function load() {
    setLoading(true);
    const snap = await getDocs(collection(db, "cateringLeads"));
    setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function createLead() {
    if (!f.name || !f.email) {
      alert("Name and email required");
      return;
    }
    await addDoc(collection(db, "cateringLeads"), {
      client: {
        name: f.name.trim(),
        email: f.email.trim(),
        phone: f.phone.trim(),
      },
      event: {
        date: f.date || "",
        type: f.type || "",
        guests: Number(f.guests) || 0,
      },
      notes: f.notes || "",
      status: "new",
      source: "admin",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setShowAdd(false);
    setF({
      name: "",
      email: "",
      phone: "",
      date: "",
      guests: "",
      type: "",
      notes: "",
    });
    load();
  }

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-medium">Leads</h1>
        <button
          className="text-xs rounded border px-2 py-1"
          onClick={() => setShowAdd(true)}
        >
          + New lead
        </button>
      </div>

      {showAdd && (
        <div className="rounded border p-3 space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              className="h-9 rounded border px-2"
              placeholder="Client name"
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
            <input
              className="h-9 rounded border px-2"
              placeholder="Email"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
            <input
              className="h-9 rounded border px-2"
              placeholder="Phone"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
            <input
              className="h-9 rounded border px-2"
              placeholder="Event type"
              value={f.type}
              onChange={(e) => setF({ ...f, type: e.target.value })}
            />
            <input
              className="h-9 rounded border px-2"
              type="date"
              value={f.date}
              onChange={(e) => setF({ ...f, date: e.target.value })}
            />
            <input
              className="h-9 rounded border px-2"
              placeholder="Guests"
              value={f.guests}
              onChange={(e) => setF({ ...f, guests: e.target.value })}
            />
          </div>
          <textarea
            className="w-full rounded border p-2"
            rows={3}
            placeholder="Notes"
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
          <div className="flex gap-2">
            <button
              className="rounded bg-black text-white text-sm px-3 py-2"
              onClick={createLead}
            >
              Save
            </button>
            <button
              className="rounded border text-sm px-3 py-2"
              onClick={() => setShowAdd(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div>Loading…</div>
      ) : (
        <ul className="divide-y rounded border">
          {rows.map((l) => (
            <li key={l.id} className="p-3 flex items-center justify-between">
              <div>
                <div className="font-medium">{l.client?.name}</div>
                <div className="text-xs opacity-70">
                  {l.client?.email} • {l.client?.phone}
                </div>
                <div className="text-xs opacity-70">
                  {l.event?.date || ""} • {l.event?.type || ""} • guests:{" "}
                  {l.event?.guests || 0}
                </div>
              </div>
              <div className="text-xs px-2 py-1 rounded border">
                {l.status || "new"}
              </div>
              <a className="text-xs underline" href={`/catering/leads/${l.id}`}>
                Open
              </a>
            </li>
          ))}
          {!rows.length && (
            <li className="p-3 text-sm opacity-70">No leads.</li>
          )}
        </ul>
      )}
    </main>
  );
}
