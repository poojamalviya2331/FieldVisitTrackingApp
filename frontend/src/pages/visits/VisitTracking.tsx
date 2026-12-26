import { MapPin, Navigation, Play } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader, StatCard, VisitStatus } from "../../components/ui";
import { useVisitStore } from "../../store/visitStore";

const VisitTracking = () => {
  const schedule = useVisitStore((state) => state.schedule);
  const activity = useVisitStore((state) => state.fieldActivity);
  const startFieldActivity = useVisitStore((state) => state.startFieldActivity);
  const setCurrentClient = useVisitStore((state) => state.setCurrentClient);
  const navigate = useNavigate();
  const start = () => { startFieldActivity(); if (schedule[0]) setCurrentClient(schedule[0].id); navigate("/visits/active"); };
  return <div><PageHeader eyebrow="Field activity" title="Visit tracking" description="Start your field activity and record every visit step." action={activity.isActive ? <Link className="button-primary" to="/visits/active"><Navigation size={14} />Open active journey</Link> : <button className="button-primary" onClick={start}><Play size={14} fill="currentColor" />Start field activity</button>} /><div className="stat-grid"><StatCard label="Journey status" value={activity.isActive ? "Active" : "Ready"} hint={activity.isActive ? "GPS tracking is on" : "Location will be captured"} tone="lime" icon={<Navigation size={15} />} /><StatCard label="Next visit" value={schedule[0]?.plannedTime ?? "--:--"} hint={schedule[0]?.clientName ?? "No client selected"} tone="blue" icon={<MapPin size={15} />} /><StatCard label="Visits completed" value={`${schedule.filter((item) => item.status === "completed").length} / ${schedule.length}`} hint="Today" tone="teal" icon={<Play size={15} />} /></div><section className="panel"><div className="panel-header"><div><h2>Visit activity</h2><p>Update status as you move through the day</p></div></div><div className="visit-list">{schedule.slice(0, 4).map((visit) => <div className="visit-row" key={visit.id}><span className="visit-time">{visit.plannedTime}</span><span><p className="client-name">{visit.clientName}</p><small className="client-address">{visit.address}</small></span><VisitStatus status={visit.status} /></div>)}</div></section></div>;
};

export default VisitTracking;
