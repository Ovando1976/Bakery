import { writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";

const __dirname = dirname(fileURLToPath(import.meta.url));
function loadService() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return null;
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) throw new Error("Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_BASE64");
  const json = Buffer.from(b64, "base64").toString("utf8");
  const tmp = resolve(__dirname, ".tmp_sa.json");
  writeFileSync(tmp, json, "utf8");
  return tmp;
}
const cred = loadService();
if (!admin.apps.length) admin.initializeApp({ credential: cred ? admin.credential.cert(cred) : admin.credential.applicationDefault() });
const db = admin.firestore();

const COMMON = {
  category: "Holiday",
  stations: ["Bake","Finish"],
  active: true,
  allergens: ["gluten","eggs","dairy"],
  tags: ["thanksgiving","preorder"]
};

const ITEMS = [
  { slug:"pumpkin-pie-9", name:'Pumpkin Pie 9"', basePrice:22, images:["/menu/pumpkin-pie-9.png"] },
  { slug:"pecan-pie-9",   name:'Pecan Pie 9"',   basePrice:24, images:["/menu/pecan-pie-9.png"] },
  { slug:"apple-pie-9",   name:'Apple Pie 9"',   basePrice:20, images:["/menu/apple-pie-9.png"] },
  { slug:"dinner-rolls-12", name:"Dinner Rolls (12)", basePrice:10, stations:["Bake"], allergens:["gluten"], images:["/menu/dinner-rolls-12.png"] },
];

async function upsert({ slug, ...rest }) {
  const q = await db.collection("menuItems").where("slug","==",slug).limit(1).get();
  const data = {
    slug,
    ...COMMON,
    ...rest,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedBy: "admin"
  };
  if (!q.empty) {
    await q.docs[0].ref.set(data, { merge: true });
    console.log("Updated:", slug);
  } else {
    const ref = db.collection("menuItems").doc();
    await ref.set(data);
    console.log("Created:", slug, `(${ref.id})`);
  }
}

(async () => { for (const i of ITEMS) await upsert(i); console.log("Done."); })()
  .catch(e => { console.error(e); process.exit(1); });
