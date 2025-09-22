import * as React from "react";
import { Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii } from "../lib/theme";

export default function MagicButton({
  label, onPress, disabled,
}: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={{ opacity: disabled ? 0.6 : 1 }}>
      {({ pressed }) => (
        <LinearGradient
          colors={pressed ? [colors.primaryDark, colors.secondary] : [colors.primary, colors.secondary]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ paddingVertical: 14, borderRadius: radii.lg, alignItems: "center" }}
        >
          <Text style={{ color: "#fff", fontWeight: "800" }}>{label}</Text>
        </LinearGradient>
      )}
    </Pressable>
  );
}