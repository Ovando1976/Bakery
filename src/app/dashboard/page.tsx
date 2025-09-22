'use client'; import { useEffect, useState } from 'react'; import { collection, getDocs, getFirestore } from 'firebase/firestore'; import { app } from '../../lib/firebase';
export default function Dashboard(){ const [ordersCount,setOrdersCount]=useState<number|null>(null);
  useEffect(()=>{(async()=>{const db=getFirestore(app); const snap=await getDocs(collection(db,'orders')); setOrdersCount(snap.size);})()},[]);
  return (<main><h2 className="text-xl font-medium mb-4">Dashboard</h2>
    <div className="grid grid-cols-2 gap-4">
      <div className="rounded-lg border p-4"><div className="text-xs opacity-60">Orders</div><div className="text-3xl font-semibold">{ordersCount ?? '—'}</div></div>
      <div className="rounded-lg border p-4"><div className="text-xs opacity-60">Today Revenue</div><div className="text-3xl font-semibold">$0.00</div></div>
    </div></main>);
}
