import React from "react";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Link, Tabs } from "expo-router";
import { Pressable } from "react-native";

// keep using the Expo template helpers if you want
import { useColorScheme } from "@/components/useColorScheme";
import { useClientOnlyValue } from "@/components/useClientOnlyValue";

// 🎨 use your theme colors
import { colors } from "@/lib/theme";

// Small helper so we don’t repeat sizes everywhere
function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>["name"];
  color: string;
}) {
  return <FontAwesome size={22} style={{ marginBottom: -2 }} {...props} />;
}

// Map route file -> label + icons
const META: Record<
  string,
  { title: string; active: React.ComponentProps<typeof FontAwesome>["name"]; inactive?: React.ComponentProps<typeof FontAwesome>["name"] }
> = {
  index:    { title: "Home",    active: "home" },
  menu:     { title: "Menu",    active: "list-ul" },
  cart:     { title: "Cart",    active: "shopping-cart" },
  cake:     { title: "Cake",    active: "birthday-cake" },
  catering: { title: "Catering",active: "briefcase" },
  order:    { title: "Orders",  active: "file-text-o" },
  account:  { title: "Account", active: "user-circle" },
  // add more here if you create new tab files
};

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={({ route }) => {
        const meta = META[route.name] ?? { title: route.name, active: "circle-o" as const };
        return {
          headerShown: useClientOnlyValue(false, true), // keep web SSR happy
          tabBarShowLabel: true,
          tabBarActiveTintColor: "#fff",
          tabBarInactiveTintColor: "#E5E7EB",
          tabBarLabelStyle: { fontWeight: "700" },
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon name={focused ? meta.active : (meta.inactive ?? meta.active)} color={color} />
          ),
          tabBarStyle: {
            backgroundColor: colors.primary,
            height: 64,
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            position: "absolute",
            left: 0, right: 0, bottom: 0,
          },
          title: meta.title,
        };
      }}
    >
      {/* Declare the tabs you want visible in the bar */}
      <Tabs.Screen
        name="index"
        options={{
          // example of a header action on native; safe to keep or remove
          headerRight: () => (
            <Link href="/modal" asChild>
              <Pressable>
                {({ pressed }) => (
                  <FontAwesome
                    name="info-circle"
                    size={22}
                    color="#fff"
                    style={{ marginRight: 16, opacity: pressed ? 0.6 : 1 }}
                  />
                )}
              </Pressable>
            </Link>
          ),
        }}
      />
      <Tabs.Screen name="menu" />
      <Tabs.Screen name="cart" />
      <Tabs.Screen name="cake" />
      <Tabs.Screen name="catering" />
      <Tabs.Screen name="order" />
      <Tabs.Screen name="account" />

      {/* If you still have the template "two" route, hide it from the tab bar: */}
      <Tabs.Screen name="two" options={{ href: null }} />
    </Tabs>
  );
}