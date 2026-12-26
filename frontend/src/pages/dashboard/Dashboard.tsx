import { CalendarCheck2, Clock3, MapPin, Plus, TrendingUp, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, QuickAction, StatCard, VisitStatus } from "../../components/ui";

const visits = [
  { time: "09:00 AM", name: "Aarav Enterprises", address: "14, Industrial Estate, Indore", status: "completed" },
  { time: "11:30 AM", name: "Kavya Retail Store", address: "MG Road, Vijay Nagar", status: "meeting" },
  { time: "02:00 PM", name: "Sharma Distributors", address: "Scheme No. 54, Indore", status: "scheduled" },
  { time: "04:30 PM", name: "Narmada Traders", address: "Rau Main Road, Indore", status: "scheduled" },
];

const Dashboard = () => <div>
  <PageHeader eyebrow="Friday, 26 December 2026" title="Good morning, Pooja" description="Here is what your field day looks like." action={<Link className="button-primary" to="/schedule/add-client"><Plus size={15} />Add a client</Link>} />
  <div className="stat-grid"><StatCard label="Today's visits" value="4" hint="2 completed · 2 upcoming" tone="blue" icon={<MapPin size={15} />} /><StatCard label="Completion rate" value="50%" hint="+12% from yesterday" tone="lime" icon={<TrendingUp size={15} />} /><StatCard label="Time in field" value="3h 20m" hint="Since 09:00 AM" tone="orange" icon={<Clock3 size={15} />} /><StatCard label="Clients visited" value="12" hint="This month" tone="teal" icon={<Users size={15} />} /></div>
  <div className="content-grid"><section className="panel"><div className="panel-header"><div><h2>Today's schedule</h2><p>Friday, 26 December · 4 planned visits</p></div><Link className="panel-link" to="/schedule">View schedule →</Link></div><div className="visit-list">{visits.map((visit) => <div className="visit-row" key={visit.name}><span className="visit-time">{visit.time}</span><span><p className="client-name">{visit.name}</p><small className="client-address">{visit.address}</small></span><VisitStatus status={visit.status} /></div>)}</div></section><section className="panel"><div className="panel-header"><div><h2>Quick actions</h2><p>Common field tasks</p></div></div><div className="quick-actions"><QuickAction icon={<CalendarCheck2 size={16} />} title="Start your journey" text="Begin today's field activity" to="/visits/active" /><QuickAction icon={<Plus size={16} />} title="Add a client" text="Create a new visit plan" to="/schedule/add-client" /><QuickAction icon={<TrendingUp size={16} />} title="View daily summary" text="Review your performance" to="/summary" /></div><div className="notice"><span>✦</span><div><strong>You're all caught up</strong>All visit records are synced to the server.</div></div></section></div>
</div>;

export default Dashboard;
