import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  getFirestore,
  type Firestore,
  enableIndexedDbPersistence,
} from "firebase/firestore";

interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const firebaseConfig: FirebaseConfig = {
  apiKey: process.env["NEXT_PUBLIC_FIREBASE_API_KEY"] ?? "",
  authDomain: process.env["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"] ?? "",
  projectId: process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"] ?? "",
  storageBucket: process.env["NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"] ?? "",
  messagingSenderId:
    process.env["NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"] ?? "",
  appId: process.env["NEXT_PUBLIC_FIREBASE_APP_ID"] ?? "",
};

// Singleton pattern — prevents re-initialization in Next.js dev hot-reload
function getFirebaseApp(): FirebaseApp {
  const existingApps = getApps();
  if (existingApps.length > 0 && existingApps[0]) {
    return existingApps[0];
  }
  return initializeApp(firebaseConfig);
}

const app: FirebaseApp = getFirebaseApp();

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);

// Enable offline persistence for Firestore (browser only)
if (typeof window !== "undefined") {
  enableIndexedDbPersistence(db).catch((err: unknown) => {
    if (err instanceof Error) {
      if (err.message.includes("failed-precondition")) {
        console.warn(
          "EcoTrace: Multiple tabs open. Firestore persistence enabled in first tab only."
        );
      } else if (err.message.includes("unimplemented")) {
        console.warn(
          "EcoTrace: Browser does not support offline Firestore persistence."
        );
      }
    }
  });
}

export default app;
