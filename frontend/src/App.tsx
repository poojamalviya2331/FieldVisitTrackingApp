import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import AppRoutes from "./routes/AppRoutes";
import "./index.css";
import { firebaseAuth } from "./services/firebase";
import { useAuthStore } from "./store/authStore";

function App() {
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);
  useEffect(() => {
    const auth = firebaseAuth;
    if (!auth) return;
    return onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser || !firebaseUser.emailVerified) { logout(); return; }
      const role = useAuthStore.getState().user?.role ?? "employee";
      setUser({ id: firebaseUser.uid, name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User", email: firebaseUser.email || "", role });
    });
  }, [logout, setUser]);
  return <AppRoutes />;
}

export default App;
