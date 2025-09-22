import * as React from "react";
import { View } from "react-native";
import { BlurView } from "expo-blur";

export default function Clouds() {
  return (
    <View style={{ position: "absolute", inset: 0 }}>
      <BlurView intensity={20} tint="light" style={{ position: "absolute", top: -40, left: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: "#C7E2FF55" }} />
      <BlurView intensity={30} tint="light" style={{ position: "absolute", top: 60, right: -50, width: 180, height: 180, borderRadius: 90, backgroundColor: "#FFD6F855" }} />
    </View>
  );
}