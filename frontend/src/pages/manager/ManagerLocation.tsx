import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Clock3, LocateFixed, MapPin, Navigation, RefreshCw } from "lucide-react";
import { PageHeader } from "../../components/ui";
import { managerService, type LiveLocationRecord } from "../../services/api/managerService";
import { getInitials, getTodayKey } from "../../utils/dateUtils";
import type { ScheduleClient } from "../../types/visit.types";

const AVATAR_COLORS = ["#f1bd90", "#a9d5cb", "#d6c2ef", "#d5dfb0", "#b8d7f0"];

function formatAge(iso?: string): string {
  if (!iso) return "No update";
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 30) return "Just now";
  if (diffSec < 60) return `${diffSec} sec ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr} hr ago`;
}

const ManagerLocation = () => {
  const routeLocation = useLocation();
  const initialEmployeeId = (routeLocation.state as { employeeId?: string } | null)?.employeeId || "";
  const [locations, setLocations] = useState<LiveLocationRecord[]>([]);
  const [visits, setVisits] = useState<ScheduleClient[]>([]);
  const [trail, setTrail] = useState<Array<{ latitude: number; longitude: number; recordedAt: string }>>([]);
  const [selectedId, setSelectedId] = useState<string>(initialEmployeeId);
  const [refreshing, setRefreshing] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const trailLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const unsubLocations = managerService.subscribeLocations(
      (records) => {
        setLocations(records);
        setSelectedId((prev) => (prev && records.some((r) => r.id === prev) ? prev : records[0]?.id || ""));
      },
      (error) => console.error("Location stream error:", error)
    );
    const unsubVisits = managerService.subscribeTeamVisits(
      (allVisits) => setVisits(allVisits),
      () => {}
    );
    return () => {
      unsubLocations();
      unsubVisits();
    };
  }, []);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [22.7196, 75.8577], // Default center (Indore) until markers load
      zoom: 12,
      zoomControl: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    trailLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      trailLayerRef.current = null;
    };
  }, []);

  const fitAllMarkers = () => {
    const map = mapInstanceRef.current;
    if (!map || locations.length === 0) return;
    const bounds = L.latLngBounds(locations.map((loc) => [loc.latitude, loc.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
  };

  // Sync markers whenever locations or selection changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    locations.forEach((loc, index) => {
      const color = AVATAR_COLORS[index % AVATAR_COLORS.length];
      const isSelected = loc.id === selectedId;
      const initials = getInitials(loc.employeeName, "FE");

      const icon = L.divIcon({
        className: "",
        html: `<div style="width:${isSelected ? 40 : 34}px;height:${isSelected ? 40 : 34}px;border-radius:50%;background:${color};border:3px solid ${isSelected ? "#122a2b" : "#ffffff"};display:grid;place-items:center;font-weight:800;font-size:11px;color:#172d2b;box-shadow:0 4px 12px rgba(18,42,43,.28);">${initials}</div>`,
        iconSize: [isSelected ? 40 : 34, isSelected ? 40 : 34],
        iconAnchor: [isSelected ? 20 : 17, isSelected ? 20 : 17],
      });

      const marker = L.marker([loc.latitude, loc.longitude], { icon });
      marker.bindTooltip(`${loc.employeeName} (${loc.status || "idle"})`);
      marker.on("click", () => setSelectedId(loc.id));
      marker.addTo(layer);
    });

    if (locations.length > 0 && !selectedId) {
      const bounds = L.latLngBounds(locations.map((l) => [l.latitude, l.longitude] as [number, number]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
    }
  }, [locations, selectedId]);

  const selected = useMemo(
    () => locations.find((item) => item.id === selectedId) ?? locations[0] ?? null,
    [locations, selectedId]
  );

  const todayKey = getTodayKey();
  const selectedEmployeeId = selected?.employeeId;

  useEffect(() => {
    if (!selectedEmployeeId) return;
    return managerService.subscribeLocationHistory(selectedEmployeeId, todayKey, setTrail);
  }, [selectedEmployeeId, todayKey]);

  useEffect(() => {
    const layer = trailLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (selectedEmployeeId && trail.length >= 2) {
      L.polyline(
        trail.map((p) => [p.latitude, p.longitude] as [number, number]),
        { color: "#1d7a6e", weight: 4, opacity: 0.8, dashArray: "6 6" }
      ).addTo(layer);
    }
  }, [selectedEmployeeId, trail]);

  const activeVisitFor = (empId?: string) =>
    visits.find(
      (v) =>
        v.employeeId === empId &&
        v.visitDate === todayKey &&
        ["meeting", "reached", "traveling"].includes(v.status)
    );
  const selectedActiveVisit = selected ? activeVisitFor(selected.employeeId) : undefined;

  useEffect(() => {
    if (selected && mapInstanceRef.current) {
      mapInstanceRef.current.panTo([selected.latitude, selected.longitude], { animate: true });
    }
  }, [selected]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const fresh = await managerService.listLocations();
      setLocations(fresh);
    } finally {
      setRefreshing(false);
    }
  };

  const openDirections = () => {
    if (!selected) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div>
      <PageHeader
        title="Live locations"
        action={
          <button className="button-primary" onClick={() => void handleRefresh()} disabled={refreshing}>
            <RefreshCw size={14} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        }
      />
      <div className="location-layout">
        <section className="panel map-panel">
          <div className="map-toolbar">
            <div>
              <h2>Team map</h2>
              <p>
                <span className="map-live-dot" />
                {locations.length} employee{locations.length === 1 ? "" : "s"} tracked · Live stream
              </p>
            </div>
            <button className="button-quiet" onClick={fitAllMarkers} disabled={locations.length === 0}>
              <LocateFixed size={14} />
              Fit all
            </button>
          </div>
          <div
            ref={mapContainerRef}
            className="location-map"
            aria-label="Employee location map"
            style={{ zIndex: 1 }}
          />
          <div className="map-legend">
            <span>
              <i className="legend-active" />
              Active tracking
            </span>
            <span>
              <i className="legend-complete" />
              In meeting / Reached
            </span>
            <span>
              <i className="legend-idle" />
              Idle / Ended
            </span>
          </div>
        </section>

        <aside className="panel location-detail">
          <div className="panel-header">
            <div>
              <h2>Employee details</h2>
              <p>Click a marker to inspect</p>
            </div>
          </div>
          {selected ? (
            <>
              <div className="selected-employee">
                <span
                  className="large-employee-avatar"
                  style={{ background: AVATAR_COLORS[0] }}
                >
                  {getInitials(selected.employeeName, "FE")}
                </span>
                <div>
                  <h3>{selected.employeeName}</h3>
                  <p style={{ textTransform: "capitalize" }}>
                    {selectedActiveVisit
                      ? `${selectedActiveVisit.status} · ${selectedActiveVisit.clientName}`
                      : selected.status || "idle"}
                  </p>
                </div>
              </div>
              <div className="location-facts">
                <div>
                  <MapPin size={16} />
                  <span>
                    <small>Coordinates</small>
                    <strong>
                      {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                    </strong>
                  </span>
                </div>
                <div>
                  <Navigation size={16} />
                  <span>
                    <small>Accuracy</small>
                    <strong>
                      {typeof selected.accuracy === "number"
                        ? `±${Math.round(selected.accuracy)} m`
                        : "Standard"}
                    </strong>
                  </span>
                </div>
                <div>
                  <Clock3 size={16} />
                  <span>
                    <small>Last location update</small>
                    <strong>{formatAge(selected.updatedAt)}</strong>
                  </span>
                </div>
              </div>
              <button className="button-primary location-action" onClick={openDirections}>
                <Navigation size={15} />
                Open directions
              </button>
            </>
          ) : (
            <div className="schedule-empty">
              No live GPS locations published yet. Employees appear here once they start their field day.
            </div>
          )}

          <div className="location-list">
            <h3>All employees ({locations.length})</h3>
            {locations.map((loc, index) => (
              <button
                key={loc.id}
                className={`location-list-item ${loc.id === selected?.id ? "selected" : ""}`}
                onClick={() => setSelectedId(loc.id)}
              >
                <span
                  className="small-employee-avatar"
                  style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                >
                  {getInitials(loc.employeeName, "FE")}
                </span>
                <span>
                  <strong>{loc.employeeName}</strong>
                  <small>{formatAge(loc.updatedAt)}</small>
                </span>
                <span className="team-live" style={{ textTransform: "capitalize" }}>
                  <span />
                  {loc.status || "idle"}
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ManagerLocation;
