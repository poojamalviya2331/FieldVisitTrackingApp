import { create } from "zustand";
import { persist } from "zustand/middleware";

import type {
  ScheduleClient,
  FieldActivity,
  VisitNote,
} from "../types/visit.types";

interface VisitState {
  schedule: ScheduleClient[];
  fieldActivity: FieldActivity;
  dailyNotes: string[];
  visitNotes: VisitNote[];

  addClient: (client: ScheduleClient) => void;
  updateClient: (id: string, client: Partial<ScheduleClient>) => void;
  removeClient: (id: string) => void;
  updateClientStatus: (
    id: string,
    status: ScheduleClient["status"]
  ) => void;

  startFieldActivity: () => void;
  endFieldActivity: () => void;
  setCurrentClient: (id: string | null) => void;
  markReturnReached: () => void;
  addDailyNote: (note: string) => void;
  addVisitNote: (note: VisitNote) => void;
  updateVisitNote: (id: string, note: Partial<VisitNote>) => void;
  resetDailyData: () => void;
}

const initialActivity: FieldActivity = {
  isActive: false,
  startTime: null,
  endTime: null,
  currentClientId: null,
  returnReached: false,
};

const sampleSchedule: ScheduleClient[] = [
  { id: "VIS-001", clientName: "Aarav Enterprises", address: "14, Industrial Estate, Indore", visitDate: "2026-12-26", plannedTime: "09:00", purpose: "Product follow-up", status: "scheduled" },
  { id: "VIS-002", clientName: "Kavya Retail Store", address: "MG Road, Vijay Nagar", visitDate: "2026-12-26", plannedTime: "11:30", purpose: "Order discussion", status: "scheduled" },
  { id: "VIS-003", clientName: "Sharma Distributors", address: "Scheme No. 54, Indore", visitDate: "2026-12-26", plannedTime: "14:00", purpose: "New account visit", status: "scheduled" },
  { id: "VIS-004", clientName: "Narmada Traders", address: "Rau Main Road, Indore", visitDate: "2026-12-26", plannedTime: "16:30", purpose: "Payment collection", status: "scheduled" },
  { id: "VIS-005", clientName: "Crescent Wholesale", address: "Bhawarkua, Indore", visitDate: "2026-12-26", plannedTime: "18:00", purpose: "Relationship meeting", status: "scheduled" },
];

export const useVisitStore = create<VisitState>()(
  persist(
    (set) => ({
      schedule: sampleSchedule,
      fieldActivity: initialActivity,
      dailyNotes: [],
      visitNotes: [],

      addClient: (client) =>
        set((state) => ({
          schedule: [...state.schedule, client],
        })),

      updateClient: (id, client) =>
        set((state) => ({
          schedule: state.schedule.map((item) => item.id === id ? { ...item, ...client } : item),
        })),

      removeClient: (id) =>
        set((state) => ({
          schedule: state.schedule.filter(
            (client) => client.id !== id
          ),
        })),

      updateClientStatus: (id, status) =>
        set((state) => ({
          schedule: state.schedule.map((client) =>
            client.id === id
              ? { ...client, status }
              : client
          ),
        })),

      startFieldActivity: () =>
        set({
          fieldActivity: {
            isActive: true,
            startTime: new Date().toISOString(),
            endTime: null,
            currentClientId: null,
            returnReached: false,
          },
        }),

      endFieldActivity: () =>
        set((state) => ({
          fieldActivity: {
            ...state.fieldActivity,
            isActive: false,
            endTime: new Date().toISOString(),
            currentClientId: null,
            returnReached: false,
          },
        })),

      setCurrentClient: (id) =>
        set((state) => ({
          fieldActivity: {
            ...state.fieldActivity,
            currentClientId: id,
          },
        })),

      markReturnReached: () =>
        set((state) => ({
          fieldActivity: { ...state.fieldActivity, returnReached: true },
        })),

      addDailyNote: (note) =>
        set((state) => ({ dailyNotes: note.trim() ? [...state.dailyNotes, note.trim()] : state.dailyNotes })),

      addVisitNote: (note) =>
        set((state) => ({ visitNotes: [...state.visitNotes, note] })),

      updateVisitNote: (id, note) =>
        set((state) => ({ visitNotes: state.visitNotes.map((item) => item.id === id ? { ...item, ...note } : item) })),

      resetDailyData: () =>
        set({
          schedule: [],
          fieldActivity: initialActivity,
          dailyNotes: [],
          visitNotes: [],
        }),
    }),
    {
      name: "field-visit-data",
    }
  )
);
