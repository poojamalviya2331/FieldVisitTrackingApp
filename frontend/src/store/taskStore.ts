import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { EmployeeTask } from "../types/task.types";

interface TaskState {
  tasks: EmployeeTask[];
  addTask: (task: EmployeeTask) => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (task) => set((state) => ({ tasks: [task, ...state.tasks] })),
    }),
    { name: "field-visit-tasks" }
  )
);
