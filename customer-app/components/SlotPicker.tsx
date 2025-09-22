import * as React from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { computeSlots } from "../lib/slots";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";

export default function SlotPicker({
  dayISO,
  value,
  onChange,
}: {
  dayISO: string;
  value?: string;
  onChange: (iso: string) => void;
}) {
  const [slots, setSlots] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      setLoading(true);
      const s = await computeSlots({ org: ORG, site: SITE, dayISO });
      setSlots(s);
      setLoading(false);
    })();
  }, [dayISO]);

  if (loading) return <ActivityIndicator />;
  if (!slots.length) return <Text>No slots available today.</Text>;

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {slots.map((s) => (
        <Pressable
          key={s.at}
          onPress={() => onChange(s.at)}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 8,
            backgroundColor: value === s.at ? "#111" : "#eee",
          }}
        >
          <Text style={{ color: value === s.at ? "#fff" : "#111" }}>
            {new Date(s.at).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
