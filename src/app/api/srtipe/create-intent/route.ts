import Stripe from "stripe";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const sk = process.env.STRIPE_SECRET_KEY!;
  if (!sk) return new Response("Missing STRIPE_SECRET_KEY", { status: 500 });

  const { amount, currency = "usd", orderId } = await req.json();
  if (!amount) return new Response("amount required", { status: 400 });

  const stripe = new Stripe(sk, { apiVersion: "2024-06-20" });
  const pi = await stripe.paymentIntents.create({
    amount: Number(amount),
    currency,
    metadata: { orderId: String(orderId || "") },
  });

  return Response.json({ client_secret: pi.client_secret, id: pi.id });
}

export const runtime = "nodejs";
