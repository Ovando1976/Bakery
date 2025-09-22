import admin from "firebase-admin";
import { writeFileSync, resolve } from "node:fs";
function load(){ if(process.env.GOOGLE_APPLICATION_CREDENTIALS) return null;
  const b = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64; if(!b) throw new Error("Set creds");
  const p = resolve(process.cwd(), "packages/firebase-seed/scripts/.tmp_sa.json");
  writeFileSync(p, Buffer.from(b,"base64")); return p;
}
const cred = load();
if(!admin.apps.length) admin.initializeApp({ credential: cred? admin.credential.cert(cred): admin.credential.applicationDefault() });
const db = admin.firestore();
const TS = admin.firestore.FieldValue.serverTimestamp();

async function main(){
  const evRef = await db.collection("popEvents").add({
    name: "Friday Night Pop-Up",
    date: new Date().toISOString().slice(0,10),
    startHHmm: "17:00", endHHmm: "21:00",
    location: { name:"Harbor Lot" }, status:"published",
    createdAt: TS, updatedAt: TS
  });
  // attach first 3 catalog items
  const cat = await db.collection("menuItems").limit(3).get();
  const items = cat.docs.map(d=>({ id:d.id, ...d.data() }));
  for(const m of items){
    await db.collection("popEventItems").add({
      eventId: evRef.id, menuItemId: m.id, name: m.name || "Item",
      price: m.basePrice || 5, images: m.images || [],
      stations: m.stations || ["Bake","Finish"], modifiers: m.modifiers || [],
      active: true, stock: null, createdAt: TS, updatedAt: TS
    });
  }
  console.log("Seeded event:", evRef.id);
}
main().then(()=>process.exit(0)).catch(e=>{ console.error(e); process.exit(1); });