"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { app } from "../../../../lib/firebase";
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";

type LeadDoc = {
  id: string;
  client?: { name?: string; email?: string; phone?: string };
  event?: { date?: string; type?: string; guests?: number };
  notes?: string;
  status?: "new" | "qualified" | "quoted" | "closed_won" | "closed_lost";
  createdAt?: any;
  updatedAt?: any;
  source?: string;
};

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const db = getFirestore(app);

  const [lead, setLead] = useState<LeadDoc | null>(null);
  const [status, setStatus] = useState<LeadDoc["status"]>("new");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const snap = await getDoc(doc(db, "cateringLeads", String(id)));
      if (snap.exists()) {
        const d = { id: snap.id, ...(snap.data() as any) } as LeadDoc;
        setLead(d);
        setStatus(d.status ?? "new");
      }
      setLoading(false);
    })();
  }, [db, id]);

  async function saveStatus() {
    await updateDoc(doc(db, "cateringLeads", String(id)), {
      status,
      updatedAt: serverTimestamp(),
    });
    alert("Saved.");
  }

  async function createQuote() {
    if (!lead) return;
    const q = await addDoc(collection(db, "cateringQuotes"), {
      leadId: lead.id,
      client: lead.client ?? {},
      event: lead.event ?? {},
      lineItems: [],
      subtotal: 0,
      serviceFee: 0,
      taxRate: 0,
      tax: 0,
      total: 0,
      depositRequired: 0,
      status: "draft",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Next typed-routes can be strict with template strings; cast is fine here.
    router.push(`/catering/quotes/${q.id}` as any);
  }

  if (loading) return <main className="p-6">Loading…</main>;
  if (!lead) return <main className="p-6">Not found.</main>;

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-3">
      <h1 className="text-xl font-medium">Lead • {lead.client?.name}</h1>
      <div className="rounded border p-3">
        <div className="text-sm">
          {lead.client?.email} • {lead.client?.phone}
        </div>
        <div className="text-sm opacity-80 mt-1">
          {lead.event?.date || ""} • {lead.event?.type || ""} • guests:{" "}
          {lead.event?.guests || 0}
        </div>
        {lead.notes && (
          <div className="text-sm opacity-80 mt-2 whitespace-pre-wrap">
            {lead.notes}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as LeadDoc["status"])}
          className="h-9 rounded border px-2 text-sm"
        >
          <option value="new">new</option>
          <option value="qualified">qualified</option>
          <option value="quoted">quoted</option>
          <option value="closed_won">closed_won</option>
          <option value="closed_lost">closed_lost</option>
        </select>
        <button
          className="text-xs rounded border px-2 py-1"
          onClick={saveStatus}
        >
          Save
        </button>
        <button
          className="text-xs rounded border px-2 py-1"
          onClick={createQuote}
        >
          Create Quote
        </button>
      </div>
    </main>
  );
}
