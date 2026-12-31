import { create } from "zustand";

export type SyncStateStatus = "synced" | "syncing" | "pending" | "offline" | "error";

interface SyncState {
  isOnline: boolean;
  status: SyncStateStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  gpsStatus: "idle" | "active" | "denied" | "error";
  lastGpsAt: string | null;
  lastGpsError: string | null;

  setOnline: (online: boolean) => void;
  setSyncing: () => void;
  markSynced: () => void;
  setSyncError: (message: string) => void;
  incrementPending: () => void;
  decrementPending: () => void;
  setPendingCount: (count: number) => void;
  setGpsStatus: (status: SyncState["gpsStatus"], error?: string | null) => void;
  markGpsUpdated: () => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
  status: typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "synced",
  pendingCount: 0,
  lastSyncedAt: null,
  lastError: null,
  gpsStatus: "idle",
  lastGpsAt: null,
  lastGpsError: null,

  setOnline: (online) =>
    set((state) => ({
      isOnline: online,
      status: !online ? "offline" : state.pendingCount > 0 ? "pending" : "synced",
    })),
  setSyncing: () => set({ status: "syncing", lastError: null }),
  markSynced: () =>
    set((state) => ({
      status: !state.isOnline ? "offline" : state.pendingCount > 0 ? "pending" : "synced",
      lastSyncedAt: new Date().toISOString(),
      lastError: null,
    })),
  setSyncError: (message) =>
    set((state) => ({
      status: !state.isOnline ? "offline" : "error",
      lastError: message,
    })),
  incrementPending: () =>
    set((state) => {
      const next = state.pendingCount + 1;
      return {
        pendingCount: next,
        status: !state.isOnline ? "offline" : "pending",
      };
    }),
  decrementPending: () =>
    set((state) => {
      const next = Math.max(0, state.pendingCount - 1);
      return {
        pendingCount: next,
        status: !state.isOnline ? "offline" : next > 0 ? "pending" : "synced",
      };
    }),
  setPendingCount: (count) =>
    set((state) => ({
      pendingCount: Math.max(0, count),
      status: !state.isOnline ? "offline" : count > 0 ? "pending" : "synced",
    })),
  setGpsStatus: (gpsStatus, error = null) =>
    set({ gpsStatus, lastGpsError: error }),
  markGpsUpdated: () =>
    set({ gpsStatus: "active", lastGpsAt: new Date().toISOString(), lastGpsError: null }),
}));
