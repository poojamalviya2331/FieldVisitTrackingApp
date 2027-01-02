import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  MapPin,
  Navigation,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { Pagination } from "../../components/Pagination";
import { useAuthStore } from "../../store/authStore";
import { managerService, type LiveLocationRecord } from "../../services/api/managerService";
import { formatDisplayTime, getInitials, getTodayKey } from "../../utils/dateUtils";
import type { Employee } from "../../types/auth.types";
import type { ScheduleClient, VisitStatus as VisitStatusType } from "../../types/visit.types";

const AVATAR_COLORS = ["#f1bd90", "#a9d5cb", "#d6c2ef", "#d5dfb0", "#b8d7f0"];

const STATUS_PRIORITY: Record<VisitStatusType, number> = {
  meeting: 0,
  reached: 1,
  traveling: 2,
  scheduled: 3,
  completed: 4,
};

const ManagerDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [team, setTeam] = useState<Employee[]>([]);
  const [visits, setVisits] = useState<ScheduleClient[]>([]);
  const [locations, setLocations] = useState<LiveLocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [teamPage, setTeamPage] = useState(1);
  const [teamPageSize, setTeamPageSize] = useState(5);
  const [teamSearch, setTeamSearch] = useState("");
  const [visitsPage, setVisitsPage] = useState(1);
  const [visitsPageSize, setVisitsPageSize] = useState(5);
  const [visitsSearch, setVisitsSearch] = useState("");

  useEffect(() => {
    let active = true;
    const unsubTeam = managerService.subscribeTeamMembers(
      (members) => {
        if (active) setTeam(members);
      },
      (error) => {
        console.error("Failed to subscribe team members:", error);
      }
    );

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
            "Permission denied reading team visits. Publish updated firestore.rules in Firebase Console."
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
      unsubTeam();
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

  // Show active/in-progress visits first, then scheduled, then completed so manager sees every live status change.
  const filteredTeam = team.filter((person) => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return true;
    return `${person.name} ${person.email}`.toLowerCase().includes(q);
  });
  const liveTodayVisits = [...todayVisits]
    .filter((visit) => {
      const q = visitsSearch.trim().toLowerCase();
      if (!q) return true;
      const empName =
        visit.employeeName || team.find((t) => t.id === visit.employeeId)?.name || "";
      return `${visit.clientName} ${visit.address} ${empName}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const pDiff = (STATUS_PRIORITY[a.status] ?? 5) - (STATUS_PRIORITY[b.status] ?? 5);
      if (pDiff !== 0) return pDiff;
      return (a.plannedTime || "").localeCompare(b.plannedTime || "");
    });
  const activeTeamPage = Math.min(teamPage, Math.max(1, Math.ceil(filteredTeam.length / teamPageSize)));
  const visibleTeam = filteredTeam.slice(
    (activeTeamPage - 1) * teamPageSize,
    activeTeamPage * teamPageSize
  );
  const activeVisitsPage = Math.min(
    visitsPage,
    Math.max(1, Math.ceil(liveTodayVisits.length / visitsPageSize))
  );
  const visibleTodayVisits = liveTodayVisits.slice(
    (activeVisitsPage - 1) * visitsPageSize,
    activeVisitsPage * visitsPageSize
  );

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
              <p>Live updates from employee actions</p>
            </div>
          </div>
          <div className="summary-list-controls">
            <div className="summary-search">
              <Search size={15} />
              <input
                aria-label="Search team members"
                placeholder="Search employee"
                value={teamSearch}
                onChange={(event) => {
                  setTeamSearch(event.target.value);
                  setTeamPage(1);
                }}
              />
            </div>
          </div>
          <div className="team-list">
            {loading ? (
              <div className="schedule-empty">Loading team...</div>
            ) : filteredTeam.length === 0 ? (
              <div className="schedule-empty">No employees found.</div>
            ) : (
              visibleTeam.map((person, index) => {
                const personVisits = todayVisits.filter((v) => v.employeeId === person.id);
                const doneCount = personVisits.filter((v) => v.status === "completed").length;
                const activeVisit = personVisits.find((v) =>
                  ["meeting", "reached", "traveling"].includes(v.status)
                );
                const loc = locations.find((l) => l.employeeId === person.id);
                const liveVisitState = activeVisit?.status || loc?.status;

                const statusText =
                  liveVisitState === "meeting"
                    ? "In meeting"
                    : liveVisitState === "reached"
                      ? "Reached"
                      : liveVisitState === "traveling"
                        ? "Traveling"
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
                        {activeVisit
                          ? `${activeVisit.clientName} · ${doneCount}/${personVisits.length} done`
                          : `${doneCount} / ${personVisits.length} visits`}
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
          <Pagination
            totalItems={filteredTeam.length}
            page={activeTeamPage}
            pageSize={teamPageSize}
            onPageChange={setTeamPage}
            onPageSizeChange={setTeamPageSize}
            insidePanel
          />
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Today&apos;s visits</h2>
              <p>
                {completedToday} completed · {remainingToday} remaining
              </p>
            </div>
          </div>
          <div className="summary-list-controls">
            <div className="summary-search">
              <Search size={15} />
              <input
                aria-label="Search today's visits"
                placeholder="Search client or employee"
                value={visitsSearch}
                onChange={(event) => {
                  setVisitsSearch(event.target.value);
                  setVisitsPage(1);
                }}
              />
            </div>
          </div>
          <div className="visit-list">
            {visibleTodayVisits.length === 0 ? (
              <div className="schedule-empty">No visits scheduled for today.</div>
            ) : (
              visibleTodayVisits.map((visit) => {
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
                      <small className="client-address">
                        {empName} · {visit.address}
                      </small>
                    </span>
                    <VisitStatus status={visit.status} />
                  </button>
                );
              })
            )}
          </div>
          <Pagination
            totalItems={liveTodayVisits.length}
            page={activeVisitsPage}
            pageSize={visitsPageSize}
            onPageChange={setVisitsPage}
            onPageSizeChange={setVisitsPageSize}
            insidePanel
          />
        </section>
      </div>
    </div>
  );
};

export default ManagerDashboard;
