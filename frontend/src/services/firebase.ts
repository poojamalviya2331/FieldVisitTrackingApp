import { getAuth, type Auth } from "firebase/auth";
import { initializeFirestore, type Firestore } from "firebase/firestore";
import { getFunctions, type Functions } from "firebase/functions";
import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBzQko3FP_uiHhN9M08D2Ddllce-Oi2KOU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "field-visit-tracking.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "field-visit-tracking",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "field-visit-tracking.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "915317603217",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:915317603217:web:55ff1f1248fd0ec17b3830",
};

export const isFirebaseConfigured = true;
const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth: Auth = getAuth(firebaseApp);
export const firestore: Firestore = initializeFirestore(firebaseApp, {
  experimentalForceLongPolling: true,
});
export const firebaseFunctions: Functions = getFunctions(firebaseApp, "us-central1");
