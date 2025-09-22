import { readdirSync, existsSync, writeFileSync } from "node:fs";
import { resolve, extname, basename } from "node:path";
import admin from "firebase-admin";

function slugify(s = "") {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
function loadService() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return null;
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64)
    throw new Error(
      "Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_BASE64"
    );
  const tmp = resolve(
    process.cwd(),
    "packages/firebase-seed/scripts/.tmp_sa.json"
  );
  writeFileSync(tmp, Buffer.from(b64, "base64"));
  return tmp;
}

const cred = loadService();
if (!admin.apps.length)
  admin.initializeApp({
    credential: cred
      ? admin.credential.cert(cred)
      : admin.credential.applicationDefault(),
  });
const db = admin.firestore();
const TS = admin.firestore.FieldValue.serverTimestamp();

const DESCRIPTIONS = {
  "classic-birthday-cake":
    "Vanilla sponge with silky buttercream and a ring of funfetti sprinkles. Perfect classic celebration cake.",
  "red-velvet-dream":
    "Two layers of moist red velvet with tangy cream cheese frosting and red crumb finish.",
  "vienna-chocolate":
    "Austrian Sachertorte: dense chocolate layers, apricot jam, and glossy dark chocolate ganache.",
  "vienna-sponge":
    "Light vanilla sponge with a thin layer of vanilla cream—airy, simple, and elegant.",
  "triple-chocolate-cake":
    "Three layers of rich chocolate cake, whipped cocoa filling, and dark ganache drip.",
};
const SIZE_MOD = {
  id: "size",
  type: "select",
  options: [
    { v: '6"', delta: 0 },
    { v: '8"', delta: 10 },
    { v: '10"', delta: 20 },
  ],
};
const WEIGHT_MOD = {
  id: "weight",
  type: "select",
  options: [
    { v: "1 lb", delta: 0 },
    { v: "2 lb", delta: 15 },
  ],
};
const exts = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

// map slug -> /menu/<file>
const imgDir = resolve(process.cwd(), "apps/admin-web/public/menu");
const imgMap = new Map();
if (existsSync(imgDir)) {
  for (const f of readdirSync(imgDir)) {
    if (!exts.has(extname(f).toLowerCase())) continue;
    imgMap.set(basename(f, extname(f)).toLowerCase(), `/menu/${f}`);
  }
}

function ensureMod(arr = [], mod) {
  const mods = Array.isArray(arr) ? [...arr] : [];
  if (!mods.some((m) => m?.id === mod.id)) mods.push(mod);
  return mods;
}

(async () => {
  const snap = await db.collection("menuItems").get();

  let slugSet = 0,
    imgSet = 0,
    sizeSet = 0,
    weightSet = 0,
    descSet = 0,
    wrote = 0;
  let batch = db.batch(),
    ops = 0;
  async function flush() {
    if (ops) {
      await batch.commit();
      wrote += ops;
      ops = 0;
      batch = db.batch();
    }
  }

  for (const doc of snap.docs) {
    const d = doc.data() || {};
    const name = String(d.name || "");
    const currentSlug = String(d.slug || "");
    const normalized = slugify(currentSlug || name);
    const cat = String(d.category || "");

    const changes = {};

    // set slug if missing/wrong
    if (currentSlug !== normalized) {
      changes.slug = normalized;
      slugSet++;
    }

    // treat as cake if category or name contains "cake"
    const isCake = /cake/i.test(cat) || /cake/i.test(name);
    const mods = Array.isArray(d.modifiers) ? d.modifiers : [];

    if (isCake) {
      const withSize = ensureMod(mods, SIZE_MOD);
      if (withSize !== mods) sizeSet++;
      const withWeight = ensureMod(withSize, WEIGHT_MOD);
      if (withWeight !== withSize) weightSet++;
      if (withWeight !== mods) changes.modifiers = withWeight;

      const desc = DESCRIPTIONS[normalized];
      if (desc && d.description !== desc) {
        changes.description = desc;
        descSet++;
      }
    }

    // attach image from /public/menu if item lacks one
    const hasImg = Array.isArray(d.images) && d.images.length > 0;
    const libUrl = imgMap.get(normalized);
    if (!hasImg && libUrl) {
      changes.images = [libUrl];
      imgSet++;
    }

    if (Object.keys(changes).length) {
      changes.updatedAt = TS;
      changes.updatedBy = "admin";
      batch.set(doc.ref, changes, { merge: true });
      ops++;
      if (ops >= 400) await flush();
    }
  }
  await flush();

  console.log(`Normalized ${wrote} doc(s)`);
  console.log(`  slug set:     ${slugSet}`);
  console.log(`  images set:   ${imgSet}`);
  console.log(`  size mod set: ${sizeSet}`);
  console.log(`  weight mod:   ${weightSet}`);
  console.log(`  descriptions: ${descSet}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
