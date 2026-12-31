import { useEffect, useRef } from "react";
import { locationService, type LocationSnapshotMeta } from "../services/location/locationService";
import { useSyncStore } from "../store/syncStore";
import { haversineDistanceKm } from "../utils/timeCalculations";

const MIN_PUBLISH_INTERVAL_MS = 20_000;
const MIN_DISTANCE_KM = 0.025; // 25 meters

export function useLocationTracking(enabled: boolean, meta: LocationSnapshotMeta) {
  const watchIdRef = useRef<string | null>(null);
  const lastPublishRef = useRef<number>(0);
  const lastCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const metaRef = useRef<LocationSnapshotMeta>(meta);

  useEffect(() => {
    metaRef.current = meta;
  }, [meta]);

  useEffect(() => {
    const setGpsStatus = useSyncStore.getState().setGpsStatus;
    const markGpsUpdated = useSyncStore.getState().markGpsUpdated;

    if (!enabled) {
      if (watchIdRef.current) {
        void locationService.stopWatching(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsStatus("idle");
      return;
    }

    let cancelled = false;

    const start = async () => {
      try {
        // Publish initial fix immediately
        const initial = await locationService.saveCurrentPosition(metaRef.current, true);
        if (cancelled) return;
        lastPublishRef.current = Date.now();
        lastCoordsRef.current = { lat: initial.latitude, lng: initial.longitude };
        markGpsUpdated();

        const watchId = await locationService.watch(
          (coords) => {
            if (cancelled) return;
            const now = Date.now();
            const movedKm = lastCoordsRef.current
              ? haversineDistanceKm(
                  lastCoordsRef.current.lat,
                  lastCoordsRef.current.lng,
                  coords.latitude,
                  coords.longitude
                )
              : Infinity;

            if (now - lastPublishRef.current < MIN_PUBLISH_INTERVAL_MS && movedKm < MIN_DISTANCE_KM) {
              return;
            }
            lastPublishRef.current = now;
            lastCoordsRef.current = { lat: coords.latitude, lng: coords.longitude };
            void locationService
              .publishCoordinates(coords, metaRef.current, movedKm >= MIN_DISTANCE_KM)
              .then(() => markGpsUpdated())
              .catch(() => {
                // Keep UI responsive; next tick will retry
              });
          },
          (error) => {
            if (cancelled) return;
            const msg = (error as { message?: string }).message || "GPS unavailable";
            const denied = /denied|permission/i.test(msg);
            setGpsStatus(denied ? "denied" : "error", msg);
          }
        );

        if (cancelled) {
          void locationService.stopWatching(watchId);
        } else {
          watchIdRef.current = watchId;
        }
      } catch (error) {
        if (cancelled) return;
        const msg = (error as { message?: string }).message || "Unable to access GPS";
        const denied = /denied|permission/i.test(msg);
        setGpsStatus(denied ? "denied" : "error", msg);
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (watchIdRef.current) {
        void locationService.stopWatching(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [enabled]);
}
