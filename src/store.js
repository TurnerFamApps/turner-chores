import { db } from "./firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";

// One shared document holds the entire app state. Tiny payload, well
// under Firestore limits for a household. Last write wins.
const ref = doc(db, "app", "state");

export function subscribe(cb) {
  return onSnapshot(
    ref,
    (snap) => cb(snap.exists() ? snap.data() : null),
    (err) => { console.error("Firestore subscribe error:", err); cb(null); }
  );
}

export async function save(state) {
  try {
    await setDoc(ref, JSON.parse(JSON.stringify(state))); // strip undefined
  } catch (err) {
    console.error("Firestore save error:", err);
  }
}
