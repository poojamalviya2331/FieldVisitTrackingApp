import { useEffect, useRef } from "react";
import { locationService, type Coordinates, type LocationSnapshotMeta } from "../services/location/locationService";
import { useSyncStore } from "../store/syncStore";
import { haversineDistanceKm } from "../utils/timeCalculations";

const MIN_PUBLISH_INTERVAL_MS = 20_000;
const MIN_DISTANCE_KM = 0.025; // 25 meters

export function useLocationTracking(enabled: boolean, meta: LocationSnapshotMeta) {
  const watchIdRef = useRef<string | null>(null);
  const lastPublishRef = useRef<number>(0);
  const lastCoordsRef = useRef<Coordinates | null>(null);
  const metaRef = useRef<LocationSnapshotMeta>(meta);

  useEffect(() => {
    const prev = metaRef.current;
    metaRef.current = meta;
    // Immediately push updated visit status/client to live location doc when we already have a fix.
    if (
      enabled &&
      lastCoordsRef.current &&
      (prev.status !== meta.status || prev.currentVisitId !== meta.currentVisitId)
    ) {
      void locationService
        .publishCoordinates(lastCoordsRef.current, meta, false)
        .then(() => useSyncStore.getState().markGpsUpdated())
        .catch((error) => {
          const message = (error as { message?: string }).message || "Unable to publish GPS location";
          useSyncStore.getState().setGpsStatus("error", message);
        });
    }
  }, [enabled, meta]);

  useEffect(() => {
    const setGpsStatus = useSyncStore.getState().setGpsStatus;
    const markGpsUpdated = useSyncStore.getState().markGpsUpdated;

    if (!enabled) {
      if (watchIdRef.current) {
        void locationService.stopWatching(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (lastCoordsRef.current) {
        const coords = lastCoordsRef.current;
        lastCoordsRef.current = null;
        void locationService
          .publishCoordinates(coords, { ...metaRef.current, status: "ended", currentVisitId: null }, false)
          .catch(() => {});
      }
      setGpsStatus("idle");
      return;
    }

    let cancelled = false;

    const start = async () => {
      try {
        const initial = await locationService.saveCurrentPosition(metaRef.current, true);
        if (cancelled) return;
        lastPublishRef.current = Date.now();
        lastCoordsRef.current = initial;
        markGpsUpdated();
      } catch (error) {
        if (cancelled) return;
        const msg = (error as { message?: string }).message || "Unable to access GPS";
        const denied = /denied|permission/i.test(msg);
        setGpsStatus(denied ? "denied" : "error", msg);
        if (denied) return;
      }

      try {
        const watchId = await locationService.watch(
          (coords) => {
            if (cancelled) return;
            const now = Date.now();
            const movedKm = lastCoordsRef.current
              ? haversineDistanceKm(
                  lastCoordsRef.current.latitude,
                  lastCoordsRef.current.longitude,
                  coords.latitude,
                  coords.longitude
                )
              : Infinity;

            if (now - lastPublishRef.current < MIN_PUBLISH_INTERVAL_MS && movedKm < MIN_DISTANCE_KM) {
              return;
            }
            lastPublishRef.current = now;
            lastCoordsRef.current = coords;
            void locationService
              .publishCoordinates(coords, metaRef.current, movedKm >= MIN_DISTANCE_KM)
              .then(() => markGpsUpdated())
              .catch((error) => {
                const message = (error as { message?: string }).message || "Unable to publish GPS location";
                setGpsStatus("error", message);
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
        const msg = (error as { message?: string }).message || "Unable to start GPS watch";
        setGpsStatus(/denied|permission/i.test(msg) ? "denied" : "error", msg);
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
