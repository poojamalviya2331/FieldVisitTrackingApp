import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ScheduleClient, FieldActivity, VisitNote, VisitStatus } from "../types/visit.types";
import { fieldService } from "../services/api/fieldService";
import { DEFAULT_STORE_KEYS } from "../constants/app";

const emptyActivity: FieldActivity = {
  isActive: false,
  startTime: null,
  endTime: null,
  currentClientId: null,
  returnReached: false,
};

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
  updateClientStatus: (id: string, status: VisitStatus) => Promise<void>;
  startFieldActivity: () => Promise<void>;
  endFieldActivity: () => Promise<void>;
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
        } catch (error) {
          console.error("Unable to load visits from Firestore:", error);
        } finally {
          set({ loading: false });
        }
      },
      addClient: async (client) => {
        const created = await fieldService.createVisit(client);
        set((state) => ({ schedule: [...state.schedule, created] }));
      },
      updateClient: async (id, client) => {
        const updated = await fieldService.updateVisit(id, client);
        set((state) => ({
          schedule: state.schedule.map((item) => (item.id === id ? updated : item)),
        }));
      },
      removeClient: async (id) => {
        await fieldService.deleteVisit(id);
        set((state) => ({ schedule: state.schedule.filter((item) => item.id !== id) }));
      },
      updateClientStatus: async (id, status) => {
        const updated = await fieldService.updateVisit(id, { status });
        set((state) => ({
          schedule: state.schedule.map((item) => (item.id === id ? updated : item)),
        }));
      },
      startFieldActivity: async () => {
        set({ fieldActivity: await fieldService.startActivity() });
      },
      endFieldActivity: async () => {
        set({ fieldActivity: await fieldService.endActivity() });
      },
      setCurrentClient: async (id) => {
        set({ fieldActivity: await fieldService.setCurrentClient(id) });
      },
      markReturnReached: async () => {
        set({ fieldActivity: await fieldService.returnReached() });
      },
      addDailyNote: async (note) => {
        if (!note.trim()) return;
        await fieldService.createDailyNote(note.trim());
        set((state) => ({ dailyNotes: [...state.dailyNotes, note.trim()] }));
      },
      addVisitNote: async (note) => {
        const created = await fieldService.createNote(note.clientId, note);
        const enriched = { ...created, clientName: note.clientName || created.clientName };
        set((state) => ({ visitNotes: [...state.visitNotes, enriched] }));
        return enriched;
      },
      updateVisitNote: async (id, note) => {
        await fieldService.updateVisitNote(id, note);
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
