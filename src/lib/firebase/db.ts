import {
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./config";
import type {
  FirestoreUserProfile,
  FirestoreFootprintEntry,
  FirestoreOffsetEntry,
  CarbonFootprintInput,
  CarbonFootprintResult,
  IndianState,
} from "@/types";

// ============================================================
// Firestore Collection Names
// ============================================================

const COLLECTIONS = {
  USERS: "users",
  FOOTPRINTS: "footprints",
  OFFSETS: "offsets",
} as const;

// ============================================================
// User Profile Operations
// ============================================================

export async function createUserProfile(
  uid: string,
  displayName: string | null,
  email: string | null,
  photoURL: string | null
): Promise<void> {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  const now = new Date().toISOString();

  const profile: FirestoreUserProfile = {
    uid,
    displayName,
    email,
    photoURL,
    state: null,
    householdSize: 1,
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(userRef, profile, { merge: true });
}

export async function getUserProfile(
  uid: string
): Promise<FirestoreUserProfile | null> {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as FirestoreUserProfile;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<FirestoreUserProfile, "state" | "householdSize" | "onboardingCompleted">
  >
): Promise<void> {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  await updateDoc(userRef, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

// ============================================================
// Footprint Entry Operations
// ============================================================

export async function saveFootprintEntry(
  userId: string,
  input: CarbonFootprintInput,
  result: CarbonFootprintResult
): Promise<string> {
  const footprintsRef = collection(db, COLLECTIONS.FOOTPRINTS);
  const now = new Date();

  const entry = {
    userId,
    input,
    result,
    recordedAt: now.toISOString(),
    month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    year: now.getFullYear(),
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(footprintsRef, entry);
  return docRef.id;
}

export async function getUserFootprints(
  userId: string,
  limitCount = 12
): Promise<FirestoreFootprintEntry[]> {
  const footprintsRef = collection(db, COLLECTIONS.FOOTPRINTS);
  const q = query(
    footprintsRef,
    where("userId", "==", userId),
    orderBy("recordedAt", "desc")
  );

  const snapshot = await getDocs(q);
  const entries: FirestoreFootprintEntry[] = [];

  snapshot.docs.slice(0, limitCount).forEach((docSnap) => {
    const data = docSnap.data();
    entries.push({
      id: docSnap.id,
      userId: data["userId"] as string,
      input: data["input"] as CarbonFootprintInput,
      result: data["result"] as CarbonFootprintResult,
      recordedAt: data["recordedAt"] as string,
      month: data["month"] as string,
      year: data["year"] as number,
    });
  });

  return entries;
}

export async function getLatestFootprint(
  userId: string
): Promise<FirestoreFootprintEntry | null> {
  const entries = await getUserFootprints(userId, 1);
  return entries[0] ?? null;
}

// ============================================================
// Offset Entry Operations
// ============================================================

export async function saveOffsetEntry(
  userId: string,
  offsetType: string,
  units: number,
  kgCO2eOffset: number,
  notes: string
): Promise<string> {
  const offsetsRef = collection(db, COLLECTIONS.OFFSETS);

  const entry = {
    userId,
    offsetType,
    units,
    kgCO2eOffset,
    date: new Date().toISOString(),
    notes,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(offsetsRef, entry);
  return docRef.id;
}

export async function getUserOffsets(
  userId: string
): Promise<FirestoreOffsetEntry[]> {
  const offsetsRef = collection(db, COLLECTIONS.OFFSETS);
  const q = query(
    offsetsRef,
    where("userId", "==", userId),
    orderBy("date", "desc")
  );

  const snapshot = await getDocs(q);
  const offsets: FirestoreOffsetEntry[] = [];

  snapshot.docs.forEach((docSnap) => {
    const data = docSnap.data();
    offsets.push({
      id: docSnap.id,
      userId: data["userId"] as string,
      offsetType: data["offsetType"] as string,
      units: data["units"] as number,
      kgCO2eOffset: data["kgCO2eOffset"] as number,
      date: data["date"] as string,
      notes: data["notes"] as string,
    });
  });

  return offsets;
}

export async function getTotalOffsetKg(userId: string): Promise<number> {
  const offsets = await getUserOffsets(userId);
  return offsets.reduce((total, o) => total + o.kgCO2eOffset, 0);
}
