"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { app } from "../../../lib/firebase";
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc,
  serverTimestamp,
  getDocs,
  collection,
} from "firebase/firestore";
import Link from "next/link";

type Line = { name: string; unit?: string; qty: number; unitPrice: number };
type QuoteDoc = {
  id: string;
  leadId?: string;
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
  createdAt?: any;
  updatedAt?: any;
};

const money = (n: number) => `$${(Number(n) || 0).toFixed(2)}`;

export default function QuotePage() {
  const { id } = useParams<{ id: string }>();
  const db = getFirestore(app);

  const [q, setQ] = useState<QuoteDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lines, setLines] = useState<Line[]>([]);
  const [serviceFee, setServiceFee] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [deposit, setDeposit] = useState(0);
  const [status, setStatus] =
    useState<NonNullable<QuoteDoc["status"]>>("draft");
  const [schedType, setSchedType] = useState<"pickup" | "delivery">("pickup");
  const [schedTime, setSchedTime] = useState<string>("10:00");
  const [schedLoc, setSchedLoc] = useState<string>("main");
  const [schedTickets, setSchedTickets] = useState<boolean>(true);
  const [packages, setPackages] = useState<
    Array<{
      id: string;
      name: string;
      pricePerPerson: number;
      min: number;
      notes?: string;
    }>
  >([]);
  const [pkgHeadcount, setPkgHeadcount] = useState<number>(0);
  const [pkgId, setPkgId] = useState<string>("");

  // One fetch: quote + packages
  useEffect(() => {
    (async () => {
      setError(null);
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "cateringQuotes", String(id)));
        if (snap.exists()) {
          const d = { id: snap.id, ...(snap.data() as any) } as QuoteDoc;
          setQ(d);
          setLines(d.lineItems || []);
          setServiceFee(Number(d.serviceFee || 0));
          setTaxRate(Number(d.taxRate || 0));
          setDeposit(Number(d.depositRequired || 0));
          setStatus(d.status || "draft");
        }
        const pSnap = await getDocs(collection(db, "cateringPackages"));
        setPackages(
          pSnap.docs.map((d) => {
            const p = d.data() as any;
            return {
              id: d.id,
              name: String(p.name || ""),
              pricePerPerson: Number(p.pricePerPerson || 0),
              min: Number(p.min || 0),
              notes: p.notes || "",
            };
          })
        );
      } catch (e: any) {
        setError(e?.message || String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [db, id]);

  const subtotal = useMemo(
    () =>
      lines.reduce(
        (s, l) => s + Number(l.qty || 0) * Number(l.unitPrice || 0),
        0
      ),
    [lines]
  );
  const tax = useMemo(() => subtotal * (taxRate / 100), [subtotal, taxRate]);
  const total = useMemo(
    () => subtotal + serviceFee + tax,
    [subtotal, serviceFee, tax]
  );

  async function save() {
    setWorking(true);
    setError(null);
    try {
      await updateDoc(doc(db, "cateringQuotes", String(id)), {
        lineItems: lines,
        serviceFee,
        taxRate,
        tax,
        subtotal,
        total,
        depositRequired: deposit,
        status,
        updatedAt: serverTimestamp(),
      });
      alert("Saved.");
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setWorking(false);
    }
  }

  function addPackageToQuote() {
    const pkg = packages.find((p) => p.id === pkgId);
    if (!pkg) {
      alert("Select a package");
      return;
    }
    const hc = Math.max(pkg.min, pkgHeadcount || 0);
    const line = {
      name: pkg.name,
      unit: "person",
      qty: hc,
      unitPrice: pkg.pricePerPerson,
    };
    setLines((prev) => [...prev, line]);
    setPkgId("");
    setPkgHeadcount(0);
  }

  async function sendQuote() {
    if (!q) return;
    setWorking(true);
    setError(null);
    try {
      const res = await fetch(`/api/catering/quotes/${q.id}/send`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(await res.text());
      alert("Quote sent!");
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setWorking(false);
    }
  }

  function copyClientLink() {
    if (!q) return;
    const url = `${location.origin}/catering/quotes/${q.id}/view`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url);
      alert("Client link copied to clipboard!");
    } else {
      prompt("Copy client link:", url);
    }
  }

  if (loading) return <main className="p-6">Loading…</main>;
  if (!q) return <main className="p-6">Not found.</main>;

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-4">
      <header className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium">Quote • {q.client?.name}</h1>
          <div className="text-sm opacity-80">
            {q.event?.type || ""} • {q.event?.date || ""} • guests:{" "}
            {q.event?.guests || 0}
          </div>
          {q.client?.email && (
            <div className="text-sm opacity-80">
              {q.client.email} • {q.client?.phone || ""}
            </div>
          )}
        </div>

        <div className="text-right">
          <div className="text-sm">Subtotal: {money(subtotal)}</div>
          <div className="text-sm">Service Fee: {money(serviceFee)}</div>
          <div className="text-sm">Tax: {money(tax)}</div>
          <div className="text-lg font-semibold">Total: {money(total)}</div>
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <button
              className="text-xs rounded border px-2 py-1"
              onClick={copyClientLink}
            >
              Copy client link
            </button>
            <Link
              href={`/catering/quotes/${q.id}/print`}
              className="text-xs rounded border px-2 py-1"
            >
              Print
            </Link>
            <a
              className="text-xs rounded border px-2 py-1"
              href={`/api/catering/quotes/${q.id}/pdf`}
              target="_blank"
            >
              Download PDF
            </a>
            <button
              disabled={working}
              onClick={sendQuote}
              className="text-xs rounded border px-2 py-1 disabled:opacity-50"
            >
              {working ? "Sending…" : "Send quote"}
            </button>
          </div>
        </div>
      </header>

      {/* Lines */}
      <section className="rounded border divide-y">
        <div className="p-3 flex items-center justify-between">
          <div className="text-sm font-medium">Line Items</div>
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={() =>
              setLines((l) => [
                ...l,
                { name: "", unit: "unit", qty: 1, unitPrice: 0 },
              ])
            }
          >
            + Add line
          </button>
        </div>
        {lines.map((l, idx) => (
          <div key={idx} className="p-3 grid grid-cols-12 gap-2 items-center">
            <input
              className="col-span-5 h-9 rounded border px-2"
              placeholder="Name"
              value={l.name}
              onChange={(e) =>
                setLines((v) =>
                  v.map((x, i) =>
                    i === idx ? { ...x, name: e.target.value } : x
                  )
                )
              }
            />
            <input
              className="col-span-2 h-9 rounded border px-2"
              placeholder="Unit (tray/guest)"
              value={l.unit || ""}
              onChange={(e) =>
                setLines((v) =>
                  v.map((x, i) =>
                    i === idx ? { ...x, unit: e.target.value } : x
                  )
                )
              }
            />
            <input
              className="col-span-2 h-9 rounded border px-2"
              type="number"
              placeholder="Qty"
              value={l.qty}
              onChange={(e) =>
                setLines((v) =>
                  v.map((x, i) =>
                    i === idx ? { ...x, qty: Number(e.target.value) || 0 } : x
                  )
                )
              }
            />
            <input
              className="col-span-2 h-9 rounded border px-2"
              type="number"
              step="0.01"
              placeholder="Unit price"
              value={l.unitPrice}
              onChange={(e) =>
                setLines((v) =>
                  v.map((x, i) =>
                    i === idx
                      ? { ...x, unitPrice: Number(e.target.value) || 0 }
                      : x
                  )
                )
              }
            />
            <div className="col-span-1 text-right text-sm">
              {money((l.qty || 0) * (l.unitPrice || 0))}
            </div>
            <div className="col-span-12 flex justify-end gap-2">
              <button
                className="text-xs rounded border px-2 py-1"
                onClick={() => setLines((v) => v.filter((_, i) => i !== idx))}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Add package (per-person) */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Add Package</div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
          <select
            value={pkgId}
            onChange={(e) => setPkgId(e.target.value)}
            className="h-9 rounded border px-2 text-sm"
          >
            <option value="">Select a package…</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ${p.pricePerPerson.toFixed(2)}/person (min {p.min})
              </option>
            ))}
          </select>
          <input
            type="number"
            className="h-9 rounded border px-2 text-sm"
            placeholder="Headcount"
            value={pkgHeadcount || ""}
            onChange={(e) => setPkgHeadcount(Number(e.target.value) || 0)}
          />
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={addPackageToQuote}
          >
            Add to quote
          </button>
          {pkgId && (
            <div className="text-xs opacity-70">
              {packages.find((p) => p.id === pkgId)?.notes || ""}
            </div>
          )}
        </div>
      </section>

      {/* Schedule (Create Order & KDS) */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Schedule Order</div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
          <select
            value={schedType}
            onChange={(e) =>
              setSchedType(e.target.value as "pickup" | "delivery")
            }
            className="h-9 rounded border px-2 text-sm"
            title="Fulfillment type"
          >
            <option value="pickup">Pickup</option>
            <option value="delivery">Delivery</option>
          </select>
          <input
            type="time"
            value={schedTime}
            onChange={(e) => setSchedTime(e.target.value || "10:00")}
            className="h-9 rounded border px-2 text-sm"
            title="Time (HH:mm)"
          />
          <input
            value={schedLoc}
            onChange={(e) => setSchedLoc(e.target.value || "main")}
            className="h-9 rounded border px-2 text-sm"
            placeholder="Location ID"
            title="Location ID"
          />
          <label className="text-xs flex items-center gap-2">
            <input
              type="checkbox"
              checked={schedTickets}
              onChange={(e) => setSchedTickets(e.target.checked)}
            />
            Create KDS tickets
          </label>
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={async () => {
              if (!q) return;
              setWorking(true);
              setError(null);
              try {
                const res = await fetch(
                  `/api/catering/quotes/${q.id}/schedule`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      type: schedType,
                      time: schedTime, // "HH:mm"
                      locationId: schedLoc || "main",
                      createTickets: schedTickets,
                    }),
                  }
                );
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json?.error || (await res.text()));
                alert(`Order scheduled: ${json.orderId}`);
              } catch (e: any) {
                setError(e?.message || String(e));
              } finally {
                setWorking(false);
              }
            }}
          >
            Schedule Order
          </button>
        </div>
        <div className="text-xs opacity-70 mt-1">
          Uses the quote’s event date (or today if missing). Creates an order
          and (optionally) KDS tickets.
        </div>
      </section>

      {/* Fees / tax / deposit / status */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <div className="text-xs opacity-70">Service Fee</div>
          <input
            className="h-9 rounded border px-2 w-full"
            type="number"
            step="0.01"
            value={serviceFee}
            onChange={(e) => setServiceFee(Number(e.target.value) || 0)}
          />
        </div>
        <div>
          <div className="text-xs opacity-70">Tax %</div>
          <input
            className="h-9 rounded border px-2 w-full"
            type="number"
            step="0.1"
            value={taxRate}
            onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
          />
        </div>
        <div>
          <div className="text-xs opacity-70">Deposit Required</div>
          <input
            className="h-9 rounded border px-2 w-full"
            type="number"
            step="0.01"
            value={deposit}
            onChange={(e) => setDeposit(Number(e.target.value) || 0)}
          />
        </div>
        <div>
          <div className="text-xs opacity-70">Status</div>
          <select
            className="h-9 rounded border px-2 w-full"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as NonNullable<QuoteDoc["status"]>)
            }
          >
            <option value="draft">draft</option>
            <option value="sent">sent</option>
            <option value="accepted">accepted</option>
            <option value="declined">declined</option>
            <option value="scheduled">scheduled</option>
            <option value="completed">completed</option>
          </select>
        </div>
      </section>

      {error && <div className="text-sm text-rose-700">Error: {error}</div>}

      <div className="flex gap-2">
        <button
          className="rounded bg-black text-white text-sm px-3 py-2"
          onClick={save}
          disabled={working}
        >
          {working ? "Saving…" : "Save"}
        </button>
        <a className="rounded border text-sm px-3 py-2" href="/catering">
          Back
        </a>
      </div>
    </main>
  );
}
