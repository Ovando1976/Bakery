import * as React from "react";
import { View } from "react-native";
import { colors, radii, shadow } from "../lib/theme";

export default function Card({ children, style }:{ children: React.ReactNode; style?: any }) {
  return (
    <View style={[{ backgroundColor: colors.card, borderRadius: radii.lg, padding: 16, ...shadow.card }, style]}>
      {children}
    </View>
  );
}