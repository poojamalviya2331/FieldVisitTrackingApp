import { Capacitor } from "@capacitor/core";
import { addDoc, collection, doc, setDoc } from "firebase/firestore";
import { Geolocation } from "@capacitor/geolocation";
import { firebaseAuth, firestore } from "../firebase";
import { getTodayKey } from "../../utils/dateUtils";

export type Coordinates = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number | null;
  speed?: number | null;
};

export interface LocationSnapshotMeta {
  employeeName?: string;
  managerId?: string | null;
  status?: "idle" | "traveling" | "reached" | "meeting" | "ended";
  currentVisitId?: string | null;
}

export const locationService = {
  getCurrentPosition: async (): Promise<Coordinates> => {
    if (Capacitor.isNativePlatform()) {
      let permission = await Geolocation.checkPermissions();
      if (permission.location !== "granted") {
        permission = await Geolocation.requestPermissions();
      }
      if (permission.location !== "granted") {
        throw new Error("Location permission was denied. Enable GPS to track field visits.");
      }
    }

    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
      });
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
      };
    } catch (error) {
      const msg = (error as { message?: string }).message || "";
      if (/denied/i.test(msg)) throw error;
      // Fallback for desktop browsers / indoor environments where high-accuracy GPS times out
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 60000,
      });
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
      };
    }
  },

  publishCoordinates: async (
    coordinates: Coordinates,
    meta: LocationSnapshotMeta = {},
    recordBreadcrumb = false
  ): Promise<void> => {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error("Authentication required");
    const nowIso = new Date().toISOString();
    await setDoc(
      doc(firestore, "locations", user.uid),
      {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        ...(typeof coordinates.accuracy === "number" ? { accuracy: coordinates.accuracy } : {}),
        ...(typeof coordinates.heading === "number" ? { heading: coordinates.heading } : {}),
        ...(typeof coordinates.speed === "number" ? { speed: coordinates.speed } : {}),
        employeeId: user.uid,
        employeeName: meta.employeeName || user.displayName || user.email?.split("@")[0] || "Employee",
        managerId: meta.managerId ?? null,
        status: meta.status || "idle",
        currentVisitId: meta.currentVisitId ?? null,
        updatedAt: nowIso,
      },
      { merge: true }
    );

    if (recordBreadcrumb) {
      await addDoc(collection(firestore, "locations", user.uid, "history"), {
        date: getTodayKey(),
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        ...(typeof coordinates.accuracy === "number" ? { accuracy: coordinates.accuracy } : {}),
        recordedAt: nowIso,
      });
    }
  },

  saveCurrentPosition: async (meta: LocationSnapshotMeta = {}, recordBreadcrumb = false) => {
    const coordinates = await locationService.getCurrentPosition();
    await locationService.publishCoordinates(coordinates, meta, recordBreadcrumb);
    return coordinates;
  },

  watch: (onUpdate: (coordinates: Coordinates) => void, onError?: (err: unknown) => void) =>
    Geolocation.watchPosition(
      {
        enableHighAccuracy: Capacitor.isNativePlatform(),
        maximumAge: 15000,
        timeout: 20000,
      },
      (position, error) => {
        if (error) {
          onError?.(error);
          return;
        }
        if (position) {
          onUpdate({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
          });
        }
      }
    ),

  stopWatching: async (watchId?: string | null) => {
    if (watchId) {
      await Geolocation.clearWatch({ id: watchId });
    }
  },
};
