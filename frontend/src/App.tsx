import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import AppRoutes from "./routes/AppRoutes";
import LoadingScreen from "./components/common/LoadingScreen";
import "./index.css";
import { useAuthStore } from "./store/authStore";
import { useVisitStore } from "./store/visitStore";
import { useTaskStore } from "./store/taskStore";
import { firebaseAuth } from "./services/firebase";

function App() {
  const authReady = useAuthStore((state) => state.authReady);
  const setAuthReady = useAuthStore((state) => state.setAuthReady);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const clearSessionLocal = useAuthStore((state) => state.clearSessionLocal);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const loadVisitData = useVisitStore((state) => state.loadData);
  const loadTasks = useTaskStore((state) => state.loadTasks);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!firebaseUser) {
        clearSessionLocal();
        setAuthReady(true);
        return;
      }
      try {
        await restoreSession();
      } catch {
        clearSessionLocal();
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [restoreSession, clearSessionLocal, setAuthReady]);

  useEffect(() => {
    if (!authReady || !isAuthenticated || !userId || !firebaseAuth.currentUser) return;
    void Promise.all([loadVisitData(), loadTasks()]);
  }, [authReady, isAuthenticated, userId, loadVisitData, loadTasks]);

  if (!authReady) {
    return <LoadingScreen />;
  }

  return <AppRoutes />;
}

export default App;
