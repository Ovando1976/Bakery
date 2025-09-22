import * as React from "react";
import { View, Text, Image, RefreshControl, useWindowDimensions, Pressable } from "react-native";
import { FlatList } from "react-native-gesture-handler";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useRouter } from "expo-router";

import { db } from "@/lib/firebase";
import Card from "@/components/Card";
import Pill from "@/components/Pill";
import GradientHeader from "@/components/GradientHeader";
import { colors, font, spacing, radii, shadow } from "@/lib/theme";
import { money } from "@/lib/pricing";

type Item = {
  id: string;
  name: string;
  desc?: string;
  price: number;
  images?: string[];
  category?: string;
};

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";
// flip this to true if you’re on the org/site path
const USE_ORG_SITE_PATH = true;

export default function CategoryPage({ title, slug }: { title: string; slug: string }) {
  const [rows, setRows] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const r = useRouter();
  const { width } = useWindowDimensions();
  const cols = width >= 900 ? 2 : 1;

  const fetchItems = React.useCallback(async () => {
    setErr(null);
    try {
      const base = USE_ORG_SITE_PATH
        ? collection(db, `orgs/${ORG}/sites/${SITE}/menu`)
        : collection(db, "menuItems");
      const q = query(base, where("category", "==", slug));
      const snap = await getDocs(q);
      const items = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Item[];
      setRows(items);
    } catch (e: any) {
      console.error("[category] load error:", e);
      setErr(e?.message ?? String(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [slug]);

  React.useEffect(() => { fetchItems(); }, [fetchItems]);

  if (loading) {
    return (
      <View style={{ flex:1, backgroundColor: colors.bg, alignItems:"center", justifyContent:"center" }}>
        <Text style={{ opacity: 0.7 }}>Loading {title.toLowerCase()}…</Text>
      </View>
    );
  }

  if (err) {
    return (
      <View style={{ flex:1, backgroundColor: colors.bg, padding: spacing(2), gap: spacing(2), justifyContent:"center" }}>
        <GradientHeader title={title} subtitle="We couldn’t load items" />
        <Card>
          <Text style={{ color: "crimson", marginBottom: 8 }}>{err}</Text>
          <Pill label="Try again" onPress={fetchItems} />
        </Card>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        ListHeaderComponent={
          <View style={{ padding: spacing(2), alignSelf: "center", width: "100%", maxWidth: 980 }}>
            <GradientHeader title={title} subtitle="Fresh • Local • Made with love" />
          </View>
        }
        data={rows}
        key={cols}
        numColumns={cols}
        keyExtractor={(x) => x.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchItems(); }} />}
        columnWrapperStyle={
          cols > 1
            ? { gap: spacing(2), alignSelf: "center", width: "100%", maxWidth: 980, paddingHorizontal: spacing(2) }
            : undefined
        }
        contentContainerStyle={{
          gap: spacing(2),
          paddingBottom: spacing(3),
          ...(cols === 1
            ? { alignSelf: "center", width: "100%", maxWidth: 980, paddingHorizontal: spacing(2) }
            : null),
        }}
        ListEmptyComponent={
          <View style={{ alignSelf:"center", width:"100%", maxWidth:980, paddingHorizontal: spacing(2) }}>
            <Card><Text>No items yet. Check back soon!</Text></Card>
          </View>
        }
        renderItem={({ item }) => <Tile item={item} onOpen={() => r.push({ pathname: "/product/[id]", params: { id: item.id } })} />}
      />
    </View>
  );
}

function Tile({ item, onOpen }: { item: Item; onOpen: () => void }) {
  return (
    <Pressable
      onPress={onOpen}
      style={{
        flex: 1,
        backgroundColor: colors.card,
        borderRadius: radii.lg,
        padding: spacing(2),
        ...shadow.card,
      }}
    >
      <View style={{ flexDirection:"row", gap:12 }}>
        {!!item.images?.[0] && (
          <Image source={{ uri: item.images[0] }} style={{ width: 92, height: 92, borderRadius: 12 }} />
        )}
        <View style={{ flex:1 }}>
          <Text style={font.h2}>{item.name}</Text>
          <Text style={{ opacity: 0.7, marginTop: 2 }}>{money(item.price)}</Text>
          {!!item.desc && <Text style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>{String(item.desc).slice(0, 120)}{String(item.desc).length > 120 ? "…" : ""}</Text>}
        </View>
      </View>
      <View style={{ marginTop: spacing(1.5), alignSelf: "flex-end" }}>
        <Pill label="Customize" onPress={onOpen} />
      </View>
    </Pressable>
  );
}