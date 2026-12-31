import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { EmployeeTask, TaskStatus } from "../types/task.types";
import { fieldService } from "../services/api/fieldService";
import { DEFAULT_STORE_KEYS } from "../constants/app";

interface TaskState {
  tasks: EmployeeTask[];
  loadTasks: () => Promise<void>;
  addTask: (task: EmployeeTask) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus, completionNote?: string) => Promise<void>;
  clearTasks: () => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [],
      loadTasks: async () => {
        set({ tasks: await fieldService.listTasks() });
      },
      addTask: async (task) => {
        const created = await fieldService.createTask(task);
        set((state) => ({ tasks: [created, ...state.tasks] }));
      },
      updateTaskStatus: async (id, status, completionNote) => {
        await fieldService.updateTaskStatus(id, status, completionNote);
        const nowIso = new Date().toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  status,
                  updatedAt: nowIso,
                  completedAt: status === "completed" ? nowIso : null,
                  ...(typeof completionNote === "string" ? { completionNote } : {}),
                }
              : task
          ),
        }));
      },
      clearTasks: () => set({ tasks: [] }),
    }),
    { name: DEFAULT_STORE_KEYS.tasks }
  )
);
