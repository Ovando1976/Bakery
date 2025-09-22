"use client";
import { useState } from "react";
import { app } from "../../../lib/firebase";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

export default function CateringRequestPage() {
  const db = getFirestore(app);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    eventDate: "",
    guests: "",
    eventType: "",
    notes: "",
  });

  async function submit() {
    if (!f.name || !f.email) {
      alert("Please enter name and email.");
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(db, "cateringLeads"), {
        client: {
          name: f.name.trim(),
          email: f.email.trim(),
          phone: f.phone.trim(),
        },
        event: {
          date: f.eventDate || "",
          type: f.eventType || "",
          guests: Number(f.guests) || 0,
        },
        notes: f.notes || "",
        status: "new",
        source: "request_form",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSent(true);
    } catch (e: any) {
      alert(`Failed: ${e?.message || e}`);
    } finally {
      setLoading(false);
    }
  }

  if (sent)
    return (
      <main className="max-w-xl mx-auto p-6">
        <h1 className="text-2xl font-semibold mb-2">Thank you!</h1>
        <p className="opacity-80">
          We received your request and will follow up shortly.
        </p>
      </main>
    );

  return (
    <main className="max-w-xl mx-auto p-6 space-y-3">
      <h1 className="text-2xl font-semibold">Catering Request</h1>
      <div className="grid grid-cols-1 gap-2">
        <input
          className="h-10 rounded border px-3"
          placeholder="Your name"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <input
          className="h-10 rounded border px-3"
          placeholder="Email"
          value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })}
        />
        <input
          className="h-10 rounded border px-3"
          placeholder="Phone"
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            className="h-10 rounded border px-3"
            placeholder="Event type (Wedding, Corporate…)"
            value={f.eventType}
            onChange={(e) => setF({ ...f, eventType: e.target.value })}
          />
          <input
            className="h-10 rounded border px-3"
            type="date"
            value={f.eventDate}
            onChange={(e) => setF({ ...f, eventDate: e.target.value })}
          />
        </div>
        <input
          className="h-10 rounded border px-3"
          placeholder="Guests (approx.)"
          value={f.guests}
          onChange={(e) => setF({ ...f, guests: e.target.value })}
        />
        <textarea
          className="rounded border p-3"
          rows={5}
          placeholder="Notes: dietary needs, timing, pickups, budget…"
          value={f.notes}
          onChange={(e) => setF({ ...f, notes: e.target.value })}
        />
      </div>
      <button
        disabled={loading}
        onClick={submit}
        className="rounded bg-black text-white text-sm px-3 py-2 disabled:opacity-50"
      >
        {loading ? "Sending…" : "Send request"}
      </button>
    </main>
  );
}
