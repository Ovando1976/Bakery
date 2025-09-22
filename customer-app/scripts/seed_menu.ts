/**
 * Seed menu items into Firestore.
 * Writes to orgs/{ORG}/sites/{SITE}/menu (default), or top-level /menuItems if USE_ORG_SITE_PATH=false
 */
import "dotenv/config";
import admin from "firebase-admin";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";
const USE_ORG_SITE_PATH = true;

function initAdmin() {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 missing");
  const json = Buffer.from(b64, "base64").toString("utf8");
  const creds = JSON.parse(json);
  if (admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert(creds),
    });
  }
  return admin.firestore();
}

type SeedItem = { id?: string; name: string; desc?: string; price: number; category: string; images?: string[] };

const seed: Record<string, SeedItem[]> = {
  breakfast: [
    { name: "Morning Croissant", desc: "Flaky, buttery, baked fresh daily.", price: 4.5, category: "breakfast", images: ["https://images.unsplash.com/photo-1517673132405-a56a62b18caf?q=80&w=800"] },
    { name: "Breakfast Box", desc: "Assorted pastries for two.", price: 12, category: "breakfast", images: ["https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=800"] },
  ],
  bread: [
    { name: "Sourdough Loaf", desc: "Crackly crust, open crumb.", price: 7, category: "bread", images: ["https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=800"] },
    { name: "Island Sweet Bread", desc: "Soft loaf with a hint of coconut.", price: 6.5, category: "bread", images: ["https://images.unsplash.com/photo-1549931319-a545dcf3bc73?q=80&w=800"] },
  ],
  "coffee-tea": [
    { name: "Cold Brew", desc: "Smooth & bold, served over ice.", price: 4, category: "coffee-tea", images: ["https://images.unsplash.com/photo-1517705008128-361805f42e86?q=80&w=800"] },
    { name: "Island Chai", desc: "Spiced tea with island flavors.", price: 4.5, category: "coffee-tea", images: ["https://images.unsplash.com/photo-1517705008128-361805f42e86?q=80&w=800"] },
  ],
  lunch: [
    { name: "Curry Chicken Lunch Box", desc: "Served with rice & salad.", price: 12, category: "lunch", images: ["https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800"] },
    { name: "Veggie Pasta Lunch Box", desc: "Roasted veggies & herbed pasta.", price: 11, category: "lunch", images: ["https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=800"] },
  ],
  juices: [
    { name: "Passion Fruit Juice", desc: "Bright & tropical.", price: 5, category: "juices", images: ["https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?q=80&w=800"] },
    { name: "Sorrel Ginger Fizz", desc: "Zesty island classic.", price: 5, category: "juices", images: ["https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=800"] },
  ],
};

async function main() {
  const db = initAdmin();
  const colPath = USE_ORG_SITE_PATH ? `orgs/${ORG}/sites/${SITE}/menu` : "menuItems";
  const col = db.collection(colPath);

  for (const cat of Object.keys(seed)) {
    for (const it of seed[cat]) {
      const ref = col.doc();
      await ref.set({
        name: it.name,
        desc: it.desc ?? "",
        price: it.price,
        category: it.category,
        images: it.images ?? [],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      console.log(`+ ${cat}: ${it.name}`);
    }
  }
  console.log("✅ Seeding complete →", colPath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});