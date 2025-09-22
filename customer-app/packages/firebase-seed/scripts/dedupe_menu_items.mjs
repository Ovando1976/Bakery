import { readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";

const __dirname = dirname(fileURLToPath(import.meta.url));
function loadService() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return null;
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 not set");
  const json = Buffer.from(b64, "base64").toString("utf8");
  const tmp = resolve(__dirname, ".tmp_sa.json");
  writeFileSync(tmp, json, "utf8");
  return tmp;
}
const cred = loadService();
if (!admin.apps.length) admin.initializeApp({ credential: cred ? admin.credential.cert(cred) : admin.credential.applicationDefault() });
const db = admin.firestore();

const DRY = String(process.env.DRY_RUN ?? "1") !== "0"; // default dry-run
const keepReason = (a) => (a.images?.length ? "hasImage" : (a.updatedAt ? "newer" : "first"));

function norm(s) { return (s || "").toString().trim().toLowerCase(); }

(async () => {
  const snap = await db.collection("menuItems").get();
  const groups = new Map(); // slug/name -> Item[]
  snap.forEach(doc => {
    const d = doc.data(); d._id = doc.id;
    const slug = norm(d.slug || d.name);
    const arr = groups.get(slug) || []; arr.push(d); groups.set(slug, arr);
  });

  let toDelete = [];
  for (const [slug, arr] of groups.entries()) {
    if (arr.length <= 1) continue;
    // choose keeper
    arr.sort((a,b) => {
      const scA = (Array.isArray(a.images) && a.images.length ? 2 : 0) + (a.updatedAt ? 1 : 0);
      const scB = (Array.isArray(b.images) && b.images.length ? 2 : 0) + (b.updatedAt ? 1 : 0);
      return scB - scA;
    });
    const keep = arr[0];
    const drop = arr.slice(1);
    console.log(`slug "${slug}": keep ${keep._id} (${keepReason(keep)}), delete [${drop.map(d=>d._id).join(", ")}]`);
    toDelete.push(...drop.map(d => d._id));
  }

  if (!toDelete.length) { console.log("No duplicates found."); return; }
  if (DRY) { console.log(`DRY_RUN=1 — would delete ${toDelete.length} docs.`); return; }

  while (toDelete.length) {
    const chunk = toDelete.splice(0, 400);
    const batch = db.batch();
    chunk.forEach(id => batch.delete(db.collection("menuItems").doc(id)));
    await batch.commit();
    console.log(`Deleted ${chunk.length} duplicates…`);
  }
  console.log("Done.");
})().catch(e => { console.error(e); process.exit(1); });
