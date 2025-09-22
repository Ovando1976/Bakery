"use client";
import { useEffect, useState } from "react";
import { app } from "../../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

type Pkg = {
  id: string;
  name: string;
  pricePerPerson: number;
  min: number;
  notes?: string;
};

export default function PackagesPage() {
  const db = getFirestore(app);
  const [rows, setRows] = useState<Pkg[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Partial<Pkg>>({
    name: "",
    pricePerPerson: 0,
    min: 0,
    notes: "",
  });

  async function load() {
    setLoading(true);
    const snap = await getDocs(collection(db, "cateringPackages"));
    setRows(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
    setLoading(false);
  }
  useEffect(() => {
    load();
  }, []);

  async function save() {
    if (!draft.name) {
      alert("Name required");
      return;
    }
    if ((draft as any).id) {
      await updateDoc(doc(db, "cateringPackages", String((draft as any).id)), {
        name: String(draft.name),
        pricePerPerson: Number(draft.pricePerPerson) || 0,
        min: Number(draft.min) || 0,
        notes: draft.notes || "",
        updatedAt: serverTimestamp(),
      } as any);
    } else {
      await addDoc(collection(db, "cateringPackages"), {
        name: String(draft.name),
        pricePerPerson: Number(draft.pricePerPerson) || 0,
        min: Number(draft.min) || 0,
        notes: draft.notes || "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      } as any);
    }
    setDraft({ name: "", pricePerPerson: 0, min: 0, notes: "" });
    load();
  }
  async function remove(id: string) {
    if (!confirm("Delete package?")) return;
    await deleteDoc(doc(db, "cateringPackages", id));
    load();
  }

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-medium">Catering Packages</h1>
        <a href="/catering" className="text-xs underline">
          Back
        </a>
      </div>

      {/* editor */}
      <div className="rounded border p-3 grid grid-cols-1 md:grid-cols-4 gap-2">
        <input
          className="h-9 rounded border px-2"
          placeholder="Name"
          value={draft.name as any}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
        <input
          className="h-9 rounded border px-2"
          type="number"
          step="0.01"
          placeholder="Price per person"
          value={Number(draft.pricePerPerson || 0)}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              pricePerPerson: Number(e.target.value) || 0,
            }))
          }
        />
        <input
          className="h-9 rounded border px-2"
          type="number"
          placeholder="Minimum"
          value={Number(draft.min || 0)}
          onChange={(e) =>
            setDraft((d) => ({ ...d, min: Number(e.target.value) || 0 }))
          }
        />
        <button className="text-xs rounded border px-2 py-1" onClick={save}>
          {(draft as any).id ? "Update" : "Add Package"}
        </button>
        <textarea
          className="md:col-span-4 rounded border p-2"
          rows={3}
          placeholder="Notes"
          value={draft.notes as any}
          onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
        />
      </div>

      {/* list */}
      {loading ? (
        <div>Loading…</div>
      ) : (
        <ul className="divide-y rounded border">
          {rows.map((p) => (
            <li key={p.id} className="p-3 flex items-center justify-between">
              <div>
                <div className="font-medium">{p.name}</div>
                <div className="text-xs opacity-70">
                  ${Number(p.pricePerPerson || 0).toFixed(2)}/person • min{" "}
                  {Number(p.min || 0)}
                </div>
                {p.notes && (
                  <div className="text-xs opacity-70 mt-1">{p.notes}</div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="text-xs rounded border px-2 py-1"
                  onClick={() => setDraft(p)}
                >
                  Edit
                </button>
                <button
                  className="text-xs rounded border px-2 py-1 text-rose-700 border-rose-300"
                  onClick={() => remove(p.id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
          {!rows.length && (
            <li className="p-3 text-sm opacity-70">No packages yet.</li>
          )}
        </ul>
      )}
    </main>
  );
}
