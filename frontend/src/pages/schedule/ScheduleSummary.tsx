import { CalendarDays, CheckCircle2, Clock3, MapPin, Navigation, Plus, Route, Timer } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";
import { formatDisplayTime, formatLongDate, getTodayKey } from "../../utils/dateUtils";
import { formatDurationMinutes } from "../../utils/timeCalculations";

const ScheduleSummary = () => {
  const allSchedule = useVisitStore((state) => state.schedule);
  const fieldActivity = useVisitStore((state) => state.fieldActivity);
  const todayKey = getTodayKey();
  const schedule = allSchedule.filter((visit) => visit.visitDate === todayKey);
  const completed = schedule.filter((visit) => visit.status === "completed").length;
  const remaining = schedule.length - completed;

  const durations = schedule
    .map((visit) => visit.durationMinutes)
    .filter((value): value is number => typeof value === "number" && value > 0);
  const avgDurationMin = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : 0;
  const distanceKm = Number(
    (
      fieldActivity.totalDistanceKm ||
      schedule.reduce((sum, visit) => sum + (visit.distanceKm || 0), 0)
    ).toFixed(1)
  );
  const firstTime = schedule[0]?.plannedTime ? formatDisplayTime(schedule[0].plannedTime) : "--:--";
  const lastTime = schedule[schedule.length - 1]?.plannedTime
    ? formatDisplayTime(schedule[schedule.length - 1].plannedTime)
    : "--:--";

  return (
    <div>
      <PageHeader
        eyebrow={formatLongDate()}
        title="Schedule summary"
        description="A complete view of today's planned route and visit progress."
        action={
          <>
            <Link className="button-quiet" to="/schedule">
              <CalendarDays size={14} />
              Edit schedule
            </Link>
            <Link className="button-primary" to="/schedule/add-client">
              <Plus size={14} />
              Add visit
            </Link>
          </>
        }
      />
      <div className="stat-grid">
        <StatCard
          label="Total visits"
          value={schedule.length}
          hint="Planned for today"
          tone="blue"
          icon={<MapPin size={15} />}
        />
        <StatCard
          label="Completed"
          value={completed}
          hint={`${schedule.length ? Math.round((completed / schedule.length) * 100) : 0}% of schedule`}
          tone="lime"
          icon={<CheckCircle2 size={15} />}
        />
        <StatCard
          label="Remaining"
          value={remaining}
          hint="Visits to complete"
          tone="orange"
          icon={<Clock3 size={15} />}
        />
        <StatCard
          label="Schedule window"
          value={schedule.length ? `${firstTime}` : "--"}
          hint={schedule.length ? `${firstTime} – ${lastTime}` : "No stops planned"}
          tone="teal"
          icon={<Route size={15} />}
        />
      </div>
      <div className="content-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Planned route</h2>
              <p>{schedule.length} stops · Sequence for today</p>
            </div>
            <Link className="panel-link" to="/visits/active">
              <Navigation size={13} /> Start journey
            </Link>
          </div>
          <div className="schedule-route">
            {schedule.length === 0 ? (
              <div className="schedule-empty">No visits scheduled for today.</div>
            ) : (
              schedule.map((visit, index) => (
                <div className="route-stop" key={visit.id}>
                  <div className={`route-number ${visit.status === "completed" ? "route-number-done" : ""}`}>
                    {visit.status === "completed" ? <CheckCircle2 size={14} /> : index + 1}
                  </div>
                  {index < schedule.length - 1 && <span className="route-line" />}
                  <div className="route-stop-content">
                    <div>
                      <h3>{visit.clientName}</h3>
                      <p>
                        <MapPin size={12} />
                        {visit.address}
                      </p>
                    </div>
                    <div className="route-stop-meta">
                      <strong>{formatDisplayTime(visit.plannedTime)}</strong>
                      <VisitStatus status={visit.status} />
                    </div>
                    <small>{visit.purpose}</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Day at a glance</h2>
              <p>Schedule health and timing</p>
            </div>
          </div>
          <div className="schedule-facts">
            <div>
              <span className="fact-icon fact-green">
                <CheckCircle2 size={16} />
              </span>
              <span>
                <strong>{completed} visits completed</strong>
                <small>Keep the momentum going</small>
              </span>
            </div>
            <div>
              <span className="fact-icon fact-blue">
                <Timer size={16} />
              </span>
              <span>
                <strong>{avgDurationMin ? `${formatDurationMinutes(avgDurationMin)} average visit` : "No completed durations yet"}</strong>
                <small>Calculated from live visit timestamps</small>
              </span>
            </div>
            <div>
              <span className="fact-icon fact-orange">
                <Navigation size={16} />
              </span>
              <span>
                <strong>{distanceKm > 0 ? `${distanceKm} km tracked` : "0 km tracked"}</strong>
                <small>From active GPS activity</small>
              </span>
            </div>
          </div>
          <div className="schedule-tip">
            <strong>Route tip</strong>
            <p>Follow the planned sequence to reduce travel time between client locations.</p>
          </div>
          <Link className="button-primary schedule-start" to="/visits/active">
            <Navigation size={15} />
            Start field activity
          </Link>
        </section>
      </div>
    </div>
  );
};

export default ScheduleSummary;
