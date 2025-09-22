import { NextRequest } from "next/server";
import { app } from "../../../../../lib/firebase";
import {
  getFirestore,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { status } = await req.json();
    const allowed = [
      "accepted",
      "declined",
      "sent",
      "scheduled",
      "completed",
      "draft",
    ];
    if (!allowed.includes(status))
      return new Response("Invalid status", { status: 400 });

    const db = getFirestore(app);
    await updateDoc(doc(db, "cateringQuotes", params.id), {
      status,
      updatedAt: serverTimestamp(),
    } as any);

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(String(e?.message || e), { status: 500 });
  }
}
