import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ClipboardList, ExternalLink, Plus, Search, Send, UserRound } from "lucide-react";
import { PageHeader } from "../../components/ui";
import { CustomDropdown } from "../../components/CustomDropdown";
import { ValidationModal } from "../../components/ValidationModal";
import { useAuthStore } from "../../store/authStore";
import { useTaskStore } from "../../store/taskStore";
import { useVisitStore } from "../../store/visitStore";
import type { EmployeeDirectoryEntry, TaskPriority } from "../../types/task.types";
import { fieldService } from "../../services/api/fieldService";

const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };

interface TaskDropdownProps {
  label: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string; id?: string; name?: string }[];
  required?: boolean;
  onChange: (value: string) => void;
}

const TaskDropdown = ({ label, value, placeholder, options, required, onChange }: TaskDropdownProps) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value)?.label;
  return <div className="form-field task-dropdown-field"><label>{label}{required && <span className="required-mark">*</span>}</label><div className="task-dropdown"><button type="button" className="task-dropdown-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)}><span>{selected ?? placeholder}</span><ChevronDown size={16} /></button>{open && <div className="task-dropdown-options" role="listbox">{options.map((option) => <button type="button" role="option" aria-selected={value === option.value} className={value === option.value ? "task-dropdown-option selected" : "task-dropdown-option"} key={option.value} onClick={() => { onChange(option.value); setOpen(false); }}>{option.label}</button>)}</div>}</div></div>;
};

interface TaskAssignmentModalProps {
  employees: EmployeeDirectoryEntry[];
  clients: { value: string; label: string; id: string; name: string }[];
  assignedTo: string;
  clientId: string;
  title: string;
  dueDate: string;
  instructions: string;
  priority: TaskPriority;
  externalLink: string;
  validationMessages: string[];
  onAssignedToChange: (value: string) => void;
  onClientChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
  onInstructionsChange: (value: string) => void;
  onPriorityChange: (value: TaskPriority) => void;
  onExternalLinkChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  onValidationClose: () => void;
}

  const TaskAssignmentModal = ({ employees, clients, assignedTo, clientId, title, dueDate, instructions, priority, externalLink, validationMessages, onAssignedToChange, onClientChange, onTitleChange, onDueDateChange, onInstructionsChange, onPriorityChange, onExternalLinkChange, onClose, onSubmit, onValidationClose }: TaskAssignmentModalProps) => <div className="task-modal-overlay"><section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="assign-task-title"><header><div><h2 id="assign-task-title">Assign task</h2></div><button type="button" className="modal-close" onClick={onClose} aria-label="Close">×</button></header><div className="task-form"><div className="task-form-grid"><TaskDropdown label="Assign to" required value={assignedTo} placeholder="Select employee" options={employees.map((employee) => ({ value: employee.id, label: employee.name }))} onChange={onAssignedToChange} /><TaskDropdown label="Client" required value={clientId} placeholder="Select client" options={clients} onChange={onClientChange} /><div className="form-field"><label htmlFor="task-title-responsive">Task title<span className="required-mark">*</span></label><input id="task-title-responsive" value={title} onChange={(event) => onTitleChange(event.target.value)} /></div><div className="form-field"><label htmlFor="task-due-date-responsive">Due date<span className="required-mark">*</span></label><input id="task-due-date-responsive" type="date" min={today()} value={dueDate} onChange={(event) => onDueDateChange(event.target.value)} /></div></div><div className="form-field"><label htmlFor="task-instructions-responsive">Instructions<span className="required-mark">*</span></label><textarea id="task-instructions-responsive" placeholder="Explain what the employee should do for this client..." value={instructions} onChange={(event) => onInstructionsChange(event.target.value)} /></div><div className="task-form-grid"><TaskDropdown label="Priority" value={priority} placeholder="Select priority" options={[{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }]} onChange={(value) => onPriorityChange(value as TaskPriority)} /><div className="form-field"><label htmlFor="task-link-responsive">External platform link <span>(optional)</span></label><input id="task-link-responsive" type="url" placeholder="https://..." value={externalLink} onChange={(event) => onExternalLinkChange(event.target.value)} /></div></div></div><footer><button type="button" className="button-quiet" onClick={onClose}>Cancel</button><button type="button" className="button-primary" onClick={onSubmit}><Send size={15} />Assign task</button></footer></section>{validationMessages.length > 0 && <ValidationModal messages={validationMessages} onClose={onValidationClose} />}</div>;

