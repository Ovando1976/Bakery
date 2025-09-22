// components/GradientHeader.tsx
import * as React from "react";
import { View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii, shadow } from "../lib/theme";
import Pill from "./Pill";

export default function GradientHeader({
  title,
  subtitle,
  actions,        // e.g., [<Pill …/>, <Pill …/>]
}: { title: string; subtitle?: string; actions?: React.ReactNode[] }) {
  return (
    <View style={{ position: "relative" }}>
      <LinearGradient
        colors={colors.rainbow}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radii.xl, padding: 18, paddingRight: 22, ...shadow.card }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800" }}>{title}</Text>
            {!!subtitle && (
              <Text style={{ color: "#fff", opacity: 0.9, marginTop: 4 }}>{subtitle}</Text>
            )}
          </View>
          {/* rounded white pills on the right, like admin */}
          {!!actions?.length && (
            <View style={{ flexDirection: "row", gap: 8 }}>
              {actions.map((node, i) => <View key={i}>{node}</View>)}
            </View>
          )}
        </View>
      </LinearGradient>

      {/* soft bokeh dots (like the admin hero) */}
      <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <View
            key={i}
            style={{
              position: "absolute",
              top: (i * 31) % 120,
              left: (i * 57) % 260,
              width: 10 + (i % 3) * 6,
              height: 10 + (i % 3) * 6,
              borderRadius: 999,
              backgroundColor: "#FFFFFF22",
            }}
          />
        ))}
      </View>
    </View>
  );
}