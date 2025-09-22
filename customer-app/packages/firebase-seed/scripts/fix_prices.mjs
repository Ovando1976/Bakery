import { writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadService() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return null;
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 not set");
  const json = Buffer.from(b64, "base64").toString("utf8");
  const tmp = resolve(__dirname, ".tmp_service_account.json");
  writeFileSync(tmp, json, "utf8");
  return tmp;
}

const cred = loadService();
if (!admin.apps.length) admin.initializeApp({ credential: cred ? admin.credential.cert(cred) : admin.credential.applicationDefault() });
const db = admin.firestore();

function num(v) { if (typeof v === "number") return v; if (typeof v === "string") { const n = parseFloat(v); return isFinite(n) ? n : 0; } return 0; }

const BATCH_SIZE = 400;

(async () => {
  const snap = await db.collection("menuItems").get();
  let batch = db.batch(), count = 0, changed = 0;
  snap.forEach(doc => {
    const d = doc.data();
    const want = num(d.basePrice);
    if (d.basePrice !== want) {
      batch.update(doc.ref, { basePrice: want });
      changed++;
      if (++count % BATCH_SIZE === 0) { batch.commit(); batch = db.batch(); }
    }
  });
  if (count % BATCH_SIZE !== 0) await batch.commit();
  console.log(`Normalized basePrice on ${changed} items.`);
})().catch(e => { console.error(e); process.exit(1); });
