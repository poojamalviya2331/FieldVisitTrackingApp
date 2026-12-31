import { create } from "zustand";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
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
  subscribe: (uid: string) => Unsubscribe;
  markAsRead: (id: string) => Promise<void>;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  unreadCount: 0,

  subscribe: (uid: string) => {
    const q = query(
      collection(firestore, "notifications"),
      where("recipientId", "==", uid),
      orderBy("createdAt", "desc"),
      limit(25)
    );
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppNotification));
        set({
          items,
          unreadCount: items.filter((item) => !item.read).length,
        });
      },
      () => {
        // Ignore index/permission startup noise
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

  clear: () => set({ items: [], unreadCount: 0 }),
}));
