import { useState } from "react";
import { ChevronLeft, ChevronRight, Edit3, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader, VisitStatus } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";

const formatDateTime = (time: string) => { const [hour, minute] = time.split(":").map(Number); const suffix = hour >= 12 ? "PM" : "AM"; return <><strong>26 Dec 2026</strong><small>{hour % 12 || 12}:{String(minute).padStart(2, "0")} {suffix}</small></>; };

const DailySchedule = () => {
  const rows = useVisitStore((state) => state.schedule);
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  return <div><PageHeader title="Daily schedule" action={<Link className="button-primary" to="/schedule/add-client"><Plus size={15} />Add visit</Link>} /><section className="panel schedule-table-panel"><div className="schedule-table-head"><div><h2>Visits</h2><p>{rows.length} visits planned</p></div><span className="schedule-date-chip">26 Dec 2026</span></div><div className="table-wrap schedule-table-wrap"><table className="data-table schedule-table"><thead><tr><th>Date &amp; time</th><th>Client name</th><th>Purpose</th><th>Status</th><th className="action-column">Action</th></tr></thead><tbody>{visibleRows.map((row) => <tr key={row.id}><td>{formatDateTime(row.plannedTime)}</td><td><strong>{row.clientName}</strong><small>{row.address}</small></td><td>{row.purpose}</td><td><VisitStatus status={row.status} /></td><td className="action-column"><button className="icon-action" aria-label={`Edit ${row.clientName}`} onClick={() => navigate("/schedule/add-client", { state: { from: "/schedule", editId: row.id } })}><Edit3 size={15} /></button></td></tr>)}</tbody></table></div><div className="schedule-card-list">{visibleRows.map((row) => <article className="schedule-card" key={row.id}><div className="schedule-card-top"><div><strong>{row.clientName}</strong><small>{row.address}</small></div><button className="icon-action" aria-label={`Edit ${row.clientName}`} onClick={() => navigate("/schedule/add-client", { state: { from: "/schedule", editId: row.id } })}><Edit3 size={15} /></button></div><div className="schedule-card-info"><span><b>Date &amp; time</b>26 Dec 2026 · {formatDateTime(row.plannedTime)}</span><span><b>Purpose</b>{row.purpose}</span><span><b>Status</b><VisitStatus status={row.status} /></span></div></article>)}</div>{rows.length === 0 && <div className="schedule-empty">No visits planned yet. Add a client to create today's schedule.</div>}<div className="pagination"><label className="page-size-control">Rows per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label><span>Showing {rows.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, rows.length)} of {rows.length}</span><div className="pagination-controls"><button className="pagination-button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} aria-label="Previous page"><ChevronLeft size={15} /></button>{pages.map((pageNumber) => <button key={pageNumber} className={`pagination-button page-number ${pageNumber === page ? "active" : ""}`} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}<button className="pagination-button" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)} aria-label="Next page"><ChevronRight size={15} /></button></div></div></section></div>;
};

export default DailySchedule;
