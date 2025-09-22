"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { app } from "../../../../lib/firebase";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import Link from "next/link";

type Line = { name: string; unit?: string; qty: number; unitPrice: number };
type QuoteDoc = {
  id: string;
  client?: { name?: string; email?: string; phone?: string };
  event?: { date?: string; type?: string; guests?: number; venue?: string };
  lineItems?: Line[];
  subtotal?: number;
  serviceFee?: number;
  taxRate?: number;
  tax?: number;
  total?: number;
  depositRequired?: number;
  status?:
    | "draft"
    | "sent"
    | "accepted"
    | "declined"
    | "scheduled"
    | "completed";
};

const money = (n: number) => `$${(Number(n) || 0).toFixed(2)}`;

export default function QuoteClientView() {
  const { id } = useParams<{ id: string }>();
  const db = getFirestore(app);

  const [q, setQ] = useState<QuoteDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, "cateringQuotes", String(id)));
        if (snap.exists()) setQ({ id: snap.id, ...(snap.data() as any) });
      } catch (e: any) {
        setError(e?.message || String(e));
      }
      setLoading(false);
    })();
  }, [db, id]);

  const totals = useMemo(
    () => ({
      subtotal: Number(q?.subtotal || 0),
      fee: Number(q?.serviceFee || 0),
      tax: Number(q?.tax || 0),
      total: Number(q?.total || 0),
      deposit: Number(q?.depositRequired || 0),
    }),
    [q]
  );

  async function updateStatus(status: "accepted" | "declined") {
    if (!q) return;
    setWorking(true);
    setError(null);
    try {
      const res = await fetch(`/api/catering/quotes/${q.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(await res.text());
      setQ((prev) => (prev ? { ...prev, status } : prev));
      alert(`Quote ${status}.`);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setWorking(false);
    }
  }

  async function payDeposit() {
    if (!q || !totals.deposit) {
      alert("No deposit required.");
      return;
    }
    setWorking(true);
    setError(null);
    try {
      const res = await fetch(`/api/catering/quotes/${q.id}/deposit`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      alert(
        "Deposit intent created. (In a real flow, redirect to checkout or show a card form.)"
      );
      console.log("PI:", json);
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setWorking(false);
    }
  }

  if (loading) return <main className="p-6">Loading…</main>;
  if (!q) return <main className="p-6">Quote not found.</main>;

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-4">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Catering Quote</h1>
          <div className="text-sm opacity-80">
            {q.client?.name} • {q.client?.email} • {q.client?.phone}
          </div>
          <div className="text-sm opacity-80 mt-1">
            {q.event?.type || ""} • {q.event?.date || ""} • guests:{" "}
            {q.event?.guests || 0}
          </div>
        </div>
        <Link
          href={`/catering/quotes/${q.id}/print`}
          className="text-xs underline"
        >
          Print
        </Link>
      </header>

      <section className="rounded border divide-y">
        <div className="p-3 text-sm font-medium">Line Items</div>
        {(q.lineItems || []).map((l, i) => (
          <div
            key={i}
            className="p-3 flex items-center justify-between text-sm"
          >
            <div>
              {l.name}
              {l.unit ? ` • ${l.unit}` : ""} • Qty {l.qty}
            </div>
            <div>{money(l.qty * l.unitPrice)}</div>
          </div>
        ))}
        <div className="p-3 text-sm flex items-center justify-between">
          <span>Subtotal</span>
          <span>{money(totals.subtotal)}</span>
        </div>
        <div className="p-3 text-sm flex items-center justify-between">
          <span>Service Fee</span>
          <span>{money(totals.fee)}</span>
        </div>
        <div className="p-3 text-sm flex items-center justify-between">
          <span>Tax</span>
          <span>{money(totals.tax)}</span>
        </div>
        <div className="p-3 text-base font-semibold flex items-center justify-between">
          <span>Total</span>
          <span>{money(totals.total)}</span>
        </div>
        {!!totals.deposit && (
          <div className="px-3 pb-3 text-sm flex items-center justify-between">
            <span>Deposit Required</span>
            <span>{money(totals.deposit)}</span>
          </div>
        )}
      </section>

      {error && <div className="text-sm text-rose-700">Error: {error}</div>}

      <div className="flex flex-wrap gap-2">
        <button
          disabled={working}
          onClick={() => updateStatus("accepted")}
          className="text-xs rounded border px-2 py-1"
        >
          Accept
        </button>
        <button
          disabled={working}
          onClick={() => updateStatus("declined")}
          className="text-xs rounded border px-2 py-1"
        >
          Decline
        </button>
        {!!totals.deposit && (
          <button
            disabled={working}
            onClick={payDeposit}
            className="text-xs rounded border px-2 py-1"
          >
            Pay Deposit
          </button>
        )}
      </div>
    </main>
  );
}
