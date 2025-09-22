"use client";
import { useEffect, useMemo, useState } from "react";
import { app } from "../../../../lib/firebase";
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, serverTimestamp } from "firebase/firestore";
import OpSubNav from "../_components/OpSubNav";

type Station = "Bake"|"Finish"|"Cold"|"Drinks"|"Packing";
type Task = { id:string; title:string; station?:Station; owner?:string; status:"todo"|"doing"|"done"; forDate?:string; shift?:"AM"|"PM"|"Close"; eventId?:string; priority?:"low"|"med"|"high" };

export default function OpsTasks() {
  const db = getFirestore(app);
  const [rows,setRows] = useState<Task[]>([]);
  const [loading,setLoading] = useState(true);

  // filters
  const [fDate,setFDate] = useState(new Date().toISOString().slice(0,10));
  const [fStation,setFStation] = useState<string>("");
  const [fStatus,setFStatus] = useState<string>("");
  const [fShift,setFShift] = useState<string>("");
  const [fOwner,setFOwner] = useState<string>("");

  // quick add
  const [draft,setDraft] = useState<Partial<Task>>({ title:"", station:"Bake", status:"todo", forDate: new Date().toISOString().slice(0,10), shift:"AM" } as any);

  async function load(){
    setLoading(true);
    const q = fDate ? query(collection(db,"opsTasks"), where("forDate","==", fDate)) : collection(db,"opsTasks");
    const snap = await getDocs(q);
    setRows(snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    setLoading(false);
  }
  useEffect(()=>{ load(); /* eslint-disable-next-line */ },[fDate]);

  async function add(){
    if(!draft.title){ alert("Title required"); return; }
    await addDoc(collection(db,"opsTasks"),{
      title:String(draft.title),
      station:draft.station||"Bake",
      owner:draft.owner||"",
      status:draft.status||"todo",
      forDate:draft.forDate||fDate,
      shift:draft.shift||"AM",
      priority:draft.priority||"med",
      createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    });
    setDraft(d=>({ ...d, title:"" }));
    load();
  }
  async function patch(id:string, patch:any){ await updateDoc(doc(db,"opsTasks",id),{...patch, updatedAt:serverTimestamp()}); load(); }
  async function del(id:string){ if(confirm("Delete task?")){ await deleteDoc(doc(db,"opsTasks",id)); load(); } }

  function csv(name:string, rows:string[][]){
    const blob = new Blob([rows.map(r=>r.join(",")).join("\n")], { type:"text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const a=document.createElement("a");
    a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  const filtered = useMemo(()=> rows.filter(r=>{
    if (fStation && r.station!==fStation) return false;
    if (fStatus && r.status!==fStatus) return false;
    if (fShift && r.shift!==fShift) return false;
    if (fOwner && (r.owner||"").toLowerCase()!==fOwner.toLowerCase()) return false;
    return true;
  }),[rows,fStation,fStatus,fShift,fOwner]);


  
  return (
    <main className="max-w-6xl mx-auto p-6 space-y-4">
      <OpSubNav/>

      {/* Filters */}
      <section className="rounded border p-3 grid grid-cols-1 md:grid-cols-6 gap-2">
        <input className="h-9 rounded border px-2" type="date" value={fDate} onChange={e=>setFDate(e.target.value)}/>
        <select className="h-9 rounded border px-2" value={fStation} onChange={e=>setFStation(e.target.value)}>
          <option value="">All stations</option>
          {["Bake","Finish","Cold","Drinks","Packing"].map(s=> <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="h-9 rounded border px-2" value={fStatus} onChange={e=>setFStatus(e.target.value)}>
          <option value="">Any status</option><option>todo</option><option>doing</option><option>done</option>
        </select>
        <select className="h-9 rounded border px-2" value={fShift} onChange={e=>setFShift(e.target.value)}>
          <option value="">Any shift</option><option>AM</option><option>PM</option><option>Close</option>
        </select>
        <input className="h-9 rounded border px-2" placeholder="Owner (exact)" value={fOwner} onChange={e=>setFOwner(e.target.value)}/>
        <button className="text-xs rounded border px-2 py-1" onClick={()=>csv("opsTasks.csv",
          [["title","station","owner","status","forDate","shift","eventId"],
           ...filtered.map(r=>[r.title||"", r.station||"", r.owner||"", r.status, r.forDate||"", r.shift||"", r.eventId||""])])}>Export CSV</button>
           <a
  href={`/api/ops/checklist/pdf?date=${encodeURIComponent(fDate)}`}
  target="_blank"
  rel="noopener noreferrer"
  className="text-xs rounded border px-2 py-1"
>
  Print Daily Checklist
</a>
      </section>

      

      {/* Quick add */}
      <section className="rounded border p-3">
        <div className="text-sm font-medium mb-2">Quick Add</div>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <input className="h-9 rounded border px-2 md:col-span-2" placeholder="Task title" value={draft.title as any} onChange={e=>setDraft(d=>({...d, title:e.target.value}))}/>
          <select className="h-9 rounded border px-2" value={draft.station as any} onChange={e=>setDraft(d=>({...d, station:e.target.value as any}))}>
            {["Bake","Finish","Cold","Drinks","Packing"].map(s=> <option key={s} value={s}>{s}</option>)}
          </select>
          <input className="h-9 rounded border px-2" placeholder="Owner (optional)" value={draft.owner||""} onChange={e=>setDraft(d=>({...d, owner:e.target.value}))}/>
          <select className="h-9 rounded border px-2" value={draft.shift as any} onChange={e=>setDraft(d=>({...d, shift:e.target.value as any}))}>
            <option>AM</option><option>PM</option><option>Close</option>
          </select>
          <button className="text-xs rounded border px-2 py-1" onClick={add}>+ Add Task</button>
        </div>
        
      </section>

      {/* List */}
      {loading ? <div>Loading…</div> : (
        <ul className="divide-y rounded border">
          {filtered.map(t=>(
            <li key={t.id} className="p-2 grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
              <div className="md:col-span-2 truncate">{t.title}</div>
              <select className="h-8 rounded border px-2" defaultValue={t.status} onChange={e=>patch(t.id,{ status:e.target.value })}>
                <option>todo</option><option>doing</option><option>done</option>
              </select>
              <select className="h-8 rounded border px-2" defaultValue={t.station||"Bake"} onChange={e=>patch(t.id,{ station:e.target.value })}>
                {["Bake","Finish","Cold","Drinks","Packing"].map(s=> <option key={s} value={s}>{s}</option>)}
              </select>
              <input className="h-8 rounded border px-2" defaultValue={t.owner||""} onBlur={e=>patch(t.id,{ owner:e.currentTarget.value })}/>
              <select className="h-8 rounded border px-2" defaultValue={t.shift||"AM"} onChange={e=>patch(t.id,{ shift:e.target.value })}>
                <option>AM</option><option>PM</option><option>Close</option>
              </select>
              <div className="flex justify-end">
                <button className="text-xs rounded border px-2 py-1 text-rose-700 border-rose-300" onClick={()=>del(t.id)}>Delete</button>
              </div>
            </li>
          ))}
          {!filtered.length && <li className="p-2 text-sm opacity-70">No tasks match.</li>}
        </ul>
      )}
    </main>
  );
}