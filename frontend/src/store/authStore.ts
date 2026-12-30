import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Employee } from "../types/auth.types";

interface AuthState {
  isAuthenticated: boolean;
  user: Employee | null;

  login: (user?: Employee) => void;
  setUser: (user: Employee) => void;
  logout: () => void;
}

const demoEmployee: Employee = {
  id: "EMP001",
  name: "Pooja Malviya",
  email: "employee@fieldvisit.com",
  role: "employee",
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,

      login: (user) =>
        set({
          isAuthenticated: true,
          user: user ?? demoEmployee,
        }),

      setUser: (user) =>
        set({ isAuthenticated: true, user }),

      logout: () =>
        set({
          isAuthenticated: false,
          user: null,
        }),
    }),
    {
      name: "field-visit-auth",
    }
  )
);
