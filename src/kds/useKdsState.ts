"use client";
import * as React from "react";
import { getFirestore, doc, onSnapshot } from "firebase/firestore";
import { app } from "@/lib/firebase";
export function useKdsState(org: string, site: string, station: string) {
  const db = React.useMemo(() => getFirestore(app), []);
  const [cleanDownUntil, setUntil] = React.useState<number>(0);
  React.useEffect(() => {
    const ref = doc(db, `orgs/${org}/sites/${site}/kdsState/${station}`);
    return onSnapshot(
      ref,
      (s) => setUntil((s.data() as any)?.cleanDownUntil || 0),
      () => {}
    );
  }, [db, org, site, station]);
  const blocked = cleanDownUntil > Date.now();
  const msLeft = Math.max(0, cleanDownUntil - Date.now());
  return { blocked, msLeft };
}
