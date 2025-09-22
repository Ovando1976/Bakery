// customer-app/lib/firebase.ts
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

function readCfg() {
  const cfg = {
    apiKey: (process.env.EXPO_PUBLIC_FB_API_KEY || "").trim(),
    authDomain: (process.env.EXPO_PUBLIC_FB_AUTH_DOMAIN || "").trim(),
    projectId: (process.env.EXPO_PUBLIC_FB_PROJECT_ID || "").trim(),
    storageBucket: (process.env.EXPO_PUBLIC_FB_STORAGE || "").trim(),
    messagingSenderId: (process.env.EXPO_PUBLIC_FB_MESSAGING || "").trim(),
    appId: (process.env.EXPO_PUBLIC_FB_APP_ID || "").trim(),
  };
  // Hard validation — catches the exact issue you're seeing
  const missing = Object.entries(cfg)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) {
    // Visible error with context instead of cryptic auth/invalid-api-key
    throw new Error(
      `Firebase env missing: ${missing.join(", ")}. Check customer-app/.env for EXPO_PUBLIC_FB_* values.`
    );
  }
  return cfg;
}

// cache across fast-refresh
declare global {
  // eslint-disable-next-line no-var
  var __fb_app: FirebaseApp | undefined;
  // eslint-disable-next-line no-var
  var __fb_auth: Auth | undefined;
  // eslint-disable-next-line no-var
  var __fb_db: Firestore | undefined;
  // eslint-disable-next-line no-var
  var __fb_storage: FirebaseStorage | undefined;
}

const app = (globalThis.__fb_app ??= getApps()[0] ?? initializeApp(readCfg()));
export const auth = (globalThis.__fb_auth ??= getAuth(app));
export const db = (globalThis.__fb_db ??= getFirestore(app));
export const storage = (globalThis.__fb_storage ??= getStorage(app));
export default app;