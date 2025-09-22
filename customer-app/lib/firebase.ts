// customer-app/lib/firebase.ts
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/** Read and validate public client config from Expo env */
function readCfg() {
  const cfg = {
    apiKey: process.env.EXPO_PUBLIC_FB_API_KEY || "",
    authDomain: process.env.EXPO_PUBLIC_FB_AUTH_DOMAIN || "",
    projectId: process.env.EXPO_PUBLIC_FB_PROJECT_ID || "",
    storageBucket: process.env.EXPO_PUBLIC_FB_STORAGE || "",
    messagingSenderId: process.env.EXPO_PUBLIC_FB_MESSAGING || "",
    appId: process.env.EXPO_PUBLIC_FB_APP_ID || "",
  };
  const missing = Object.entries(cfg).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) {
    throw new Error(
      `Firebase env missing: ${missing.join(", ")}. Check customer-app/.env`
    );
  }
  return cfg;
}

// Cache across Fast Refresh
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

const app =
  (globalThis.__fb_app ??=
    getApps()[0] ?? initializeApp(readCfg()));

export const auth =
  (globalThis.__fb_auth ??= getAuth(app));

// IMPORTANT: use initializeFirestore to enable ignoreUndefinedProperties
export const db =
  (globalThis.__fb_db ??=
    initializeFirestore(app, { ignoreUndefinedProperties: true }));

export const storage =
  (globalThis.__fb_storage ??= getStorage(app));

if (__DEV__) {
  const o = app.options as any;
  // Visible in the Expo terminal
  console.log("[Firebase]", {
    projectId: o.projectId,
    authDomain: o.authDomain,
    storageBucket: o.storageBucket,
  });
}

export default app;