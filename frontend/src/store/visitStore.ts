import { create } from "zustand";
import { persist } from "zustand/middleware";

import type {
  ScheduleClient,
  FieldActivity,
} from "../types/visit.types";

interface VisitState {
  schedule: ScheduleClient[];
  fieldActivity: FieldActivity;

  addClient: (client: ScheduleClient) => void;
  removeClient: (id: string) => void;
  updateClientStatus: (
    id: string,
    status: ScheduleClient["status"]
  ) => void;

  startFieldActivity: () => void;
  endFieldActivity: () => void;
  setCurrentClient: (id: string | null) => void;
  resetDailyData: () => void;
}

const initialActivity: FieldActivity = {
  isActive: false,
  startTime: null,
  endTime: null,
  currentClientId: null,
};

export const useVisitStore = create<VisitState>()(
  persist(
    (set) => ({
      schedule: [],
      fieldActivity: initialActivity,

      addClient: (client) =>
        set((state) => ({
          schedule: [...state.schedule, client],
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
          },
        }),

      endFieldActivity: () =>
        set((state) => ({
          fieldActivity: {
            ...state.fieldActivity,
            isActive: false,
            endTime: new Date().toISOString(),
            currentClientId: null,
          },
        })),

      setCurrentClient: (id) =>
        set((state) => ({
          fieldActivity: {
            ...state.fieldActivity,
            currentClientId: id,
          },
        })),

      resetDailyData: () =>
        set({
          schedule: [],
          fieldActivity: initialActivity,
        }),
    }),
    {
      name: "field-visit-data",
    }
  )
);