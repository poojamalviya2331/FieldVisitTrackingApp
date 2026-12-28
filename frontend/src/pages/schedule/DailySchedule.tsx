import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Edit3, Plus, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CustomDropdown } from "../../components/CustomDropdown";
import { PageHeader, VisitStatus } from "../../components/ui";
import { DeleteConfirmationModal } from "../../components/DeleteConfirmationModal";
import { useVisitStore } from "../../store/visitStore";

const legacyVisitDate = "2026-12-26";
const formatDate = (date: string) => { const [year, month, day] = date.split("-"); return `${day} ${new Date(Number(year), Number(month) - 1, Number(day)).toLocaleString("en-IN", { month: "short" })} ${year}`; };
const formatDateTime = (date: string, time: string) => { const [hour, minute] = time.split(":").map(Number); return <><strong>{formatDate(date)}</strong><small>{hour % 12 || 12}:{String(minute).padStart(2, "0")} {hour >= 12 ? "PM" : "AM"}</small></>; };

const DailySchedule = () => {
  const rows = useVisitStore((state) => state.schedule);
  const removeClient = useVisitStore((state) => state.removeClient);
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState<"date" | "client" | "purpose" | "status">("client");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; clientName: string } | null>(null);
  const filteredRows = useMemo(() => { const query = search.trim().toLowerCase(); return rows.filter((row) => { const date = row.visitDate ?? legacyVisitDate; const value = searchField === "date" ? `${date} ${row.plannedTime} ${formatDate(date)}` : searchField === "client" ? row.clientName : searchField === "purpose" ? row.purpose : row.status; return !query || value.toLowerCase().includes(query); }); }, [rows, search, searchField]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const activePage = Math.min(page, pageCount);
  const visibleRows = filteredRows.slice((activePage - 1) * pageSize, activePage * pageSize);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  const deleteVisit = (id: string, clientName: string) => setDeleteTarget({ id, clientName });
  const confirmDelete = () => { if (deleteTarget) removeClient(deleteTarget.id); setDeleteTarget(null); };
  const searchOptions = [{ value: "date", label: "Date & time" }, { value: "client", label: "Client name" }, { value: "purpose", label: "Purpose" }, { value: "status", label: "Status" }];
  return <div><PageHeader title="Visit Schedule" action={<Link className="button-primary" to="/schedule/add-client"><Plus size={15} />Add visit</Link>} /><section className="panel schedule-table-panel"><div className="schedule-filters"><input className="schedule-search-input" type="search" placeholder={`Search ${searchField === "date" ? "Date & time" : searchField === "client" ? "Client name" : searchField === "purpose" ? "Purpose" : "Status"}`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} aria-label="Search schedule" /><CustomDropdown ariaLabel="Choose search field" value={searchField} options={searchOptions} className="schedule-search-field" onChange={(value) => { setSearchField(value as "date" | "client" | "purpose" | "status"); setSearch(""); setPage(1); }} /></div><div className="table-wrap schedule-table-wrap"><table className="data-table schedule-table"><thead><tr><th>Date &amp; time</th><th>Client name</th><th>Purpose</th><th>Status</th><th className="action-column">Action</th></tr></thead><tbody>{visibleRows.map((row) => <tr key={row.id}><td>{formatDateTime(row.visitDate ?? legacyVisitDate, row.plannedTime)}</td><td><strong>{row.clientName}</strong><small>{row.address}</small></td><td>{row.purpose}</td><td><VisitStatus status={row.status} /></td><td className="action-column"><button className="icon-action" aria-label={`Edit ${row.clientName}`} disabled={row.status === "completed"} onClick={() => navigate("/schedule/add-client", { state: { from: "/schedule", editId: row.id } })}><Edit3 size={15} /></button><button className="icon-action delete-action" aria-label={`Delete ${row.clientName}`} disabled={row.status === "completed"} onClick={() => deleteVisit(row.id, row.clientName)}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div><div className="schedule-card-list">{visibleRows.map((row) => <article className="schedule-card" key={row.id}><div className="schedule-card-top"><div><strong>{row.clientName}</strong><small>{row.address}</small></div><div><button className="icon-action" aria-label={`Edit ${row.clientName}`} disabled={row.status === "completed"} onClick={() => navigate("/schedule/add-client", { state: { from: "/schedule", editId: row.id } })}><Edit3 size={15} /></button><button className="icon-action delete-action" aria-label={`Delete ${row.clientName}`} disabled={row.status === "completed"} onClick={() => deleteVisit(row.id, row.clientName)}><Trash2 size={15} /></button></div></div><div className="schedule-card-info"><span><b>Date &amp; time</b>{formatDateTime(row.visitDate ?? legacyVisitDate, row.plannedTime)}</span><span><b>Purpose</b>{row.purpose}</span><span><b>Status</b><VisitStatus status={row.status} /></span></div></article>)}</div>{filteredRows.length === 0 && <div className="schedule-empty">No visits match your search or filter.</div>}<div className="pagination"><label className="page-size-control">Rows per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select></label><div className="pagination-controls"><button className="pagination-button" disabled={activePage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous page"><ChevronLeft size={15} /></button>{pages.map((pageNumber) => <button key={pageNumber} className={`pagination-button page-number ${pageNumber === activePage ? "active" : ""}`} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}<button className="pagination-button" disabled={activePage === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} aria-label="Next page"><ChevronRight size={15} /></button></div></div></section>{deleteTarget && <DeleteConfirmationModal onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />}</div>;
};

export default DailySchedule;
