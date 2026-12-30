import { doc, setDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import { Geolocation } from "@capacitor/geolocation";

export type Coordinates = { latitude: number; longitude: number; accuracy?: number };

export const locationService = {
  getCurrentPosition: async (): Promise<Coordinates> => { const permission = await Geolocation.requestPermissions(); if (permission.location === "denied") throw new Error("Location permission was denied"); const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 }); return { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }; },
  saveCurrentPosition: async () => {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error("Authentication required");
    const coordinates = await locationService.getCurrentPosition();
    await setDoc(doc(firestore, "locations", user.uid), { ...coordinates, employeeId: user.uid, updatedAt: new Date().toISOString() });
    return coordinates;
  },
  watch: (onUpdate: (coordinates: Coordinates) => void) => Geolocation.watchPosition({ enableHighAccuracy: true, maximumAge: 10000 }, (position, error) => { if (!error && position) onUpdate({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }); }),
  stopWatching: async (watchId?: string) => { if (watchId) await Geolocation.clearWatch({ id: watchId }); },
};
