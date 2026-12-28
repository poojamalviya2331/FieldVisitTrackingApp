import { useEffect } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useVisitStore } from "../../store/visitStore";
import type { VisitAttachment } from "../../types/visit.types";

const formatDate = (date: string) => { if (!date) return "-"; const [year, month, day] = date.split("-"); return `${day} ${new Date(Number(year), Number(month) - 1, Number(day)).toLocaleString("en-IN", { month: "short" })} ${year}`; };
const fileType = (file: string) => file.includes(".") ? file.split(".").pop()?.toUpperCase() ?? "FILE" : "FILE";
const displayValue = (value: string) => value?.trim() || "Not provided";
const formatTime = (time: string) => { if (!time) return "-"; const [hour, minute] = time.split(":").map(Number); return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`; };

const MeetingReport = () => {
  const { noteId } = useParams();
  const location = useLocation();
  const note = useVisitStore((state) => state.visitNotes.find((item) => item.id === noteId));
  if (!note) return <div className="report-page"><section className="panel empty-state"><h3>Report not found</h3><Link className="button-primary" to="/summary">Back to summary</Link></section></div>;
  const reportAttachments: VisitAttachment[] = note.attachmentFiles?.length ? note.attachmentFiles : (note.attachments ?? []).map((name) => ({ name, type: "", dataUrl: "" }));
  const printReport = () => window.print();
  const downloadAttachments = () => { reportAttachments.filter((attachment) => attachment.dataUrl).forEach((attachment, index) => { window.setTimeout(() => { const link = document.createElement("a"); link.href = attachment.dataUrl; link.download = attachment.name; link.click(); }, index * 120); }); };
  useEffect(() => { if ((location.state as { autoPrint?: boolean } | null)?.autoPrint) { const timer = window.setTimeout(printReport, 350); return () => window.clearTimeout(timer); } }, [location.state]);
  return <div className="report-page"><div className="report-toolbar"><Link className="button-quiet" to="/summary">Back to summary</Link><div><button className="button-quiet" onClick={downloadAttachments} disabled={!reportAttachments.some((attachment) => attachment.dataUrl)}><Download size={14} />Download attachments</button><button className="button-quiet" onClick={printReport}><Download size={14} />Download PDF</button><button className="button-primary" onClick={printReport}><Printer size={14} />Print</button></div></div><article className="meeting-report"><header className="meeting-report-header"><div><p>Field Visit Tracking System</p><h1>Meeting Completion Report</h1><small>Client meeting record and follow-up summary</small></div><div className="report-header-side"><span className="report-complete">Completed</span><div className="report-meta"><span><b>Meeting date</b>{formatDate(note.date)}</span><span><b>Report ID</b>{note.id}</span></div></div></header><section className="report-section"><h2>1. Employee &amp; Client Information</h2><div className="report-table"><div><b>Employee Name</b><span>Pooja Malviya</span></div><div><b>Client Name</b><span>{displayValue(note.clientName)}</span></div><div><b>Contact Person</b><span>{displayValue(note.contactPerson)}</span></div><div><b>Contact Number</b><span>{displayValue(note.clientNumber)}</span></div><div><b>Meeting Date</b><span>{formatDate(note.date)}</span></div><div><b>Meeting Duration</b><span>{note.duration} Minutes</span></div></div></section><section className="report-section"><h2>2. Meeting Discussion</h2><div className="report-details"><p><b>Purpose:</b> {displayValue(note.purpose)}</p><p><b>Discussion Summary:</b> {displayValue(note.summary)}</p><p><b>Client Requirements:</b> {displayValue(note.requirements)}</p><p><b>Challenges:</b> {displayValue(note.challenges)}</p><p><b>Products Discussed:</b> {displayValue(note.productsDiscussed)}</p></div></section><section className="report-section"><h2>3. Meeting Outcome</h2><p className="report-outcome">{displayValue(note.outcome)}</p></section><section className="report-section"><h2>4. Follow-up Details</h2><div className="report-table"><div><b>Follow-up Date</b><span>{formatDate(note.followUpDate)}</span></div><div><b>Follow-up Time</b><span>{formatTime(note.followUpTime)}</span></div><div><b>Next Action</b><span>{displayValue(note.nextAction)}</span></div><div><b>Discussion</b><span>{displayValue(note.followUpDiscussion)}</span></div></div></section><section className="report-section"><h2>5. Employee Remarks</h2><p className="report-paragraph">{note.employeeRemarks || "No employee remarks added."}</p>{note.pendingWork && <p className="report-paragraph"><b>Pending Work:</b> {note.pendingWork}</p>}</section><section className="report-section"><h2>6. Supporting Documents</h2>{reportAttachments.length ? <div className="report-attachments">{reportAttachments.map((file, index) => <div key={`${file.name}-${index}`}><span className="report-file-icon"><FileText size={15} /></span><div><b>{file.name}</b><span>{fileType(file.name)} Â· Meeting attachment</span></div></div>)}</div> : <p className="report-paragraph">No supporting documents attached.</p>}</section><footer className="meeting-report-footer"><span>Generated Meeting Report</span><span>Report ID: {note.id}</span></footer></article></div>;
};

export default MeetingReport;










