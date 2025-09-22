import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export type Slot = { at: string; cap: number; taken: number };

export async function computeSlots({
  org,
  site,
  dayISO,
}: {
  org: string;
  site: string;
  dayISO: string;
}): Promise<Slot[]> {
  const settingsSnap = await getDoc(
    doc(db, `orgs/${org}/sites/${site}/kdsSettings/live`)
  );
  const maxPer15 = settingsSnap.get("throttle.maxOnlinePer15m") ?? 12;

  const open = new Date(`${dayISO}T06:30:00`);
  const close = new Date(`${dayISO}T18:00:00`);
  const slots: Slot[] = [];
  for (let t = +open; t < +close; t += 15 * 60 * 1000) {
    slots.push({ at: new Date(t).toISOString(), cap: maxPer15, taken: 0 });
  }

  const qs = query(
    collection(db, `orgs/${org}/sites/${site}/orders`),
    where("pickupAt", ">=", open.toISOString()),
    where("pickupAt", "<=", close.toISOString())
  );
  const s = await getDocs(qs);
  s.forEach((d) => {
    const at = d.get("pickupAt");
    const idx = slots.findIndex((x) => x.at === at);
    if (idx >= 0) slots[idx].taken++;
  });

  return slots.filter((x) => x.taken < x.cap).slice(0, 24);
}
