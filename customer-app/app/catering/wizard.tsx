import * as React from "react";
import { View, Text, ScrollView, TextInput, Pressable, Alert } from "react-native";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useRouter } from "expo-router";

const ORG = process.env.EXPO_PUBLIC_ORG || "three-little-birds";
const SITE = process.env.EXPO_PUBLIC_SITE || "main";

export default function CateringWizard() {
  const [name,setName]=React.useState(""); const [email,setEmail]=React.useState(""); const [phone,setPhone]=React.useState("");
  const [date,setDate]=React.useState(""); const [time,setTime]=React.useState("");
  const [headcount,setHeadcount]=React.useState(""); const [style,setStyle]=React.useState("dropoff");
  const [venue,setVenue]=React.useState(""); const [notes,setNotes]=React.useState("");
  const r = useRouter();

  async function submit() {
    try {
      const docRef = await addDoc(collection(db, `orgs/${ORG}/sites/${SITE}/cateringLeads`), {
        contact:{ name,email,phone, uid: auth.currentUser?.uid||null },
        event:{ date,time, headcount: Number(headcount||0), style, venue },
        notes, status:"new", createdAt: serverTimestamp()
      });
      Alert.alert("Thanks!", "We’ll follow up with a quote shortly.");
      r.replace(`/order/${docRef.id}`); // or navigate to account/lead list
    } catch (e:any) {
      Alert.alert("Error", e.message);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: "800" }}>Catering Request</Text>

      <Field label="Name" value={name} onChangeText={setName}/>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address"/>
      <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/>

      <Field label="Event date (YYYY-MM-DD)" value={date} onChangeText={setDate}/>
      <Field label="Time (HH:mm)" value={time} onChangeText={setTime}/>
      <Field label="Headcount" value={headcount} onChangeText={setHeadcount} keyboardType="number-pad"/>
      <Field label="Style (dropoff | buffet | plated)" value={style} onChangeText={setStyle}/>
      <Field label="Venue" value={venue} onChangeText={setVenue}/>
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline/>

      <Pressable onPress={submit} style={{ backgroundColor:"#111", padding:14, borderRadius:12 }}>
        <Text style={{ color:"#fff", textAlign:"center", fontWeight:"700" }}>Request Quote</Text>
      </Pressable>
    </ScrollView>
  );
}

function Field(props:any){
  return (
    <View>
      <Text style={{ fontWeight:"700", marginBottom:6 }}>{props.label}</Text>
      <TextInput {...props} style={{ borderWidth:1, borderColor:"#ddd", padding:12, borderRadius:8 }} />
    </View>
  );
}