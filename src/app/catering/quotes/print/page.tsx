"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { app } from "../../../../lib/firebase";
import { getFirestore, doc, getDoc } from "firebase/firestore";

const money = (n: number) => `$${(Number(n) || 0).toFixed(2)}`;

export default function QuotePrint() {
  const { id } = useParams<{ id: string }>();
  const db = getFirestore(app);
  const [q, setQ] = useState<any | null>(null);

  useEffect(() => {
    (async () => {
      const snap = await getDoc(doc(db, "cateringQuotes", String(id)));
      if (snap.exists()) setQ({ id: snap.id, ...(snap.data() as any) });
    })();
  }, [db, id]);

  if (!q) return <main className="p-6">Loading…</main>;

  return (
    <main className="p-6 print:p-0 print:m-0">
      <style>{`
        @media print {
          .no-print{ display:none }
          body, html { background:#fff }
        }
      `}</style>
      <div className="max-w-3xl mx-auto bg-white p-6 border">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-2xl font-bold">Three Little Birds — Quote</div>
            <div className="text-sm opacity-70">Quote ID: {q.id}</div>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print text-xs rounded border px-2 py-1"
          >
            Print
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="font-medium">Client</div>
            <div>{q.client?.name}</div>
            <div>{q.client?.email}</div>
            <div>{q.client?.phone}</div>
          </div>
          <div>
            <div className="font-medium">Event</div>
            <div>{q.event?.type}</div>
            <div>{q.event?.date}</div>
            <div>Guests: {q.event?.guests || 0}</div>
            {q.event?.venue && <div>Venue: {q.event.venue}</div>}
          </div>
        </div>

        <table className="w-full mt-6 text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="py-2">Item</th>
              <th className="py-2">Unit</th>
              <th className="py-2">Qty</th>
              <th className="py-2 text-right">Unit Price</th>
              <th className="py-2 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody>
            {(q.lineItems || []).map((l: any, i: number) => (
              <tr key={i} className="border-b">
                <td className="py-1">{l.name}</td>
                <td className="py-1">{l.unit || ""}</td>
                <td className="py-1">{l.qty}</td>
                <td className="py-1 text-right">{money(l.unitPrice)}</td>
                <td className="py-1 text-right">
                  {money(l.unitPrice * l.qty)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{money(q.subtotal || 0)}</span>
          </div>
          <div className="flex justify-between">
            <span>Service Fee</span>
            <span>{money(q.serviceFee || 0)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax</span>
            <span>{money(q.tax || 0)}</span>
          </div>
          <div className="flex justify-between font-semibold text-base">
            <span>Total</span>
            <span>{money(q.total || 0)}</span>
          </div>
          {q.depositRequired ? (
            <div className="flex justify-between">
              <span>Deposit Required</span>
              <span>{money(q.depositRequired)}</span>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
