import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Download,
  MapPin,
  Plus,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { CustomDropdown } from "../../components/CustomDropdown";
import { Pagination } from "../../components/Pagination";
import { ValidationModal } from "../../components/ValidationModal";
import { managerService, type LiveLocationRecord } from "../../services/api/managerService";
import { downloadCsv } from "../../utils/csvExport";
import { formatDisplayDate, formatDisplayTime, formatLongDate, getInitials, getTodayKey } from "../../utils/dateUtils";
import type { Employee } from "../../types/auth.types";
import type { ScheduleClient } from "../../types/visit.types";

const AVATAR_COLORS = ["#f1bd90", "#a9d5cb", "#d6c2ef", "#d5dfb0", "#b8d7f0"];

function useManagerTeamData() {
  const [team, setTeam] = useState<Employee[]>([]);
  const [visits, setVisits] = useState<ScheduleClient[]>([]);
  const [locations, setLocations] = useState<LiveLocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState("");

  const reload = async () => {
    setLoading(true);
    setSyncError("");
    try {
      const [membersRes, visitsRes, locsRes] = await Promise.allSettled([
        managerService.listTeamMembers(),
        managerService.listAllTeamVisits(),
        managerService.listLocations(),
      ]);
      if (membersRes.status === "fulfilled") setTeam(membersRes.value);
      if (visitsRes.status === "fulfilled") setVisits(visitsRes.value);
      else {
        setSyncError(
          (visitsRes.reason as { message?: string })?.message ||
            "Unable to load visits. Publish updated firestore.rules in Firebase Console."
        );
      }
      if (locsRes.status === "fulfilled") setLocations(locsRes.value);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const unsubTeam = managerService.subscribeTeamMembers(
      (members) => {
        if (active) setTeam(members);
      },
      () => {}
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
        setLoading(false);
        setSyncError(
          (error as { message?: string })?.message ||
            "Unable to load visits. Publish updated firestore.rules in Firebase Console."
        );
      }
    );

    const unsubLocations = managerService.subscribeLocations((locs) => {
      if (active) setLocations(locs);
    });

    return () => {
      active = false;
      unsubTeam();
      unsubVisits();
      unsubLocations();
    };
  }, []);

  return { team, visits, locations, loading, syncError, reload };
}

