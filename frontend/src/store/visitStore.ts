import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ScheduleClient, FieldActivity, VisitNote, VisitStatus } from "../types/visit.types";
import { fieldService } from "../services/api/fieldService";

const emptyActivity: FieldActivity = { isActive: false, startTime: null, endTime: null, currentClientId: null, returnReached: false };

interface VisitState {
  schedule: ScheduleClient[]; fieldActivity: FieldActivity; dailyNotes: string[]; visitNotes: VisitNote[]; loading: boolean;
  loadData: () => Promise<void>; addClient: (client: ScheduleClient) => Promise<void>; updateClient: (id: string, client: Partial<ScheduleClient>) => Promise<void>; removeClient: (id: string) => Promise<void>; updateClientStatus: (id: string, status: VisitStatus) => Promise<void>;
  startFieldActivity: () => Promise<void>; endFieldActivity: () => Promise<void>; setCurrentClient: (id: string | null) => Promise<void>; markReturnReached: () => Promise<void>; addDailyNote: (note: string) => Promise<void>; addVisitNote: (note: VisitNote) => Promise<void>; updateVisitNote: (id: string, note: Partial<VisitNote>) => Promise<void>; resetDailyData: () => void;
}

export const useVisitStore = create<VisitState>()(persist((set) => ({
  schedule: [], fieldActivity: emptyActivity, dailyNotes: [], visitNotes: [], loading: false,
  loadData: async () => {
    set({ loading: true });
    try {
      const [schedule, activity, daily] = await Promise.all([fieldService.listVisits(), fieldService.currentActivity(), fieldService.listDailyNotes()]);
      const notes = (await Promise.all(schedule.map((visit) => fieldService.listNotes(visit.id)))).flat().map((note) => ({ ...note, clientName: schedule.find((visit) => visit.id === note.clientId)?.clientName || "" }));
      set({ schedule, fieldActivity: activity, dailyNotes: daily.map((item) => item.note), visitNotes: notes });
    } catch (error) { console.error("Unable to load visits from Firestore:", error); } finally { set({ loading: false }); }
  },
  addClient: async (client) => { const created = await fieldService.createVisit(client); set((state) => ({ schedule: [...state.schedule, created] })); },
  updateClient: async (id, client) => { const updated = await fieldService.updateVisit(id, client); set((state) => ({ schedule: state.schedule.map((item) => item.id === id ? updated : item) })); },
  removeClient: async (id) => { await fieldService.deleteVisit(id); set((state) => ({ schedule: state.schedule.filter((item) => item.id !== id) })); },
  updateClientStatus: async (id, status) => { const current = useVisitStore.getState().schedule.find((item) => item.id === id); const updated = await fieldService.updateVisit(id, { ...current, status }); set((state) => ({ schedule: state.schedule.map((item) => item.id === id ? updated : item) })); },
  startFieldActivity: async () => { set({ fieldActivity: await fieldService.startActivity() }); },
  endFieldActivity: async () => { set({ fieldActivity: await fieldService.endActivity() }); },
  setCurrentClient: async (id) => { set({ fieldActivity: await fieldService.setCurrentClient(id) }); },
  markReturnReached: async () => { set({ fieldActivity: await fieldService.returnReached() }); },
  addDailyNote: async (note) => { if (!note.trim()) return; await fieldService.createDailyNote(note.trim()); set((state) => ({ dailyNotes: [...state.dailyNotes, note.trim()] })); },
  addVisitNote: async (note) => { const created = await fieldService.createNote(note.clientId, note); set((state) => ({ visitNotes: [...state.visitNotes, { ...created, clientName: note.clientName }] })); },
  updateVisitNote: async (id, note) => { set((state) => ({ visitNotes: state.visitNotes.map((item) => item.id === id ? { ...item, ...note } : item) })); },
  resetDailyData: () => set({ schedule: [], fieldActivity: emptyActivity, dailyNotes: [], visitNotes: [] }),
}), { name: "field-visit-data-v3" }));
