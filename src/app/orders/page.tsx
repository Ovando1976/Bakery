"use client";

import { useEffect, useMemo, useState } from "react";
import { app } from "../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  updateDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { format } from "date-fns";

type Selected = Record<string, string | undefined>;
type OrderItem = {
  name: string;
  qty?: number;
  unitPrice?: number | string;
  lineTotal?: number | string;
  selected?: Selected;
  stations?: string[];
};
type Fulfillment = {
  type: "pickup" | "delivery";
  slot?: string; // ISO
  locationId?: string;
  address?: { line1?: string; city?: string; region?: string; postal?: string };
};
type OrderDoc = {
  id: string;
  items: OrderItem[];
  total?: number | string;
  status?: string;
  fulfillment?: Fulfillment;
  timeline?: { s: string; t: number }[];
  updatedAt?: any;
  createdAt?: any;
};

const db = getFirestore(app);
const num = (v: unknown) =>
  typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) || 0 : 0;
const fmtMoney = (v: unknown) => `$${num(v).toFixed(2)}`;
const STATUSES = [
  "queued",
  "in_production",
  "ready",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

function chip(status?: string) {
  const base = "text-[11px] px-2 py-0.5 rounded-full border";
  switch (status) {
    case "queued":
      return `${base} border-zinc-300 text-zinc-700 bg-zinc-50`;
    case "in_production":
      return `${base} border-amber-300 text-amber-800 bg-amber-50`;
    case "ready":
      return `${base} border-emerald-300 text-emerald-800 bg-emerald-50`;
    case "out_for_delivery":
      return `${base} border-sky-300 text-sky-800 bg-sky-50`;
    case "delivered":
      return `${base} border-green-300 text-green-800 bg-green-50`;
    case "cancelled":
      return `${base} border-rose-300 text-rose-800 bg-rose-50`;
    default:
      return `${base} border-zinc-300 text-zinc-700`;
  }
}

function orderTime(o: OrderDoc): number | null {
  // prefer updatedAt (Timestamp), else createdAt, else fulfillment slot, else first timeline
  // Firestore Timestamp has toDate()
  // @ts-ignore
  if (o.updatedAt?.toDate) return o.updatedAt.toDate().getTime();
  // @ts-ignore
  if (o.createdAt?.toDate) return o.createdAt.toDate().getTime();
  if (o.fulfillment?.slot) return new Date(o.fulfillment.slot).getTime();
  if (o.timeline?.length) return o.timeline[0].t || null;
  return null;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDoc[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<
    "all" | (typeof STATUSES)[number]
  >("all");
  const [fulfillFilter, setFulfillFilter] = useState<
    "all" | "pickup" | "delivery"
  >("all");
  const [from, setFrom] = useState<string>(""); // YYYY-MM-DD
  const [to, setTo] = useState<string>(""); // YYYY-MM-DD

  // Detail drawer
  const [open, setOpen] = useState<OrderDoc | null>(null);

  async function load() {
    setLoading(true);
    try {
      const qy = query(collection(db, "orders"), orderBy("updatedAt", "desc"));
      const snap = await getDocs(qy).catch(
        async () => await getDocs(collection(db, "orders"))
      );
      setOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const fromTs = from ? new Date(from + "T00:00:00").getTime() : null;
    const toTs = to ? new Date(to + "T23:59:59").getTime() : null;
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (fulfillFilter !== "all" && o.fulfillment?.type !== fulfillFilter)
        return false;
      const t = orderTime(o);
      if (fromTs && (t ?? 0) < fromTs) return false;
      if (toTs && (t ?? 0) > toTs) return false;
      return true;
    });
  }, [orders, statusFilter, fulfillFilter, from, to]);

  // Totals bar (counts by status for *filtered* set)
  const statusCounts = useMemo(() => {
    const out = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<
      (typeof STATUSES)[number],
      number
    >;
    filtered.forEach((o) => {
      if (o.status && (o.status as any) in out)
        out[o.status as (typeof STATUSES)[number]]++;
      else out.queued++;
    });
    return out;
  }, [filtered]);

  // Simple 14-day per-day chart (counts)
  const chartData = useMemo(() => {
    const days: { key: string; label: string; count: number }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = format(d, "yyyy-MM-dd");
      const label = format(d, "MM/d");
      days.push({ key, label, count: 0 });
    }
    // count filtered orders per day
    filtered.forEach((o) => {
      const t = orderTime(o);
      if (!t) return;
      const k = format(new Date(t), "yyyy-MM-dd");
      const slot = days.find((x) => x.key === k);
      if (slot) slot.count++;
    });
    const max = Math.max(1, ...days.map((d) => d.count));
    return { days, max };
  }, [filtered]);

  async function setStatus(o: OrderDoc, status: (typeof STATUSES)[number]) {
    try {
      await updateDoc(doc(db, "orders", o.id), {
        status,
        timeline: [...(o.timeline || []), { s: status, t: Date.now() }],
        updatedAt: new Date(),
      } as any);
      await load();
    } catch (e: any) {
      alert(`Failed to update: ${e?.message || e}`);
    }
  }

  function exportCsv() {
    const header = [
      "order_id",
      "status",
      "fulfillment",
      "slot",
      "location",
      "item_name",
      "qty",
      "unit_price",
      "line_total",
      "selected",
      "total",
    ];
    const rows: string[][] = [];
    for (const o of filtered) {
      const base = [
        o.id,
        o.status || "queued",
        o.fulfillment?.type || "",
        o.fulfillment?.slot || "",
        o.fulfillment?.locationId || "",
      ];
      if (Array.isArray(o.items) && o.items.length) {
        for (const it of o.items) {
          const sel = Object.entries(it.selected || {})
            .filter(([, v]) => !!v)
            .map(([k, v]) => `${k}:${v}`)
            .join("|");
          rows.push([
            ...base,
            it.name || "",
            String(it.qty ?? 1),
            String(num(it.unitPrice ?? 0)),
            String(num(it.lineTotal ?? num(it.unitPrice ?? 0) * (it.qty ?? 1))),
            sel,
            String(num(o.total ?? 0)),
          ]);
        }
      } else {
        rows.push([...base, "", "0", "0", "0", "", String(num(o.total ?? 0))]);
      }
    }
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orders_export.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-medium mr-auto">Orders</h2>

        {/* Filters */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="h-9 rounded border px-2 text-sm"
        >
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => (
            <option value={s} key={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={fulfillFilter}
          onChange={(e) => setFulfillFilter(e.target.value as any)}
          className="h-9 rounded border px-2 text-sm"
        >
          <option value="all">All Fulfillment</option>
          <option value="pickup">Pickup</option>
          <option value="delivery">Delivery</option>
        </select>

        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-9 rounded border px-2 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-9 rounded border px-2 text-sm"
        />

        <button
          className="text-xs rounded border px-2 py-1"
          onClick={() => {
            setStatusFilter("all");
            setFulfillFilter("all");
            setFrom("");
            setTo("");
          }}
        >
          Clear
        </button>
        <button className="text-xs rounded border px-2 py-1" onClick={load}>
          Refresh
        </button>
        <button
          className="text-xs rounded border px-2 py-1"
          onClick={exportCsv}
        >
          Export CSV
        </button>
      </div>

      {/* Status totals bar */}
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <span key={s} className={chip(s)}>
            {s}: {statusCounts[s]}
          </span>
        ))}
      </div>

      {/* 14-day chart */}
      <div className="mb-6">
        <div className="text-sm font-medium mb-1">Orders — last 14 days</div>
        <div className="flex items-end gap-2 h-24">
          {chartData.days.map((d) => {
            const h = Math.round((d.count / chartData.max) * 80) + 4; // px
            return (
              <div key={d.key} className="flex flex-col items-center">
                <div
                  style={{
                    height: h,
                    width: 10,
                    background: "#2F855A",
                    borderRadius: 2,
                  }}
                />
                <div className="text-[10px] mt-1 opacity-70">{d.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div>Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-sm opacity-70">No orders match.</div>
      ) : (
        <OrderList
          orders={filtered}
          setStatus={setStatus}
          open={open}
          setOpen={setOpen}
        />
      )}

      {open && (
        <OrderDrawer
          order={open}
          onClose={() => setOpen(null)}
          setStatus={setStatus}
        />
      )}
    </main>
  );
}

/* ---------- split smaller pieces for readability ---------- */
function OrderList({
  orders,
  setStatus,
  open,
  setOpen,
}: {
  orders: OrderDoc[];
  setStatus: (o: OrderDoc, s: any) => void;
  open: OrderDoc | null;
  setOpen: (o: OrderDoc | null) => void;
}) {
  return (
    <ul className="space-y-4">
      {orders.map((o) => {
        const when = o.fulfillment?.slot
          ? format(new Date(o.fulfillment.slot), "eee, MMM d • h:mm a")
          : orderTime(o)
          ? format(orderTime(o)!, "MMM d, h:mm a")
          : "";

        return (
          <li key={o.id} className="border rounded p-3">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <button
                    className="font-medium underline"
                    onClick={() => setOpen(o)}
                  >
                    Order • {o.id.slice(0, 6)}
                  </button>
                  <span className={chip(o.status)}>{o.status ?? "queued"}</span>
                </div>
                <div className="text-xs opacity-70 mt-1">
                  {o.fulfillment?.type === "pickup" ? "Pickup" : "Delivery"}
                  {when ? ` • ${when}` : ""}
                  {o.fulfillment?.locationId
                    ? ` • ${o.fulfillment.locationId}`
                    : ""}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{fmtMoney(o.total)}</div>
                <div className="text-xs opacity-70">
                  Items: {o.items?.length ?? 0}
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="mt-3 divide-y">
              {(o.items || []).map((it, idx) => {
                const qty = it.qty ?? 1;
                const unit =
                  num(it.unitPrice ?? it.lineTotal ?? 0) / qty ||
                  num(it.unitPrice ?? 0);
                const line = num(it.lineTotal ?? unit * qty);
                const selections = Object.entries(it.selected || {})
                  .filter(([, v]) => !!v)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" • ");

                return (
                  <div
                    key={idx}
                    className="py-2 flex items-start justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium">{it.name}</div>
                      {selections && (
                        <div className="text-[12px] opacity-70 mt-0.5">
                          {selections}
                        </div>
                      )}
                      {it.stations?.length ? (
                        <div className="text-[11px] opacity-60 mt-0.5">
                          Stations: {it.stations.join(", ")}
                        </div>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <div className="text-[12px] opacity-70">
                        {qty} × {fmtMoney(unit)}
                      </div>
                      <div className="text-sm">{fmtMoney(line)}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="mt-3 flex flex-wrap gap-2">
              {o.status !== "in_production" && o.status !== "ready" && (
                <button
                  className="text-xs rounded border px-2 py-1"
                  onClick={() => setStatus(o, "in_production")}
                >
                  Start Production
                </button>
              )}
              {o.status !== "ready" && (
                <button
                  className="text-xs rounded border px-2 py-1"
                  onClick={() => setStatus(o, "ready")}
                >
                  Mark Ready
                </button>
              )}
              {o.fulfillment?.type === "delivery" &&
                o.status !== "out_for_delivery" && (
                  <button
                    className="text-xs rounded border px-2 py-1"
                    onClick={() => setStatus(o, "out_for_delivery")}
                  >
                    Out for Delivery
                  </button>
                )}
              {o.status !== "delivered" && (
                <button
                  className="text-xs rounded border px-2 py-1"
                  onClick={() => setStatus(o, "delivered")}
                >
                  Mark Delivered
                </button>
              )}
              <a href="/kds" className="text-xs rounded border px-2 py-1">
                Open KDS
              </a>
              <button
                className="text-xs rounded border px-2 py-1"
                onClick={() => setOpen(o)}
              >
                Details
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function OrderDrawer({
  order,
  onClose,
  setStatus,
}: {
  order: OrderDoc;
  onClose: () => void;
  setStatus: (o: OrderDoc, s: any) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/40 flex justify-end z-50">
      <div className="w-full max-w-md h-full bg-white p-4 overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="text-lg font-semibold">Order • {order.id}</div>
          <button
            className="text-xs rounded border px-2 py-1"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="mb-3">
          <div className="flex items-center gap-2">
            <span className={chip(order.status)}>
              {order.status ?? "queued"}
            </span>
          </div>
          <div className="text-sm opacity-70 mt-1">
            {order.fulfillment?.type === "pickup" ? "Pickup" : "Delivery"}
            {order.fulfillment?.slot
              ? ` • ${format(
                  new Date(order.fulfillment.slot),
                  "eee, MMM d • h:mm a"
                )}`
              : ""}
            {order.fulfillment?.locationId
              ? ` • ${order.fulfillment.locationId}`
              : ""}
          </div>
          {order.fulfillment?.address?.line1 && (
            <div className="text-sm mt-1">
              {order.fulfillment.address.line1}
              {order.fulfillment.address.city
                ? `, ${order.fulfillment.address.city}`
                : ""}{" "}
              <a
                className="text-xs underline"
                target="_blank"
                href={`https://maps.google.com/?q=${encodeURIComponent(
                  `${order.fulfillment.address.line1} ${
                    order.fulfillment.address.city || ""
                  } ${order.fulfillment.address.region || ""} ${
                    order.fulfillment.address.postal || ""
                  }`
                )}`}
              >
                Map
              </a>
            </div>
          )}
        </div>

        <div className="border rounded">
          {(order.items || []).map((it, idx) => {
            const qty = it.qty ?? 1;
            const unit =
              num(it.unitPrice ?? it.lineTotal ?? 0) / qty ||
              num(it.unitPrice ?? 0);
            const line = num(it.lineTotal ?? unit * qty);
            const selections = Object.entries(it.selected || {})
              .filter(([, v]) => !!v)
              .map(([k, v]) => `${k}: ${v}`)
              .join(" • ");
            return (
              <div key={idx} className="p-3 border-b last:border-b-0">
                <div className="text-sm font-medium">{it.name}</div>
                {selections && (
                  <div className="text-[12px] opacity-70 mt-0.5">
                    {selections}
                  </div>
                )}
                {it.stations?.length ? (
                  <div className="text-[11px] opacity-60 mt-0.5">
                    Stations: {it.stations.join(", ")}
                  </div>
                ) : null}
                <div className="text-right text-sm mt-1">
                  {qty} × {fmtMoney(unit)} = <b>{fmtMoney(line)}</b>
                </div>
              </div>
            );
          })}
        </div>

        {order.timeline?.length ? (
          <div className="mt-3">
            <div className="text-sm font-medium mb-1">Timeline</div>
            <ul className="space-y-1 text-[12px] opacity-80">
              {order.timeline.map((t, i) => (
                <li key={i}>
                  <span className="font-mono">{t.s}</span> •{" "}
                  {t.t ? format(new Date(t.t), "MMM d, h:mm a") : "-"}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          {order.status !== "in_production" && order.status !== "ready" && (
            <button
              className="text-xs rounded border px-2 py-1"
              onClick={() => setStatus(order, "in_production")}
            >
              Start Production
            </button>
          )}
          {order.status !== "ready" && (
            <button
              className="text-xs rounded border px-2 py-1"
              onClick={() => setStatus(order, "ready")}
            >
              Mark Ready
            </button>
          )}
          {order.fulfillment?.type === "delivery" &&
            order.status !== "out_for_delivery" && (
              <button
                className="text-xs rounded border px-2 py-1"
                onClick={() => setStatus(order, "out_for_delivery")}
              >
                Out for Delivery
              </button>
            )}
          {order.status !== "delivered" && (
            <button
              className="text-xs rounded border px-2 py-1"
              onClick={() => setStatus(order, "delivered")}
            >
              Mark Delivered
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