export const ManagerTeam = () => {
  const navigate = useNavigate();
  const { team, visits, locations, loading, syncError } = useManagerTeamData();
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState<"employee" | "email" | "status">("employee");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const todayKey = getTodayKey();
  const todayVisits = visits.filter((v) => v.visitDate === todayKey);

  const filteredTeam = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return team;
    return team.filter((person) => {
      const personVisits = todayVisits.filter((v) => v.employeeId === person.id);
      const done = personVisits.filter((v) => v.status === "completed").length;
      const activeVisit = personVisits.find((v) =>
        ["meeting", "reached", "traveling"].includes(v.status)
      );
      const loc = locations.find((l) => l.employeeId === person.id);
      const rawState = activeVisit?.status || loc?.status;
      const statusText =
        rawState === "meeting"
          ? "In meeting"
          : rawState === "reached"
            ? "Reached"
            : rawState === "traveling"
              ? "Traveling"
              : personVisits.length > 0 && done === personVisits.length
                ? "Completed"
                : "Idle";
      const val =
        searchField === "email"
          ? person.email
          : searchField === "status"
            ? statusText
            : person.name;
      return val.toLowerCase().includes(q);
    });
  }, [team, todayVisits, locations, search, searchField]);

  const activePage = Math.min(page, Math.max(1, Math.ceil(filteredTeam.length / pageSize)));
  const visibleTeam = filteredTeam.slice((activePage - 1) * pageSize, activePage * pageSize);
  const completedToday = todayVisits.filter((v) => v.status === "completed").length;
  const activeCount = team.filter((person) => {
    const hasLiveVisit = todayVisits.some(
      (v) => v.employeeId === person.id && ["traveling", "reached", "meeting"].includes(v.status)
    );
    const loc = locations.find((l) => l.employeeId === person.id);
    const hasLiveGps = Boolean(loc?.status && loc.status !== "ended" && loc.status !== "idle");
    return hasLiveVisit || hasLiveGps;
  }).length;

  return (
    <div>
      <PageHeader
        title="Team activity"
        action={
          <Link className="button-quiet" to="/manager/location">
            <MapPin size={14} />
            Live map
          </Link>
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
          label="Active now"
          value={activeCount}
          hint="In field"
          tone="lime"
          icon={<MapPin size={15} />}
        />
        <StatCard
          label="Completed today"
          value={completedToday}
          hint={`${todayVisits.length} planned`}
          tone="blue"
          icon={<CheckCircle2 size={15} />}
        />
        <StatCard
          label="Total team"
          value={team.length}
          hint="Executives"
          tone="orange"
          icon={<Users size={15} />}
        />
      </div>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Employees</h2>
            <p>Click to inspect live location</p>
          </div>
          <span className="status status-completed">Live</span>
        </div>
        <div className="summary-list-controls">
          <div className="summary-search">
            <Search size={15} />
            <input
              aria-label="Search team"
              placeholder="Search employee, email, or status"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <CustomDropdown
            ariaLabel="Search by"
            value={searchField}
            options={[
              { value: "employee", label: "Employee" },
              { value: "email", label: "Email" },
              { value: "status", label: "Status" },
            ]}
            onChange={(value) => {
              setSearchField(value as "employee" | "email" | "status");
              setPage(1);
            }}
          />
        </div>
        <div className="team-list">
          {loading ? (
            <div className="schedule-empty">Loading team...</div>
          ) : filteredTeam.length === 0 ? (
            <div className="schedule-empty">No employees found.</div>
          ) : (
            visibleTeam.map((person, index) => {
              const personVisits = todayVisits.filter((v) => v.employeeId === person.id);
              const done = personVisits.filter((v) => v.status === "completed").length;
              const activeVisit = personVisits.find((v) =>
                ["meeting", "reached", "traveling"].includes(v.status)
              );
              const loc = locations.find((l) => l.employeeId === person.id);
              const locText = loc
                ? `${loc.latitude.toFixed(3)}, ${loc.longitude.toFixed(3)}`
                : "No GPS fix";
              const rawState = activeVisit?.status || loc?.status;
              const statusText =
                rawState === "meeting"
                  ? "In meeting"
                  : rawState === "reached"
                    ? "Reached"
                    : rawState === "traveling"
                      ? "Traveling"
                      : personVisits.length > 0 && done === personVisits.length
                        ? "Completed"
                        : "Idle";
              return (
                <button
                  type="button"
                  className="team-row manager-team-row dashboard-visit-button"
                  key={person.id}
                  onClick={() => navigate("/manager/location", { state: { employeeId: person.id } })}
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
                        ? `${activeVisit.clientName} · ${done}/${personVisits.length} done`
                        : `${person.email} · ${done} / ${personVisits.length} visits`}
                    </small>
                  </span>
                  <span className="employee-location">
                    <MapPin size={13} />
                    {locText}
                  </span>
                  <span className={`team-live ${statusText === "Completed" ? "team-done" : ""}`}>
                    <span />
                    {statusText}
                  </span>
                </button>
              );
            })
          )}
        </div>
        <Pagination
          totalItems={filteredTeam.length}
          page={activePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          insidePanel
        />
      </section>
    </div>
  );
};

