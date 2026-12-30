import { useEffect, useState, type ReactNode } from "react";
import { Check, MapPin, Navigation, Phone, Play, Timer, X, XCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { JourneyIcon, PageHeader, VisitStatus } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";
import type { VisitStatus as VisitState } from "../../types/visit.types";

const ActiveJourney = () => {
  const allVisits = useVisitStore((state) => state.schedule);
  const activity = useVisitStore((state) => state.fieldActivity);
  const startFieldActivity = useVisitStore((state) => state.startFieldActivity);
  const endFieldActivityStore = useVisitStore((state) => state.endFieldActivity);
  const markReturnReached = useVisitStore((state) => state.markReturnReached);
  const addDailyNote = useVisitStore((state) => state.addDailyNote);
  const setCurrentClient = useVisitStore((state) => state.setCurrentClient);
  const updateClientStatus = useVisitStore((state) => state.updateClientStatus);
  const navigate = useNavigate();
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const schedule = allVisits.filter((item) => item.visitDate === todayDate);
  const current = schedule.find((item) => item.id === activity.currentClientId) ?? schedule.find((item) => item.status !== "completed");
  const allCompleted = schedule.length > 0 && schedule.every((item) => item.status === "completed");
  const status = current?.status ?? (allCompleted ? "completed" : "scheduled");
  const hasNextClient = schedule.some((item) => item.status === "scheduled" && item.id !== current?.id);

  useEffect(() => { if (activity.isActive && !activity.currentClientId && current) setCurrentClient(current.id); }, [activity.isActive, activity.currentClientId, current, setCurrentClient]);
  const nextAction: Record<string, { label: string; icon: ReactNode; next: VisitState }> = { scheduled: { label: "Start travel", icon: <Navigation size={15} />, next: "traveling" }, traveling: { label: "Client reached", icon: <MapPin size={15} />, next: "reached" }, reached: { label: "Start meeting", icon: <Play size={15} fill="currentColor" />, next: "meeting" }, meeting: { label: "Complete visit", icon: <Check size={15} />, next: "completed" } };
  const advance = async () => { if (!activity.isActive) await startFieldActivity(); if (current) { await setCurrentClient(current.id); await updateClientStatus(current.id, nextAction[status]?.next ?? "traveling"); if (status === "meeting") navigate("/visits/notes", { state: { from: "/visits/active", clientId: current.id } }); } };
  const nextClient = () => { const next = schedule.find((item) => item.status === "scheduled"); if (next) { setCurrentClient(next.id); updateClientStatus(next.id, "traveling"); } };
  const finishReturn = (saveNote: boolean) => { if (saveNote && note.trim()) addDailyNote(note); markReturnReached(); setNote(""); setNoteOpen(false); };
  const returnToOffice = () => markReturnReached();
  const endFieldActivity = () => { endFieldActivityStore(); navigate("/dashboard", { state: { success: "Field activity ended successfully." } }); };

  if (!current && !activity.isActive) return <div><PageHeader title="Active journey" /><section className="panel"><div className="empty-state"><div className="empty-icon"><MapPin size={20} /></div><h3>Ready to start your field day?</h3><p>Your location will be captured while field activity is active.</p><button className="button-primary" onClick={() => startFieldActivity()}><Play size={15} fill="currentColor" />Start field activity</button></div></section></div>;

  return <div><PageHeader title="Active journey" action={<button className="button-quiet"><Phone size={14} />Contact support</button>} /><div className="content-grid"><section className="panel"><div className="panel-header"><div><h2>Current visit</h2></div><span className={activity.isActive ? "status status-meeting" : "status status-completed"}><span className="status-dot" />{activity.isActive ? "GPS active" : "Ended"}</span></div><div className="current-visit-card"><div className="current-visit-icon"><MapPin size={21} /></div><div><h3>{current?.clientName ?? "No active client"}</h3><p>{current?.address}</p><small>{current?.purpose}</small></div><VisitStatus status={status} /></div><div className="workflow-steps"><div className={status !== "scheduled" ? "step-done" : "step-current"}><span>1</span><b>Travel</b><small>Start travel</small></div><div className={status === "reached" || status === "meeting" || status === "completed" ? "step-done" : ""}><span>2</span><b>Reached</b><small>Arrival captured</small></div><div className={status === "meeting" || status === "completed" ? "step-done" : ""}><span>3</span><b>Meeting</b><small>Waiting time</small></div><div className={status === "completed" ? "step-done" : ""}><span>4</span><b>Complete</b><small>Outcome & remarks</small></div></div>{current && status !== "completed" && <button className="button-primary workflow-button" onClick={advance}>{nextAction[status].icon}{nextAction[status].label}</button>}{status === "completed" && <div className="next-actions">{hasNextClient && <button className="button-primary" onClick={nextClient}><Navigation size={15} />Next client</button>}<Link className="button-quiet" to="/schedule/add-client" state={{ from: "/visits/active" }}>+ Add unscheduled client</Link><button className="button-quiet return-inline-button" onClick={returnToOffice} disabled={activity.returnReached}><MapPin size={15} />{activity.returnReached ? "Return reached" : "Return to office"}</button>{activity.returnReached && <button className="button-primary" onClick={endFieldActivity}><XCircle size={15} />End field activity</button>}</div>}</section><section className="panel"><div className="panel-header"><div><h2>Journey route</h2><p>{schedule.filter((item) => item.status === "completed").length} of {schedule.length} visits completed</p></div></div><div className="journey">{schedule.map((item) => <div className="journey-step" key={item.id}><JourneyIcon type={item.status === "completed" ? "done" : item.id === current?.id ? "current" : "next"} /><div><h3>{item.clientName}</h3><p>{item.plannedTime} Â· {item.address}</p><p className="journey-meta"><VisitStatus status={item.status} /></p></div></div>)}</div><div className="return-office"><small><Timer size={12} /> GPS tracking stops after ending field activity</small></div></section></div>{noteOpen && <div className="note-modal-overlay"><div className="note-modal" role="dialog" aria-modal="true" aria-labelledby="return-note-title"><div className="purpose-modal-header"><h2 id="return-note-title">Add return note</h2><button className="modal-close" onClick={() => setNoteOpen(false)} aria-label="Close"><X size={17} /></button></div><div className="purpose-modal-body"><label htmlFor="return-note">Today's note <span>(optional)</span></label><textarea id="return-note" autoFocus placeholder="Add any field update, issue or follow-up..." value={note} onChange={(event) => setNote(event.target.value)} /></div><div className="purpose-modal-footer"><button className="button-quiet" onClick={() => finishReturn(false)}>Skip</button><button className="button-primary" onClick={() => finishReturn(true)}><Check size={15} />Add note</button></div></div></div>}</div>;
};

export default ActiveJourney;


