import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import admin from "firebase-admin";

function loadSA() {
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
const cred = loadSA();
if (!admin.apps.length)
  admin.initializeApp({
    credential: cred
      ? admin.credential.cert(cred)
      : admin.credential.applicationDefault(),
  });
const db = admin.firestore();
const TS = admin.firestore.FieldValue.serverTimestamp();

async function seed() {
  const leads = [
    {
      client: {
        name: "Jane Doe",
        email: "jane@example.com",
        phone: "+1 340-555-1001",
      },
      event: { date: "2025-11-16", type: "Wedding", guests: 120 },
      notes: "Dessert table + coffee service",
      status: "new",
    },
    {
      client: {
        name: "Blue Harbor Events",
        email: "events@blueharbor.com",
        phone: "+1 340-555-2020",
      },
      event: { date: "2025-10-10", type: "Corporate", guests: 60 },
      notes: "AM pastry + boxed lunches",
      status: "qualified",
    },
  ];
  for (const l of leads) {
    const ref = await db
      .collection("cateringLeads")
      .add({ ...l, source: "seed", createdAt: TS, updatedAt: TS });
    console.log("Lead:", ref.id);
  }

  const quote = {
    client: {
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "+1 340-555-1001",
    },
    event: {
      date: "2025-11-16",
      type: "Wedding",
      guests: 120,
      venue: "Blue Harbor",
    },
    lineItems: [
      { name: "Assorted Pastry Platter", unit: "tray", qty: 12, unitPrice: 55 },
      { name: "Coffee Service", unit: "guest", qty: 120, unitPrice: 2.5 },
    ],
    subtotal: 12 * 55 + 120 * 2.5,
    serviceFee: 99,
    taxRate: 0,
    tax: 0,
    total: 12 * 55 + 120 * 2.5 + 99,
    depositRequired: 400,
    status: "draft",
    createdAt: TS,
    updatedAt: TS,
  };
  const qref = await db.collection("cateringQuotes").add(quote);
  console.log("Quote:", qref.id);
}
seed()
  .then(() => console.log("Done"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
