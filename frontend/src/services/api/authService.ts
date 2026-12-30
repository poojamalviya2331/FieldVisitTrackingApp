import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import type { Employee } from "../../types/auth.types";

const profile = (id: string, data: Omit<Employee, "id">): Employee => ({ id, ...data });

export const authService = {
  async login(email: string, password: string) { const credential = await signInWithEmailAndPassword(firebaseAuth, email, password); const snapshot = await getDoc(doc(firestore, "users", credential.user.uid)); const user = snapshot.exists() ? profile(credential.user.uid, snapshot.data() as Omit<Employee, "id">) : profile(credential.user.uid, { name: credential.user.email?.split("@")[0] || "User", email: credential.user.email || email, role: "employee" }); return { user, token: "firebase" }; },
  async register(name: string, email: string, password: string, role: Employee["role"]) { const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password); const user = profile(credential.user.uid, { name, email, role }); await setDoc(doc(firestore, "users", credential.user.uid), user); return { user, token: "firebase" }; },
  async me() { const current = firebaseAuth.currentUser; if (!current) throw new Error("No active session"); const snapshot = await getDoc(doc(firestore, "users", current.uid)); if (snapshot.exists()) return profile(current.uid, snapshot.data() as Omit<Employee, "id">); return profile(current.uid, { name: current.email?.split("@")[0] || "User", email: current.email || "", role: "employee" }); },
  logout: () => signOut(firebaseAuth),
};
