import { Edit3, FileText, MessageSquare, Printer, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader, StatCard } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";

const formatReportDate = (date: string) => { if (!date) return "-"; const [year, month, day] = date.split("-"); return `${day} ${new Date(Number(year), Number(month) - 1, Number(day)).toLocaleString("en-IN", { month: "short" })} ${year}`; };
const DailySummary = () => {
  const visitNotes = useVisitStore((state) => state.visitNotes);
  const navigate = useNavigate();
  return <div><PageHeader title="Daily summary" /><div className="stat-grid"><StatCard label="Visits completed" value="2" hint="of 4 planned" tone="lime" icon={<TrendingUp size={15} />} /><StatCard label="Distance covered" value="18.4 km" hint="Across 2 stops" tone="blue" /><StatCard label="Avg. visit time" value="42 min" hint="Today's average" tone="orange" /><StatCard label="Collection value" value="&#8377;24,800" hint="Today's total" tone="teal" /></div><div className="content-grid"><section className="panel visit-notes-report"><div className="panel-header"><div><h2>Visit notes report</h2><p>{visitNotes.length} submitted note{visitNotes.length === 1 ? "" : "s"}</p></div></div>{visitNotes.length ? <div className="visit-notes-list">{visitNotes.map((note) => <article className="visit-note-report" key={note.id}><div className="visit-note-card-header"><div className="visit-note-client"><span className="visit-note-avatar">{(note.clientName || "C").slice(0, 1).toUpperCase()}</span><div><strong>{note.clientName || "Unnamed client"}</strong><small>Meeting completed &middot; {formatReportDate(note.date)}</small></div></div><div className="visit-note-actions"><button className="icon-action" aria-label={`Open report for ${note.clientName}`} title="Open report" onClick={() => navigate(`/summary/report/${note.id}`)}><FileText size={15} /></button><button className="icon-action" aria-label={`Edit notes for ${note.clientName}`} title="Edit notes" onClick={() => navigate("/visits/notes", { state: { noteId: note.id } })}><Edit3 size={15} /></button><button className="icon-action" aria-label={`Print notes for ${note.clientName}`} title="Print note" onClick={() => navigate(`/summary/report/${note.id}`, { state: { autoPrint: true } })}><Printer size={15} /></button></div></div><div className="visit-note-meta"><span>{formatReportDate(note.date)}</span><span>{note.duration} minutes</span><span>{note.purpose || "No purpose"}</span><b>{note.outcome || "Outcome pending"}</b></div><div className="visit-note-summary"><small>Discussion summary</small><p>{note.summary || "No summary added."}</p></div>{note.nextAction && <div className="visit-note-followup"><strong>Next action</strong><span>{note.nextAction}</span>{note.followUpDate && <small>{formatReportDate(note.followUpDate)}{note.followUpTime ? `at ${note.followUpTime}` : ""}</small>}</div>}</article>)}</div> : <div className="empty-state daily-notes-empty"><div className="empty-icon"><MessageSquare size={18} /></div><h3>No visit notes submitted yet</h3><p>Completed meeting notes will appear here.</p></div>}</section></div></div>;
};

export default DailySummary;


















