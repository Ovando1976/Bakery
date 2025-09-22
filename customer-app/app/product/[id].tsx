import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TouchableOpacity,
  TextInput,
  Image,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  doc,
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import Constants from "expo-constants";
import { priceWithModifiers } from "../../shared/index";

type ModifierOption = { v: string; delta?: number };
type Modifier = { id: string; type: "select"; options: ModifierOption[] };
type Item = {
  id: string;
  name: string;
  slug?: string;
  category?: string;
  description?: string;
  basePrice: number;
  modifiers?: Modifier[];
  images?: string[];
};

const firebaseConfig = (Constants.expoConfig?.extra as any)?.firebase;
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

export default function ProductPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [item, setItem] = useState<Item | null>(null);
  const [size, setSize] = useState<string | undefined>(undefined);
  const [weight, setWeight] = useState<string | undefined>(undefined);
  const [greeting, setGreeting] = useState("");
  const [decorNotes, setDecorNotes] = useState("");
  const [noGreeting, setNoGreeting] = useState(false);
  const [noDecor, setNoDecor] = useState(false);

  useEffect(() => {
    (async () => {
      const snap = await getDoc(doc(db, "menuItems", String(id)));
      if (snap.exists()) {
        const it = { id: snap.id, ...(snap.data() as any) } as Item;
        setItem(it);
        const firstSize = it.modifiers?.find((m) => m.id === "size")
          ?.options?.[0]?.v;
        const firstWeight = it.modifiers?.find((m) => m.id === "weight")
          ?.options?.[0]?.v;
        if (firstSize) setSize(firstSize);
        if (firstWeight) setWeight(firstWeight);
      }
    })();
  }, [id]);

  const sizes = useMemo(
    () =>
      item?.modifiers?.find((m) => m.id === "size")?.options?.map((o) => o.v) ||
      [],
    [item]
  );
  const weights = useMemo(
    () =>
      item?.modifiers
        ?.find((m) => m.id === "weight")
        ?.options?.map((o) => o.v) || [],
    [item]
  );

  const total = useMemo(() => {
    if (!item) return 0;
    const sel: any = {};
    if (size) sel.size = size;
    if (weight) sel.weight = weight;
    return priceWithModifiers(item.basePrice, sel, item.modifiers as any);
  }, [item, size, weight]);

  async function addToCart() {
    if (!item) return;
    await addDoc(collection(db, "carts"), {
      itemId: item.id,
      name: item.name,
      selected: { size, weight },
      custom: {
        includeGreeting: !noGreeting,
        greeting: noGreeting ? "" : greeting,
        includeDecor: !noDecor,
        decorNotes: noDecor ? "" : decorNotes,
      },
      qty: 1,
      unitPrice: total,
      lineTotal: total,
      createdAt: serverTimestamp(),
    });
    router.push("/cart");
  }

  if (!item)
    return (
      <View style={{ flex: 1, padding: 16 }}>
        <Text>Loading…</Text>
      </View>
    );

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      {!!item.images?.[0] && (
        <Image
          source={{ uri: item.images[0] }}
          style={{ width: "100%", height: 220, borderRadius: 10 }}
          resizeMode="cover"
        />
      )}
      <Text style={{ fontSize: 20, fontWeight: "800" }}>{item.name}</Text>
      {!!item.description && (
        <Text style={{ opacity: 0.7 }}>{item.description}</Text>
      )}
      <Text style={{ fontSize: 16, fontWeight: "700", marginTop: 6 }}>
        ${total.toFixed(2)}
      </Text>

      {/* Size */}
      {sizes.length > 0 && (
        <View>
          <Text style={{ fontWeight: "700", marginBottom: 6 }}>Size</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {sizes.map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSize(s)}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  borderWidth: 1,
                  backgroundColor: size === s ? "#2F855A" : "#fff",
                  borderColor: size === s ? "#2F855A" : "#CBD5E1",
                }}
              >
                <Text style={{ color: size === s ? "#fff" : "#1A202C" }}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Weight */}
      {weights.length > 0 && (
        <View>
          <Text style={{ fontWeight: "700", marginBottom: 6 }}>Weight</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {weights.map((w) => (
              <TouchableOpacity
                key={w}
                onPress={() => setWeight(w)}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  borderWidth: 1,
                  backgroundColor: weight === w ? "#2F855A" : "#fff",
                  borderColor: weight === w ? "#2F855A" : "#CBD5E1",
                }}
              >
                <Text style={{ color: weight === w ? "#fff" : "#1A202C" }}>
                  {w}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Greeting */}
      <Text style={{ fontWeight: "700", marginTop: 6 }}>
        Greeting (cake inscription)
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginTop: 4,
        }}
      >
        <Pressable
          onPress={() => {
            const next = !noGreeting;
            setNoGreeting(next);
            if (next) setGreeting("");
          }}
          style={{
            borderWidth: 1,
            borderColor: noGreeting ? "#2F855A" : "#CBD5E1",
            paddingVertical: 6,
            paddingHorizontal: 10,
            borderRadius: 8,
            backgroundColor: noGreeting ? "#2F855A" : "#fff",
          }}
        >
          <Text style={{ color: noGreeting ? "#fff" : "#1A202C" }}>
            No Greeting
          </Text>
        </Pressable>
        {!noGreeting && (
          <TextInput
            value={greeting}
            onChangeText={(t) => setGreeting(t.slice(0, 40))}
            placeholder="e.g., Happy 8th Birthday, Maya!"
            style={{
              flex: 1,
              borderWidth: 1,
              borderColor: "#CBD5E1",
              borderRadius: 8,
              padding: 10,
              backgroundColor: "#fff",
            }}
          />
        )}
      </View>
      {!noGreeting && (
        <Text style={{ fontSize: 12, opacity: 0.6 }}>
          {greeting.length}/40 characters
        </Text>
      )}

      {/* Decoration notes */}
      <Text style={{ fontWeight: "700", marginTop: 10 }}>
        Decoration notes (colors, theme, “none”, etc.)
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginTop: 4,
        }}
      >
        <Pressable
          onPress={() => {
            const next = !noDecor;
            setNoDecor(next);
            if (next) setDecorNotes("");
          }}
          style={{
            borderWidth: 1,
            borderColor: noDecor ? "#2F855A" : "#CBD5E1",
            paddingVertical: 6,
            paddingHorizontal: 10,
            borderRadius: 8,
            backgroundColor: noDecor ? "#2F855A" : "#fff",
          }}
        >
          <Text style={{ color: noDecor ? "#fff" : "#1A202C" }}>
            No Decorations
          </Text>
        </Pressable>
      </View>
      {!noDecor && (
        <TextInput
          value={decorNotes}
          onChangeText={(t) => setDecorNotes(t.slice(0, 300))}
          placeholder="e.g., Pastel pink + gold; flowers on top; avoid nuts; link: https://…"
          multiline
          numberOfLines={4}
          style={{
            borderWidth: 1,
            borderColor: "#CBD5E1",
            borderRadius: 8,
            padding: 10,
            backgroundColor: "#fff",
            textAlignVertical: "top",
          }}
        />
      )}

      {/* Actions */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 16,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "800" }}>
          ${total.toFixed(2)}
        </Text>
        <Pressable
          onPress={addToCart}
          style={{
            backgroundColor: "#2F855A",
            paddingVertical: 10,
            paddingHorizontal: 14,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "700" }}>Add to Cart</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
