import { NextRequest } from "next/server";
import { app } from "../../../../lib/firebase";
import { getFirestore } from "firebase/firestore";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { lines } = await req.json();
    if (!Array.isArray(lines) || !lines.length) return new Response("lines[] required", { status:400 });
    const db = getFirestore(app);

    // simple loop of /adjust calls (keeps the transaction per item)
    for (const l of lines) {
      if (!l?.itemId || !l?.locationId || !Number.isFinite(Number(l?.qty))) continue;
      const res = await fetch(new URL("/api/inventory/adjust", req.url), {
        method:"POST", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ itemId: l.itemId, locationId: l.locationId, delta: -Math.abs(Number(l.qty)), reason:"production" })
      });
      if (!res.ok) throw new Error(await res.text());
    }
    return new Response(JSON.stringify({ ok:true, count: lines.length }), { status:200, headers:{ "Content-Type":"application/json" } });
  } catch (e:any) {
    return new Response(String(e?.message||e), { status:500 });
  }
}