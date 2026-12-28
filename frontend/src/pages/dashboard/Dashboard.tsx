import { useState } from "react";
import { ChevronLeft, ChevronRight, Clock3, Edit3, MapPin, Plus, Trash2, TrendingUp, Users } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { DeleteConfirmationModal } from "../../components/DeleteConfirmationModal";
import { useVisitStore } from "../../store/visitStore";

const legacyVisitDate = "2026-12-26";
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
const formatTime = (time: string) => { const [hour, minute] = time.split(":").map(Number); return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`; };
const formatDate = (date: string) => { const [year, month, day] = date.split("-"); const monthName = new Date(Number(year), Number(month) - 1, Number(day)).toLocaleString("en-IN", { month: "short" }); return `${day} ${monthName} ${year}`; };

const Dashboard = () => {
  const schedule = useVisitStore((state) => state.schedule);
  const startFieldActivity = useVisitStore((state) => state.startFieldActivity);
  const setCurrentClient = useVisitStore((state) => state.setCurrentClient);
  const removeClient = useVisitStore((state) => state.removeClient);
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = (location.state as { success?: string } | null)?.success;
  const todaySchedule = schedule.filter((visit) => (visit.visitDate ?? legacyVisitDate) === today());
  const completed = todaySchedule.filter((visit) => visit.status === "completed").length;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; clientName: string } | null>(null);
  const pageCount = Math.max(1, Math.ceil(todaySchedule.length / pageSize));
  const activePage = Math.min(page, pageCount);
  const visibleRows = todaySchedule.slice((activePage - 1) * pageSize, activePage * pageSize);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  const startVisit = (id: string) => { startFieldActivity(); setCurrentClient(id); navigate("/visits/active"); };
  const deleteVisit = (id: string, name: string) => setDeleteTarget({ id, clientName: name });
  const confirmDelete = () => { if (deleteTarget) removeClient(deleteTarget.id); setDeleteTarget(null); };

  return <div>
    {successMessage && <div className="success-toast" role="status">{successMessage}</div>}
    <PageHeader title="Good morning, Pooja" action={<Link className="button-primary" to="/schedule/add-client"><Plus size={15} />Add Client</Link>} />
    <div className="stat-grid"><StatCard label="Today's visits" value={todaySchedule.length} hint={`${completed} completed · ${todaySchedule.length - completed} upcoming`} tone="blue" icon={<MapPin size={15} />} /><StatCard label="Completion rate" value={`${todaySchedule.length ? Math.round((completed / todaySchedule.length) * 100) : 0}%`} hint="Today's progress" tone="lime" icon={<TrendingUp size={15} />} /><StatCard label="Time in field" value="3h 20m" hint="Since 09:00 AM" tone="orange" icon={<Clock3 size={15} />} /><StatCard label="Clients visited" value="12" hint="This month" tone="teal" icon={<Users size={15} />} /></div>
    <section className="panel dashboard-schedule-panel"><div className="panel-header"><div><h2>Today's schedule</h2><p>{todaySchedule.length} planned visits · Click a client to start</p></div></div><div className="table-wrap dashboard-table-wrap"><table className="data-table dashboard-table"><thead><tr><th>Date &amp; time</th><th>Client name</th><th>Purpose</th><th>Status</th><th className="action-column">Action</th></tr></thead><tbody>{visibleRows.map((visit) => <tr key={visit.id}><td><button className="dashboard-client-link" onClick={() => startVisit(visit.id)}><strong>{formatDate(visit.visitDate ?? legacyVisitDate)}</strong><small>{formatTime(visit.plannedTime)}</small></button></td><td><button className="dashboard-client-link" onClick={() => startVisit(visit.id)}><strong>{visit.clientName}</strong><small>{visit.address}</small></button></td><td>{visit.purpose}</td><td><VisitStatus status={visit.status} /></td><td className="action-column"><button className="icon-action" aria-label={`Edit ${visit.clientName}`} onClick={() => navigate("/schedule/add-client", { state: { from: "/dashboard", editId: visit.id } })}><Edit3 size={15} /></button><button className="icon-action delete-action" aria-label={`Delete ${visit.clientName}`} onClick={() => deleteVisit(visit.id, visit.clientName)}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>{todaySchedule.length === 0 && <div className="schedule-empty">No visits planned for today. Add a visit to today's schedule.</div>}<div className="pagination"><label className="page-size-control">Rows per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label><div className="pagination-controls"><button className="pagination-button" disabled={activePage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous page"><ChevronLeft size={15} /></button>{pages.map((pageNumber) => <button key={pageNumber} className={`pagination-button page-number ${pageNumber === activePage ? "active" : ""}`} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}<button className="pagination-button" disabled={activePage === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} aria-label="Next page"><ChevronRight size={15} /></button></div></div></section>
    {deleteTarget && <DeleteConfirmationModal onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />}
  </div>;
};

export default Dashboard;
