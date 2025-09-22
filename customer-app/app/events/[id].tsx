import { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, Image, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getFirestore, collection, getDocs, query, where, addDoc, serverTimestamp, doc, getDoc
} from "firebase/firestore";
import Constants from "expo-constants";

type EventItem = { id:string; name:string; price:number; images?:string[]; active?:boolean; stock?:number|null; eventId:string };
type EventDoc = { id:string; status?:"draft"|"published"|"closed"; capacityPer15?:number; paused?:boolean; date?:string };

const firebaseConfig = (Constants.expoConfig?.extra as any)?.firebase;
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

function slotKey(d = new Date()){
  const m = d.getMinutes(); const b = m - (m%15);
  return `${d.toISOString().slice(0,10)}T${String(d.getHours()).padStart(2,"0")}:${String(b).padStart(2,"0")}`;
}

export default function EventMenuScreen(){
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [ev, setEv] = useState<EventDoc|null>(null);
  const [items, setItems] = useState<EventItem[]>([]);
  const [windowCount, setWindowCount] = useState<number>(0);

  // load event
  useEffect(()=>{(async()=>{
    const snap = await getDoc(doc(db,"popEvents",String(id)));
    if (snap.exists()) setEv({ id:snap.id, ...(snap.data() as any) });
  })()},[id]);

  // load items
  useEffect(()=>{(async()=>{
    const snap = await getDocs(query(collection(db,"popEventItems"), where("eventId","==",String(id))));
    const rows = snap.docs.map(d=>({ id:d.id, ...(d.data() as any) })) as EventItem[];
    const active = rows.filter(r=> r.active !== false && (r.stock == null || r.stock > 0));
    setItems(active);
  })()},[id]);

  // soft capacity: count orders this 15-min window
  useEffect(()=>{(async()=>{
    const nowK = slotKey();
    const oSnap = await getDocs(query(collection(db,"orders"), where("eventId","==",String(id))));
    const count = oSnap.docs
      .map(d=>d.data() as any)
      .filter(o=>{
        const t = (o.createdAt?.toDate?.() as Date) || new Date(o.updatedAt || Date.now());
        return slotKey(t) === nowK && (o.status || "queued") !== "cancelled";
      }).length;
    setWindowCount(count);
  })()},[id]);

  function img(item: EventItem){ return item.images?.[0] || undefined; }

  const atCapacity = useMemo(()=> {
    if (!ev?.capacityPer15) return false;
    return windowCount >= ev.capacityPer15;
  }, [ev?.capacityPer15, windowCount]);

  async function addToCart(it: EventItem){
    if (ev?.paused) { Alert.alert("Temporarily Paused", "We're catching up. Please try again in a minute."); return; }
    if (atCapacity) { Alert.alert("At Capacity", "Please try again in a few minutes."); return; }
    await addDoc(collection(db,"carts"),{
      itemId: it.id,
      name: it.name,
      eventId: id,
      price: it.price,
      qty: 1,
      createdAt: serverTimestamp(),
    });
    router.push("/cart");
  }

  if (ev?.status === "closed" || ev?.status === "draft") {
    return <View style={{ flex:1, padding:16, justifyContent:"center" }}><Text style={{ textAlign:"center" }}>This pop-up is not accepting orders.</Text></View>;
  }

  return (
    <View style={{ flex:1, padding:16 }}>
      {(ev?.paused || atCapacity) && (
        <View style={{ padding:10, borderRadius:8, borderWidth:1, borderColor:"#f59e0b", backgroundColor:"#fffbeb", marginBottom:8 }}>
          <Text style={{ color:"#92400e", fontWeight:"700" }}>
            {ev?.paused ? "Ordering is temporarily paused." : "We’re at capacity for this window."}
          </Text>
          {ev?.capacityPer15 ? <Text style={{ color:"#92400e" }}>Limit {ev.capacityPer15} orders / 15 min.</Text> : null}
        </View>
      )}
      <FlatList
        data={items}
        keyExtractor={i=>i.id}
        renderItem={({ item })=>(
          <Pressable
            onPress={()=>addToCart(item)}
            style={{ padding:12, borderWidth:1, borderRadius:8, marginBottom:8, backgroundColor:"#fff", flexDirection:"row", gap:12, opacity:(ev?.paused||atCapacity)?0.6:1 }}
            disabled={!!(ev?.paused||atCapacity)}
          >
            {img(item)? <Image source={{ uri: img(item)! }} style={{ width:56, height:56, borderRadius:8 }}/> : null}
            <View style={{ flex:1 }}>
              <Text style={{ fontWeight:"700" }}>{item.name}</Text>
              <Text>${Number(item.price||0).toFixed(2)}</Text>
            </View>
            <Text style={{ color:"#06c", fontWeight:"700", alignSelf:"center" }}>Add</Text>
          </Pressable>
        )}
      />
    </View>
  );
}