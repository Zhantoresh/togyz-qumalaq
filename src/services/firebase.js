import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore } from "firebase/firestore";

// Firebase config comes from .env.local (see .env.example). Values starting with VITE_ are
// built into the bundle — that is fine: Firebase web keys are public, the security rules
// (firestore.rules) protect the data.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Without a config the game still works: vs Bot and Pass & Play need no server.
export const firebaseEnabled = Boolean(config.apiKey && config.projectId);

export const app = firebaseEnabled ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
// long polling fallback helps on networks that block WebSockets/streaming
export const db = app ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }) : null;

if (app && import.meta.env.VITE_USE_EMULATORS === "true") {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

export class ServiceUnavailableError extends Error {
  constructor() {
    super("Online features are not configured");
    this.name = "ServiceUnavailableError";
  }
}

export function requireFirebase() {
  if (!firebaseEnabled) throw new ServiceUnavailableError();
}
