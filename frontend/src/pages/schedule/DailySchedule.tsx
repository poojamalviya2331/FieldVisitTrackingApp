import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, VisitStatus } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";
const DailySchedule = () => { const rows = useVisitStore((state) => state.schedule); return <div><PageHeader eyebrow="Friday, 26 December 2026" title="Daily schedule" description="Keep your visits organised and your day moving." action={<Link className="button-primary" to="/schedule/add-client"><Plus size={15} />Add visit</Link>} /><section className="panel"><div className="panel-header"><div><h2>{rows.length} visits planned</h2><p>Your schedule for today</p></div><Link className="panel-link" to="/schedule/summary">Schedule summary →</Link></div><div className="table-wrap"><table className="data-table"><thead><tr><th>Time</th><th>Client</th><th>Purpose</th><th>Status</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.plannedTime}</strong></td><td><strong>{row.clientName}</strong><small>{row.address}</small></td><td>{row.purpose}</td><td><VisitStatus status={row.status} /></td></tr>)}</tbody></table></div></section></div>; };

export default DailySchedule;
