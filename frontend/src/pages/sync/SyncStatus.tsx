import { useState } from "react";
import { AlertCircle, CheckCircle2, Cloud, CloudOff, Navigation, RefreshCw } from "lucide-react";
import { PageHeader, StatCard } from "../../components/ui";
import { useSyncStore } from "../../store/syncStore";
import { useVisitStore } from "../../store/visitStore";
import { useTaskStore } from "../../store/taskStore";

function formatSyncTime(iso: string | null): string {
  if (!iso) return "Not synced yet";
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 15) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

const SyncStatus = () => {
  const isOnline = useSyncStore((state) => state.isOnline);
  const status = useSyncStore((state) => state.status);
  const pendingCount = useSyncStore((state) => state.pendingCount);
  const lastSyncedAt = useSyncStore((state) => state.lastSyncedAt);
  const lastError = useSyncStore((state) => state.lastError);
  const gpsStatus = useSyncStore((state) => state.gpsStatus);
  const lastGpsAt = useSyncStore((state) => state.lastGpsAt);
  const loadVisitData = useVisitStore((state) => state.loadData);
  const loadTasks = useTaskStore((state) => state.loadTasks);
  const [syncingNow, setSyncingNow] = useState(false);

  const handleSyncNow = async () => {
    setSyncingNow(true);
    try {
      await Promise.all([loadVisitData(), loadTasks()]);
    } finally {
      setSyncingNow(false);
    }
  };

  const statusLabel = !isOnline
    ? "Offline"
    : status === "syncing" || syncingNow
      ? "Syncing..."
      : status === "error"
        ? "Attention needed"
        : pendingCount > 0
          ? "Pending"
          : "Up to date";

  return (
    <div>
      <PageHeader
        eyebrow="System status"
        title="Sync centre"
        description="Your field data stays safe, online or offline."
        action={
          <button
            className="button-primary"
            onClick={() => void handleSyncNow()}
            disabled={syncingNow || !isOnline}
          >
            <RefreshCw size={14} />
            {syncingNow ? "Syncing..." : "Sync now"}
          </button>
        }
      />
      <div className="stat-grid">
        <StatCard
          label="Sync status"
          value={statusLabel}
          hint={lastSyncedAt ? `Last synced ${formatSyncTime(lastSyncedAt)}` : "Waiting for sync"}
          tone={isOnline && status !== "error" ? "lime" : "orange"}
          icon={isOnline ? <CheckCircle2 size={15} /> : <CloudOff size={15} />}
        />
        <StatCard
          label="Pending records"
          value={pendingCount}
          hint={pendingCount ? "Uploading in background" : "Nothing waiting"}
          tone="blue"
          icon={<Cloud size={15} />}
        />
        <StatCard
          label="GPS status"
          value={
            gpsStatus === "active"
              ? "Active"
              : gpsStatus === "denied"
                ? "Denied"
                : gpsStatus === "error"
                  ? "Retrying"
                  : "Idle"
          }
          hint={lastGpsAt ? `Updated ${formatSyncTime(lastGpsAt)}` : "Starts with active journey"}
          tone={gpsStatus === "denied" || gpsStatus === "error" ? "orange" : "teal"}
          icon={<Navigation size={15} />}
        />
      </div>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Connection health</h2>
            <p>
              {isOnline
                ? "Firestore offline persistence is enabled"
                : "Changes will sync automatically once you reconnect"}
            </p>
          </div>
          <span className={`status ${isOnline ? "status-completed" : "status-reached"}`}>
            {isOnline ? "Connected" : "Offline"}
          </span>
        </div>
        <div className="notice" style={{ marginTop: 8 }}>
          <span>{status === "error" ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}</span>
          <div>
            <strong>
              {status === "error"
                ? "Last sync reported an issue"
                : isOnline
                  ? "All records are synced"
                  : "Offline mode active"}
            </strong>
            {lastError ||
              "Your schedule, visit activity, notes, and tasks are stored securely in Cloud Firestore with local offline caching."}
          </div>
        </div>
        <div className="visit-list">
          <div className="visit-row">
            <span className="visit-time">{formatSyncTime(lastSyncedAt)}</span>
            <span>
              <p className="client-name">Visit activity &amp; schedule</p>
              <small className="client-address">
                {pendingCount ? `${pendingCount} pending change(s)` : "No pending changes"}
              </small>
            </span>
            <span className={`status ${pendingCount ? "status-reached" : "status-completed"}`}>
              {pendingCount ? "Pending" : "Complete"}
            </span>
          </div>
          <div className="visit-row">
            <span className="visit-time">{formatSyncTime(lastGpsAt)}</span>
            <span>
              <p className="client-name">GPS tracking</p>
              <small className="client-address">
                {gpsStatus === "active"
                  ? "Publishing live location to your manager"
                  : gpsStatus === "denied"
                    ? "Location permission denied"
                    : "Inactive until field day starts"}
              </small>
            </span>
            <span
              className={`status ${
                gpsStatus === "active"
                  ? "status-completed"
                  : gpsStatus === "denied"
                    ? "status-reached"
                    : "status-scheduled"
              }`}
            >
              {gpsStatus === "active" ? "Live" : gpsStatus === "denied" ? "Action needed" : "Idle"}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default SyncStatus;
