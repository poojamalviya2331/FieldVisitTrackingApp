import { create } from "zustand";
import type { EmployeeTask } from "../types/task.types";
import { fieldService } from "../services/api/fieldService";

interface TaskState { tasks: EmployeeTask[]; loadTasks: () => Promise<void>; addTask: (task: EmployeeTask) => Promise<void>; }

export const useTaskStore = create<TaskState>((set) => ({
  tasks: [],
  loadTasks: async () => set({ tasks: await fieldService.listTasks() }),
  addTask: async (task) => { const created = await fieldService.createTask(task); set((state) => ({ tasks: [created, ...state.tasks] })); },
}));
