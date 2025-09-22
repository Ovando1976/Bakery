import { NextRequest } from "next/server";
import { app } from "../../../../lib/firebase";
import {
  getFirestore, collection, getDocs, addDoc, getDoc, doc, serverTimestamp
} from "firebase/firestore";

export const runtime = "nodejs";

function dayOfWeek(iso: string) {
  // iso "YYYY-MM-DD"
  const d = new Date(iso + "T00:00:00");
  return d.getDay(); // 0..6
}

export async function POST(req: NextRequest) {
  try {
    const { eventId, date, station, shift } = await req.json();
    const db = getFirestore(app);

    // Resolve date: event date if provided, else today
    let forDate: string = date || new Date().toISOString().slice(0, 10);
    if (!date && eventId) {
      const ev = await getDoc(doc(db, "popEvents", String(eventId)));
      if (ev.exists()) {
        const dv = (ev.data() as any).date;
        if (typeof dv === "string" && dv.length >= 10) forDate = dv.slice(0, 10);
      }
    }

    // Load all templates
    const tSnap = await getDocs(collection(db, "opsTaskTemplates"));
    const templates = tSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));

    // Filter by onDays / station / shift
    const dow = dayOfWeek(forDate);
    const should = (t: any) => {
      if (Array.isArray(t.onDays) && t.onDays.length && !t.onDays.includes(dow)) return false;
      if (station && (t.station || "") !== station) return false;
      if (shift && (t.shift || "") !== shift) return false;
      return true;
    };
    const list = templates.filter(should);
    if (!list.length) {
      return new Response(JSON.stringify({ ok: true, created: 0, forDate }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    let created = 0;
    for (const t of list) {
      await addDoc(collection(db, "opsTasks"), {
        title: t.title,
        station: t.station || "",
        status: "todo",
        forDate,
        shift: t.shift || "",
        durationMin: t.durationMin || 0,
        eventId: eventId || "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created++;
    }

    return new Response(JSON.stringify({ ok: true, created, forDate }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(String(e?.message || e), { status: 500 });
  }
}