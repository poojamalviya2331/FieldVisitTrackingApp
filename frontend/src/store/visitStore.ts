import { create } from "zustand";
import { persist } from "zustand/middleware";
import { waitForPendingWrites } from "firebase/firestore";
import type {
  ScheduleClient,
  FieldActivity,
  VisitNote,
  VisitStatus,
  GeoPoint,
} from "../types/visit.types";
import { fieldService } from "../services/api/fieldService";
import { useSyncStore } from "./syncStore";
import { DEFAULT_STORE_KEYS } from "../constants/app";
import { firestore } from "../services/firebase";

const emptyActivity: FieldActivity = {
  isActive: false,
  startTime: null,
  endTime: null,
  currentClientId: null,
  returnReached: false,
  totalDistanceKm: 0,
};

async function withSync<T>(operation: () => Promise<T>): Promise<T> {
  const sync = useSyncStore.getState();
  sync.incrementPending();
  sync.setSyncing();
  try {
    const result = await operation();
    // Do not report a write as synced while Firestore still holds it only in
    // the device cache. This prevents data loss when the user signs out.
    await waitForPendingWrites(firestore);
    sync.decrementPending();
    sync.markSynced();
    return result;
  } catch (error) {
    sync.decrementPending();
    sync.setSyncError((error as { message?: string }).message || "Sync failed");
    throw error;
  }
}

interface VisitState {
  schedule: ScheduleClient[];
  fieldActivity: FieldActivity;
  dailyNotes: string[];
  visitNotes: VisitNote[];
  loading: boolean;
  loadData: () => Promise<void>;
  addClient: (client: ScheduleClient) => Promise<void>;
  updateClient: (id: string, client: Partial<ScheduleClient>) => Promise<void>;
  removeClient: (id: string) => Promise<void>;
  updateClientStatus: (id: string, status: VisitStatus, geo?: GeoPoint) => Promise<void>;
  startFieldActivity: (geo?: GeoPoint, clientId?: string | null) => Promise<void>;
  endFieldActivity: (geo?: GeoPoint) => Promise<void>;
  setCurrentClient: (id: string | null) => Promise<void>;
  markReturnReached: () => Promise<void>;
  addDailyNote: (note: string) => Promise<void>;
  addVisitNote: (note: VisitNote) => Promise<VisitNote>;
  updateVisitNote: (id: string, note: Partial<VisitNote>) => Promise<void>;
  resetDailyData: () => void;
}

export const useVisitStore = create<VisitState>()(
  persist(
    (set) => ({
      schedule: [],
      fieldActivity: emptyActivity,
      dailyNotes: [],
      visitNotes: [],
      loading: false,
      loadData: async () => {
        set({ loading: true });
        useSyncStore.getState().setSyncing();
        try {
          const [schedule, activity, daily, myNotes] = await Promise.all([
            fieldService.listVisits(),
            fieldService.currentActivity(),
            fieldService.listDailyNotes(),
            fieldService.listMyNotes(),
          ]);
          const notes = myNotes.map((note) => ({
            ...note,
            clientName:
              note.clientName ||
              schedule.find((visit) => visit.id === note.clientId)?.clientName ||
              "",
          }));
          set({
            schedule,
            fieldActivity: activity,
            dailyNotes: daily.map((item) => item.note),
            visitNotes: notes,
          });
          useSyncStore.getState().markSynced();
        } catch (error) {
          console.error("Unable to load visits from Firestore:", error);
          useSyncStore
            .getState()
            .setSyncError((error as { message?: string }).message || "Unable to load data");
        } finally {
          set({ loading: false });
        }
      },
      addClient: async (client) => {
        const created = await withSync(() => fieldService.createVisit(client));
        set((state) => ({ schedule: [...state.schedule, created] }));
      },
      updateClient: async (id, client) => {
        const updated = await withSync(() => fieldService.updateVisit(id, client));
        set((state) => ({
          schedule: state.schedule.map((item) => (item.id === id ? updated : item)),
        }));
      },
      removeClient: async (id) => {
        await withSync(() => fieldService.deleteVisit(id));
        set((state) => ({ schedule: state.schedule.filter((item) => item.id !== id) }));
      },
      updateClientStatus: async (id, status, geo) => {
        const existing = useVisitStore.getState().schedule.find((item) => item.id === id);
        const updated = await withSync(() => fieldService.updateVisitStatus(id, status, geo, existing));
        set((state) => ({
          schedule: state.schedule.map((item) => (item.id === id ? { ...item, ...updated } : item)),
        }));
      },
      startFieldActivity: async (geo, clientId = null) => {
        const activity = await withSync(() => fieldService.startActivityWithClient(clientId, geo));
        set({ fieldActivity: activity });
      },
      endFieldActivity: async (geo) => {
        const activity = await withSync(() => fieldService.endActivity(geo));
        set({ fieldActivity: activity });
      },
      setCurrentClient: async (id) => {
        const activity = await withSync(() => fieldService.setCurrentClient(id));
        set({ fieldActivity: activity });
      },
      markReturnReached: async () => {
        const activity = await withSync(() => fieldService.returnReached());
        set({ fieldActivity: activity });
      },
      addDailyNote: async (note) => {
        if (!note.trim()) return;
        await withSync(() => fieldService.createDailyNote(note.trim()));
        set((state) => ({ dailyNotes: [...state.dailyNotes, note.trim()] }));
      },
      addVisitNote: async (note) => {
        const created = await withSync(() => fieldService.createNote(note.clientId, note));
        const enriched = { ...created, clientName: note.clientName || created.clientName };
        set((state) => ({ visitNotes: [...state.visitNotes, enriched] }));
        return enriched;
      },
      updateVisitNote: async (id, note) => {
        await withSync(() => fieldService.updateVisitNote(id, note));
        set((state) => ({
          visitNotes: state.visitNotes.map((item) => (item.id === id ? { ...item, ...note } : item)),
        }));
      },
      resetDailyData: () =>
        set({ schedule: [], fieldActivity: emptyActivity, dailyNotes: [], visitNotes: [] }),
    }),
    { name: DEFAULT_STORE_KEYS.visits }
  )
);
