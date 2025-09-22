import * as React from "react";
import { useRouter } from "expo-router";
import { View, Text, Image, RefreshControl, useWindowDimensions, Pressable } from "react-native";
import { FlatList } from "react-native-gesture-handler";
import { collection, getDocs } from "firebase/firestore";

import { db } from "../../lib/firebase";
import { money } from "../../lib/pricing";
import { colors, font, radii, shadow, spacing } from "../../lib/theme";
import GradientHeader from "../../components/GradientHeader";
import MagicButton from "../../components/MagicButton";
import Clouds from "../../components/Clouds";

type Item = {
  id: string;
  name: string;
  slug?: string;
  category?: string;
  description?: string;
  basePrice: number;
  images?: string[];
};

const MAX_W = 980; // match admin column width

export default function MenuScreen() {
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const cols = width >= 900 ? 2 : 1; // responsive: 2-col on iPad landscape

  const fetchMenu = React.useCallback(async () => {
    setErr(null);
    try {
      const snap = await getDocs(collection(db, "menuItems"));
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as Item[];
      setItems(rows);
    } catch (e: any) {
      console.error("menuItems fetch failed:", e);
      setErr(e?.message ?? String(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => { fetchMenu(); }, [fetchMenu]);

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchMenu();
  }, [fetchMenu]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ opacity: 0.7 }}>Loading menu…</Text>
      </View>
    );
  }

  if (err) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: spacing(2), gap: spacing(2), justifyContent: "center" }}>
        <GradientHeader title="Uh oh!" subtitle="We couldn’t load the menu" />
        <View style={{ backgroundColor: "#fff", borderRadius: radii.xl, padding: spacing(2), ...shadow.card }}>
          <Text selectable style={{ color: "crimson", marginBottom: 8 }}>{err}</Text>
          <MagicButton label="Try again" onPress={fetchMenu} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Clouds />
      <FlatList
        ListHeaderComponent={
          <View style={{ padding: spacing(2), alignSelf: "center", width: "100%", maxWidth: MAX_W }}>
            <GradientHeader title="Our Magical Menu" subtitle="Bakeshop • Made with love" />
          </View>
        }
        data={items}
        key={cols}               // reflow when column count changes
        numColumns={cols}
        keyExtractor={(it) => it.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        // center the grid like admin
        columnWrapperStyle={
          cols > 1
            ? { gap: spacing(2), alignSelf: "center", width: "100%", maxWidth: MAX_W, paddingHorizontal: spacing(2) }
            : undefined
        }
        contentContainerStyle={{
          gap: spacing(2),
          paddingBottom: spacing(3),
          ...(cols === 1
            ? { alignSelf: "center", width: "100%", maxWidth: MAX_W, paddingHorizontal: spacing(2) }
            : null),
        }}
        ListEmptyComponent={
          <View style={{ padding: spacing(2), alignItems: "center" }}>
            <Text style={{ opacity: 0.7 }}>No items found. Check back soon!</Text>
          </View>
        }
        renderItem={({ item }) => (
          <MenuCard
            item={item}
            span={cols}
            onOpen={() => router.push({ pathname: "/product/[id]", params: { id: item.id } })}
          />
        )}
      />
    </View>
  );
}

function MenuCard({ item, onOpen, span }: { item: Item; onOpen: () => void; span: number }) {
  const desc =
    (item.description || "").replace(/\s+/g, " ").trim().slice(0, 120) +
    ((item.description?.length ?? 0) > 120 ? "…" : "");

  // When 2 columns, let each tile breathe
  const tile = {
    flex: span > 1 ? 1 : undefined,
    padding: spacing(2),
    borderRadius: 16,
    backgroundColor: colors.card,
    ...shadow.card,
    marginBottom: spacing(2),
  } as const;

  return (
    <Pressable onPress={onOpen} style={tile}>
      {!!item.category && (
        <View style={{ alignSelf: "flex-start", paddingVertical: 4, paddingHorizontal: 8, backgroundColor: colors.sunrise, borderRadius: 999, marginBottom: 10 }}>
          <Text style={{ fontSize: 10, fontWeight: "800", color: "#4B2E00" }}>{item.category}</Text>
        </View>
      )}

      <View style={{ flexDirection: "row", gap: 12 }}>
        {!!item.images?.[0] && (
          <Image
            source={{ uri: item.images[0] }}
            style={{ width: 92, height: 92, borderRadius: 12 }}
          />
        )}
        <View style={{ flex: 1 }}>
          <Text style={font.h2}>{item.name}</Text>
          <Text style={{ opacity: 0.7, marginTop: 2 }}>{money(item.basePrice)}</Text>
          {!!desc && <Text style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>{desc}</Text>}
          <View style={{ marginTop: 10, alignSelf: "flex-end", minWidth: 160 }}>
            <MagicButton label="Customize" onPress={onOpen} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}