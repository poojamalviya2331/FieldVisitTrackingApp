import { useEffect } from "react";
import { useSyncStore } from "../store/syncStore";

export function useNetworkStatus(): boolean {
  const isOnline = useSyncStore((state) => state.isOnline);
  const setOnline = useSyncStore((state) => state.setOnline);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    setOnline(navigator.onLine);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setOnline]);

  return isOnline;
}
