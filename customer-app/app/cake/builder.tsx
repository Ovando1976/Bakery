import * as React from "react";
import { View, Text, ScrollView, Pressable, TextInput, Alert, Image } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useCart } from "../../lib/cart";
import { money } from "../../lib/pricing";

const BASES = [
  { id: "6in", label: '6"', price: 45, serves: 8 },
  { id: "8in", label: '8"', price: 65, serves: 12 },
  { id: "10in", label: '10"', price: 90, serves: 20 },
];
const FLAVORS = ["Vanilla", "Chocolate", "Red Velvet", "Lemon"];
const FILLINGS = ["Guava", "Pineapple", "Coconut Cream", "Chocolate Mousse"];
const FROSTINGS = ["Buttercream", "Cream Cheese", "Ganache"];
const DECOR = [{ id:"simple", label:"Simple", add:0 }, { id:"drip", label:"Drip", add:12 }, { id:"florals", label:"Florals", add:18 }];

export default function CakeBuilder() {
  const [step, setStep] = React.useState(1);
  const [size, setSize] = React.useState(BASES[1]);
  const [flavor, setFlavor] = React.useState(FLAVORS[0]);
  const [filling, setFilling] = React.useState(FILLINGS[0]);
  const [frosting, setFrosting] = React.useState(FROSTINGS[0]);
  const [decor, setDecor] = React.useState(DECOR[0]);
  const [inscription, setInscription] = React.useState("");
  const [refImage, setRefImage] = React.useState<string | null>(null);
  const cart = useCart(); const r = useRouter();

  const price = size.price + decor.add + (inscription ? 5 : 0);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") { Alert.alert("Grant photo permission"); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, mediaTypes: ImagePicker.MediaTypeOptions.Images });
    if (!res.canceled) setRefImage(res.assets[0].uri);
  }

  function addToCart() {
    cart.add({
      itemId: `cake-${size.id}-${flavor}-${filling}-${frosting}-${decor.id}`,
      name: `Custom Cake ${size.label}`,
      qty: 1,
      basePrice: price,
      options: { flavor, filling, frosting, decor: decor.id, inscription, refImage },
    });
    r.push("/cart");
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 24, fontWeight: "800" }}>Build Your Cake</Text>

      {step === 1 && (
        <View>
          <Text style={{ fontWeight: "700", marginBottom: 8 }}>Size</Text>
          {BASES.map(b => (
            <Pressable key={b.id} onPress={()=>setSize(b)}
              style={{ padding:12, borderRadius:10, marginBottom:8, backgroundColor: size.id===b.id? "#111":"#eee" }}>
              <Text style={{ color: size.id===b.id? "#fff":"#111" }}>{b.label} · {money(b.price)} · serves {b.serves}</Text>
            </Pressable>
          ))}
          <Pressable onPress={()=>setStep(2)} style={{ backgroundColor:"#111", padding:14, borderRadius:12, marginTop:8 }}>
            <Text style={{ color:"#fff", textAlign:"center", fontWeight:"700" }}>Next</Text>
          </Pressable>
        </View>
      )}

      {step === 2 && (
        <View>
          <Text style={{ fontWeight: "700", marginBottom: 6 }}>Flavor</Text>
          <RowPicker list={FLAVORS} value={flavor} onChange={setFlavor} />
          <Text style={{ fontWeight: "700", marginVertical: 6 }}>Filling</Text>
          <RowPicker list={FILLINGS} value={filling} onChange={setFilling} />
          <Text style={{ fontWeight: "700", marginVertical: 6 }}>Frosting</Text>
          <RowPicker list={FROSTINGS} value={frosting} onChange={setFrosting} />
          <Pressable onPress={()=>setStep(3)} style={{ backgroundColor:"#111", padding:14, borderRadius:12, marginTop:8 }}>
            <Text style={{ color:"#fff", textAlign:"center", fontWeight:"700" }}>Next</Text>
          </Pressable>
        </View>
      )}

      {step === 3 && (
        <View>
          <Text style={{ fontWeight: "700", marginBottom: 6 }}>Decor</Text>
          {DECOR.map(d => (
            <Pressable key={d.id} onPress={()=>setDecor(d)}
              style={{ padding:12, borderRadius:10, marginBottom:8, backgroundColor: decor.id===d.id? "#111":"#eee" }}>
              <Text style={{ color: decor.id===d.id? "#fff":"#111" }}>{d.label} {d.add? `+ ${money(d.add)}`:"(included)"}</Text>
            </Pressable>
          ))}
          <Text style={{ fontWeight: "700", marginTop: 8 }}>Inscription (optional)</Text>
          <TextInput placeholder="Happy 50th!" maxLength={24} value={inscription} onChangeText={setInscription}
            style={{ borderWidth:1, borderColor:"#ddd", padding:10, borderRadius:8, marginTop:6 }} />
          <Pressable onPress={pickImage} style={{ backgroundColor:"#eee", padding:10, borderRadius:8, marginTop:8 }}>
            <Text>Upload design reference (optional)</Text>
          </Pressable>
          {refImage && <Image source={{ uri: refImage }} style={{ height: 180, borderRadius: 12, marginTop: 8 }} />}
          <View style={{ marginTop: 10 }}>
            <Text style={{ fontWeight: "800" }}>Total: {money(price)}</Text>
          </View>
          <Pressable onPress={addToCart} style={{ backgroundColor:"#111", padding:14, borderRadius:12, marginTop:8 }}>
            <Text style={{ color:"#fff", textAlign:"center", fontWeight:"700" }}>Add to cart</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

function RowPicker({ list, value, onChange }:{ list:string[]; value:string; onChange:(v:string)=>void}) {
  return (
    <View style={{ flexDirection:"row", flexWrap:"wrap", gap:8 }}>
      {list.map(x=> (
        <Pressable key={x} onPress={()=>onChange(x)}
          style={{ paddingVertical:8, paddingHorizontal:12, borderRadius:10, backgroundColor: value===x? "#111":"#eee" }}>
          <Text style={{ color: value===x? "#fff":"#111" }}>{x}</Text>
        </Pressable>
      ))}
    </View>
  );
}