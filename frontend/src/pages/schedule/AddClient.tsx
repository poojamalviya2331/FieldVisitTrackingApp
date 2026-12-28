import { useEffect, useState } from "react";
import { CalendarDays, Check, ChevronDown, Clock3, MapPin, Plus, Save, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useVisitStore } from "../../store/visitStore";

const purposes = ["Product follow-up", "Order discussion", "Payment collection", "New account visit"];

const AddClient = () => {
  const addClient = useVisitStore((state) => state.addClient);
  const updateClient = useVisitStore((state) => state.updateClient);
  const schedule = useVisitStore((state) => state.schedule);
  const navigate = useNavigate();
  const location = useLocation();
  const editId = (location.state as { editId?: string } | null)?.editId;
  const editingClient = schedule.find((client) => client.id === editId);
  const [form, setForm] = useState(() => editingClient ? { clientName: editingClient.clientName, address: editingClient.address, plannedTime: editingClient.plannedTime, purpose: editingClient.purpose } : { clientName: "", address: "", plannedTime: "14:00", purpose: purposes[0] });
  const [customPurpose, setCustomPurpose] = useState("");
  const [purposeModalOpen, setPurposeModalOpen] = useState(false);
  const [purposeOpen, setPurposeOpen] = useState(false);
  const isEditing = Boolean(editId);
  const update = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const close = () => navigate(-1);
  const savePurpose = () => { if (!customPurpose.trim()) return; update("purpose", customPurpose.trim()); setCustomPurpose(""); setPurposeModalOpen(false); };
  const save = () => { if (!form.clientName.trim() || !form.address.trim() || !form.purpose.trim()) return; if (editId) updateClient(editId, form); else addClient({ id: `VIS-${Date.now()}`, ...form, status: "scheduled" }); close(); };
  useEffect(() => { const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { if (purposeModalOpen) setPurposeModalOpen(false); else if (purposeOpen) setPurposeOpen(false); else close(); } }; window.addEventListener("keydown", onKeyDown); return () => window.removeEventListener("keydown", onKeyDown); });
  return <div className="modal-page"><button className="modal-backdrop" aria-label="Close add client modal" onClick={close} /><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="add-client-title"><header className="modal-header"><div><h1 id="add-client-title">{isEditing ? "Edit Client" : "Add Client"}</h1></div><button className="modal-close" onClick={close} aria-label="Close"><X size={18} /></button></header><div className="modal-form"><div className="form-field full"><label htmlFor="client">Client name</label><input id="client" autoFocus placeholder="e.g. Aarav Enterprises" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} /></div><div className="form-grid"><div className="form-field"><label htmlFor="date">Visit date</label><div className="input-icon"><CalendarDays size={15} /><input id="date" type="date" defaultValue="2026-12-26" /></div></div><div className="form-field"><label htmlFor="time">Planned time</label><div className="input-icon"><Clock3 size={15} /><input id="time" type="time" value={form.plannedTime} onChange={(e) => update("plannedTime", e.target.value)} /></div></div></div><div className="form-field full"><label htmlFor="address">Client address</label><div className="input-icon"><MapPin size={15} /><input id="address" placeholder="Enter full visit address" value={form.address} onChange={(e) => update("address", e.target.value)} /></div></div><div className="form-field full"><label htmlFor="purpose">Visit purpose</label><div className="purpose-row"><div className="purpose-select"><button id="purpose" className="purpose-select-trigger" type="button" aria-haspopup="listbox" aria-expanded={purposeOpen} onClick={() => setPurposeOpen((open) => !open)}><span>{form.purpose}</span><ChevronDown size={16} /></button>{purposeOpen && <div className="purpose-options" role="listbox">{purposes.map((purpose) => <button type="button" role="option" aria-selected={form.purpose === purpose} className={form.purpose === purpose ? "purpose-option selected" : "purpose-option"} key={purpose} onClick={() => { update("purpose", purpose); setPurposeOpen(false); }}>{purpose}</button>)}{!purposes.includes(form.purpose) && <button type="button" role="option" className="purpose-option selected" onClick={() => setPurposeOpen(false)}>{form.purpose}</button>}</div>}</div><button className="button-quiet add-purpose-button" type="button" onClick={() => setPurposeModalOpen(true)}><Plus size={14} />Add purpose</button></div></div></div><footer className="modal-footer"><button className="button-quiet" onClick={close}>Cancel</button><button className="button-primary" onClick={save}><Save size={15} />{isEditing ? "Update visit" : "Save visit"}</button></footer></section>{purposeModalOpen && <div className="purpose-modal-overlay"><div className="purpose-modal" role="dialog" aria-modal="true" aria-labelledby="purpose-title"><div className="purpose-modal-header"><h2 id="purpose-title">Add purpose</h2><button className="modal-close" onClick={() => setPurposeModalOpen(false)} aria-label="Close purpose modal"><X size={17} /></button></div><div className="purpose-modal-body"><label htmlFor="custom-purpose">Purpose name</label><input id="custom-purpose" autoFocus placeholder="e.g. Contract renewal" value={customPurpose} onChange={(e) => setCustomPurpose(e.target.value)} /></div><div className="purpose-modal-footer"><button className="button-quiet" onClick={() => setPurposeModalOpen(false)}>Cancel</button><button className="button-primary" onClick={savePurpose}><Check size={15} />Add purpose</button></div></div></div>}</div>;
};

export default AddClient;
