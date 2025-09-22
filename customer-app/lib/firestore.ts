import { collection, getDocs, query, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import Constants from "expo-constants";
const e: any = Constants.expoConfig?.extra ?? (Constants.manifest as any)?.extra ?? {};
const ORG = e.EXPO_PUBLIC_ORG ?? "demo-org";
const SITE = e.EXPO_PUBLIC_SITE ?? "main";
export async function listMenu() {
  const ref = collection(db, "orgs", ORG, "sites", SITE, "menu");
  const snap = await getDocs(query(ref));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
}
export async function createOrder(order: any) {
  const ref = collection(db, "orgs", ORG, "sites", SITE, "orders");
  return await addDoc(ref, { ...order, createdAt: serverTimestamp() });
}
