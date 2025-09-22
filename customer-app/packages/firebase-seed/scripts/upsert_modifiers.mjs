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

const SIZE_MODS = [{
  id: "size",
  type: "select",
  options: [
    { v: '6"',  delta: 0  },
    { v: '8"',  delta: 10 },
    { v: '10"', delta: 20 }
  ]
}];

(async () => {
  const snap = await db.collection("menuItems").where("category","==","Cakes").get();
  let updated = 0;
  for (const doc of snap.docs) {
    const d = doc.data() || {};
    const mods = Array.isArray(d.modifiers) ? d.modifiers : [];
    const hasSize = mods.some(m => m?.id === "size");
    if (!hasSize) {
      await doc.ref.set({
        modifiers: [...mods, ...SIZE_MODS],
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: "admin"
      }, { merge: true });
      updated++;
      console.log("Updated modifiers:", d.slug || doc.id);
    }
  }
  console.log(`Done. Applied size modifiers to ${updated} cake(s).`);
})().catch(e => { console.error(e); process.exit(1); });
