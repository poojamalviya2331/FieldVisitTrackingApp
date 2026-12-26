import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";

const AddClient = () => {
  const addClient = useVisitStore((state) => state.addClient);
  const navigate = useNavigate();
  const [form, setForm] = useState({ clientName: "", address: "", plannedTime: "14:00", purpose: "Product follow-up" });
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const save = () => { if (!form.clientName.trim() || !form.address.trim()) return; addClient({ id: `VIS-${Date.now()}`, ...form, status: "scheduled" }); navigate("/schedule"); };
  return <div><PageHeader eyebrow="Daily schedule" title="Add a client" description="Create a new visit and add it to today's route" action={<Link className="button-quiet" to="/schedule"><ArrowLeft size={15} />Back to schedule</Link>} /><section className="panel form-panel"><div className="form-grid"><div className="form-field full"><label htmlFor="client">Client name</label><input id="client" placeholder="e.g. Aarav Enterprises" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} /></div><div className="form-field"><label htmlFor="date">Visit date</label><input id="date" type="date" defaultValue="2026-12-26" /></div><div className="form-field"><label htmlFor="time">Planned time</label><input id="time" type="time" value={form.plannedTime} onChange={(e) => update("plannedTime", e.target.value)} /></div><div className="form-field full"><label htmlFor="address">Client address</label><input id="address" placeholder="Enter full visit address" value={form.address} onChange={(e) => update("address", e.target.value)} /></div><div className="form-field"><label htmlFor="purpose">Visit purpose</label><select id="purpose" value={form.purpose} onChange={(e) => update("purpose", e.target.value)}><option>Product follow-up</option><option>Order discussion</option><option>Payment collection</option><option>New account visit</option></select></div></div><div className="form-footer"><Link className="button-quiet" to="/schedule">Cancel</Link><button className="button-primary" type="button" onClick={save}><Save size={15} />Save visit</button></div></section></div>;
};

export default AddClient;
