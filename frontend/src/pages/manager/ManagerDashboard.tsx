import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  MapPin,
  Navigation,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { useAuthStore } from "../../store/authStore";
import { managerService, type LiveLocationRecord } from "../../services/api/managerService";
import { formatDisplayTime, getInitials, getTodayKey } from "../../utils/dateUtils";
import type { Employee } from "../../types/auth.types";
import type { ScheduleClient } from "../../types/visit.types";

const AVATAR_COLORS = ["#f1bd90", "#a9d5cb", "#d6c2ef", "#d5dfb0", "#b8d7f0"];

const ManagerDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [team, setTeam] = useState<Employee[]>([]);
  const [visits, setVisits] = useState<ScheduleClient[]>([]);
  const [locations, setLocations] = useState<LiveLocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    void managerService
      .listTeamMembers()
      .then((members) => {
        if (active) setTeam(members);
      })
      .catch((error) => {
        console.error("Failed to load team members:", error);
      });

    const unsubVisits = managerService.subscribeTeamVisits(
      (allVisits) => {
        if (!active) return;
        setVisits(allVisits);
        setLoading(false);
        setSyncError("");
      },
      (error) => {
        if (!active) return;
        console.error("Failed to load team visits:", error);
        setLoading(false);
        setSyncError(
          (error as { message?: string }).message ||
            "Permission denied reading team visits. Deploy updated firestore.rules."
        );
      }
    );

    const unsubLocations = managerService.subscribeLocations((locs) => {
      if (!active) return;
      setLocations(locs);
      setNowMs(Date.now());
    });

    return () => {
      active = false;
      unsubVisits();
      unsubLocations();
    };
  }, []);

  const todayKey = getTodayKey();
  const todayVisits = visits.filter((v) => v.visitDate === todayKey);
  const completedToday = todayVisits.filter((v) => v.status === "completed").length;
  const remainingToday = todayVisits.length - completedToday;
  const completionRate = todayVisits.length
    ? Math.round((completedToday / todayVisits.length) * 100)
    : 0;

  const activeLocationCount = locations.filter((loc) => {
    if (!loc.updatedAt || loc.status === "ended") return false;
    return (nowMs - new Date(loc.updatedAt).getTime()) / 60000 <= 30;
  }).length;

  const staleGpsCount = locations.filter((loc) => {
    if (!loc.updatedAt || loc.status === "ended") return false;
    return (nowMs - new Date(loc.updatedAt).getTime()) / 60000 > 30;
  }).length;

  const upcomingVisits = todayVisits
    .filter((v) => v.status !== "completed")
    .slice(0, 6);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Manager";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <PageHeader
        title={`${greeting}, ${firstName}`}
        action={
          <>
            <Link className="button-quiet" to="/manager/schedule">
              <CalendarPlus size={15} />
              Assign visit
            </Link>
            <Link className="button-primary" to="/manager/location">
              <Navigation size={15} />
              Live map
            </Link>
          </>
        }
      />
      {syncError && (
        <div className="notice" style={{ marginBottom: 14 }}>
          <span>!</span>
          <div>
            <strong>Firestore permissions update required</strong>
            {syncError}
          </div>
        </div>
      )}
      <div className="stat-grid">
        <StatCard
          label="Team members"
          value={team.length}
          hint={`${activeLocationCount} active GPS`}
          tone="blue"
          icon={<Users size={15} />}
        />
        <StatCard
          label="Visits today"
          value={todayVisits.length}
          hint={`${completedToday} done · ${remainingToday} pending`}
          tone="lime"
          icon={<MapPin size={15} />}
        />
        <StatCard
          label="Completion rate"
          value={`${completionRate}%`}
          hint="Today"
          tone="teal"
          icon={<TrendingUp size={15} />}
        />
        <StatCard
          label="Stale GPS"
          value={staleGpsCount}
          hint={staleGpsCount ? ">30m since update" : "All feeds current"}
          tone="orange"
          icon={<AlertCircle size={15} />}
        />
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Team status</h2>
              <p>Click an employee to view live location</p>
            </div>
            <Link className="panel-link" to="/manager/team">
              All team
            </Link>
          </div>
          <div className="team-list">
            {loading ? (
              <div className="schedule-empty">Loading team...</div>
            ) : team.length === 0 ? (
              <div className="schedule-empty">No employees found.</div>
            ) : (
              team.slice(0, 6).map((person, index) => {
                const personVisits = todayVisits.filter((v) => v.employeeId === person.id);
                const doneCount = personVisits.filter((v) => v.status === "completed").length;
                const loc = locations.find((l) => l.employeeId === person.id);
                const statusText =
                  loc?.status === "meeting"
                    ? "In meeting"
                    : loc?.status === "traveling"
                      ? "Traveling"
                      : loc?.status === "reached"
                        ? "Reached"
                        : personVisits.length > 0 && doneCount === personVisits.length
                          ? "Completed"
                          : "Idle";
                return (
                  <button
                    type="button"
                    className="team-row dashboard-visit-button"
                    key={person.id}
                    onClick={() =>
                      navigate("/manager/location", { state: { employeeId: person.id } })
                    }
                  >
                    <span
                      className="team-avatar"
                      style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
                    >
                      {getInitials(person.name, "FE")}
                    </span>
                    <span>
                      <strong>{person.name}</strong>
                      <small>
                        {doneCount} / {personVisits.length} visits
                      </small>
                    </span>
                    <span
                      className={`team-live ${statusText === "Completed" ? "team-done" : ""}`}
                    >
                      <span />
                      {statusText}
                    </span>
                    <Navigation size={15} className="team-arrow" />
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Today&apos;s visits</h2>
              <p>{upcomingVisits.length} remaining</p>
            </div>
            <Link className="panel-link" to="/manager/visits">
              All visits
            </Link>
          </div>
          <div className="visit-list">
            {upcomingVisits.length === 0 ? (
              <div className="schedule-empty">No upcoming visits for today.</div>
            ) : (
              upcomingVisits.map((visit) => {
                const empName =
                  visit.employeeName ||
                  team.find((t) => t.id === visit.employeeId)?.name ||
                  "Employee";
                return (
                  <button
                    type="button"
                    className="visit-row dashboard-visit-button"
                    key={visit.id}
                    onClick={() => navigate("/manager/visits")}
                  >
                    <span className="visit-time">{formatDisplayTime(visit.plannedTime)}</span>
                    <span>
                      <p className="client-name">{visit.clientName}</p>
                      <small className="client-address">{empName} · {visit.address}</small>
                    </span>
                    <VisitStatus status={visit.status} />
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default ManagerDashboard;
