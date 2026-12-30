import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Employee } from "../types/auth.types";
import { authService } from "../services/api/authService";

interface AuthState {
  isAuthenticated: boolean;
  user: Employee | null;

  login: (user?: Employee) => void;
  loginWithApi: (email: string, password: string) => Promise<Employee>;
  loginWithOtp: (email: string, otp: string) => Promise<Employee>;
  loginWithEmailLink: () => Promise<Employee | null>;
  sendEmailLink: (email: string, name: string, role: Employee["role"]) => Promise<void>;
  requestOtp: (email: string, name?: string, role?: Employee["role"]) => Promise<void>;
  registerWithApi: (name: string, email: string, password: string, role: Employee["role"]) => Promise<Employee>;
  restoreSession: () => Promise<void>;
  setUser: (user: Employee) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,

      login: (user) =>
        set({
          isAuthenticated: true,
          user: user ?? null,
        }),

      loginWithApi: async (email, password) => {
        const result = await authService.login(email, password);
        set({ isAuthenticated: true, user: result.user });
        return result.user;
      },

      requestOtp: async (email, name, role) => { await authService.requestOtp(email, name, role); },
      loginWithOtp: async (email, otp) => { const user = await authService.verifyOtp(email, otp); set({ isAuthenticated: true, user }); return user; },
      sendEmailLink: async (email, name, role) => { await authService.sendEmailLink(email, name, role); },
      loginWithEmailLink: async () => { const user = await authService.completeEmailLink(); if (user) set({ isAuthenticated: true, user }); return user; },

      registerWithApi: async (name, email, password, role) => {
        const result = await authService.register(name, email, password, role);
        set({ isAuthenticated: false, user: null });
        return result.user;
      },

      restoreSession: async () => {
        try {
          const user = await authService.me();
          set({ isAuthenticated: true, user });
        } catch {
          set({ isAuthenticated: false, user: null });
        }
      },

      setUser: (user) =>
        set({ isAuthenticated: true, user }),

      logout: () => { void authService.logout(); set({ isAuthenticated: false, user: null }); },
    }),
    {
      name: "field-visit-auth",
    }
  )
);
