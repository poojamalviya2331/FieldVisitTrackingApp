import { Capacitor } from "@capacitor/core";
import { deleteField, doc, setDoc } from "firebase/firestore";
import { getToken, onMessage, type Unsubscribe } from "firebase/messaging";
import { firebaseAuth, firestore, getFirebaseMessaging } from "../firebase";
import { FIREBASE_VAPID_KEY } from "../../config/env";

const DEVICE_ID_KEY = "fieldflow-device-id";

function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = `web-${crypto.randomUUID()}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return "web-default";
  }
}

export const notificationService = {
  async registerWebPushToken(): Promise<string | null> {
    if (Capacitor.isNativePlatform()) return null;
    if (typeof Notification === "undefined" || !FIREBASE_VAPID_KEY) return null;

    const user = firebaseAuth.currentUser;
    if (!user) return null;

    const permission =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
    if (permission !== "granted") return null;

    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;

    let registration: ServiceWorkerRegistration | undefined;
    if ("serviceWorker" in navigator) {
      registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    }

    const token = await getToken(messaging, {
      vapidKey: FIREBASE_VAPID_KEY,
      ...(registration ? { serviceWorkerRegistration: registration } : {}),
    });

    if (token) {
      const deviceId = getDeviceId();
      await setDoc(
        doc(firestore, "users", user.uid),
        {
          fcmTokens: {
            [deviceId]: {
              token,
              platform: "web",
              updatedAt: new Date().toISOString(),
            },
          },
        },
        { merge: true }
      );
    }
    return token || null;
  },

  async unregisterCurrentDeviceToken(): Promise<void> {
    const user = firebaseAuth.currentUser;
    if (!user) return;
    const deviceId = getDeviceId();
    try {
      await setDoc(
        doc(firestore, "users", user.uid),
        { fcmTokens: { [deviceId]: deleteField() } },
        { merge: true }
      );
    } catch {
      // Non-fatal on logout
    }
  },

  async subscribeForegroundMessages(
    onPayload: (payload: { title: string; body: string; route?: string }) => void
  ): Promise<Unsubscribe> {
    if (Capacitor.isNativePlatform()) return () => {};
    const messaging = await getFirebaseMessaging();
    if (!messaging) return () => {};
    return onMessage(messaging, (payload) => {
      onPayload({
        title: payload.notification?.title || "FieldFlow",
        body: payload.notification?.body || "",
        route: payload.data?.route,
      });
    });
  },
};
