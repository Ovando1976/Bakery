// apps/admin-web/app/preorders/page.tsx
"use client";

import { useEffect, useState } from "react";
import { app } from "../../lib/firebase";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  writeBatch,
  doc,
} from "firebase/firestore";
import { format, parseISO } from "date-fns";

type CampaignItem = {
  sku?: string;
  name?: string;
  price?: number;
  stations?: string[];
};
type Campaign = {
  slug: string;
  title: string;
  active: boolean;
  orderWindow: { open: string; close: string };
  pickup: {
    dates: string[];
    locationId: string;
    slotStart: string;
    slotEnd: string;
    intervalMinutes: number;
  };
  promoCopy?: string;
  capacityOverrides?: {
    station: string;
    windowMinutes: number;
    unitsPerWindow: number;
  }[];
  items?: CampaignItem[];
};

type CapacityRule = {
  locationId: string;
  station: string;
  windowMinutes: number;
  unitsPerWindow: number;
};

/* ---------- helpers (no hooks) ---------- */
function hmToMinutes(hm: string) {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + (m || 0);
}
function minutesBetween(a: string, b: string) {
  return Math.max(0, hmToMinutes(b) - hmToMinutes(a));
}
function effectiveCapacityForCampaign(
  c: Campaign,
  allRules: CapacityRule[]
): CapacityRule[] {
  const base = allRules.filter((r) => r.locationId === c.pickup.locationId);
  const byStation = new Map<string, CapacityRule>();
  base.forEach((r) => byStation.set(r.station, r));
  (c.capacityOverrides || []).forEach((ov) =>
    byStation.set(ov.station, {
      locationId: c.pickup.locationId,
      station: ov.station,
      windowMinutes: ov.windowMinutes,
      unitsPerWindow: ov.unitsPerWindow,
    })
  );
  return [...byStation.values()];
}
function csvEscape(v: unknown) {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function downloadCsv(filename: string, rows: string[][]) {
  const header = rows[0];
  const body = rows.slice(1);
  const csv = [
    header.join(","),
    ...body.map((r) => r.map(csvEscape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function PreordersPage() {
  const db = getFirestore(app);
  const [rows, setRows] = useState<Campaign[]>([]);
  const [rules, setRules] = useState<CapacityRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [campSnap, ruleSnap] = await Promise.all([
          getDocs(collection(db, "preorderCampaigns")),
          getDocs(collection(db, "capacityRules")),
        ]);
        const data = campSnap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as unknown as Campaign[];
        data.sort(
          (a, b) =>
            +new Date(a.orderWindow.close) - +new Date(b.orderWindow.close)
        );
        setRows(data);
        setRules(
          ruleSnap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          })) as unknown as CapacityRule[]
        );
      } catch (e: any) {
        setError(e?.message ?? String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [db]);

  async function createTestOrder(c: Campaign) {
    try {
      const date = c.pickup.dates[0] || format(new Date(), "yyyy-MM-dd");
      const slot = `${date}T10:00:00-04:00`;
      const items = [
        {
          itemId: "pumpkin-pie-9",
          name: 'Pumpkin Pie 9"',
          qty: 1,
          unitPrice: 22,
          lineTotal: 22,
          stations: ["Bake", "Finish"],
        },
        {
          itemId: "dinner-rolls-12",
          name: "Dinner Rolls (12)",
          qty: 1,
          unitPrice: 10,
          lineTotal: 10,
          stations: ["Bake"],
        },
      ];
      const subtotal = items.reduce(
        (s: number, it: any) => s + it.lineTotal,
        0
      );
      const order = {
        channel: "web" as const,
        items,
        subtotal,
        tax: 0,
        tip: 0,
        total: subtotal,
        status: "queued" as const,
        fulfillment: {
          type: "pickup" as const,
          slot,
          locationId: c.pickup.locationId,
        },
        notes: `Test preorder for ${c.slug}`,
        timeline: [{ s: "created", t: Date.now() }],
      };
      const ref = await addDoc(collection(db, "orders"), order);

      // Fallback KDS tickets (until Functions are live)
      const stationSet = new Set<string>();
      for (const it of items)
        (it.stations || []).forEach((s: string) => stationSet.add(s));
      const batch = writeBatch(db);
      [...stationSet].forEach((st) =>
        batch.set(doc(collection(db, "stations")), {
          orderId: ref.id,
          station: st,
          status: "queued",
          due: slot,
        })
      );
      await batch.commit();

      alert(
        `✅ Test order created: ${ref.id}\nOpen KDS to see station tickets.`
      );
    } catch (err: any) {
      alert(`Error creating test order: ${err.message || err}`);
    }
  }

  function exportCsv(c: Campaign) {
    const effective = effectiveCapacityForCampaign(c, rules);
    const metricsByStation = new Map<
      string,
      { perHour: number; perSlot: number; windowMinutes: number }
    >();
    effective.forEach((rule) => {
      const perHour = Math.round(
        rule.unitsPerWindow * (60 / Math.max(1, rule.windowMinutes))
      );
      const perSlot = Math.floor(
        rule.unitsPerWindow *
          (c.pickup.intervalMinutes / Math.max(1, rule.windowMinutes))
      );
      metricsByStation.set(rule.station, {
        perHour,
        perSlot,
        windowMinutes: rule.windowMinutes,
      });
    });

    const items = Array.isArray(c.items) ? (c.items as CampaignItem[]) : [];
    const dayMinutes = minutesBetween(c.pickup.slotStart, c.pickup.slotEnd);
    const slotsPerDay = Math.max(
      0,
      Math.floor(dayMinutes / c.pickup.intervalMinutes)
    );

    const header = [
      "campaign_slug",
      "campaign_title",
      "location",
      "pickup_dates",
      "slot_start",
      "slot_end",
      "slot_interval_min",
      "slots_per_day",
      "item_sku",
      "item_name",
      "item_price",
      "station",
      "capacity_per_hour",
      "capacity_per_slot",
      "station_window_minutes",
    ];
    const rowsOut: string[][] = [header];

    if (!items.length) {
      // No items? still export capacity summary rows
      for (const [station, m] of metricsByStation.entries()) {
        rowsOut.push([
          c.slug,
          c.title,
          c.pickup.locationId,
          c.pickup.dates.join(" | "),
          c.pickup.slotStart,
          c.pickup.slotEnd,
          String(c.pickup.intervalMinutes),
          String(slotsPerDay),
          "",
          "",
          "",
          station,
          String(m.perHour),
          String(m.perSlot),
          String(m.windowMinutes),
        ]);
      }
    } else {
      for (const it of items) {
        const stList =
          it.stations && it.stations.length ? it.stations : ["(none)"];
        for (const st of stList) {
          const m = metricsByStation.get(st);
          rowsOut.push([
            c.slug,
            c.title,
            c.pickup.locationId,
            c.pickup.dates.join(" | "),
            c.pickup.slotStart,
            c.pickup.slotEnd,
            String(c.pickup.intervalMinutes),
            String(slotsPerDay),
            it.sku || "",
            it.name || "",
            typeof it.price === "number"
              ? it.price.toFixed(2)
              : ((it.price ?? "") as any),
            st,
            m ? String(m.perHour) : "",
            m ? String(m.perSlot) : "",
            m ? String(m.windowMinutes) : "",
          ]);
        }
      }
    }

    downloadCsv(`preorder_${c.slug}.csv`, rowsOut);
  }

  const now = new Date();

  return (
    <main>
      <h2 className="text-xl font-medium mb-2">Preorders</h2>
      {loading && <div>Loading…</div>}
      {error && <div className="text-sm text-red-600 mt-2">Error: {error}</div>}
      {!loading && !error && (
        <div className="space-y-3 mt-2">
          {rows.map((c) => {
            const openAt = parseISO(c.orderWindow.open);
            const closeAt = parseISO(c.orderWindow.close);
            const isOpen = c.active && now >= openAt && now <= closeAt;

            const effective = effectiveCapacityForCampaign(c, rules);
            const dayMinutes = minutesBetween(
              c.pickup.slotStart,
              c.pickup.slotEnd
            );
            const slotsPerDay = Math.max(
              0,
              Math.floor(dayMinutes / c.pickup.intervalMinutes)
            );

            return (
              <div key={c.slug} className="border rounded p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{c.title}</div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs ${
                        isOpen ? "text-green-600" : "text-gray-500"
                      }`}
                    >
                      {isOpen
                        ? `Open until ${format(closeAt, "MMM d, h:mm a")}`
                        : `Closed ${format(closeAt, "MMM d, h:mm a")}`}
                    </span>
                    <button
                      className="text-xs rounded bg-black text-white px-2 py-1"
                      onClick={() => createTestOrder(c)}
                    >
                      Create test order
                    </button>
                    <button
                      className="text-xs rounded border px-2 py-1"
                      onClick={() => exportCsv(c)}
                    >
                      Export CSV
                    </button>
                  </div>
                </div>

                {c.promoCopy && (
                  <div className="text-sm mt-1">{c.promoCopy}</div>
                )}

                <div className="text-xs opacity-70 mt-2">
                  Pickup: {c.pickup.dates.join(", ")} • {c.pickup.slotStart}–
                  {c.pickup.slotEnd} @ {c.pickup.locationId} • Slots/day:{" "}
                  {slotsPerDay} (every {c.pickup.intervalMinutes}m)
                </div>

                {/* Capacity banner */}
                <div className="mt-2 rounded bg-zinc-50 border p-2">
                  <div className="text-xs font-medium mb-1">
                    Capacity (location: {c.pickup.locationId})
                  </div>
                  {effective.length ? (
                    <div className="flex flex-wrap gap-2">
                      {effective.map((rule) => {
                        const perHour = Math.round(
                          rule.unitsPerWindow *
                            (60 / Math.max(1, rule.windowMinutes))
                        );
                        const perSlot = Math.max(
                          0,
                          Math.floor(
                            rule.unitsPerWindow *
                              (c.pickup.intervalMinutes /
                                Math.max(1, rule.windowMinutes))
                          )
                        );
                        return (
                          <span
                            key={rule.station}
                            className="text-[12px] px-2 py-1 rounded border"
                          >
                            <span className="font-medium">{rule.station}:</span>{" "}
                            {perHour}/hr • {perSlot}/slot
                            <span className="opacity-60">
                              {" "}
                              (win {rule.windowMinutes}m)
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[12px] opacity-70">
                      No capacity rules for this location.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {!rows.length && (
            <div className="text-sm opacity-70">No campaigns yet.</div>
          )}
        </div>
      )}
    </main>
  );
}
