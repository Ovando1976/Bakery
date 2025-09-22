import * as React from "react";
import { View, Text, Image, Pressable } from "react-native";

export default function ProductCard({
  p,
  onPress,
}: {
  p: any;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{ backgroundColor: "#fff", borderRadius: 12, overflow: "hidden" }}
    >
      <Image
        source={{ uri: p.photoUrl || "https://via.placeholder.com/512" }}
        style={{ height: 140 }}
      />
      <View style={{ padding: 12 }}>
        <Text style={{ fontWeight: "700" }}>{p.name}</Text>
        <Text style={{ color: "#666", marginTop: 4 }} numberOfLines={2}>
          {p.desc || " "}
        </Text>
        <Text style={{ marginTop: 6, fontWeight: "700" }}>
          ${(p.price ?? 0).toFixed(2)}
        </Text>
      </View>
    </Pressable>
  );
}
