import { Download, MessageSquare, TrendingUp } from "lucide-react";
import { PageHeader, StatCard } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";

const DailySummary = () => {
  const dailyNotes = useVisitStore((state) => state.dailyNotes);
  const exportReport = () => {
    const rows = [
      ["FieldFlow Daily Summary", "26 Dec 2026"],
      [],
      ["Metric", "Value", "Context"],
      ["Visits completed", "2", "of 4 planned"],
      ["Distance covered", "18.4 km", "Across 2 stops"],
      ["Average visit time", "42 min", "Today's average"],
      ["Collection value", "₹24,800", "Today's total"],
      [],
      ["Today's notes"],
      ...(dailyNotes.length ? dailyNotes.map((note) => [note]) : [["No notes added"]]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fieldflow-daily-summary-26-dec-2026.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return <div><PageHeader eyebrow="Insights" title="Daily summary" description="A quick read on your field performance today." action={<button className="button-quiet" onClick={exportReport}><Download size={14} />Export report</button>} /><div className="stat-grid"><StatCard label="Visits completed" value="2" hint="of 4 planned" tone="lime" icon={<TrendingUp size={15} />} /><StatCard label="Distance covered" value="18.4 km" hint="Across 2 stops" tone="blue" /><StatCard label="Avg. visit time" value="42 min" hint="+4 min from yesterday" tone="orange" /><StatCard label="Collection value" value="₹24,800" hint="Today's total" tone="teal" /></div><div className="content-grid"><section className="panel"><div className="panel-header"><div><h2>Visits this week</h2><p>Completed vs planned visits</p></div></div><div className="summary-chart">{[[3,4,"Mon"],[4,4,"Tue"],[2,3,"Wed"],[3,4,"Thu"],[2,4,"Fri"]].map(([done, planned, day]) => <div className="chart-bar-wrap" key={String(day)}><div className="chart-bar" style={{ height: `${Number(done) * 20}%` }} /><div className="chart-bar muted" style={{ height: `${Number(planned) * 12}%` }} /><small>{day}</small></div>)}</div><div className="summary-key"><span><i />Completed</span><span><i className="muted" />Planned</span></div></section><section className="panel"><div className="panel-header"><div><h2>Today's notes</h2><p>Notes added while returning to office</p></div></div>{dailyNotes.length ? <div className="daily-notes-list">{dailyNotes.map((note, index) => <div className="daily-note" key={`${note}-${index}`}><span><MessageSquare size={15} /></span><p>{note}</p></div>)}</div> : <div className="empty-state daily-notes-empty"><div className="empty-icon"><MessageSquare size={18} /></div><h3>No notes added yet</h3><p>Return notes from your field activity will appear here.</p></div>}</section></div></div>;
};

export default DailySummary;
