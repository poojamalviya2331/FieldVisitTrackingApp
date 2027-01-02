import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Printer,
  Search,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader, VisitStatus } from "../../components/ui";
import { Pagination } from "../../components/Pagination";
import { managerService } from "../../services/api/managerService";
import { downloadCsv } from "../../utils/csvExport";
import { formatDisplayDate, formatDisplayTime, getTodayKey } from "../../utils/dateUtils";
import type { Employee } from "../../types/auth.types";
import type { ScheduleClient, VisitNote } from "../../types/visit.types";

function buildFallbackNote(visit: ScheduleClient, employeeName: string): VisitNote {
  return {
    id: visit.id,
    clientId: visit.id,
    clientName: visit.clientName,
    contactPerson: employeeName,
    clientNumber: "Not provided",
    email: "",
    designation: "",
    date: visit.visitDate,
    duration: String(visit.durationMinutes ?? 30),
    purpose: visit.purpose || "Client visit",
    summary: `Completed visit at ${visit.address}.`,
    requirements: "",
    challenges: "",
    productsDiscussed: "",
    outcome: "Visit completed",
    requiredActions: [],
    followUpDate: "",
    followUpTime: "",
    nextAction: "",
    additionalContacts: [],
    attachments: [],
    attachmentFiles: [],
    createdAt: visit.timeline?.completedAt || visit.visitDate,
    employeeId: visit.employeeId,
    visitId: visit.id,
  };
}

export const ManagerEmployeeReports = () => {
  const { employeeId = "" } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState<Employee[]>([]);
  const [visits, setVisits] = useState<ScheduleClient[]>([]);
  const [notes, setNotes] = useState<VisitNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      managerService.listTeamMembers(),
      managerService.listAllTeamVisits(),
      managerService.listTeamVisitNotes(),
    ]).then(([teamRes, visitsRes, notesRes]) => {
      if (!active) return;
      if (teamRes.status === "fulfilled") setTeam(teamRes.value);
      if (visitsRes.status === "fulfilled") setVisits(visitsRes.value);
      if (notesRes.status === "fulfilled") setNotes(notesRes.value);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [employeeId]);

  const employee = useMemo(
    () => team.find((member) => member.id === employeeId) ?? null,
    [team, employeeId]
  );
  const employeeName = employee?.name || visits.find((v) => v.employeeId === employeeId)?.employeeName || "Employee";

  const reportItems = useMemo(() => {
    const completedVisits = visits.filter(
      (v) => v.employeeId === employeeId && v.status === "completed"
    );
    const employeeVisitIds = new Set(
      visits.filter((v) => v.employeeId === employeeId).map((v) => v.id)
    );
    const employeeNotes = notes.filter(
      (note) =>
        note.employeeId === employeeId ||
        (note.visitId && employeeVisitIds.has(note.visitId)) ||
        (note.clientId && employeeVisitIds.has(note.clientId))
    );

    const items = completedVisits.map((visit) => {
      const matchedNote =
        employeeNotes.find((note) => note.visitId === visit.id || note.clientId === visit.id) ??
        employeeNotes.find(
          (note) =>
            note.clientName.trim().toLowerCase() === visit.clientName.trim().toLowerCase() &&
            note.date === visit.visitDate
        );
      const note = matchedNote ?? buildFallbackNote(visit, employeeName);
      return {
        id: note.id,
        date: visit.visitDate || note.date || "",
        time: visit.plannedTime || "",
        clientName: visit.clientName || note.clientName || "Client",
        address: visit.address || "",
        purpose: note.purpose || visit.purpose || "Client visit",
        outcome: note.outcome || "Visit completed",
        note,
      };
    });

    return items.sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  }, [visits, notes, employeeId, employeeName]);

  const filteredReports = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return reportItems;
    return reportItems.filter((item) =>
      `${item.clientName} ${item.purpose} ${item.outcome} ${item.address}`.toLowerCase().includes(q)
    );
  }, [reportItems, queryText]);

  const activePage = Math.min(page, Math.max(1, Math.ceil(filteredReports.length / pageSize)));
  const visibleReports = filteredReports.slice(
    (activePage - 1) * pageSize,
    activePage * pageSize
  );

  const openReport = (note: VisitNote, autoPrint = false) => {
    navigate(`/manager/reports/${employeeId}/${note.id}`, {
      state: {
        note,
        employeeName,
        backTo: `/manager/reports/${employeeId}`,
        autoPrint,
      },
    });
  };

  const exportCsv = () => {
    downloadCsv(
      `fieldflow-${employeeName.toLowerCase().replace(/\s+/g, "-")}-reports-${getTodayKey()}.csv`,
      ["Date", "Time", "Client", "Address", "Purpose", "Outcome", "Report ID"],
      filteredReports.map((item) => [
        item.date,
        item.time,
        item.clientName,
        item.address,
        item.purpose,
        item.outcome,
        item.id,
      ])
    );
  };

  return (
    <div>
      <PageHeader
        title={`${employeeName} — Reports`}
        description={`${filteredReports.length} completed visit report${filteredReports.length === 1 ? "" : "s"}`}
        action={
          <div className="page-actions">
            <Link className="button-quiet" to="/manager/reports">
              <ArrowLeft size={14} />
              Back to reports
            </Link>
            <button
              type="button"
              className="button-primary"
              onClick={exportCsv}
              disabled={filteredReports.length === 0}
            >
              <Download size={14} />
              Export CSV
            </button>
          </div>
        }
      />
      <section className="panel">
        <div className="panel-header" style={{ flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2>Completed visit reports</h2>
            <p>Open any report to view, print, or download as PDF</p>
          </div>
          <div className="manager-search">
            <Search size={14} />
            <input
              placeholder="Search client or outcome"
              value={queryText}
              onChange={(event) => {
                setQueryText(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Client</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Loading reports...
                  </td>
                </tr>
              ) : visibleReports.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#71827b" }}>
                    No completed reports found for {employeeName}.
                  </td>
                </tr>
              ) : (
                visibleReports.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Date & time">
                      <strong>{formatDisplayDate(item.date)}</strong>
                      <small>{item.time ? formatDisplayTime(item.time) : "Completed"}</small>
                    </td>
                    <td data-label="Client">
                      <strong>{item.clientName}</strong>
                      <small>{item.address || item.outcome}</small>
                    </td>
                    <td data-label="Purpose">{item.purpose}</td>
                    <td data-label="Status">
                      <VisitStatus status="completed" />
                    </td>
                    <td data-label="Actions" className="action-column">
                      <button
                        type="button"
                        className="icon-action"
                        aria-label="Open report"
                        title="Open report"
                        data-tooltip="Open"
                        onClick={() => openReport(item.note)}
                      >
                        <ExternalLink size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action"
                        aria-label="Print report"
                        title="Print report"
                        data-tooltip="Print"
                        onClick={() => openReport(item.note, true)}
                      >
                        <Printer size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action"
                        aria-label="Download PDF"
                        title="Download PDF"
                        data-tooltip="Download PDF"
                        onClick={() => openReport(item.note, true)}
                      >
                        <FileText size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          totalItems={filteredReports.length}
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

export default ManagerEmployeeReports;
