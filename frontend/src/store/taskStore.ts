import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { EmployeeTask } from "../types/task.types";
import { fieldService } from "../services/api/fieldService";

interface TaskState { tasks: EmployeeTask[]; loadTasks: () => Promise<void>; addTask: (task: EmployeeTask) => Promise<void>; }

export const useTaskStore = create<TaskState>()(persist((set) => ({
  tasks: [],
  loadTasks: async () => { set({ tasks: await fieldService.listTasks() }); },
  addTask: async (task) => { const created = await fieldService.createTask(task); set((state) => ({ tasks: [created, ...state.tasks] })); },
}), { name: "field-visit-tasks-v3" }));
