import { NextRequest } from "next/server";
import { app } from "../../../../lib/firebase";
import {
  getFirestore, runTransaction, doc, serverTimestamp, collection, addDoc
} from "firebase/firestore";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { itemId, locationId, delta, reason, unitCost, receiptId } = await req.json();
    if (!itemId || !locationId || !Number.isFinite(Number(delta))) {
      return new Response("itemId, locationId, delta required", { status: 400 });
    }
    const db = getFirestore(app);
    const ref = doc(db, "inventoryItems", String(itemId));

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error("item not found");
      const data: any = snap.data() || {};
      const locs = { ...(data.locations || {}) };
      const curr = Number(locs[locationId]?.onHand || 0);
      const next = curr + Number(delta);
      if (!locs[locationId]) locs[locationId] = {};
      locs[locationId].onHand = Math.max(0, Math.round(next * 1000) / 1000); // 3dp
      tx.update(ref, { locations: locs, updatedAt: serverTimestamp() });
    });

    // audit log
    await addDoc(collection(db, "inventoryAdjustments"), {
      itemId, locationId, delta: Number(delta), reason: reason || "adjustment",
      unitCost: Number(unitCost || 0),
      receiptId: receiptId || "",
      at: serverTimestamp()
    });

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type":"application/json" } });
  } catch (e: any) {
    return new Response(String(e?.message || e), { status: 500 });
  }
}