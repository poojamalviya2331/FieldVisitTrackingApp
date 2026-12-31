import { useMemo, useState } from "react";
import { CalendarClock, Clock3, Edit3, FileText, MapPin, MessageSquare, Printer, Search, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader, StatCard } from "../../components/ui";
import { CustomDropdown } from "../../components/CustomDropdown";
import { useVisitStore } from "../../store/visitStore";
import { formatDisplayDate, getTodayKey } from "../../utils/dateUtils";

const DailySummary = () => {
  const schedule = useVisitStore((state) => state.schedule);
  const fieldActivity = useVisitStore((state) => state.fieldActivity);
  const allVisitNotes = useVisitStore((state) => state.visitNotes);
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState<"client" | "purpose" | "outcome">("client");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const todayKey = getTodayKey();
  const todayVisits = schedule.filter((visit) => visit.visitDate === todayKey);
  const todayCompleted = todayVisits.filter((visit) => visit.status === "completed").length;
  const distanceKm = Number(
    (
      fieldActivity.totalDistanceKm ||
      todayVisits.reduce((sum, visit) => sum + (visit.distanceKm || 0), 0)
    ).toFixed(1)
  );
  const noteDurations = allVisitNotes
    .filter((note) => note.date === todayKey)
    .map((note) => Number(note.duration))
    .filter((value) => !Number.isNaN(value) && value > 0);
  const avgVisitMin = noteDurations.length
    ? Math.round(noteDurations.reduce((sum, v) => sum + v, 0) / noteDurations.length)
    : 0;
  const followUpsScheduled = allVisitNotes.filter((note) => Boolean(note.followUpDate)).length;

  const filteredNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allVisitNotes.filter((note) => {
      const value =
        searchField === "client"
          ? note.clientName
          : searchField === "purpose"
            ? note.purpose
            : note.outcome;
      return !query || value.toLowerCase().includes(query);
    });
  }, [allVisitNotes, search, searchField]);

  const pageCount = Math.max(1, Math.ceil(filteredNotes.length / pageSize));
  const activePage = Math.min(page, pageCount);
  const visitNotes = filteredNotes.slice((activePage - 1) * pageSize, activePage * pageSize);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <div>
      <PageHeader title="Daily summary" />
      <div className="stat-grid">
        <StatCard
          label="Visits completed"
          value={todayCompleted}
          hint={`of ${todayVisits.length} planned today`}
          tone="lime"
          icon={<TrendingUp size={15} />}
        />
        <StatCard
          label="Distance covered"
          value={`${distanceKm} km`}
          hint={todayCompleted ? `Across ${todayCompleted} completed stop${todayCompleted === 1 ? "" : "s"}` : "Start journey to track"}
          tone="blue"
          icon={<MapPin size={15} />}
        />
        <StatCard
          label="Avg. visit time"
          value={avgVisitMin ? `${avgVisitMin} min` : "0 min"}
          hint="Today's average"
          tone="orange"
          icon={<Clock3 size={15} />}
        />
        <StatCard
          label="Follow-ups scheduled"
          value={followUpsScheduled}
          hint={`${allVisitNotes.length} total reports`}
          tone="teal"
          icon={<CalendarClock size={15} />}
        />
      </div>
      <div className="content-grid">
        <section className="panel visit-notes-report">
          <div className="panel-header">
            <div>
              <h2>Visit notes report</h2>
            </div>
          </div>
          <div className="summary-list-controls">
            <div className="summary-search">
              <Search size={15} />
              <input
                aria-label="Search visit notes"
                placeholder={`Search ${searchField === "client" ? "Client name" : searchField === "purpose" ? "Purpose" : "Outcome"}`}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <CustomDropdown
              ariaLabel="Search visit notes by"
              value={searchField}
              options={[
                { value: "client", label: "Client name" },
                { value: "purpose", label: "Purpose" },
                { value: "outcome", label: "Outcome" },
              ]}
              onChange={(value) => {
                setSearchField(value as "client" | "purpose" | "outcome");
                setPage(1);
              }}
            />
          </div>
          {visitNotes.length ? (
            <div className="visit-notes-list">
              {visitNotes.map((note) => (
                <article className="visit-note-report" key={note.id}>
                  <div className="visit-note-card-header">
                    <div className="visit-note-client">
                      <span className="visit-note-avatar">
                        {(note.clientName || "C").slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <strong>{note.clientName || "Unnamed client"}</strong>
                        <small>Meeting completed &middot; {formatDisplayDate(note.date)}</small>
                      </div>
                    </div>
                    <div className="visit-note-actions">
                      <button
                        className="icon-action"
                        aria-label={`Open report for ${note.clientName}`}
                        title="Open report"
                        onClick={() => navigate(`/summary/report/${note.id}`)}
                      >
                        <FileText size={15} />
                      </button>
                      <button
                        className="icon-action"
                        aria-label={`Edit notes for ${note.clientName}`}
                        title="Edit notes"
                        onClick={() => navigate("/visits/notes", { state: { noteId: note.id } })}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        className="icon-action"
                        aria-label={`Print notes for ${note.clientName}`}
                        title="Print note"
                        onClick={() =>
                          navigate(`/summary/report/${note.id}`, { state: { autoPrint: true } })
                        }
                      >
                        <Printer size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="visit-note-meta">
                    <span>{formatDisplayDate(note.date)}</span>
                    <span>{note.duration} minutes</span>
                    <span>{note.purpose || "No purpose"}</span>
                    <b>{note.outcome || "Outcome pending"}</b>
                  </div>
                  <div className="visit-note-summary">
                    <small>Discussion summary</small>
                    <p>{note.summary || "No summary added."}</p>
                  </div>
                  {note.nextAction && (
                    <div className="visit-note-followup">
                      <strong>Next action</strong>
                      <span>{note.nextAction}</span>
                      {note.followUpDate && (
                        <small>
                          {formatDisplayDate(note.followUpDate)}
                          {note.followUpTime ? ` at ${note.followUpTime}` : ""}
                        </small>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state daily-notes-empty">
              <div className="empty-icon">
                <MessageSquare size={18} />
              </div>
              <h3>{filteredNotes.length ? "No notes on this page" : "No visit notes submitted yet"}</h3>
              <p>
                {filteredNotes.length
                  ? "Try another page or search term."
                  : "Completed meeting notes will appear here."}
              </p>
            </div>
          )}
          {filteredNotes.length > 0 && (
            <div className="summary-pagination">
              <label>
                Rows per page
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </label>
              <div>
                {pages.map((pageNumber) => (
                  <button
                    type="button"
                    className={pageNumber === activePage ? "active" : ""}
                    key={pageNumber}
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DailySummary;
