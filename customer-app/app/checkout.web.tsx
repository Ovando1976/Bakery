// app/checkout.tsx  (single file for now; works on web & native without Stripe)
import * as React from "react";
import { View, Text, ScrollView, Pressable, Alert, Platform } from "react-native";
import { useCart } from "../lib/cart";
import { money } from "../lib/pricing";
import { useRouter } from "expo-router";
import { auth } from "../lib/firebase";
import { createCheckoutSession, confirmOrder } from "../lib/api";

// public defaults
const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";
const STRIPE_PK = process.env.EXPO_PUBLIC_STRIPE_PK || "";

export default function Checkout() {
  const cart = useCart();
  const r = useRouter();
  const subtotal = cart.items.reduce((s, i) => s + i.basePrice * i.qty, 0);
  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = subtotal + tax;
  const [busy, setBusy] = React.useState(false);

  async function placeOrderNoPayment(payload: any) {
    // DEV / fallback path: create order with fake paymentIntentId
    const result = await confirmOrder({ ...payload, paymentIntentId: "DEV-NO-STRIPE" });
    cart.clear();
    r.replace({ pathname: "/order/[order]", params: { order: result.orderId } });
  }

  async function pay() {
    try {
      if (!cart.pickupAt) { Alert.alert("Select pickup time"); return; }
      if (!cart.items.length) { Alert.alert("Your cart is empty"); return; }
      setBusy(true);

      const payload = {
        org: ORG, site: SITE, uid: auth.currentUser?.uid || null,
        pickupAtISO: cart.pickupAt!,
        cart: cart.items.map(i => ({ itemId: i.itemId, name: i.name, qty: i.qty, basePrice: i.basePrice })),
      };

      // If Stripe key is absent, just place order without payment (dev)
      if (!STRIPE_PK) {
        await placeOrderNoPayment(payload);
        return;
      }

      // Web: redirect to Stripe Checkout (native still falls back to no payment)
      if (Platform.OS === "web") {
        const { loadStripe } = await import("@stripe/stripe-js");
        const stripe = await loadStripe(STRIPE_PK);
        if (!stripe) throw new Error("Stripe failed to load");

        const { sessionId } = await createCheckoutSession(payload);
        const { error } = await stripe.redirectToCheckout({ sessionId });
        if (error) throw error;
        return; // redirecting…
      }

      // Native (for now): fallback (you can wire PaymentSheet later)
      await placeOrderNoPayment(payload);
    } catch (e: any) {
      Alert.alert("Checkout error", e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Summary subtotal={subtotal} tax={tax} total={total} pickupAt={cart.pickupAt} />

      {!STRIPE_PK && (
        <View style={{ padding: 12, backgroundColor: "#FFFBEA", borderRadius: 8 }}>
          <Text style={{ fontWeight: "700" }}>Dev mode</Text>
          <Text style={{ opacity: 0.8 }}>Stripe key missing; placing order without payment.</Text>
        </View>
      )}

      <PayButton onPress={pay} disabled={!cart.items.length || !cart.pickupAt || busy} busy={busy} />
    </ScrollView>
  );
}

function Summary({ subtotal, tax, total, pickupAt }:{
  subtotal:number; tax:number; total:number; pickupAt?:string|null;
}) {
  return (
    <View>
      <Text style={{ fontSize: 24, fontWeight: "800" }}>Checkout</Text>
      <Text>Subtotal: {money(subtotal)}</Text>
      <Text>Tax: {money(tax)}</Text>
      <Text style={{ fontWeight: "800" }}>Total: {money(total)}</Text>
      <Text style={{ marginTop: 8 }}>Pickup: {pickupAt ? new Date(pickupAt).toLocaleString() : "—"}</Text>
    </View>
  );
}

function PayButton({ onPress, disabled, busy }:{ onPress:()=>void; disabled:boolean; busy:boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={{ backgroundColor: disabled ? "#aaa" : "#111", padding: 14, borderRadius: 12 }}>
      <Text style={{ color:"#fff", textAlign:"center", fontWeight:"700" }}>
        {busy ? "Processing…" : "Pay & Place Order"}
      </Text>
    </Pressable>
  );
}