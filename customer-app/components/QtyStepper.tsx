import * as React from "react";
import { View, Text, Pressable } from "react-native";

export default function QtyStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Pressable
        onPress={() => onChange(Math.max(1, value - 1))}
        style={{ backgroundColor: "#eee", padding: 8, borderRadius: 8 }}
      >
        <Text>-</Text>
      </Pressable>
      <Text style={{ fontSize: 18, fontWeight: "700" }}>{value}</Text>
      <Pressable
        onPress={() => onChange(value + 1)}
        style={{ backgroundColor: "#eee", padding: 8, borderRadius: 8 }}
      >
        <Text>+</Text>
      </Pressable>
    </View>
  );
}
