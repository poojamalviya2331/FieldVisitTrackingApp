import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Employee } from "../types/auth.types";
import { authService } from "../services/api/authService";
import { useVisitStore } from "./visitStore";
import { useTaskStore } from "./taskStore";
import { useNotificationStore } from "./notificationStore";
import { notificationService } from "../services/notifications/notificationService";
import { DEFAULT_STORE_KEYS } from "../constants/app";

interface AuthState {
  isAuthenticated: boolean;
  user: Employee | null;
  authReady: boolean;

  setAuthReady: (ready: boolean) => void;
  login: (user?: Employee) => void;
  loginWithGoogle: () => Promise<Employee | null>;
  completeGoogleRedirect: () => Promise<Employee | null>;
  loginWithApi: (email: string, password: string) => Promise<Employee>;
  loginWithOtp: (email: string, otp: string) => Promise<Employee>;
  loginWithEmailLink: () => Promise<Employee | null>;
  sendEmailLink: (email: string, name: string) => Promise<void>;
  requestOtp: (email: string, name?: string) => Promise<void>;
  registerWithApi: (name: string, email: string, password: string) => Promise<Employee>;
  restoreSession: () => Promise<void>;
  setUser: (user: Employee) => void;
  clearSessionLocal: () => void;
  logout: () => Promise<void>;
}

const clearUserCaches = () => {
  useVisitStore.getState().resetDailyData();
  useTaskStore.getState().clearTasks();
  useNotificationStore.getState().clear();
  try {
    localStorage.removeItem(DEFAULT_STORE_KEYS.visits);
    localStorage.removeItem(DEFAULT_STORE_KEYS.tasks);
  } catch {
    // ignore storage errors
  }
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      authReady: false,

      setAuthReady: (ready) => set({ authReady: ready }),

      login: (user) =>
        set({
          isAuthenticated: true,
          user: user ?? null,
        }),

      loginWithGoogle: async () => {
        const user = await authService.signInWithGoogle();
        if (user) {
          set({ isAuthenticated: true, user });
        }
        return user;
      },

      completeGoogleRedirect: async () => {
        const user = await authService.completeGoogleRedirect();
        if (user) {
          set({ isAuthenticated: true, user });
        }
        return user;
      },

      loginWithApi: async (email, password) => {
        const result = await authService.login(email, password);
        set({ isAuthenticated: true, user: result.user });
        return result.user;
      },

      requestOtp: async (email, name) => {
        await authService.requestOtp(email, name);
      },

      loginWithOtp: async (email, otp) => {
        const user = await authService.verifyOtp(email, otp);
        set({ isAuthenticated: true, user });
        return user;
      },

      sendEmailLink: async (email, name) => {
        await authService.sendEmailLink(email, name);
      },

      loginWithEmailLink: async () => {
        const user = await authService.completeEmailLink();
        if (user) set({ isAuthenticated: true, user });
        return user;
      },

      registerWithApi: async (name, email, password) => {
        const result = await authService.register(name, email, password);
        set({ isAuthenticated: false, user: null });
        return result.user;
      },

      restoreSession: async () => {
        try {
          const user = await authService.me();
          set({ isAuthenticated: true, user });
        } catch {
          clearUserCaches();
          set({ isAuthenticated: false, user: null });
        }
      },

      setUser: (user) => set({ isAuthenticated: true, user }),

      clearSessionLocal: () => {
        clearUserCaches();
        set({ isAuthenticated: false, user: null });
      },

      logout: async () => {
        try {
          await notificationService.unregisterCurrentDeviceToken();
          await authService.logout();
        } finally {
          clearUserCaches();
          set({ isAuthenticated: false, user: null });
        }
      },
    }),
    {
      name: DEFAULT_STORE_KEYS.auth,
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
      }),
    }
  )
);
