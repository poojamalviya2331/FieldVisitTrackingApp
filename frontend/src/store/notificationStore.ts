import { create } from "zustand";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { firestore } from "../services/firebase";

export interface AppNotification {
  id: string;
  recipientId: string;
  type: string;
  title: string;
  body: string;
  data?: { route?: string; entityId?: string };
  read: boolean;
  createdAt?: { seconds?: number; toDate?: () => Date } | string;
}

interface NotificationState {
  items: AppNotification[];
  unreadCount: number;
  hasError: boolean;
  subscribe: (uid: string) => Unsubscribe;
  markAsRead: (id: string) => Promise<void>;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  unreadCount: 0,
  hasError: false,

  subscribe: (uid: string) => {
    const q = query(
      collection(firestore, "notifications"),
      where("recipientId", "==", uid),
      limit(50)
    );
    return onSnapshot(
      q,
      (snap) => {
        const toMs = (val: AppNotification["createdAt"]) => {
          if (!val) return 0;
          if (typeof val === "string") return new Date(val).getTime() || 0;
          if (typeof val.toDate === "function") return val.toDate().getTime();
          if (typeof val.seconds === "number") return val.seconds * 1000;
          return 0;
        };
        const items = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as AppNotification))
          .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt))
          .slice(0, 25);
        set({
          items,
          unreadCount: items.filter((item) => !item.read).length,
          hasError: false,
        });
      },
      () => {
        set({ hasError: true });
      }
    );
  },

  markAsRead: async (id: string) => {
    set((state) => {
      const next = state.items.map((item) => (item.id === id ? { ...item, read: true } : item));
      return { items: next, unreadCount: next.filter((item) => !item.read).length };
    });
    try {
      await updateDoc(doc(firestore, "notifications", id), { read: true });
    } catch {
      // Non-fatal
    }
  },

  clear: () => set({ items: [], unreadCount: 0, hasError: false }),
}));
