import * as React from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { useCart } from "../lib/cart";
import { money } from "../lib/pricing";
import { useRouter } from "expo-router";
import { auth } from "../lib/firebase";
import { confirmOrder } from "../lib/api";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";

/**
 * DEV MODE CHECKOUT (no Stripe)
 * - Places an order with a fake paymentIntentId
 * - Treat as "Pay at pickup" or "Manual" on the backend
 */
export default function Checkout() {
  const cart = useCart();
  const r = useRouter();
  const subtotal = cart.items.reduce((s, i) => s + i.basePrice * i.qty, 0);
  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = subtotal + tax;
  const [busy, setBusy] = React.useState(false);

  async function placeOrderNoStripe() {
    try {
      if (!cart.pickupAt) {
        Alert.alert("Select pickup time");
        return;
      }
      if (!cart.items.length) {
        Alert.alert("Your cart is empty");
        return;
      }
      setBusy(true);

      const payload = {
        org: ORG,
        site: SITE,
        uid: auth.currentUser?.uid || null,
        pickupAtISO: cart.pickupAt,
        cart: cart.items.map((i) => ({
          itemId: i.itemId,
          name: i.name,
          qty: i.qty,
          basePrice: i.basePrice,
        })),
        // Tell the backend this is a dev/manual flow
        paymentIntentId: "DEV-NO-STRIPE",
      };

      const result = await confirmOrder(payload);
      cart.clear();
      r.replace({ pathname: "/order/[order]", params: { order: result.orderId } });
    } catch (e: any) {
      Alert.alert("Order error", e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: "800" }}>Checkout</Text>
      <View>
        <Text>Items: {cart.items.length}</Text>
        <Text>Subtotal: {money(subtotal)}</Text>
        <Text>Tax: {money(tax)}</Text>
        <Text style={{ fontWeight: "800" }}>Total: {money(total)}</Text>
        <Text style={{ marginTop: 8 }}>
          Pickup: {cart.pickupAt ? new Date(cart.pickupAt).toLocaleString() : "—"}
        </Text>
      </View>

      <View style={{ padding: 12, backgroundColor: "#FFFBEA", borderRadius: 8 }}>
        <Text style={{ fontWeight: "700" }}>Dev mode</Text>
        <Text style={{ opacity: 0.8 }}>
          Payments are disabled. The order will be created with a{" "}
          <Text style={{ fontWeight: "700" }}>'DEV-NO-STRIPE'</Text> paymentIntentId.
        </Text>
      </View>

      <Pressable
        onPress={placeOrderNoStripe}
        disabled={!cart.items.length || !cart.pickupAt || busy}
        style={{
          backgroundColor: !cart.items.length || !cart.pickupAt || busy ? "#aaa" : "#111",
          padding: 14,
          borderRadius: 12,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>
          {busy ? "Placing…" : "Place Order (no payment)"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}