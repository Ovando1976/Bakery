import * as React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View, Text, Image, ScrollView, Pressable } from "react-native";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import QtyStepper from "@/components/QtyStepper";
import SlotPicker from "@/components/SlotPicker";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/pricing";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";

export default function ItemDetail() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const [item, setItem] = React.useState<any>();
  const [qty, setQty] = React.useState(1);
  const [slotISO, setSlot] = React.useState<string | undefined>();
  const cart = useCart();
  const r = useRouter();

  React.useEffect(() => {
    (async () => {
      const s = await getDoc(
        doc(db, `orgs/${ORG}/sites/${SITE}/menu/${itemId}`)
      );
      setItem({ id: s.id, ...s.data() });
    })();
  }, [itemId]);

  if (!item) return null;
  const dayISO = new Date().toISOString().slice(0, 10);
  const price = item.price ?? 0;

  return (
    <ScrollView contentContainerStyle={{ gap: 12, padding: 16 }}>
      <Image
        source={{ uri: item.photoUrl || "https://via.placeholder.com/600" }}
        style={{ height: 240, borderRadius: 12 }}
      />
      <Text style={{ fontSize: 24, fontWeight: "800" }}>{item.name}</Text>
      <Text style={{ color: "#666" }}>{item.desc || ""}</Text>

      <Text style={{ marginTop: 6, fontWeight: "700" }}>{money(price)}</Text>

      <View style={{ marginTop: 12 }}>
        <Text style={{ fontWeight: "700", marginBottom: 6 }}>Quantity</Text>
        <QtyStepper value={qty} onChange={setQty} />
      </View>

      <View style={{ marginTop: 12 }}>
        <Text style={{ fontWeight: "700", marginBottom: 6 }}>Pickup time</Text>
        <SlotPicker dayISO={dayISO} value={slotISO} onChange={setSlot} />
      </View>

      <Pressable
        onPress={() => {
          if (!slotISO) return;
          cart.add({
            itemId: item.id,
            name: item.name,
            qty,
            basePrice: price,
            photoUrl: item.photoUrl,
          });
          cart.setPickupAt(slotISO);
          r.push("/cart");
        }}
        disabled={!slotISO}
        style={{
          backgroundColor: slotISO ? "#111" : "#aaa",
          padding: 14,
          borderRadius: 12,
          marginTop: 18,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>
          Add to cart
        </Text>
      </Pressable>
    </ScrollView>
  );
}
