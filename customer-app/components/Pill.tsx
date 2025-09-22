import * as React from "react";
import { Pressable, Text } from "react-native";
import { radii } from "../lib/theme";
export default function Pill({ label, onPress }:{ label:string; onPress:()=>void }) {
  return (
    <Pressable onPress={onPress}
      style={{ backgroundColor:"#fff", paddingVertical:10, paddingHorizontal:14, borderRadius:radii.round }}>
      <Text style={{ fontWeight:"700", color:"#111" }}>{label}</Text>
    </Pressable>
  );
}