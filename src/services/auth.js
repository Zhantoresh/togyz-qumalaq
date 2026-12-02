import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import { auth, firebaseEnabled, requireFirebase } from "./firebase.js";

// Plain user object for the app (the Firebase User has methods and is not serializable).
export const toUser = (fbUser) =>
  fbUser
    ? {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: fbUser.displayName || (fbUser.email ? fbUser.email.split("@")[0] : "Player"),
        photoURL: fbUser.photoURL,
      }
    : null;

export function subscribeToAuth(callback) {
  if (!firebaseEnabled) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (fbUser) => callback(toUser(fbUser)));
}

export async function signInWithGoogle() {
  requireFirebase();
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  return toUser(user);
}

export async function signInWithEmail(email, password) {
  requireFirebase();
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toUser(user);
}

export async function signUpWithEmail(email, password, nickname) {
  requireFirebase();
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (nickname) await updateProfile(user, { displayName: nickname.trim() });
  return toUser({ ...user, displayName: nickname?.trim() || user.displayName });
}

export async function signOut() {
  if (firebaseEnabled) await firebaseSignOut(auth);
}

// Firebase error code → i18n key (texts are in i18n dictionaries, "errors.auth.*")
export function authErrorKey(err) {
  const code = err?.code ?? "";
  const known = {
    "auth/invalid-email": "invalidEmail",
    "auth/invalid-credential": "wrongPassword",
    "auth/wrong-password": "wrongPassword",
    "auth/user-not-found": "wrongPassword",
    "auth/email-already-in-use": "emailInUse",
    "auth/weak-password": "weakPassword",
    "auth/too-many-requests": "tooMany",
    "auth/network-request-failed": "network",
    "auth/popup-closed-by-user": "popupClosed",
    "auth/cancelled-popup-request": "popupClosed",
    "auth/popup-blocked": "popupBlocked",
  };
  if (err?.name === "ServiceUnavailableError") return "errors.notConfigured";
  return `errors.auth.${known[code] ?? "generic"}`;
}
