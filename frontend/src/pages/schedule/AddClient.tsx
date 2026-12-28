import { useEffect, useState } from "react";
import { CalendarDays, Check, ChevronDown, Clock3, MapPin, Plus, Save, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useVisitStore } from "../../store/visitStore";
import { ValidationModal } from "../../components/ValidationModal";

type PurposeOption = { name: string; category: string };
const purposeStorageKey = "fieldflow-purpose-options";
const defaultPurposeOptions: PurposeOption[] = [{ name: "Product follow-up", category: "Sales" }, { name: "Order discussion", category: "Sales" }, { name: "Payment collection", category: "Collection" }, { name: "New account visit", category: "Account Management" }];
const purposeCategories = ["Sales", "Collection", "Account Management", "Relationship", "Other"];
const formatDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const formatTime = (date: Date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
const defaultVisitDate = formatDate(new Date());
const toMinutes = (time: string) => { const [hours, minutes] = time.split(":").map(Number); return hours * 60 + minutes; };

const AddClient = () => {
  const addClient = useVisitStore((state) => state.addClient);
  const updateClient = useVisitStore((state) => state.updateClient);
  const schedule = useVisitStore((state) => state.schedule);
  const navigate = useNavigate();
  const location = useLocation();
  const editId = (location.state as { editId?: string } | null)?.editId;
  const editingClient = schedule.find((client) => client.id === editId);
  const [purposeOptions, setPurposeOptions] = useState<PurposeOption[]>(() => { try { const saved = window.localStorage.getItem(purposeStorageKey); return saved ? JSON.parse(saved) as PurposeOption[] : defaultPurposeOptions; } catch { return defaultPurposeOptions; } });
  const initialCategory = purposeOptions.find((option) => option.name === editingClient?.purpose)?.category ?? "Sales";
  const [form, setForm] = useState(() => editingClient ? { clientName: editingClient.clientName, address: editingClient.address, visitDate: editingClient.visitDate ?? defaultVisitDate, plannedTime: editingClient.plannedTime, purpose: editingClient.purpose } : { clientName: "", address: "", visitDate: defaultVisitDate, plannedTime: "14:00", purpose: defaultPurposeOptions[0].name });
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [customPurpose, setCustomPurpose] = useState("");
  const [purposeModalOpen, setPurposeModalOpen] = useState(false);
  const [purposeOpen, setPurposeOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [timeError, setTimeError] = useState("");
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [now, setNow] = useState(() => new Date());
  const isEditing = Boolean(editId);
  const update = (key: string, value: string) => { setForm((current) => ({ ...current, [key]: value })); if (key === "visitDate" || key === "plannedTime") setTimeError(""); };
  const close = () => navigate(-1);
  const categoryOptions = purposeOptions.filter((option) => option.category === selectedCategory);
  const selectCategory = (category: string) => { setSelectedCategory(category); const firstPurpose = purposeOptions.find((option) => option.category === category); if (firstPurpose) update("purpose", firstPurpose.name); else update("purpose", ""); };
  const savePurpose = () => { const name = customPurpose.trim(); if (!name) { setValidationMessages(["Enter purpose name"]); return; } const nextOptions = purposeOptions.some((option) => option.name.toLowerCase() === name.toLowerCase()) ? purposeOptions : [...purposeOptions, { name, category: selectedCategory }]; setPurposeOptions(nextOptions); window.localStorage.setItem(purposeStorageKey, JSON.stringify(nextOptions)); update("purpose", name); setCustomPurpose(""); setPurposeModalOpen(false); setPurposeOpen(false); };
  const save = () => {
    const missingFields = [!form.clientName.trim() && "Client name", !form.visitDate && "Visit date", !form.plannedTime && "Planned time", !form.address.trim() && "Client address", !form.purpose.trim() && "Visit purpose"].filter(Boolean);
    if (missingFields.length) { setValidationMessages(missingFields.map((field) => `Enter ${field}`)); return; }
    const today = formatDate(now);
    const currentTime = formatTime(now);
    if (form.visitDate < today) { setTimeError("Past dates cannot be scheduled."); return; }
    if (form.visitDate === today && form.plannedTime < currentTime) { setTimeError("Past times cannot be scheduled for today."); return; }
    const plannedMinutes = toMinutes(form.plannedTime);
    const conflict = schedule.find((visit) => { if (visit.id === editId || (visit.visitDate ?? defaultVisitDate) !== form.visitDate) return false; const existingMinutes = toMinutes(visit.plannedTime); return Math.abs(plannedMinutes - existingMinutes) <= 30; });
    if (conflict) { setTimeError(`This slot is unavailable. It is within 30 minutes of the ${conflict.plannedTime} meeting.`); return; }
    if (editId) updateClient(editId, form); else addClient({ id: `VIS-${Date.now()}`, ...form, status: "scheduled" });
    close();
  };
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 30000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") { if (purposeModalOpen) setPurposeModalOpen(false); else if (categoryOpen) setCategoryOpen(false); else if (purposeOpen) setPurposeOpen(false); else close(); } }; window.addEventListener("keydown", onKeyDown); return () => window.removeEventListener("keydown", onKeyDown); });

  return <div className="modal-page"><button className="modal-backdrop" aria-label="Close add client modal" onClick={close} /><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="add-client-title"><header className="modal-header"><div><h1 id="add-client-title">{isEditing ? "Edit Client" : "Add Client"}</h1></div><button className="modal-close" onClick={close} aria-label="Close"><X size={18} /></button></header><div className="modal-form"><div className="form-field full"><label htmlFor="client">Client name<span className="required-mark">*</span></label><input id="client" autoFocus placeholder="e.g. Aarav Enterprises" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} /></div><div className="form-grid"><div className="form-field"><label htmlFor="date">Visit date<span className="required-mark">*</span></label><div className="input-icon"><CalendarDays size={15} /><input id="date" type="date" min={formatDate(now)} value={form.visitDate} onChange={(e) => update("visitDate", e.target.value)} /></div></div><div className="form-field"><label htmlFor="time">Planned time<span className="required-mark">*</span></label><div className="input-icon"><Clock3 size={15} /><input id="time" type="time" min={form.visitDate === formatDate(now) ? formatTime(now) : undefined} value={form.plannedTime} aria-invalid={Boolean(timeError)} onChange={(e) => update("plannedTime", e.target.value)} /></div>{timeError && <small className="field-error" role="alert">{timeError}</small>}</div></div><div className="form-field full"><label htmlFor="address">Client address<span className="required-mark">*</span></label><div className="input-icon"><MapPin size={15} /><input id="address" placeholder="Enter full visit address" value={form.address} onChange={(e) => update("address", e.target.value)} /></div></div><div className="form-field full"><label>Visit purpose<span className="required-mark">*</span></label><div className="purpose-row"><div className="purpose-select category-select"><button type="button" className="purpose-select-trigger" aria-label="Purpose category" aria-haspopup="listbox" aria-expanded={categoryOpen} onClick={() => setCategoryOpen((open) => !open)}><span>{selectedCategory}</span><ChevronDown size={16} /></button>{categoryOpen && <div className="purpose-options category-options" role="listbox">{purposeCategories.map((category) => <button type="button" role="option" aria-selected={selectedCategory === category} className={selectedCategory === category ? "purpose-option selected" : "purpose-option"} key={category} onClick={() => { selectCategory(category); setCategoryOpen(false); }}>{category}</button>)}</div>}</div><div className="purpose-select"><button id="purpose" className="purpose-select-trigger" type="button" aria-haspopup="listbox" aria-expanded={purposeOpen} onClick={() => setPurposeOpen((open) => !open)}><span>{form.purpose || "Select purpose"}</span><ChevronDown size={16} /></button>{purposeOpen && <div className="purpose-options" role="listbox">{categoryOptions.map((option) => <button type="button" role="option" aria-selected={form.purpose === option.name} className={form.purpose === option.name ? "purpose-option selected" : "purpose-option"} key={option.name} onClick={() => { update("purpose", option.name); setPurposeOpen(false); }}>{option.name}</button>)}{!categoryOptions.length && <div className="purpose-category-empty">No purpose in this category yet.</div>}</div>}</div><button className="button-quiet add-purpose-button" type="button" onClick={() => setPurposeModalOpen(true)}><Plus size={14} />Add purpose</button></div></div></div><footer className="modal-footer"><button className="button-quiet" onClick={close}>Cancel</button><button className="button-primary" onClick={save}><Save size={15} />{isEditing ? "Update visit" : "Save visit"}</button></footer></section>{purposeModalOpen && <div className="purpose-modal-overlay"><div className="purpose-modal" role="dialog" aria-modal="true" aria-labelledby="purpose-title"><div className="purpose-modal-header"><h2 id="purpose-title">Add purpose</h2><button className="modal-close" onClick={() => setPurposeModalOpen(false)} aria-label="Close purpose modal"><X size={17} /></button></div><div className="purpose-modal-body"><label htmlFor="custom-purpose">Purpose name</label><input id="custom-purpose" autoFocus placeholder="e.g. Contract renewal" value={customPurpose} onChange={(e) => setCustomPurpose(e.target.value)} /><small className="purpose-category-hint">Adding under: {selectedCategory}</small></div><div className="purpose-modal-footer"><button className="button-quiet" onClick={() => setPurposeModalOpen(false)}>Cancel</button><button className="button-primary" onClick={savePurpose}><Check size={15} />Add purpose</button></div></div></div>}{validationMessages.length > 0 && <ValidationModal messages={validationMessages} onClose={() => setValidationMessages([])} />}</div>;
};

export default AddClient;






