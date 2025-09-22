import * as React from "react";
import { useLocalSearchParams, Link } from "expo-router";
import { View, Text, ScrollView } from "react-native";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";

export default function OrderTracking() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [o, setO] = React.useState<any>();
  React.useEffect(
    () =>
      onSnapshot(doc(db, `orgs/${ORG}/sites/${SITE}/orders/${orderId}`), (s) =>
        setO({ id: s.id, ...s.data() })
      ),
    [orderId]
  );

  if (!o) return null;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: "800" }}>
        Order {o.id?.slice(-5)}
      </Text>
      <Text>Status: {o.status}</Text>
      <Text>
        Pickup: {o.pickupAt ? new Date(o.pickupAt).toLocaleString() : "—"}
      </Text>
      <Link href="/curbside">Go to Curbside Check-in</Link>
    </ScrollView>
  );
}
