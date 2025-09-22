import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable } from "react-native";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

type EventDoc = {
  id: string;
  name: string;
  date: string;
  startHHmm: string;
  endHHmm: string;
  location?: { name?: string; address?: string };
  status?: "draft" | "published" | "closed";
};

/** Resolve Firebase config from expo extras OR EXPO_PUBLIC_* envs */
const extras = (Constants.expoConfig?.extra as any) ?? {};
const firebaseConfig =
  extras.firebase ?? {
    apiKey: process.env.EXPO_PUBLIC_FB_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FB_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FB_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FB_STORAGE,
    messagingSenderId: process.env.EXPO_PUBLIC_FB_MESSAGING,
    appId: process.env.EXPO_PUBLIC_FB_APP_ID,
  };

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

export default function EventsScreen() {
  const [rows, setRows] = useState<EventDoc[]>([]);
  const router = useRouter();

  useEffect(() => {
    let alive = true;
    (async () => {
      const snap = await getDocs(collection(db, "popEvents"));
      const all = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as EventDoc[];
      const published = all
        .filter((e) => e.status === "published")
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
      if (alive) setRows(published);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <FlatList
        data={rows}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/events/[id]",
                params: { id: item.id },
              })
            }
            style={{
              padding: 12,
              borderWidth: 1,
              borderRadius: 8,
              marginBottom: 8,
              backgroundColor: "#fff",
            }}
          >
            <Text style={{ fontWeight: "700" }}>{item.name}</Text>
            <Text>
              {item.date} • {item.startHHmm}-{item.endHHmm}
            </Text>
            {item.location?.name ? (
              <Text style={{ opacity: 0.7 }}>{item.location.name}</Text>
            ) : null}
          </Pressable>
        )}
      />
    </View>
  );
}