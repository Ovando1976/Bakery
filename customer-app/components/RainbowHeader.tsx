import * as React from "react";
import { View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii, shadow } from "../lib/theme";

export default function RainbowHeader({
  title, subtitle, right,
}: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <LinearGradient
      colors={colors.rainbow}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: radii.xl, padding: 16, ...shadow.card }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800" }}> {title} </Text>
          {!!subtitle && <Text style={{ color:"#fff", opacity:0.9, marginTop:4 }}>{subtitle}</Text>}
        </View>
        {right}
      </View>
      {/* subtle bokeh dots */}
      <View pointerEvents="none" style={{ position:"absolute", inset:0 }}>
        {Array.from({length:10}).map((_,i)=>(
          <View key={i}
            style={{
              position:"absolute",
              top: (i*37)%120, left: (i*61)%220,
              width: 10 + (i%3)*6, height: 10 + (i%3)*6,
              borderRadius: 999, backgroundColor: "#FFFFFF22"
            }}
          />
        ))}
      </View>
    </LinearGradient>
  );
}