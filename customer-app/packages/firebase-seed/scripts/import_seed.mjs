import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import admin from "firebase-admin";
const __dirname = dirname(fileURLToPath(import.meta.url));

function loadService() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return null;
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) return null;
  const json = Buffer.from(b64, "base64").toString("utf8");
  const tmp = resolve(__dirname, ".tmp_service_account.json");
  writeFileSync(tmp, json, "utf8");
  return tmp;
}

const cred = loadService();
if (!admin.apps.length) admin.initializeApp({ credential: cred ? admin.credential.cert(cred) : admin.credential.applicationDefault() });
const db = admin.firestore();

async function importCollection(col, items) {
  if (!Array.isArray(items)) return;
  const batch = db.batch();
  items.forEach(d => batch.set(db.collection(col).doc(), d));
  await batch.commit();
  console.log(`Imported ${items.length} docs into ${col}`);
}

async function importDoc(col, id, data) {
  await db.collection(col).doc(id).set(data, { merge: true });
  console.log(`Upserted ${col}/${id}`);
}

const p = (r) => JSON.parse(readFileSync(resolve(__dirname, r), "utf8"));

await importCollection("menuItems", p("../seed/menuItems.json"));
await importCollection("recipes", p("../seed/recipes.json"));
await importCollection("capacityRules", p("../seed/capacityRules.json"));

await importDoc("settings", "business", p("../seed/settings_business.json"));
await importCollection("preorderCampaigns", p("../seed/preorderCampaigns.json"));
await importCollection("menuItems", p("../seed/menuItems_holiday.json"));

console.log("Done.");
