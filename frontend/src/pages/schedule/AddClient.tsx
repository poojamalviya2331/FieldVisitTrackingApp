import { useEffect, useState } from "react";
import { CalendarDays, Clock3, MapPin, Save, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useVisitStore } from "../../store/visitStore";

const AddClient = () => {
  const addClient = useVisitStore((state) => state.addClient);
  const navigate = useNavigate();
  const [form, setForm] = useState({ clientName: "", address: "", plannedTime: "14:00", purpose: "Product follow-up" });
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const close = () => navigate(-1);
  const save = () => { if (!form.clientName.trim() || !form.address.trim()) return; addClient({ id: `VIS-${Date.now()}`, ...form, status: "scheduled" }); close(); };
  useEffect(() => { const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); }; window.addEventListener("keydown", onKeyDown); return () => window.removeEventListener("keydown", onKeyDown); });
  return <div className="modal-page"><button className="modal-backdrop" aria-label="Close add client modal" onClick={close} /><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="add-client-title"><header className="modal-header"><div><h1 id="add-client-title">Add Client</h1></div><button className="modal-close" onClick={close} aria-label="Close"><X size={18} /></button></header><div className="modal-form"><div className="form-field full"><label htmlFor="client">Client name</label><input id="client" autoFocus placeholder="e.g. Aarav Enterprises" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} /></div><div className="form-grid"><div className="form-field"><label htmlFor="date">Visit date</label><div className="input-icon"><CalendarDays size={15} /><input id="date" type="date" defaultValue="2026-12-26" /></div></div><div className="form-field"><label htmlFor="time">Planned time</label><div className="input-icon"><Clock3 size={15} /><input id="time" type="time" value={form.plannedTime} onChange={(e) => update("plannedTime", e.target.value)} /></div></div></div><div className="form-field full"><label htmlFor="address">Client address</label><div className="input-icon"><MapPin size={15} /><input id="address" placeholder="Enter full visit address" value={form.address} onChange={(e) => update("address", e.target.value)} /></div></div><div className="form-field full"><label htmlFor="purpose">Visit purpose</label><select id="purpose" value={form.purpose} onChange={(e) => update("purpose", e.target.value)}><option>Product follow-up</option><option>Order discussion</option><option>Payment collection</option><option>New account visit</option></select></div></div><footer className="modal-footer"><button className="button-quiet" onClick={close}>Cancel</button><button className="button-primary" onClick={save}><Save size={15} />Save visit</button></footer></section></div>;
};

export default AddClient;
