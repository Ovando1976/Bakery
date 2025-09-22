import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, Alert } from "react-native";
import { getApp } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

const db = getFirestore(getApp());

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const snap = await getDocs(collection(db, "orders"));
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    })();
  }, []);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <FlatList
        data={orders}
        keyExtractor={(it) => it.id}
        renderItem={({ item }) => (
          <View
            style={{
              padding: 12,
              borderWidth: 1,
              borderRadius: 8,
              marginBottom: 12,
              backgroundColor: "#fff",
            }}
          >
            <Text style={{ fontWeight: "700" }}>
              {item.items?.[0]?.name ?? "Order"}
            </Text>
            <Text style={{ opacity: 0.7, marginBottom: 8 }}>
              Status: {item.status}
            </Text>

            {/* Inline review form */}
            <AddReview order={item} />
          </View>
        )}
      />
    </View>
  );
}

function AddReview({ order }: { order: any }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState("");
  const items = Array.isArray(order.items) ? order.items : [];
  const [itemIdx, setItemIdx] = useState(0);
  const selectedItemId = items[itemIdx]?.itemId || "";

  async function save() {
    if (!rating || !text.trim()) {
      Alert.alert("Missing info", "Rating and text are required.");
      return;
    }
    try {
      await addDoc(collection(db, "reviews"), {
        orderId: order.id,
        eventId: order.eventId || "",
        menuItemId: selectedItemId,
        rating: Number(rating),
        text: text.trim(),
        photos: photo ? [photo] : [],
        status: "pending", // moderate in Admin
        authorName: "", // optional, blank for staff-submitted
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      } as any);

      setOpen(false);
      setRating(5);
      setText("");
      setPhoto("");
      setItemIdx(0);
      Alert.alert("Saved", "Review saved and queued for approval.");
    } catch (e: any) {
      Alert.alert("Error", e?.message || String(e));
    }
  }

  if (!open) {
    return (
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          alignSelf: "flex-start",
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderWidth: 1,
          borderRadius: 999,
          borderColor: "#e5e7eb",
        }}
      >
        <Text style={{ fontWeight: "700" }}>Add review</Text>
      </Pressable>
    );
  }

  return (
    <View
      style={{
        marginTop: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: "#e5e7eb",
        borderRadius: 8,
        backgroundColor: "#f8fafc",
      }}
    >
      {/* Rating */}
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <Text style={{ width: 60, opacity: 0.7 }}>Rating</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable
            onPress={() => setRating((r) => Math.max(1, r - 1))}
            style={chipBtn()}
          >
            <Text>−</Text>
          </Pressable>
          <Text style={{ fontWeight: "700", width: 28, textAlign: "center" }}>
            {rating}
          </Text>
          <Pressable
            onPress={() => setRating((r) => Math.min(5, r + 1))}
            style={chipBtn()}
          >
            <Text>+</Text>
          </Pressable>
        </View>
      </View>

      {/* Item select (cycle) */}
      {items.length > 0 ? (
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
          <Text style={{ width: 60, opacity: 0.7 }}>Item</Text>
          <Pressable
            onPress={() =>
              setItemIdx((i) => (i + 1) % Math.max(1, items.length))
            }
            style={chipBtn()}
          >
            <Text style={{ fontWeight: "700" }}>
              {items[itemIdx]?.name || "Cycle"}
            </Text>
          </Pressable>
          <Text style={{ marginLeft: 8, opacity: 0.7 }}>
            {items.length > 1 ? "(tap to cycle)" : ""}
          </Text>
        </View>
      ) : null}

      {/* Photo URL */}
      <TextInput
        placeholder="Photo URL (optional)"
        value={photo}
        onChangeText={setPhoto}
        style={input()}
      />

      {/* Review text */}
      <TextInput
        placeholder="Review text"
        value={text}
        onChangeText={setText}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        style={[input(), { height: 88 }]}
      />

      {/* Actions */}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        <Pressable onPress={save} style={[chipBtn(), { backgroundColor: "#111" }]}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>Save</Text>
        </Pressable>
        <Pressable
          onPress={() => setOpen(false)}
          style={chipBtn()}
        >
          <Text style={{ fontWeight: "700" }}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* small style helpers */
function chipBtn() {
  return {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 999,
    backgroundColor: "#fff",
  } as const;
}
function input() {
  return {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#fff",
    marginBottom: 8,
  } as const;
}