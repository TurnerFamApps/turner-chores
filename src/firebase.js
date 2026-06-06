import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// ─────────────────────────────────────────────────────────────
// PASTE YOUR FIREBASE CONFIG HERE (Firebase console → Project
// settings → Your apps → SDK setup and configuration → Config).
// These values are NOT secret; Firebase web config is meant to be
// shipped in the browser. Security is enforced by Firestore rules.
// ─────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyDs2eYjkswicc65wOFPgzwcHR9q8Ao5FCY",
  authDomain: "turner-chores.firebaseapp.com",
  projectId: "turner-chores",
  storageBucket: "turner-chores.firebasestorage.app",
  messagingSenderId: "68343586133",
  appId: "1:68343586133:web:960463bc6223d463a3a3dc",
  measurementId: "G-3FGPZWS6Z4"
};

export const db = getFirestore(initializeApp(firebaseConfig));
