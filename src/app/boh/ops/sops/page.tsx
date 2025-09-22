"use client";
import { useEffect, useState } from "react";
import { app } from "../../../../lib/firebase";
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import OpSubNav from "../_components/OpSubNav";

type SOP = { id:string; title:string; bodyMD:string; tags?:string[] };

export default function SopsPage(){
  const db = getFirestore(app);
  const [rows,setRows] = useState<SOP[]>([]);
  const [draft,setDraft] = useState<Partial<SOP>>({ title:"", bodyMD:"", tags:[] });

  // Packet controls
  const [stations, setStations] = useState<string[]>([]);
  const [shift, setShift] = useState<string>("");

  async function load(){
    const s = await getDocs(collection(db,"opsSOPs"));
    setRows(s.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
  }
  useEffect(()=>{ load(); },[]);

  async function add(){
    if(!draft.title){ alert("Title required"); return; }
    await addDoc(collection(db,"opsSOPs"),{
      title:String(draft.title), bodyMD:String(draft.bodyMD||""), tags:draft.tags||[],
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    setDraft({ title:"", bodyMD:"", tags:[] }); load();
  }
  async function patch(id:string, p:any){ await updateDoc(doc(db,"opsSOPs",id),{...p, updatedAt:serverTimestamp()}); load(); }
  async function del(id:string){ if(confirm("Delete SOP?")){ await deleteDoc(doc(db,"opsSOPs",id)); load(); } }

  function toggleStation(s:string){
    setStations(prev => prev.includes(s) ? prev.filter(x=>x!==s) : [...prev, s]);
  }

  const packetUrl = `/api/ops/sops/packet?stations=${encodeURIComponent(stations.join(","))}&shift=${encodeURIComponent(shift||"")}`;

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-4">
      <OpSubNav/>

      {/* Packet creator */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Print SOP Packet</div>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <div className="md:col-span-4 flex flex-wrap gap-2">
            {["Bake","Finish","Cold","Drinks","Packing","FOH","General"].map(s=>(
              <button key={s} className={`text-xs rounded border px-2 py-1 ${stations.includes(s)?"bg-black text-white":""}`} onClick={()=>toggleStation(s)}>{s}</button>
            ))}
          </div>
          <select className="h-9 rounded border px-2" value={shift} onChange={e=>setShift(e.target.value)}>
            <option value="">Any shift</option><option>AM</option><option>PM</option><option>Close</option>
          </select>
          <a className="text-xs rounded border px-2 py-1" href={packetUrl} target="_blank" rel="noopener noreferrer">Open PDF</a>
        </div>
        <div className="text-xs opacity-70 mt-1">Tip: tag SOPs with station names and/or shift names in their <i>tags</i> to filter packets.</div>
      </section>

      {/* New SOP */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">New SOP</div>
        <input className="h-9 rounded border px-2 w-full mb-2" placeholder="Title" value={draft.title as any} onChange={e=>setDraft(d=>({...d, title:e.target.value}))}/>
        <input className="h-9 rounded border px-2 w-full mb-2" placeholder="Tags (comma separated)"
          value={(draft.tags||[]).join(",")} onChange={e=>setDraft(d=>({...d, tags:e.target.value.split(",").map(s=>s.trim()).filter(Boolean)}))}/>
        <textarea className="w-full rounded border p-2 text-sm" rows={8} placeholder="Markdown text…" value={draft.bodyMD||""} onChange={e=>setDraft(d=>({...d, bodyMD:e.target.value}))}/>
        <div className="mt-2"><button className="text-xs rounded border px-2 py-1" onClick={add}>+ Add SOP</button></div>
      </section>

      {/* List */}
      <section className="rounded border">
        <div className="p-3 text-sm font-medium">SOPs</div>
        <ul className="divide-y">
          {rows.map(s=>(
            <li key={s.id} className="p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{s.title}</div>
                <button className="text-xs rounded border px-2 py-1 text-rose-700 border-rose-300" onClick={()=>del(s.id)}>Delete</button>
              </div>
              <div className="text-xs opacity-70 mb-2">{(s.tags||[]).join(" • ")}</div>
              <textarea className="w-full rounded border p-2 text-sm" rows={6} defaultValue={s.bodyMD||""} onBlur={e=>patch(s.id,{ bodyMD:e.currentTarget.value })}/>
            </li>
          ))}
          {!rows.length && <li className="p-3 text-sm opacity-70">No SOPs yet.</li>}
        </ul>
      </section>
    </main>
  );
}