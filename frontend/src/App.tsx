import { useEffect, useState } from "react";
import AppRoutes from "./routes/AppRoutes";
import "./index.css";
import { useAuthStore } from "./store/authStore";
import { useVisitStore } from "./store/visitStore";
import { useTaskStore } from "./store/taskStore";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseAuth } from "./services/firebase";

function App() {
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const loadVisitData = useVisitStore((state) => state.loadData);
  const loadTasks = useTaskStore((state) => state.loadTasks);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      setAuthReady(true);
      if (!firebaseUser) { useAuthStore.getState().logout(); return; }
      try { await restoreSession(); } catch { useAuthStore.getState().logout(); }
    });
    return unsubscribe;
  }, [restoreSession]);
  useEffect(() => {
    if (!authReady || !isAuthenticated || !firebaseAuth.currentUser) return;
    void Promise.all([loadVisitData(), loadTasks()]);
  }, [authReady, isAuthenticated, loadVisitData, loadTasks]);
  return <AppRoutes />;
}

export default App;
