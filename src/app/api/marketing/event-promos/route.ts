import { NextRequest } from "next/server";
import { app } from "../../../../lib/firebase";
import { getFirestore, doc, getDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";

export const runtime = "nodejs";

function addDays(iso: string, days: number) {
  const d = new Date(iso+"T00:00:00"); d.setDate(d.getDate()+days);
  return d.toISOString().slice(0,10);
}

export async function POST(req: NextRequest) {
  try {
    const { eventId } = await req.json();
    if (!eventId) return new Response("eventId required", { status: 400 });

    const db = getFirestore(app);
    const snap = await getDoc(doc(db,"popEvents",String(eventId)));
    if (!snap.exists()) return new Response("event not found", { status: 404 });
    const ev: any = { id:snap.id, ...snap.data() };

    const posts = [
      { date: addDays(ev.date, -3), time:"09:00", channel:"instagram", copy:`🎉 Pop-Up in 3 days!\n${ev.name} • ${ev.date} • ${ev.startHHmm}–${ev.endHHmm}\n${ev.location?.name||""}` },
      { date: addDays(ev.date, -1), time:"12:00", channel:"instagram", copy:`TOMORROW → ${ev.name} • ${ev.startHHmm}–${ev.endHHmm}\nCome early for specials!` },
      { date: addDays(ev.date,  0), time:"10:00", channel:"instagram", copy:`We’re live today! ${ev.name}\n${ev.startHHmm}–${ev.endHHmm} • ${ev.location?.name||""}\nSee the menu 👇 /events` },
    ];

    let created = 0;
    for (const p of posts) {
      await addDoc(collection(db,"socialPosts"), {
        ...p, campaignId: "", createdAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
      created++;
    }
    return new Response(JSON.stringify({ ok:true, created }), { status:200, headers:{ "Content-Type":"application/json" }});
  } catch (e:any) {
    return new Response(String(e?.message||e), { status: 500 });
  }
}