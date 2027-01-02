import { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Download, FileText, Printer } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useVisitStore } from "../../store/visitStore";
import { managerService } from "../../services/api/managerService";
import type { VisitAttachment, VisitNote } from "../../types/visit.types";
import { formatDisplayDate, formatDisplayTime } from "../../utils/dateUtils";

const fileType = (file: string) =>
  file.includes(".") ? file.split(".").pop()?.toUpperCase() ?? "FILE" : "FILE";
const displayValue = (value: string) => value?.trim() || "Not provided";

const MeetingReport = () => {
  const { noteId, employeeId } = useParams();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const storeNote = useVisitStore((state) => state.visitNotes.find((item) => item.id === noteId));
  const routeState = location.state as {
    note?: VisitNote;
    employeeName?: string;
    backTo?: string;
    autoPrint?: boolean;
  } | null;
  const [fetchedNote, setFetchedNote] = useState<VisitNote | null>(null);
  const [loadedNoteId, setLoadedNoteId] = useState<string | null>(null);

  const note = routeState?.note ?? storeNote ?? fetchedNote;
  const loadingNote = Boolean(noteId && !routeState?.note && !storeNote && loadedNoteId !== noteId);
  const autoPrint = Boolean(routeState?.autoPrint);
  const backTo =
    routeState?.backTo ||
    (employeeId ? `/manager/reports/${employeeId}` : user?.role === "employee" ? "/summary" : "/manager/reports");
  const backLabel = backTo.startsWith("/manager") ? "Back to reports" : "Back to summary";

  useEffect(() => {
    if (routeState?.note || storeNote || !noteId) return;
    let active = true;
    void managerService
      .getVisitNoteById(noteId)
      .then((found) => {
        if (active) setFetchedNote(found);
      })
      .finally(() => {
        if (active) setLoadedNoteId(noteId);
      });
    return () => {
      active = false;
    };
  }, [noteId, routeState?.note, storeNote]);

  const printReport = useCallback(() => {
    const androidBridge = (
      window as Window & { AndroidBridge?: { printPage?: (jobName: string) => void } }
    ).AndroidBridge;
    if (Capacitor.isNativePlatform() && androidBridge?.printPage) {
      androidBridge.printPage(`FieldFlow-Report-${note?.id || "report"}`);
      return;
    }
    window.print();
  }, [note?.id]);

  // Fix: call useEffect unconditionally before any early return (rules-of-hooks).
  useEffect(() => {
    if (note && autoPrint) {
      const timer = window.setTimeout(printReport, 350);
      return () => window.clearTimeout(timer);
    }
  }, [note, autoPrint, printReport]);

  if (loadingNote && !note) {
    return (
      <div className="report-page">
        <section className="panel empty-state">
          <h3>Loading report...</h3>
        </section>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="report-page">
        <section className="panel empty-state">
          <h3>Report not found</h3>
          <Link className="button-primary" to={backTo}>
            {backLabel}
          </Link>
        </section>
      </div>
    );
  }

  const reportAttachments: VisitAttachment[] = note.attachmentFiles?.length
    ? note.attachmentFiles
    : (note.attachments ?? []).map((name) => ({ name, type: "" }));

  const hasDownloadable = reportAttachments.some(
    (attachment) => attachment.downloadUrl || attachment.dataUrl
  );

  const downloadAttachments = () => {
    reportAttachments
      .filter((attachment) => attachment.downloadUrl || attachment.dataUrl)
      .forEach((attachment, index) => {
        window.setTimeout(() => {
          const href = attachment.downloadUrl || attachment.dataUrl;
          if (!href) return;
          const link = document.createElement("a");
          link.href = href;
          link.target = "_blank";
          link.rel = "noreferrer";
          link.download = attachment.name;
          link.click();
        }, index * 120);
      });
  };

  return (
    <div className="report-page">
      <div className="report-toolbar">
        <Link className="button-quiet" to={backTo}>
          {backLabel}
        </Link>
        <div>
          <button
            className="button-quiet"
            onClick={downloadAttachments}
            disabled={!hasDownloadable}
          >
            <Download size={14} />
            Download attachments
          </button>
          <button className="button-quiet" onClick={printReport}>
            <Download size={14} />
            Download PDF
          </button>
          <button className="button-primary" onClick={printReport}>
            <Printer size={14} />
            Print
          </button>
        </div>
      </div>
      <article className="meeting-report">
        <header className="meeting-report-header">
          <div>
            <p>Field Visit Tracking System</p>
            <h1>Meeting Completion Report</h1>
            <small>Client meeting record and follow-up summary</small>
          </div>
          <div className="report-header-side">
            <span className="report-complete">Completed</span>
            <div className="report-meta">
              <span>
                <b>Meeting date</b>
                {formatDisplayDate(note.date)}
              </span>
              <span>
                <b>Report ID</b>
                {note.id}
              </span>
            </div>
          </div>
        </header>
        <section className="report-section">
          <h2>1. Employee &amp; Client Information</h2>
          <div className="report-table">
            <div>
              <b>Employee Name</b>
              <span>{routeState?.employeeName || user?.name || "Field Executive"}</span>
            </div>
            <div>
              <b>Client Name</b>
              <span>{displayValue(note.clientName)}</span>
            </div>
            <div>
              <b>Contact Person</b>
              <span>{displayValue(note.contactPerson)}</span>
            </div>
            <div>
              <b>Contact Number</b>
              <span>{displayValue(note.clientNumber)}</span>
            </div>
            <div>
              <b>Meeting Date</b>
              <span>{formatDisplayDate(note.date)}</span>
            </div>
            <div>
              <b>Meeting Duration</b>
              <span>{note.duration} Minutes</span>
            </div>
          </div>
        </section>
        <section className="report-section">
          <h2>2. Meeting Discussion</h2>
          <div className="report-details">
            <p>
              <b>Summary of Discussion:</b> {displayValue(note.summary)}
            </p>
          </div>
        </section>
        <section className="report-section">
          <h2>3. Meeting Outcome</h2>
          <p className="report-outcome">{displayValue(note.outcome)}</p>
          <p className="report-paragraph">
            <b>Required action:</b>{" "}
            {note.requiredActions?.length ? note.requiredActions.join(", ") : "Not provided"}
          </p>
        </section>
        <section className="report-section">
          <h2>4. Follow-up Details</h2>
          <div className="report-table">
            <div>
              <b>Follow-up Date</b>
              <span>{formatDisplayDate(note.followUpDate)}</span>
            </div>
            <div>
              <b>Follow-up Time</b>
              <span>{formatDisplayTime(note.followUpTime)}</span>
            </div>
            <div>
              <b>Next Action</b>
              <span>{displayValue(note.nextAction)}</span>
            </div>
          </div>
        </section>
        <section className="report-section">
          <h2>5. Supporting Documents</h2>
          {reportAttachments.length ? (
            <div className="report-attachments">
              {reportAttachments.map((file, index) => (
                <div key={`${file.name}-${index}`}>
                  <span className="report-file-icon">
                    <FileText size={15} />
                  </span>
                  <div>
                    <b>{file.name}</b>
                    <span>{fileType(file.name)} · Meeting attachment</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="report-paragraph">No supporting documents attached.</p>
          )}
        </section>
        <footer className="meeting-report-footer">
          <span>Generated Meeting Report</span>
          <span>Report ID: {note.id}</span>
        </footer>
      </article>
    </div>
  );
};

export default MeetingReport;
