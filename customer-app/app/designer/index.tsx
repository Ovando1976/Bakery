import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Alert,
  ScrollView,
} from "react-native";
import Svg, { Circle, Rect, Text as SvgText } from "react-native-svg";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useRouter } from "expo-router";
import Constants from "expo-constants";

type Layer =
  | {
      id: string;
      type: "shape";
      shape: "circle" | "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      fill: string;
      rotate?: number;
    }
  | {
      id: string;
      type: "text";
      text: string;
      x: number;
      y: number;
      color: string;
      fontSize: number;
      rotate?: number;
    }
  | {
      id: string;
      type: "sticker";
      emoji: string;
      x: number;
      y: number;
      fontSize: number;
      rotate?: number;
    };

const PALETTE = [
  "#111111",
  "#E01E36",
  "#FFD400",
  "#00AEF0",
  "#00A651",
  "#FF6A00",
  "#6B3D2E",
  "#FFFFFF",
];

const firebaseConfig = (Constants.expoConfig?.extra as any)?.firebase;
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export default function DesignerScreen() {
  const router = useRouter();
  const [layers, setLayers] = useState<Layer[]>([
    // starter — little heart in the middle
    { id: uid(), type: "sticker", emoji: "💖", x: 150, y: 150, fontSize: 36 },
  ]);
  const [active, setActive] = useState<string | null>(layers[0]?.id || null);
  const [color, setColor] = useState(PALETTE[1]);
  const [textDraft, setTextDraft] = useState("Happy Birthday!");
  const [size, setSize] = useState(24);

  const selected = useMemo(
    () => layers.find((l) => l.id === active) || null,
    [layers, active]
  );

  function addText() {
    const id = uid();
    setLayers((l) => [
      ...l,
      {
        id,
        type: "text",
        text: textDraft || "Text",
        x: 60,
        y: 160,
        color,
        fontSize: size,
      },
    ]);
    setActive(id);
  }
  function addShape(shape: "circle" | "rect") {
    const id = uid();
    if (shape === "circle")
      setLayers((l) => [
        ...l,
        {
          id,
          type: "shape",
          shape: "circle",
          x: 150,
          y: 150,
          w: 60,
          h: 60,
          fill: color,
        },
      ]);
    else
      setLayers((l) => [
        ...l,
        {
          id,
          type: "shape",
          shape: "rect",
          x: 120,
          y: 120,
          w: 80,
          h: 50,
          fill: color,
        },
      ]);
    setActive(id);
  }
  function addSticker(emoji: string) {
    const id = uid();
    setLayers((l) => [
      ...l,
      { id, type: "sticker", emoji, x: 180, y: 120, fontSize: 40 },
    ]);
    setActive(id);
  }
  function nudge(dx: number, dy: number) {
    if (!selected) return;
    setLayers((ls) =>
      ls.map((l) =>
        l.id !== selected.id
          ? l
          : { ...l, x: (l as any).x + dx, y: (l as any).y + dy }
      )
    );
  }
  function resize(delta: number) {
    if (!selected) return;
    setLayers((ls) =>
      ls.map((l) => {
        if (l.id !== selected.id) return l;
        if (l.type === "text" || l.type === "sticker")
          return { ...l, fontSize: Math.max(8, (l.fontSize || 24) + delta) };
        return {
          ...l,
          w: Math.max(8, l.w + delta),
          h: Math.max(8, l.h + delta),
        };
      })
    );
  }
  function recolor(c: string) {
    if (!selected) {
      setColor(c);
      return;
    }
    setLayers((ls) =>
      ls.map((l) => {
        if (l.id !== selected.id) return l;
        if (l.type === "text") return { ...l, color: c };
        if (l.type === "shape") return { ...l, fill: c };
        return l;
      })
    );
    setColor(c);
  }
  function remove() {
    if (!selected) return;
    setLayers((ls) => ls.filter((l) => l.id !== selected.id));
    setActive(null);
  }

  // simple svg export (builds markup from layer spec)
  function toSvgString() {
    const inner = layers
      .map((l) => {
        if (l.type === "shape" && l.shape === "circle") {
          return `<circle cx="${l.x}" cy="${l.y}" r="${
            Math.max(l.w, l.h) / 2
          }" fill="${l.fill}"/>`;
        }
        if (l.type === "shape" && l.shape === "rect") {
          return `<rect x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" fill="${l.fill}" rx="6"/>`;
        }
        if (l.type === "text") {
          return `<text x="${l.x}" y="${l.y}" fill="${l.color}" font-size="${
            l.fontSize
          }" font-family="Arial" text-anchor="start">${escapeXml(
            l.text
          )}</text>`;
        }
        if (l.type === "sticker") {
          return `<text x="${l.x}" y="${l.y}" font-size="${
            l.fontSize
          }" text-anchor="start">${escapeXml(l.emoji)}</text>`;
        }
        return "";
      })
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <defs>
        <radialGradient id="cake" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#f4f4f5"/></radialGradient>
      </defs>
      <circle cx="150" cy="150" r="145" fill="url(#cake)" stroke="#e4e4e7" stroke-width="2"/>
      ${inner}
    </svg>`;
  }
  function placeholderSvg() {
    return toSvgString(); // same for now
  }

  async function saveAndAddToCart() {
    try {
      const design = {
        name: "Custom Cake",
        layers,
        thumbnailSvg: placeholderSvg(),
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, "designs"), design);
      await addDoc(collection(db, "carts"), {
        itemId: "custom-cake",
        name: "Custom Cake (Design)",
        custom: { designId: ref.id },
        qty: 1,
        price: 0, // price calculated at checkout (size/weight/options)
        createdAt: serverTimestamp(),
      });
      Alert.alert("Saved", "Design added to cart!");
    } catch (e: any) {
      Alert.alert("Error", e?.message || String(e));
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      {/* Canvas */}
      <View style={{ alignItems: "center", marginBottom: 12 }}>
        <Svg width={300} height={300}>
          {/* cake base */}
          <Circle cx={150} cy={150} r={145} fill="#fff" />
          <Circle
            cx={150}
            cy={150}
            r={145}
            stroke="#e5e7eb"
            strokeWidth={2}
            fill="transparent"
          />
          {layers.map((l) => {
            const key = l.id;
            if (l.type === "shape" && l.shape === "circle")
              return (
                <Circle
                  key={key}
                  cx={l.x}
                  cy={l.y}
                  r={Math.max(l.w, l.h) / 2}
                  fill={l.fill}
                />
              );
            if (l.type === "shape" && l.shape === "rect")
              return (
                <Rect
                  key={key}
                  x={l.x}
                  y={l.y}
                  width={l.w}
                  height={l.h}
                  rx={6}
                  fill={l.fill}
                />
              );
            if (l.type === "text")
              return (
                <SvgText
                  key={key}
                  x={l.x}
                  y={l.y}
                  fill={l.color}
                  fontSize={l.fontSize}
                >
                  {l.text}
                </SvgText>
              );
            if (l.type === "sticker")
              return (
                <SvgText key={key} x={l.x} y={l.y} fontSize={l.fontSize}>
                  {l.emoji}
                </SvgText>
              );
            return null;
          })}
        </Svg>
      </View>

      {/* Tools */}
      <View
        style={{
          borderWidth: 1,
          borderColor: "#e5e7eb",
          borderRadius: 8,
          padding: 12,
          marginBottom: 12,
        }}
      >
        <Text style={{ fontWeight: "700", marginBottom: 8 }}>Tools</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Btn label="Add Text" onPress={addText} />
          <Btn label="Circle" onPress={() => addShape("circle")} />
          <Btn label="Rect" onPress={() => addShape("rect")} />
          {["🎂", "🎉", "🎈", "✨", "💐", "🧁"].map((e) => (
            <Btn key={e} label={e} onPress={() => addSticker(e)} />
          ))}
          <Btn label="Delete" danger onPress={remove} />
        </View>

        {/* Selection controls */}
        <View
          style={{
            marginTop: 12,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <TextInput
            value={textDraft}
            onChangeText={setTextDraft}
            placeholder="Text"
            style={{
              borderWidth: 1,
              borderColor: "#e5e7eb",
              borderRadius: 8,
              paddingHorizontal: 10,
              height: 36,
              minWidth: 160,
            }}
          />
          <Qty label="Size" value={size} setValue={setSize} />
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Btn label="↑" onPress={() => nudge(0, -4)} />
            <Btn label="↓" onPress={() => nudge(0, 4)} />
            <Btn label="←" onPress={() => nudge(-4, 0)} />
            <Btn label="→" onPress={() => nudge(4, 0)} />
            <Btn label="+ sz" onPress={() => resize(4)} />
            <Btn label="− sz" onPress={() => resize(-4)} />
          </View>
        </View>

        {/* Colors */}
        <FlatList
          data={PALETTE}
          keyExtractor={(c) => c}
          horizontal
          renderItem={({ item }) => (
            <Pressable
              onPress={() => recolor(item)}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                marginRight: 8,
                borderWidth: 1,
                borderColor: "#e5e7eb",
                backgroundColor: item,
              }}
            />
          )}
          style={{ marginTop: 12 }}
        />
      </View>

      <Btn label="Save & Add to Cart" onPress={saveAndAddToCart} primary />
    </ScrollView>
  );
}

function Btn({
  label,
  onPress,
  primary,
  danger,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
}) {
  const bg = primary ? "#111" : danger ? "#fee2e2" : "#fff";
  const color = primary ? "#fff" : danger ? "#991b1b" : "#111";
  const border = danger ? "#fecaca" : "#e5e7eb";
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 9999,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
      }}
    >
      <Text style={{ color, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}
function Qty({
  label,
  value,
  setValue,
}: {
  label: string;
  value: number;
  setValue: (v: number) => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Text>{label}</Text>
      <Pressable onPress={() => setValue(Math.max(8, value - 2))}>
        <Text
          style={{
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderWidth: 1,
            borderColor: "#e5e7eb",
            borderRadius: 6,
          }}
        >
          −
        </Text>
      </Pressable>
      <Text>{value}</Text>
      <Pressable onPress={() => setValue(value + 2)}>
        <Text
          style={{
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderWidth: 1,
            borderColor: "#e5e7eb",
            borderRadius: 6,
          }}
        >
          +
        </Text>
      </Pressable>
    </View>
  );
}
function escapeXml(s: string) {
  return s.replace(
    /[<>&'"]/g,
    (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[
        c
      ] as string)
  );
}
