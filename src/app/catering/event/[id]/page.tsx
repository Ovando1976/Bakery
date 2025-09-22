"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { app } from "../../../../lib/firebase";
import {
  getFirestore, doc, getDoc, updateDoc, serverTimestamp,
  collection, getDocs, addDoc, query, where
} from "firebase/firestore";

type EventDoc = {
  id: string; name: string; date: string; startHHmm: string; endHHmm: string;
  location: { name?:string; address?:string };
  status: "draft"|"published"|"closed";
};

type MenuItem = { id:string; name:string; basePrice:number; images?:string[]; stations?:string[]; modifiers?:any[] };

export default function EventDetail(){
  const db = getFirestore(app);
  const [ev, setEv] = useState<EventDoc | null>(null);
  const [loading, setLoading] = useState(true);

  const [catalog, setCatalog] = useState<MenuItem[]>([]);
  const [items, setItems] = useState<any[]>([]); // popEventItems for this event
  const [search, setSearch] = useState("");

  const { id } = useParamsTyped();

  async function load(){
    setLoading(true);
    const snap = await getDoc(doc(db,"popEvents", id));
    if (snap.exists()) setEv({ id:snap.id, ...(snap.data() as any) });
    const catSnap = await getDocs(collection(db,"menuItems"));
    setCatalog(catSnap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    const itSnap = await getDocs(query(collection(db,"popEventItems"), where("eventId","==",id)));
    setItems(itSnap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    setLoading(false);
  }
  useEffect(()=>{ load(); },[id]);

  async function publish(state:"draft"|"published"|"closed"){
    await updateDoc(doc(db,"popEvents", id), { status: state, updatedAt: serverTimestamp() });
    setEv(e => e ? { ...e, status: state } : e);
  }

  async function addToEvent(mi: MenuItem){
    // skip if exists
    if (items.some(x=>x.menuItemId === mi.id)) return;
    await addDoc(collection(db,"popEventItems"), {
      eventId: id,
      menuItemId: mi.id,
      name: mi.name,
      price: mi.basePrice,
      images: mi.images || [],
      stations: mi.stations || ["Bake","Finish"],
      modifiers: mi.modifiers || [],
      active: true,
      stock: null, // null = unlimited; else integer
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    load();
  }

  async function updateItem(itId: string, patch: any){
    await updateDoc(doc(db,"popEventItems", itId), { ...patch, updatedAt: serverTimestamp() });
    setItems(prev => prev.map(p => p.id === itId ? ({ ...p, ...patch }) : p));
  }

  const filtered = useMemo(()=>{
    const t = search.trim().toLowerCase();
    return t ? catalog.filter(c => c.name.toLowerCase().includes(t)) : catalog.slice(0,25);
  },[catalog, search]);

  if (loading || !ev) return <main className="p-6">Loading…</main>;

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{ev.name}</h1>
        <div className="flex gap-2">
          <button className="text-xs rounded border px-2 py-1" onClick={()=>publish("draft")}>Draft</button>
          <button className="text-xs rounded border px-2 py-1" onClick={()=>publish("published")}>Publish</button>
          <button className="text-xs rounded border px-2 py-1" onClick={()=>publish("closed")}>Close</button>
          <Link href="/catering/events" className="text-xs rounded border px-2 py-1">Back</Link>
        </div>
      </div>
      <div className="text-sm opacity-70">{ev.date} • {ev.startHHmm}-{ev.endHHmm} • {ev.location?.name || ""} • Status: {ev.status}</div>

      {/* event items */}
      <section className="rounded border">
        <div className="p-3 flex items-center justify-between">
          <div className="text-sm font-medium">Event Items</div>
          <Link href={`/boh/production`} className="text-xs underline">Open Production</Link>
        </div>
        <ul className="divide-y">
          {items.map(it=>(
            <li key={it.id} className="p-3 grid grid-cols-12 gap-2 items-center">
              <div className="col-span-5">
                <div className="font-medium">{it.name}</div>
                <div className="text-xs opacity-70">Price ${Number(it.price||0).toFixed(2)} • Stock {it.stock ?? "∞"}</div>
              </div>
              <input className="col-span-2 h-9 rounded border px-2" type="number" step="0.01"
                value={Number(it.price||0)} onChange={e=>updateItem(it.id,{ price: Number(e.target.value)||0 })}/>
              <input className="col-span-2 h-9 rounded border px-2" type="number" placeholder="∞"
                value={it.stock ?? ""} onChange={e=>{
                  const v = e.target.value === "" ? null : Number(e.target.value)||0;
                  updateItem(it.id, { stock: v });
                }}/>
              <div className="col-span-3 flex gap-2 justify-end">
                <button className="text-xs rounded border px-2 py-1" onClick={()=>updateItem(it.id,{ active: !it.active })}>
                  {it.active ? "Active" : "Inactive"}
                </button>
              </div>
            </li>
          ))}
          {!items.length && <li className="p-3 text-sm opacity-70">No items attached.</li>}
        </ul>
      </section>

      {/* attach from catalog */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Add from Menu</div>
        <div className="flex gap-2 mb-2">
          <input className="h-9 rounded border px-2 text-sm w-full sm:w-80" placeholder="Search menu…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {filtered.map(mi=>(
            <li key={mi.id} className="border rounded p-2 flex items-center justify-between">
              <div className="min-w-0">
                <div className="font-medium truncate">{mi.name}</div>
                <div className="text-xs opacity-70">${Number(mi.basePrice||0).toFixed(2)}</div>
              </div>
              <button className="text-xs rounded border px-2 py-1" onClick={()=>addToEvent(mi)}>Add</button>
            </li>
          ))}
          {!filtered.length && <li className="text-sm opacity-70">No results.</li>}
        </ul>
      </section>

      {/* exports */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Exports</div>
        <Link href={`/api/export/orders?eventId=${id}`} className="text-xs rounded border px-2 py-1">Orders CSV</Link>
      </section>
    </main>
  );
}

function useParamsTyped(): { id: string } {
  // next/navigation doesn't type params in client comps—simple helper
  const id = (typeof window !== "undefined" ? location.pathname.split("/").pop() : "") || "";
  return { id };
}