export const ManagerVisits = () => {
  const { team, visits, loading, syncError } = useManagerTeamData();
  const [queryText, setQueryText] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const getEmpName = (visit: ScheduleClient) =>
    visit.employeeName || team.find((t) => t.id === visit.employeeId)?.name || "Employee";

  const filtered = useMemo(
    () =>
      visits.filter((visit) => {
        const matchesQuery = `${visit.clientName} ${visit.address} ${getEmpName(visit)}`
          .toLowerCase()
          .includes(queryText.toLowerCase());
        const matchesStatus = statusFilter === "all" || visit.status === statusFilter;
        const matchesDate = !dateFilter || visit.visitDate === dateFilter;
        return matchesQuery && matchesStatus && matchesDate;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visits, team, queryText, statusFilter, dateFilter]
  );

  const activePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visibleVisits = filtered.slice((activePage - 1) * pageSize, activePage * pageSize);

  const exportCsv = () => {
    downloadCsv(
      `fieldflow-visits-${getTodayKey()}.csv`,
      ["Date", "Time", "Client", "Address", "Employee", "Purpose", "Status"],
      filtered.map((v) => [
        v.visitDate,
        v.plannedTime,
        v.clientName,
        v.address,
        getEmpName(v),
        v.purpose,
        v.status,
      ])
    );
  };

  return (
    <div>
      <PageHeader
        title="All visits"
        action={
          <button className="button-quiet" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download size={14} />
            Export CSV
          </button>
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
      <section className="panel">
        <div className="panel-header" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>Visit register</h2>
            <p>{filtered.length} visits</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div className="manager-search">
              <Search size={14} />
              <input
                placeholder="Search client or employee"
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <input
              aria-label="Filter by date"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              style={{
                padding: "7px 10px",
                border: "1px solid #dce5dc",
                borderRadius: 8,
                background: "#fbfcfa",
                fontSize: 12,
              }}
            />
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              style={{
                padding: "7px 10px",
                border: "1px solid #dce5dc",
                borderRadius: 8,
                background: "#fbfcfa",
                fontSize: 12,
              }}
            >
              <option value="all">All statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="traveling">Traveling</option>
              <option value="reached">Reached</option>
              <option value="meeting">In meeting</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Client</th>
                <th>Employee</th>
                <th>Purpose</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Loading visits...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#71827b" }}>
                    No visits match your filter.
                  </td>
                </tr>
              ) : (
                visibleVisits.map((visit) => (
                  <tr key={visit.id}>
                    <td data-label="Date & time">
                      <strong>{formatDisplayDate(visit.visitDate)}</strong>
                      <small>{formatDisplayTime(visit.plannedTime)}</small>
                    </td>
                    <td data-label="Client">
                      <strong>{visit.clientName}</strong>
                      <small>{visit.address}</small>
                    </td>
                    <td data-label="Employee">{getEmpName(visit)}</td>
                    <td data-label="Purpose">{visit.purpose}</td>
                    <td data-label="Status">
                      <VisitStatus status={visit.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          totalItems={filtered.length}
          page={activePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          insidePanel
        />
      </section>
    </div>
  );
};

export const ManagerSchedule = () => {
  const { team, visits, loading, syncError, reload } = useManagerTeamData();
  const [modalOpen, setModalOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [clientName, setClientName] = useState("");
  const [address, setAddress] = useState("");
  const [visitDate, setVisitDate] = useState(getTodayKey());
  const [plannedTime, setPlannedTime] = useState("11:00");
  const [purpose, setPurpose] = useState("Product follow-up");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const filteredTeam = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return team;
    return team.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(q));
  }, [team, search]);
  const activePage = Math.min(page, Math.max(1, Math.ceil(filteredTeam.length / pageSize)));
  const visibleTeam = filteredTeam.slice((activePage - 1) * pageSize, activePage * pageSize);

  const todayKey = getTodayKey();
  const todayVisits = visits.filter((v) => v.visitDate === todayKey);

  const handleAssign = async () => {
    const missing = [
      !employeeId && "Employee",
      !clientName.trim() && "Client name",
      !address.trim() && "Address",
      !visitDate && "Visit date",
      !plannedTime && "Planned time",
      !purpose.trim() && "Purpose",
    ].filter(Boolean) as string[];
    if (missing.length) {
      setErrors(missing.map((m) => `Enter ${m}`));
      return;
    }
    const employee = team.find((e) => e.id === employeeId);
    setSaving(true);
    try {
      await managerService.assignVisit({
        employeeId,
        employeeName: employee?.name || "Employee",
        clientName,
        address,
        visitDate,
        plannedTime,
        purpose,
      });
      setModalOpen(false);
      setClientName("");
      setAddress("");
      await reload();
    } catch (error) {
      setErrors([(error as { message?: string }).message || "Unable to assign visit."]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Team schedule"
        action={
          <button className="button-primary" onClick={() => setModalOpen(true)}>
            <Plus size={14} />
            Assign visit
          </button>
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
      <section className="panel">
        <div className="panel-header" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>{formatLongDate()}</h2>
            <p>
              {todayVisits.length} visits · {filteredTeam.length} employees
            </p>
          </div>
          <div className="manager-search">
            <Search size={14} />
            <input
              aria-label="Search schedule"
              placeholder="Search employee or email"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Morning</th>
                <th>Afternoon</th>
                <th>Total</th>
                <th>Completion</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Loading schedule...
                  </td>
                </tr>
              ) : filteredTeam.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#71827b" }}>
                    No employees found.
                  </td>
                </tr>
              ) : (
                visibleTeam.map((person) => {
                  const empVisits = todayVisits.filter((v) => v.employeeId === person.id);
                  const morning = empVisits.filter((v) => v.plannedTime < "12:00").length;
                  const afternoon = empVisits.length - morning;
                  const done = empVisits.filter((v) => v.status === "completed").length;
                  const pct = empVisits.length ? Math.round((done / empVisits.length) * 100) : 0;
                  return (
                    <tr key={person.id}>
                      <td data-label="Employee">
                        <strong>{person.name}</strong>
                        <small>{person.email}</small>
                      </td>
                      <td data-label="Morning">{morning}</td>
                      <td data-label="Afternoon">{afternoon}</td>
                      <td data-label="Total">
                        <strong>{empVisits.length}</strong>
                      </td>
                      <td data-label="Completion">
                        <span className="status status-completed">{pct}%</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          totalItems={filteredTeam.length}
          page={activePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          insidePanel
        />
      </section>

      {modalOpen && (
        <div className="task-modal-overlay">
          <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="assign-visit-title">
            <header>
              <div>
                <h2 id="assign-visit-title">Assign client visit</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </header>
            <div className="task-form">
              <div className="task-form-grid">
                <div className="form-field">
                  <label htmlFor="assign-emp">
                    Employee<span className="required-mark">*</span>
                  </label>
                  <select
                    id="assign-emp"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                  >
                    <option value="">Select employee</option>
                    {team.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="assign-client">
                    Client name<span className="required-mark">*</span>
                  </label>
                  <input
                    id="assign-client"
                    placeholder="e.g. Aarav Enterprises"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="assign-date">
                    Visit date<span className="required-mark">*</span>
                  </label>
                  <input
                    id="assign-date"
                    type="date"
                    min={getTodayKey()}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="assign-time">
                    Planned time<span className="required-mark">*</span>
                  </label>
                  <input
                    id="assign-time"
                    type="time"
                    value={plannedTime}
                    onChange={(e) => setPlannedTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="assign-address">
                  Client address<span className="required-mark">*</span>
                </label>
                <input
                  id="assign-address"
                  placeholder="Enter visit address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="assign-purpose">
                  Purpose<span className="required-mark">*</span>
                </label>
                <input
                  id="assign-purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                />
              </div>
            </div>
            <footer>
              <button type="button" className="button-quiet" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="button-primary"
                disabled={saving}
                onClick={() => void handleAssign()}
              >
                <Send size={14} />
                {saving ? "Assigning..." : "Assign visit"}
              </button>
            </footer>
          </section>
        </div>
      )}
      {errors.length > 0 && <ValidationModal messages={errors} onClose={() => setErrors([])} />}
    </div>
  );
};

export const ManagerReports = () => {
  const navigate = useNavigate();
  const { team, visits } = useManagerTeamData();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const filteredTeam = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return team;
    return team.filter((emp) => `${emp.name} ${emp.email}`.toLowerCase().includes(q));
  }, [team, search]);
  const activePage = Math.min(page, Math.max(1, Math.ceil(filteredTeam.length / pageSize)));
  const visibleTeam = filteredTeam.slice((activePage - 1) * pageSize, activePage * pageSize);

  const completedVisits = visits.filter((v) => v.status === "completed");
  const completionPct = visits.length ? Math.round((completedVisits.length / visits.length) * 100) : 0;
  const durations = completedVisits
    .map((v) => v.durationMinutes)
    .filter((d): d is number => typeof d === "number" && d > 0);
  const avgDuration = durations.length
    ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
    : 0;

  const last5Days = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (4 - idx));
    const key = getTodayKey(d);
    const label = d.toLocaleDateString("en-IN", { weekday: "short" });
    const count = completedVisits.filter((v) => v.visitDate === key).length;
    return { key, label, count };
  });
  const maxCount = Math.max(1, ...last5Days.map((d) => d.count));

  const exportReport = () => {
    downloadCsv(
      `fieldflow-team-report-${getTodayKey()}.csv`,
      ["Employee", "Total Visits", "Completed", "Completion %"],
      team.map((emp) => {
        const empAll = visits.filter((v) => v.employeeId === emp.id);
        const empDone = empAll.filter((v) => v.status === "completed").length;
        const pct = empAll.length ? Math.round((empDone / empAll.length) * 100) : 0;
        return [emp.name, empAll.length, empDone, `${pct}%`];
      })
    );
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        action={
          <button className="button-primary" onClick={exportReport} disabled={team.length === 0}>
            <Download size={14} />
            Download CSV
          </button>
        }
      />
      <div className="stat-grid">
        <StatCard
          label="Completion rate"
          value={`${completionPct}%`}
          hint={`${completedVisits.length} / ${visits.length}`}
          tone="lime"
          icon={<CheckCircle2 size={15} />}
        />
        <StatCard
          label="Avg. duration"
          value={avgDuration ? `${avgDuration}m` : "0m"}
          hint="Per visit"
          tone="blue"
          icon={<CalendarDays size={15} />}
        />
        <StatCard
          label="Total visits"
          value={visits.length}
          hint="All time"
          tone="teal"
          icon={<MapPin size={15} />}
        />
        <StatCard
          label="Executives"
          value={team.length}
          hint="Active team"
          tone="orange"
          icon={<Users size={15} />}
        />
      </div>
      <div className="content-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Last 5 days</h2>
              <p>Completed visits</p>
            </div>
          </div>
          <div className="summary-chart">
            {last5Days.map((day) => (
              <div className="chart-bar-wrap" key={day.key}>
                <strong className="chart-value">{day.count}</strong>
                <div
                  className="chart-bar"
                  style={{ height: `${Math.max(8, Math.round((day.count / maxCount) * 85))}%` }}
                />
                <small>{day.label}</small>
              </div>
            ))}
          </div>
          <div className="summary-key">
            <span>
              <i />
              Completed visits
            </span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header" style={{ flexWrap: "wrap", gap: 10 }}>
            <div>
              <h2>By employee</h2>
              <p>Completion breakdown</p>
            </div>
            <div className="manager-search">
              <Search size={14} />
              <input
                aria-label="Search employee reports"
                placeholder="Search employee"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Done</th>
                  <th>Rate</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeam.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", color: "#71827b" }}>
                      No employee data.
                    </td>
                  </tr>
                ) : (
                  visibleTeam.map((emp) => {
                    const empAll = visits.filter((v) => v.employeeId === emp.id);
                    const empDone = empAll.filter((v) => v.status === "completed").length;
                    const pct = empAll.length ? Math.round((empDone / empAll.length) * 100) : 0;
                    return (
                      <tr key={emp.id}>
                        <td data-label="Employee">
                          <strong>{emp.name}</strong>
                        </td>
                        <td data-label="Done">
                          {empDone > 0 ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/manager/reports/${emp.id}`)}
                              title={`View ${emp.name}'s reports`}
                              style={{
                                border: 0,
                                background: "transparent",
                                padding: "2px 6px",
                                marginLeft: "-6px",
                                borderRadius: 6,
                                color: "#4f772d",
                                fontWeight: 800,
                                textDecoration: "underline",
                                cursor: "pointer",
                              }}
                            >
                              {empDone}
                            </button>
                          ) : (
                            <span>0</span>
                          )}{" "}
                          / {empAll.length}
                        </td>
                        <td data-label="Rate">
                          <span className="status status-completed">{pct}%</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={filteredTeam.length}
            page={activePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            insidePanel
          />
        </section>
      </div>
    </div>
  );
};
