import * as React from "react";
import { View, ScrollView, Text } from "react-native";
import { router } from "expo-router";

import GradientHeader from "@/components/GradientHeader";
import Pill from "@/components/Pill";
import Card from "@/components/Card";
import { colors, font, spacing, radii, shadow } from "@/lib/theme";

export default function CateringTab() {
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
        <GradientHeader
          title="Catering & Events"
          subtitle="From birthday parties to big celebrations — we’ve got you."
          actions={[
            <Pill key="quote" label="Request Quote" onPress={() => router.push("/catering/wizard")} />,
            <Pill key="contact" label="Contact" onPress={() => router.push("/account")} />,
          ]}
        />

        {/* Quick intro */}
        <Card>
          <Text style={font.h2}>Made-to-order, made with love</Text>
          <Text style={[font.p, { marginTop: 6 }]}>
            Tell us your date, headcount, and favorites — we’ll suggest a magical spread
            with pickup or on-site service.
          </Text>
          <View style={{ marginTop: spacing(2) }}>
            <Pill label="Start Planning" onPress={() => router.push("/catering/wizard")} />
          </View>
        </Card>

        {/* Packages */}
        <Card>
          <Text style={font.h2}>Popular Packages</Text>
          <View style={{ marginTop: spacing(1.5), gap: spacing(1.5) }}>
            <PackageTile title="Brunch Buffet" items="Croissants, muffins, fruit, yogurt" price="from $12 / person" />
            <PackageTile title="Party Desserts" items="Mini tarts, brownies, cupcakes" price="from $9 / person" />
            <PackageTile title="Celebration Cakes" items="Custom tiers, flavors & fillings" price="custom" />
          </View>
          <View style={{ marginTop: spacing(2), alignSelf: "flex-end" }}>
            <Pill label="See All Packages" onPress={() => router.push("/catering")} />
          </View>
        </Card>

        {/* Helpful info */}
        <Card>
          <Text style={font.h2}>Good to know</Text>
          <InfoBullet emoji="📅" text="Please book at least 72 hours in advance; large events 7–14 days." />
          <InfoBullet emoji="🧁" text="Tasting boxes available for custom cakes & dessert tables." />
          <InfoBullet emoji="🚚" text="Pickup at Main Street; delivery available for large orders." />
        </Card>
      </ScrollView>
    </View>
  );
}

/* inline helpers (no extra files) */
function PackageTile({ title, items, price }: { title: string; items: string; price: string }) {
  return (
    <View style={{ backgroundColor: "#fff", borderRadius: radii.lg, padding: 14, ...shadow.card }}>
      <Text style={{ fontWeight: "700" as const, fontSize: 16 }}>{title}</Text>
      <Text style={{ opacity: 0.75, marginTop: 2 }}>{items}</Text>
      <Text style={{ marginTop: 6, fontWeight: "700" as const }}>{price}</Text>
    </View>
  );
}
function InfoBullet({ emoji, text }: { emoji: string; text: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 8, alignItems: "center", marginTop: 8 }}>
      <Text style={{ fontSize: 16 }}>{emoji}</Text>
      <Text style={font.p}>{text}</Text>
    </View>
  );
}