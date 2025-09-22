import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import admin from "firebase-admin";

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

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function priceWithModifiers(base, selection, modifiers) {
  let total = Number(base) || 0;
  if (!Array.isArray(modifiers)) return total;
  for (const m of modifiers) {
    if (!m?.id) continue;
    const val = selection[m.id];
    if (!val) continue;
    if (m.type === "select" && Array.isArray(m.options)) {
      const o = m.options.find((x) => x?.v === val);
      if (o && Number.isFinite(o.delta)) total += Number(o.delta);
    }
  }
  return Math.max(0, Math.round(total * 100) / 100);
}

function randomSelection(mods = []) {
  const sel = {};
  for (const m of mods) {
    if (
      m?.type !== "select" ||
      !Array.isArray(m.options) ||
      m.options.length === 0
    )
      continue;
    if (m.id === "size" || m.id === "weight") sel[m.id] = pick(m.options).v;
  }
  return sel;
}

function maybeCustomFor(name = "") {
  if (!/cake/i.test(name)) return undefined;
  const wantGreeting = Math.random() < 0.7;
  const wantDecor = Math.random() < 0.8;
  return {
    includeGreeting: wantGreeting,
    greeting: wantGreeting
      ? pick([
          "Happy Birthday, Maya!",
          "Congrats, Aaron!",
          "Happy 50th!",
          "Best Wishes!",
        ])
      : "",
    includeDecor: wantDecor,
    decorNotes: wantDecor
      ? pick([
          "Pastel pink & gold, simple flowers on top.",
          "Blue & white, add “8” candle, no nuts.",
          "Chocolate drip, gold flakes, “elegant”.",
          "Rainbow sprinkles at base, keep top clean.",
        ])
      : "",
  };
}

function futureSlot(days = 7, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() + randInt(0, days));
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

async function main(count = 8) {
  const itemsSnap = await db.collection("menuItems").get();
  const items = itemsSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((it) => typeof it.name === "string" && it.name.trim().length > 0)
    .filter((it) => Number.isFinite(Number(it.basePrice)));

  if (items.length === 0)
    throw new Error("No usable menuItems found (need name & basePrice)");

  for (let i = 0; i < count; i++) {
    const lineCount = randInt(1, 3);
    const chosen = Array.from({ length: lineCount }, () => pick(items));
    const lines = chosen.map((it) => {
      const selection = randomSelection(it.modifiers || []);
      const unit = priceWithModifiers(
        it.basePrice,
        selection,
        it.modifiers || []
      );
      const qty = randInt(1, 2);
      const custom = maybeCustomFor(it.name) || undefined;
      return {
        name: it.name, // ensure defined
        qty,
        unitPrice: unit,
        lineTotal: Math.round(unit * qty * 100) / 100,
        selected: selection,
        stations: Array.isArray(it.stations) ? it.stations : [],
        ...(custom ? { custom } : {}),
      };
    });

    const subtotal = lines.reduce((s, l) => s + (Number(l.lineTotal) || 0), 0);
    const total = Math.round(subtotal * 100) / 100;
    const isPickup = Math.random() < 0.7;

    const order = {
      items: lines,
      subtotal,
      tax: 0,
      tip: 0,
      total,
      status: "queued",
      fulfillment: isPickup
        ? { type: "pickup", slot: futureSlot(7, 10), locationId: "main" }
        : {
            type: "delivery",
            slot: futureSlot(7, 12),
            locationId: "main",
            address: {
              line1: "Main St. 1",
              city: "Charlotte Amalie",
              region: "VI",
              postal: "00802",
            },
          },
      timeline: [{ s: "created", t: Date.now() }],
      createdAt: TS,
      updatedAt: TS,
    };

    const ref = db.collection("orders").doc();
    await ref.set(order);
    console.log("Seeded order:", ref.id);
  }
  console.log("Done.");
}

const arg = Number(process.argv[2] || 0);
main(Number.isFinite(arg) && arg > 0 ? arg : 8).catch((e) => {
  console.error(e);
  process.exit(1);
});
