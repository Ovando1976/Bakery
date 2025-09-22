import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable } from "react-native";
import {
  getFirestore,
  collection,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { getApp } from "firebase/app";
import { useRouter } from "expo-router";

type CartItem = {
  id: string;
  name: string;
  qty?: number;
  unitPrice?: number | string;
  price?: number | string;
  selected?: {
    size?: string;
    weight?: string;
    [k: string]: string | undefined;
  };
  eventId?: string;
};

const db = getFirestore(getApp());

function num(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export default function CartScreen() {
  const [items, setItems] = useState<CartItem[]>([]);
  const router = useRouter();

  const refresh = async () => {
    const snap = await getDocs(collection(db, "carts"));
    setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
  };

  useEffect(() => {
    refresh();
  }, []);

  const total = items.reduce((s, it) => {
    const line = num(it.unitPrice ?? it.price) * (it.qty ?? 1);
    return s + line;
  }, 0);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const line = num(item.unitPrice ?? item.price) * (item.qty ?? 1);
          const size = item.selected?.size;
          const weight = item.selected?.weight;
          {item.eventId ? <Text style={{ fontSize:12, opacity:.7 }}>Event: {item.eventId.slice(0,6)}</Text> : null}
          return (
            <View
              style={{
                padding: 12,
                borderWidth: 1,
                borderRadius: 8,
                marginBottom: 8,
                backgroundColor: "#fff",
              }}
            >
              <Text style={{ fontWeight: "600" }}>{item.name}</Text>
              {(size || weight) && (
                <Text style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>
                  {size ? `Size: ${size}` : ""}
                  {size && weight ? " • " : ""}
                  {weight ? `Weight: ${weight}` : ""}
                </Text>
              )}
              <Text style={{ marginTop: 6 }}>${line.toFixed(2)}</Text>

              <Pressable
                onPress={async () => {
                  await deleteDoc(doc(db, "carts", item.id));
                  refresh();
                }}
              >
                <Text style={{ color: "red", marginTop: 8 }}>Remove</Text>
              </Pressable>
            </View>
          );
        }}
      />
      <View style={{ paddingTop: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: "600" }}>
          Total: ${total.toFixed(2)}
        </Text>
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/checkout",
              params: { total: String(Math.round(total * 100)) },
            })
          }
          style={{
            backgroundColor: "black",
            padding: 12,
            borderRadius: 8,
            marginTop: 8,
          }}
        >
          <Text style={{ color: "white", textAlign: "center" }}>Checkout</Text>
        </Pressable>
      </View>
    </View>
  );
}
