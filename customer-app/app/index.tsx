// app/(tabs)/index.tsx
import * as React from "react";
import { View, ScrollView, Text, Pressable } from "react-native";
import { router } from "expo-router";

import GradientHeader from "@/components/GradientHeader";
import Pill from "@/components/Pill";
import Card from "@/components/Card";
import { colors, font, spacing, radii, shadow } from "@/lib/theme";

export default function HomeTab() {
  const greeting = getGreeting();
  const today = new Date();
  const day = today.toLocaleDateString(undefined, { weekday: "long" });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing(2),
          gap: spacing(2),
          alignSelf: "center",
          width: "100%",
          maxWidth: 980,
          paddingBottom: spacing(4),
        }}
      >
        {/* Hero gradient header */}
        <GradientHeader
          title="Three Little Birds — Customer"
          subtitle="Colorful, warm, unmistakable."
          actions={[
            <Pill key="menu" label="Menu" onPress={() => router.push("/menu")} />,
            <Pill key="orders" label="Orders" onPress={() => router.push("/orders")} />,
            <Pill key="cart" label="Cart" onPress={() => router.push("/cart")} />,
          ]}
        />

        {/* Cozy welcome */}
        <Card>
          <Text style={font.h2}>{greeting} 👋</Text>
          <Text style={[font.p, { marginTop: 6 }]}>
            It’s <Text style={{ fontWeight: "700" as const }}>{day}</Text>. Fresh bakes are
            coming out of the oven—have a look at today’s favorites or build a custom cake.
          </Text>

          {/* quick actions */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing(1.5), marginTop: spacing(2) }}>
            <HomeTile emoji="🥐" label="Breakfast Box" onPress={() => router.push("/menu/breakfast")} />
            <HomeTile emoji="🎂" label="Build a Cake"  onPress={() => router.push("/cake/builder")} />
            <HomeTile emoji="🍞" label="Daily Bread"   onPress={() => router.push("/menu/bread")} />
            <HomeTile emoji="☕️" label="Coffee & Tea"  onPress={() => router.push("/menu/coffee-tea")} />
            <HomeTile emoji="🍱" label="Lunch Box"     onPress={() => router.push("/menu/lunch")} />
            <HomeTile emoji="🥤" label="Natural Juices" onPress={() => router.push("/menu/juices")} />
          </View>
        </Card>

        {/* Weekly specials */}
        <Card>
          <SectionTitle title="This Week’s Specials" color={colors.secondary} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing(1), marginTop: spacing(1) }}>
            <Chip text="Guava Tart" />
            <Chip text="Morning Croissant" />
            <Chip text="Triple Chocolate Cake" />
            <Chip text="Classic Birthday Cake" />
          </View>
          <View style={{ marginTop: spacing(2), alignSelf: "flex-end" }}>
            <Pill label="See Full Menu" onPress={() => router.push("/menu")} />
          </View>
        </Card>

        {/* About / story (makes it feel personal) */}
        <Card>
          <SectionTitle title="Our Kitchen" />
          <Text style={[font.p, { marginTop: 6 }]}>
            We’re a small island bakery baking with real butter, ripe fruit, and plenty of love.
            If you have allergies or special requests, just let us know—we’re happy to help.
          </Text>
          <View style={{ marginTop: spacing(2), flexDirection: "row", gap: spacing(1.5) }}>
            {/* Catering already routes to /catering as requested */}
            <Pill label="Catering" onPress={() => router.push("/catering")} />
            <Pill label="Contact Us" onPress={() => router.push("/account")} />
          </View>
        </Card>

        {/* Hours / pickup hint */}
        <Card>
          <SectionTitle title="Hours & Pickup" />
          <View style={{ marginTop: spacing(1) }}>
            <EmojiBullet emoji="⏰" text="Mon–Sat 7:00a–6:00p · Sun 8:00a–2:00p" />
            <EmojiBullet emoji="📍" text="Pickup: Main Street · St. Thomas" />
            <EmojiBullet emoji="🧺" text="Order by 4:00p for same-day pickup (while supplies last)" />
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

/* ───────────────── helpers/components (inline, no extra files) ───────────────── */

function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function SectionTitle({ title, color }: { title: string; color?: string }) {
  return (
    <Text style={[font.h2, { marginBottom: 2, color: color ?? colors.ink }]}>
      {title}
    </Text>
  );
}

function Chip({ text }: { text: string }) {
  return (
    <View
      style={{
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: radii.lg,
        backgroundColor: "#111",
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "700" as const, fontSize: 12 }}>{text}</Text>
    </View>
  );
}

function EmojiBullet({ emoji, text }: { emoji: string; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
      <Text style={{ fontSize: 16 }}>{emoji}</Text>
      <Text style={font.p}>{text}</Text>
    </View>
  );
}

function HomeTile({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: colors.card,
        borderRadius: radii.lg,
        paddingVertical: 12,
        paddingHorizontal: 14,
        ...shadow.card,
      }}
    >
      <Text style={{ fontSize: 18 }}>{emoji}</Text>
      <Text style={{ fontWeight: "700" as const }}>{label}</Text>
    </Pressable>
  );
}