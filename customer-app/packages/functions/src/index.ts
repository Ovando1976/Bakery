import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onRequest } from "firebase-functions/v2/https";
import Stripe from "stripe";

// Init Admin (modular, safe in ESM)
if (!getApps().length) initializeApp();
const db = getFirestore();

// Create station tasks + capacity key on order creation
export const onOrderCreated = onDocumentCreated("orders/{orderId}", async (event) => {
  const snap = event.data; if (!snap) return;
  const order: any = snap.data();

  try {
    const stations = (order.items || []).flatMap((it: any) => it.stations || []);
    const stationSet = Array.from(new Set(stations));
    const day = String(order.fulfillment?.slot || "").split("T")[0];
    const capKey = `${day}::${order.fulfillment?.locationId || "main"}::${stationSet.sort().join(",")}`;

    await snap.ref.update({
      capacityKey: capKey,
      timeline: FieldValue.arrayUnion({ s: "created", t: Date.now() }),
    });

    const batch = db.batch();
    stationSet.forEach((st: any) => {
      const ref = db.collection("stations").doc();
      batch.set(ref, { orderId: snap.id, station: st, status: "queued", due: order.fulfillment?.slot });
    });
    await batch.commit();
  } catch (e) {
    console.error("onOrderCreated error", e);
  }
});

// Stripe Webhook (return void; respond via res)
export const stripeWebhook = onRequest(async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const apiKey = process.env.STRIPE_API_KEY;
  if (!secret || !apiKey) { res.status(500).send("Stripe secrets not configured"); return; }

  const stripe = new Stripe(apiKey, { apiVersion: "2024-06-20" });
  const sig = req.headers["stripe-signature"] as string | undefined;

  let event: Stripe.Event;
  try {
    const raw = (req.rawBody as Buffer | undefined)?.toString() ?? "";
    event = stripe.webhooks.constructEvent(raw, String(sig || ""), secret);
  } catch (err: any) {
    console.error("Webhook signature verification failed", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  try {
    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object as Stripe.PaymentIntent;
      const orderId = (pi.metadata || {}).orderId as string | undefined;
      if (orderId) {
        await db.collection("orders").doc(orderId).set({
          payment: { provider: "stripe", intentId: pi.id, paid: true },
          status: "queued",
          timeline: FieldValue.arrayUnion({ s: "paid", t: Date.now() }),
        }, { merge: true });
      }
    }
    res.status(200).send({ received: true });
  } catch (e: any) {
    console.error("Webhook handling error", e);
    res.status(500).send("Error");
  }
});

// Create PaymentIntent (return void)
export const createPaymentIntent = onRequest(async (req, res) => {
  const apiKey = process.env.STRIPE_API_KEY;
  if (!apiKey) { res.status(500).send("Missing STRIPE_API_KEY"); return; }

  const stripe = new Stripe(apiKey, { apiVersion: "2024-06-20" });
  const body: any = req.method === "POST" ? req.body : req.query;

  const amount = Number(body.amount);
  const currency = String(body.currency || "usd");
  const orderId = body.orderId ? String(body.orderId) : undefined;
  if (!amount) { res.status(400).send("amount required"); return; }

  const pi = await stripe.paymentIntents.create({
    amount, currency, metadata: { orderId: orderId || "" },
  });

  res.status(200).send({ client_secret: pi.client_secret, id: pi.id });
});
