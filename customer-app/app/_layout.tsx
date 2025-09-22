// app/(tabs)/_layout.tsx
import { Tabs } from "expo-router";
import { colors } from "../lib/theme";
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      tabBarShowLabel: false,
      tabBarActiveTintColor: "#fff",
      tabBarStyle: { backgroundColor: colors.primary, borderTopLeftRadius: 18, borderTopRightRadius: 18, height: 64 },
      headerShown: false,
    }}>
      <Tabs.Screen name="index" options={{ tabBarIcon: ({ focused }) => <TabIcon label="Home" focused={focused} /> }} />
      <Tabs.Screen name="cart" options={{ tabBarIcon: ({ focused }) => <TabIcon label="Cart" focused={focused} /> }} />
    </Tabs>
  );
}

import { Text, View } from "react-native";
function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: focused ? "#FFFFFF33" : "transparent" }} />
      <Text style={{ color: "#fff", fontWeight: "700", marginTop: 4 }}>{label}</Text>
    </View>
  );
}