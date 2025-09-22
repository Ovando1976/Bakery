import React from "react";
import { View, Text, Image, Pressable } from "react-native";
import { useCart } from "../context/CartContext";

export default function MenuItemCard({ item }: { item: any }) {
  const { add } = useCart();
  return (
    <View style={{ backgroundColor: "#fff", borderRadius: 12, marginBottom: 12, overflow: "hidden" }}>
      {item.photoUrl ? (
        <Image source={{ uri: item.photoUrl }} style={{ width: "100%", height: 160 }} />
      ) : null}
      <View style={{ padding: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "600" }}>{item.name}</Text>
        {item.desc ? <Text style={{ opacity: 0.8, marginVertical: 6 }}>{item.desc}</Text> : null}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontSize: 16, fontWeight: "700" }}>${(item.price ?? 0).toFixed(2)}</Text>
          <Pressable onPress={() => add({ id: item.id, item, qty: 1 })} style={{ backgroundColor: "#111827", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 }}>
            <Text style={{ color: "white", fontWeight: "700" }}>Add</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}