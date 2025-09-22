import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Alert } from "react-native";
import Constants from "expo-constants";
import { createOrder } from "../../lib/firestore";
import { useCart } from "../../context/CartContext";
import { useRouter } from "expo-router";
import { initPaymentSheet, presentPaymentSheet } from "../../lib/payments"; // ← shimmed import

export default function Checkout() {
  const { lines, total } = useCart();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

useEffect(() => {
  (async () => {
    const base = (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ?? "";
    try {
      const res = await fetch(`${base}/payments/sheet`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: Math.round(total * 100) }),
      });
      const payload = await res.json();
      await initPaymentSheet({ merchantDisplayName: "Bakery & Catering", ...payload });
    } catch {
      // fine on web (no-op)
    }
  })();
}, [total]);

  React.useEffect(() => {
    (async () => {
      const base = (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ?? "";
      try {
        const res = await fetch(`${base}/payments/sheet`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ amount: Math.round(total * 100) }),
        });
        const payload = await res.json();
        await initPaymentSheet({ merchantDisplayName: "Bakery & Catering", ...payload });
      } catch {
        // fine on web (no-op)
      }
    })();
  }, [total]);

  const pay = async () => {
    setLoading(true);
    const { error } = await presentPaymentSheet();
    if (error) {
      setLoading(false);
      return Alert.alert("Payment error", error.message);
    }
    await createOrder({
      status: "confirmed",
      source: "customer-app",
      items: lines.map(l => ({ id: l.id, qty: l.qty, price: l.item.price ?? 0 })),
      totals: { subtotal: total, tax: 0, fees: 0, tip: 0, total },
    });
    setLoading(false);
    Alert.alert("Thanks!", "Your order has been placed.");
    router.replace("/(tabs)/orders");
  };

  return (
    <View style={{ flex: 1, padding: 20, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "700" }}>Confirm & Pay</Text>
      <Text>Items: {lines.length} • Total ${total.toFixed(2)}</Text>
      <Pressable onPress={pay} disabled={loading} style={{ backgroundColor: "#16a34a", padding: 14, borderRadius: 10 }}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>Pay now</Text>}
      </Pressable>
    </View>
  );
}