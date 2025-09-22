"use client";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  limit,
} from "firebase/firestore";
import type { EmployeeDoc, ShiftDoc, PTORequestDoc, StationKey } from "../types";

const orgPath = (orgId: string) => `orgs/${orgId}`;
const sitePath = (orgId: string, siteId: string) =>
  `${orgPath(orgId)}/sites/${siteId}`;

export async function listEmployees(
  orgId: string,
  siteId: string
): Promise<EmployeeDoc[]> {
  const snap = await getDocs(
    query(
      collection(db, `${sitePath(orgId, siteId)}/employees`),
      orderBy("lastName")
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

export async function getEmployee(
  orgId: string,
  siteId: string,
  empId: string
): Promise<EmployeeDoc | undefined> {
  const ref = doc(db, `${sitePath(orgId, siteId)}/employees/${empId}`);
  const s = await getDoc(ref);
  if (!s.exists()) return undefined;
  return { id: s.id, ...(s.data() as any) };
}

export async function saveEmployee(
  orgId: string,
  siteId: string,
  emp: Partial<EmployeeDoc> & { id?: string }
) {
  if (emp.id) {
    const ref = doc(db, `${sitePath(orgId, siteId)}/employees/${emp.id}`);
    await setDoc(
      ref,
      { ...emp, updatedAt: serverTimestamp() },
      { merge: true }
    );
    return emp.id;
  } else {
    const ref = await addDoc(
      collection(db, `${sitePath(orgId, siteId)}/employees`),
      { ...emp, createdAt: serverTimestamp(), active: true }
    );
    return ref.id;
  }
}
