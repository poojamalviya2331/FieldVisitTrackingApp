import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Employee } from "../types/auth.types";
import { authService } from "../services/api/authService";
import { notificationService } from "../services/notifications/notificationService";
import { DEFAULT_STORE_KEYS } from "../constants/app";
import { firestore } from "../services/firebase";
import { waitForPendingWrites } from "firebase/firestore";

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
          set({ isAuthenticated: false, user: null });
        }
      },

      setUser: (user) => set({ isAuthenticated: true, user }),

      clearSessionLocal: () => {
        // Keep the local Firestore-backed cache. It is a fallback while the
        // same account signs in again; logout never deletes server data.
        set({ isAuthenticated: false, user: null });
      },

      logout: async () => {
        try {
          // Finish queued Firestore writes before clearing local user state.
          await Promise.race([
            waitForPendingWrites(firestore),
            new Promise((_, reject) =>
              window.setTimeout(
                () => reject(new Error("Please connect to the internet before signing out.")),
                10000
              )
            ),
          ]);
        } catch (error) {
          throw new Error(
            (error as { message?: string }).message || "Unable to finish data sync.",
            { cause: error }
          );
        }
        try {
          await notificationService.unregisterCurrentDeviceToken();
          await authService.logout();
        } finally {
          // Do not clear visits/tasks here. They are persisted locally and in
          // Firestore; clearing them made data appear deleted after re-login.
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
