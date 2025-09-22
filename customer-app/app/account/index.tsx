import * as React from "react";
import { View, Text, FlatList } from "react-native";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";

export default function Account() {
  const [rows, setRows] = React.useState<any[]>([]);
  React.useEffect(() => {
    (async () => {
      const qy = query(
        collection(db, `orgs/${ORG}/sites/${SITE}/orders`),
        where("customer.uid", "==", auth.currentUser?.uid || "_"),
        orderBy("createdAt", "desc")
      );
      const s = await getDocs(qy);
      setRows(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    })();
  }, []);

  return (
    <FlatList
      data={rows}
      keyExtractor={(x) => x.id}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      renderItem={({ item }) => (
        <View
          style={{ padding: 12, backgroundColor: "#fff", borderRadius: 12 }}
        >
          <Text style={{ fontWeight: "700" }}>Order {item.id.slice(-5)}</Text>
          <Text>Status: {item.status}</Text>
          <Text>
            Pickup:{" "}
            {item.pickupAt ? new Date(item.pickupAt).toLocaleString() : "—"}
          </Text>
        </View>
      )}
      ListHeaderComponent={
        <Text style={{ fontSize: 24, fontWeight: "800" }}>My Account</Text>
      }
    />
  );
}
