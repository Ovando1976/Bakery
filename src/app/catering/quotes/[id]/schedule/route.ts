import { NextRequest } from "next/server";
import { app } from "../../../../../lib/firebase";
import {
  getFirestore,
  doc,
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

export const runtime = "nodejs";

type Station = "Bake" | "Finish" | "Cold" | "Drinks" | "Packing";

function toISO(dateOnly: string | undefined, timeHHmm: string | undefined) {
  // naive local combine (ok for dev); fallback to today 10:00
  const d = dateOnly ? new Date(`${dateOnly}T00:00:00`) : new Date();
  const [hh, mm] = (timeHHmm || "10:00").split(":").map((n) => Number(n));
  d.setHours(hh || 10, mm || 0, 0, 0);
  return d.toISOString();
}

// simple keyword → station guess if quote line has no stations
function stationsFor(name: string): Station[] {
  const n = name.toLowerCase();
  if (/coffee|drink|juice|beverage/.test(n)) return ["Drinks"];
  if (/cold|salad|fruit|sandwich/.test(n)) return ["Cold"];
  if (/roll|bread|pastry|pie|croissant|bake/.test(n)) return ["Bake"];
  // default cake-ish items
  if (/cake|torte|ganache|frosting|icing/.test(n)) return ["Bake", "Finish"];
  return ["Bake", "Finish"];
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getFirestore(app);
    const body = await req.json().catch(() => ({}));
    const type = (body?.type === "delivery" ? "delivery" : "pickup") as
      | "pickup"
      | "delivery";
    const timeHHmm = typeof body?.time === "string" ? body.time : "10:00";
    const locationId =
      typeof body?.locationId === "string" && body.locationId
        ? body.locationId
        : "main";
    const createTickets = !!body?.createTickets;

    const snap = await getDoc(doc(db, "cateringQuotes", params.id));
    if (!snap.exists()) return new Response("Quote not found", { status: 404 });
    const q: any = { id: snap.id, ...snap.data() };

    // Build order items from quote lines
    const lines = Array.isArray(q.lineItems) ? q.lineItems : [];
    const items = lines.map((l: any) => {
      const qty = Number(l?.qty || 1);
      const unitPrice = Number(l?.unitPrice || 0);
      const lineTotal = Math.round(qty * unitPrice * 100) / 100;
      const st: Station[] =
        Array.isArray(l?.stations) && l.stations.length
          ? (l.stations as Station[])
          : stationsFor(String(l?.name || ""));
      return {
        name: String(l?.name || "Item"),
        qty,
        unitPrice,
        lineTotal,
        stations: st,
      };
    });

    const subtotal = items.reduce(
      (s: number, it: any) => s + (it.lineTotal || 0),
      0
    );
    const tax = Number(q.tax || 0); // you already computed in quote
    const total =
      typeof q.total === "number"
        ? q.total
        : Math.round((subtotal + Number(q?.serviceFee || 0) + tax) * 100) / 100;

    const slot = toISO(q?.event?.date, timeHHmm);

    const order = {
      channel: "web",
      items,
      subtotal,
      tax,
      tip: 0,
      total,
      status: "queued",
      fulfillment: {
        type, // 'pickup' | 'delivery'
        slot,
        locationId,
        address:
          type === "delivery"
            ? {
                line1: q?.event?.venue || "",
                city: "",
                region: "",
                postal: "",
              }
            : undefined,
      },
      notes: `From quote ${q.id}${q?.notes ? " — " + String(q.notes) : ""}`,
      timeline: [{ s: "created", t: Date.now() }],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // Create order
    const orderRef = await addDoc(collection(db, "orders"), order);

    // Optionally create KDS tickets now (one ticket per station)
    if (createTickets) {
      const uniqStations = Array.from(
        new Set(items.flatMap((it: any) => it.stations || []))
      ) as Station[];
      for (const st of uniqStations) {
        await addDoc(collection(db, "stations"), {
          orderId: orderRef.id,
          station: st,
          status: "queued",
          due: slot,
        });
      }
    }

    // Mark quote scheduled + link orderId
    await updateDoc(doc(db, "cateringQuotes", params.id), {
      status: "scheduled",
      orderId: orderRef.id,
      updatedAt: serverTimestamp(),
    });

    return new Response(JSON.stringify({ ok: true, orderId: orderRef.id }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(String(e?.message || e), { status: 500 });
  }
}