const TaskPagination = ({ page, pageCount, pageSize, onPageChange, onPageSizeChange }: { page: number; pageCount: number; pageSize: number; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void }) => <div className="enhanced-pagination"><label>Rows per page<CustomDropdown ariaLabel="Rows per page" value={String(pageSize)} options={[{ value: "5", label: "5" }, { value: "10", label: "10" }, { value: "20", label: "20" }]} onChange={(value) => onPageSizeChange(Number(value))} /></label><div className="enhanced-pagination-controls"><button type="button" disabled={page === 1} onClick={() => onPageChange(Math.max(1, page - 1))} aria-label="Previous page"><ChevronLeft size={16} /></button><button type="button" className="active">{page}</button><button type="button" disabled={page === pageCount} onClick={() => onPageChange(Math.min(pageCount, page + 1))} aria-label="Next page"><ChevronRight size={16} /></button></div></div>;

const Tasks = () => {
  const user = useAuthStore((state) => state.user);
  const schedule = useVisitStore((state) => state.schedule);
  const tasks = useTaskStore((state) => state.tasks);
  const addTask = useTaskStore((state) => state.addTask);
  const [formOpen, setFormOpen] = useState(false);
  const [assignedTo, setAssignedTo] = useState("");
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("Send proposal to client");
  const [instructions, setInstructions] = useState("");
  const [dueDate, setDueDate] = useState(today());
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [externalLink, setExternalLink] = useState("");
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [employees, setEmployees] = useState<EmployeeDirectoryEntry[]>([]);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState<"task" | "client" | "employee">("task");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const currentUserId = user?.id ?? "EMP001";
  const employeeName = (id: string) => employees.find((employee) => employee.id === id)?.name ?? "Unknown employee";
  const availableEmployees = employees.filter((employee) => employee.id !== currentUserId);
  const clientOptions = useMemo(() => schedule.map((client) => ({ id: client.id, name: client.clientName, value: client.id, label: client.clientName })), [schedule]);
  const allAssignedByMe = tasks.filter((task) => task.assignedBy === currentUserId);
  const filteredTasks = useMemo(() => { const query = search.trim().toLowerCase(); return allAssignedByMe.filter((task) => { const value = searchField === "task" ? `${task.title} ${task.instructions}` : searchField === "client" ? task.clientName : employeeName(task.assignedTo); return !query || value.toLowerCase().includes(query); }); }, [allAssignedByMe, search, searchField]);
  const taskPageCount = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const activeTaskPage = Math.min(page, taskPageCount);
  const assignedByMe = filteredTasks.slice((activeTaskPage - 1) * pageSize, activeTaskPage * pageSize);
  const taskPages = Array.from({ length: taskPageCount }, (_, index) => index + 1);
  const assignedToMe = tasks.filter((task) => task.assignedTo === currentUserId);
  useEffect(() => { void fieldService.listEmployees().then(setEmployees).catch(() => setEmployees([])); }, []);

  const resetForm = () => { setAssignedTo(""); setClientId(""); setTitle("Send proposal to client"); setInstructions(""); setDueDate(today()); setPriority("medium"); setExternalLink(""); setValidationMessages([]); };
  const closeForm = () => { setFormOpen(false); resetForm(); };
  const submit = () => {
    if (user?.role === "employee") return;
    const client = schedule.find((item) => item.id === clientId);
    const missingFields = [!assignedTo && "Assigned employee", !client && "Client", !title.trim() && "Task title", !dueDate && "Due date", !instructions.trim() && "Instructions"].filter(Boolean);
    if (missingFields.length) { setValidationMessages(missingFields.map((field) => `Enter ${field}`)); return; }
    if (!client) return;
    addTask({ id: `TASK-${Date.now()}`, assignedBy: currentUserId, assignedTo, clientId, clientName: client.clientName, title: title.trim(), instructions: instructions.trim(), dueDate, priority, externalLink: externalLink.trim(), status: "assigned", createdAt: new Date().toISOString() });
    closeForm();
  };
  if (formOpen) return <TaskAssignmentModal employees={availableEmployees} clients={clientOptions} assignedTo={assignedTo} clientId={clientId} title={title} dueDate={dueDate} instructions={instructions} priority={priority} externalLink={externalLink} validationMessages={validationMessages} onAssignedToChange={setAssignedTo} onClientChange={setClientId} onTitleChange={setTitle} onDueDateChange={setDueDate} onInstructionsChange={setInstructions} onPriorityChange={setPriority} onExternalLinkChange={setExternalLink} onClose={closeForm} onSubmit={submit} onValidationClose={() => setValidationMessages([])} />;

  return <div className="tasks-page">
    <PageHeader title="Tasks" action={user && user.role !== "employee" ? <button className="button-primary" onClick={() => setFormOpen(true)}><Plus size={15} />Assign task</button> : undefined} />
    <div className="task-stats"><div className="task-stat"><ClipboardList size={17} /><span><strong>{assignedByMe.length}</strong><small>Assigned by me</small></span></div><div className="task-stat"><UserRound size={17} /><span><strong>{assignedToMe.length}</strong><small>Assigned to me</small></span></div></div>
    <div className="summary-list-controls task-list-controls"><div className="summary-search"><Search size={15} /><input aria-label="Search tasks" placeholder="Search task or client" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div><TaskDropdown label="" value={searchField} placeholder="Search by" options={[{ value: "task", label: "Task" }, { value: "client", label: "Client name" }, { value: "employee", label: "Assigned employee" }]} onChange={(value) => { setSearchField(value as "task" | "client" | "employee"); setPage(1); }} /></div>
    <section className="panel tasks-panel"><div className="panel-header"><div><h2>Assigned tasks</h2><p>Tasks shared with other employees</p></div></div>{assignedByMe.length ? <div className="task-list">{assignedByMe.map((task) => <article className="task-card" key={task.id}><div className="task-card-header"><div><span className={`task-priority task-priority-${task.priority}`}>{task.priority}</span><h3>{task.title}</h3></div><span className="task-status">Assigned</span></div><p className="task-client">{task.clientName}</p><p className="task-instructions">{task.instructions}</p><div className="task-meta"><span>Assigned to <strong>{employeeName(task.assignedTo)}</strong></span><span>Due {task.dueDate}</span>{task.externalLink && <a href={task.externalLink} target="_blank" rel="noreferrer"><ExternalLink size={13} />Open external platform</a>}</div></article>)}</div> : <div className="empty-state"><div className="empty-icon"><Send size={20} /></div><h3>{filteredTasks.length ? "No tasks on this page" : "No tasks assigned yet"}</h3><button className="button-primary" onClick={() => setFormOpen(true)}><Plus size={15} />Assign task</button></div>}{filteredTasks.length > 0 && <div className="summary-pagination"><label>Rows per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option></select></label><div>{taskPages.map((pageNumber) => <button type="button" className={pageNumber === activeTaskPage ? "active" : ""} key={pageNumber} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}</div></div>}</section>
    {formOpen && <div className="task-modal-overlay"><section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="assign-task-title"><header><div><h2 id="assign-task-title">Assign task</h2></div><button type="button" className="modal-close" onClick={closeForm} aria-label="Close">×</button></header><div className="task-form"><div className="task-form-grid"><div className="form-field"><label htmlFor="task-assignee">Assign to<span className="required-mark">*</span></label><select id="task-assignee" value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)}><option value="">Select employee</option>{availableEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}</select></div><div className="form-field"><label htmlFor="task-client">Client<span className="required-mark">*</span></label><select id="task-client" value={clientId} onChange={(event) => setClientId(event.target.value)}><option value="">Select client</option>{clientOptions.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></div><div className="form-field"><label htmlFor="task-title">Task title<span className="required-mark">*</span></label><input id="task-title" value={title} onChange={(event) => setTitle(event.target.value)} /></div><div className="form-field"><label htmlFor="task-due-date">Due date<span className="required-mark">*</span></label><input id="task-due-date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div></div><div className="form-field"><label htmlFor="task-instructions">Instructions<span className="required-mark">*</span></label><textarea id="task-instructions" placeholder="Explain what the employee should do for this client..." value={instructions} onChange={(event) => setInstructions(event.target.value)} /></div><div className="task-form-grid"><div className="form-field"><label htmlFor="task-priority">Priority</label><select id="task-priority" value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div><div className="form-field"><label htmlFor="task-link">External platform link <span>(optional)</span></label><input id="task-link" type="url" placeholder="https://..." value={externalLink} onChange={(event) => setExternalLink(event.target.value)} /></div></div></div><footer><button type="button" className="button-quiet" onClick={closeForm}>Cancel</button><button type="button" className="button-primary" onClick={submit}><Send size={15} />Assign task</button></footer></section></div>}
    {filteredTasks.length > 0 && <TaskPagination page={activeTaskPage} pageCount={taskPageCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />}
    {validationMessages.length > 0 && <ValidationModal messages={validationMessages} onClose={() => setValidationMessages([])} />}
  </div>;
};

export default Tasks;
