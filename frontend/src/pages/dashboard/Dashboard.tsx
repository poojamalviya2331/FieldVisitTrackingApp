import { Clock3, Edit3, MapPin, Plus, Trash2, TrendingUp, Users } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";

const formatTime = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};

const Dashboard = () => {
  const schedule = useVisitStore((state) => state.schedule);
  const startFieldActivity = useVisitStore((state) => state.startFieldActivity);
  const setCurrentClient = useVisitStore((state) => state.setCurrentClient);
  const removeClient = useVisitStore((state) => state.removeClient);
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = (location.state as { success?: string } | null)?.success;
  const completed = schedule.filter((visit) => visit.status === "completed").length;
  const startVisit = (id: string) => {
    startFieldActivity();
    setCurrentClient(id);
    navigate("/visits/active");
  };
  const deleteVisit = (id: string, name: string) => {
    if (window.confirm(`Delete ${name} from today's schedule?`)) removeClient(id);
  };

  return <div>
    {successMessage && <div className="success-toast" role="status">✓ {successMessage}</div>}
    <PageHeader eyebrow="Friday, 26 December 2026" title="Good morning, Pooja" description="Plan and start your field visits from one place." action={<Link className="button-primary" to="/schedule/add-client"><Plus size={15} />Add a client</Link>} />
    <div className="stat-grid">
      <StatCard label="Today's visits" value={schedule.length} hint={`${completed} completed · ${schedule.length - completed} upcoming`} tone="blue" icon={<MapPin size={15} />} />
      <StatCard label="Completion rate" value={`${schedule.length ? Math.round((completed / schedule.length) * 100) : 0}%`} hint="Today's progress" tone="lime" icon={<TrendingUp size={15} />} />
      <StatCard label="Time in field" value="3h 20m" hint="Since 09:00 AM" tone="orange" icon={<Clock3 size={15} />} />
      <StatCard label="Clients visited" value="12" hint="This month" tone="teal" icon={<Users size={15} />} />
    </div>
    <section className="panel dashboard-schedule-panel">
      <div className="panel-header"><div><h2>Today's schedule</h2><p>{schedule.length} planned visits · Click a client to start</p></div></div>
      <div className="table-wrap dashboard-table-wrap">
        <table className="data-table dashboard-table"><thead><tr><th>Date &amp; time</th><th>Client name</th><th>Purpose</th><th>Status</th><th className="action-column">Action</th></tr></thead>
          <tbody>{schedule.map((visit) => <tr key={visit.id}><td><button className="dashboard-client-link" onClick={() => startVisit(visit.id)}><strong>26 Dec 2026</strong><small>{formatTime(visit.plannedTime)}</small></button></td><td><button className="dashboard-client-link" onClick={() => startVisit(visit.id)}><strong>{visit.clientName}</strong><small>{visit.address}</small></button></td><td>{visit.purpose}</td><td><VisitStatus status={visit.status} /></td><td className="action-column"><button className="icon-action" aria-label={`Edit ${visit.clientName}`} onClick={() => navigate("/schedule/add-client", { state: { from: "/dashboard", editId: visit.id } })}><Edit3 size={15} /></button><button className="icon-action delete-action" aria-label={`Delete ${visit.clientName}`} onClick={() => deleteVisit(visit.id, visit.clientName)}><Trash2 size={15} /></button></td></tr>)}</tbody>
        </table>
      </div>
      {schedule.length === 0 && <div className="schedule-empty">No visits planned yet. Add a client to create today's schedule.</div>}
    </section>
  </div>;
};

export default Dashboard;
