"use client";
import { useEffect, useMemo, useState } from "react";
import { app } from "../../../../lib/firebase";
import { getFirestore, collection, getDocs, addDoc, updateDoc, doc, query, where, serverTimestamp } from "firebase/firestore";
import OpSubNav from "../_components/OpSubNav";

type Station = "Bake"|"Finish"|"Cold"|"Drinks"|"Packing";
type Task = {
  id:string; title:string; station?:Station; owner?:string;
  status:"todo"|"doing"|"done"; due?:any; forDate?:string; shift?:"AM"|"PM"|"Close";
  updatedAt?:any; eventId?:string; priority?:"low"|"med"|"high";
};

type Template = { id:string; title:string; steps?:{text:string}[]; station?:Station; recurrence?:"daily"|"weekly"|"monthly"; onDays?:number[]; shift?:"AM"|"PM"|"Close"; durationMin?:number };

export default function OpsOverview() {
  const db = getFirestore(app);
  const today = new Date().toISOString().slice(0,10);

  const [tasks,setTasks] = useState<Task[]>([]);
  const [templates,setTemplates] = useState<Template[]>([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const [tSnap, tmplSnap] = await Promise.all([
      getDocs(query(collection(db,"opsTasks"), where("forDate","==", today))),
      getDocs(collection(db,"opsTaskTemplates")),
    ]);
    setTasks(tSnap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    setTemplates(tmplSnap.docs.map(d=>({ id:d.id, ...(d.data() as any) })));
    setLoading(false);
  }
  useEffect(()=>{ load(); },[]);

  async function toggleStatus(t:Task){
    const next = t.status==="done" ? "todo" : "done";
    await updateDoc(doc(db,"opsTasks", t.id), { status: next, updatedAt: serverTimestamp() } as any);
    setTasks(prev=>prev.map(x=> x.id===t.id? { ...x, status:next } : x));
  }

  async function generateToday(){
    setSaving(true);
    try{
      const dow = new Date().getDay(); // 0..6
      const should = (tm:Template)=> {
        if (!tm.recurrence) return true;
        if (tm.recurrence==="weekly" && tm.onDays && tm.onDays.length) return tm.onDays.includes(dow);
        return true; // daily/monthly simplified
      };
      let count = 0;
      for (const tm of templates.filter(should)) {
        await addDoc(collection(db,"opsTasks"), {
          title: tm.title,
          station: tm.station || "Bake",
          status: "todo",
          forDate: today,
          shift: tm.shift || "AM",
          priority: "med",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        count++;
      }
      alert(`Generated ${count} tasks for today.`);
      load();
    } finally { setSaving(false); }
  }

  const kpi = useMemo(()=> {
    const total = tasks.length;
    const done  = tasks.filter(t=>t.status==="done").length;
    const doing = tasks.filter(t=>t.status==="doing").length;
    const todo  = total - done - doing;
    // "on-time %" heuristic: done without due or updatedAt<=due
    const onTime = tasks.filter(t=>{
      if (t.status!=="done") return false;
      if (!t.due || !t.updatedAt?.toDate) return true;
      return t.updatedAt.toDate() <= t.due.toDate?.() ;
    }).length;
    return { total, done, doing, todo, onTimePct: total? Math.round((onTime/total)*100): 0 };
  },[tasks]);

  const groups: Record<string, Task[]> = useMemo(()=>{
    const m: Record<string, Task[]> = {};
    tasks.forEach(t=>{
      const key = t.station || "General";
      (m[key] ||= []).push(t);
    });
    Object.keys(m).forEach(k=> m[k].sort((a,b)=> (a.shift||"").localeCompare(b.shift||"") || (a.title||"").localeCompare(b.title||"")));
    return m;
  },[tasks]);

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-4">
      <OpSubNav/>

      <header className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <KpiCard label="Tasks today" value={kpi.total}/>
        <KpiCard label="Done" value={kpi.done}/>
        <KpiCard label="Doing" value={kpi.doing}/>
        <KpiCard label="Todo" value={kpi.todo}/>
        <KpiCard label="On-time %" value={`${kpi.onTimePct}%`}/>
      </header>

      <div className="flex flex-wrap gap-2">
        <button className="text-xs rounded border px-2 py-1" onClick={generateToday} disabled={saving}>
          {saving? "Generating…" : "Generate Today from Templates"}
        </button>
        <button className="text-xs rounded border px-2 py-1" onClick={load}>Refresh</button>
      </div>

      {loading ? <div>Loading…</div> : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {Object.keys(groups).sort().map(st=>(
            <div key={st} className="rounded border">
              <div className="p-2 text-sm font-medium">{st}</div>
              <ul className="divide-y">
                {groups[st].map(t=>(
                  <li key={t.id} className="p-2 text-sm flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{t.title}</div>
                      <div className="text-xs opacity-70">{t.shift || "—"}</div>
                    </div>
                    <button className="text-xs rounded border px-2 py-1" onClick={()=>toggleStatus(t)}>
                      {t.status==="done" ? "✅" : "⬜︎"}
                    </button>
                  </li>
                ))}
                {!groups[st].length && <li className="p-2 text-xs opacity-70">No tasks</li>}
              </ul>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

function KpiCard({label,value}:{label:string; value:string|number}) {
  return (
    <div className="rounded border p-3">
      <div className="text-xs opacity-70">{label}</div>
      <div className="text-xl font-semibold">{value}</div>
    </div>
  );
}