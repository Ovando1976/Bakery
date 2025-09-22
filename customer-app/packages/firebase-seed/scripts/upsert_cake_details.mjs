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
  const tmp = resolve(__dirname, ".tmp_sa.json"); writeFileSync(tmp, json, "utf8"); return tmp;
}
const cred = loadService();
if (!admin.apps.length) admin.initializeApp({ credential: cred ? admin.credential.cert(cred) : admin.credential.applicationDefault() });
const db = admin.firestore();

const DESCRIPTIONS = {
  "classic-birthday-cake": "Vanilla sponge with silky buttercream and a ring of funfetti sprinkles. Perfect classic celebration cake.",
  "red-velvet-dream": "Two layers of moist red velvet with tangy cream cheese frosting and red crumb finish.",
  "vienna-chocolate": "Austrian Sachertorte: dense chocolate layers, apricot jam, and glossy dark chocolate ganache.",
  "vienna-sponge": "Light vanilla sponge with a thin layer of vanilla cream—airy, simple, and elegant.",
  "triple-chocolate-cake": "Three layers of rich chocolate cake, whipped cocoa filling, and dark ganache drip."
};

const WEIGHT_MOD = { id:"weight", type:"select", options:[ { v:"1 lb", delta:0 }, { v:"2 lb", delta:15 } ] };

function mergeWeight(mods=[]) {
  const arr = Array.isArray(mods) ? [...mods] : [];
  const has = arr.some(m => m?.id === "weight");
  if (!has) arr.push(WEIGHT_MOD);
  return arr;
}

async function upsert(slug) {
  const snap = await db.collection("menuItems").where("slug","==",slug).limit(1).get();
  if (snap.empty) { console.log("Skip (not found):", slug); return; }
  const ref = snap.docs[0].ref;
  const d = snap.docs[0].data() || {};
  await ref.set({
    description: DESCRIPTIONS[slug] || d.description || "",
    modifiers: mergeWeight(d.modifiers),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedBy: "admin"
  }, { merge:true });
  console.log("Updated:", slug);
}

(async () => {
  const slugs = Object.keys(DESCRIPTIONS);
  for (const s of slugs) await upsert(s);
  console.log("Done.");
})().catch(e => { console.error(e); process.exit(1); });
