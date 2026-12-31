/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Clock3, MapPin, Navigation, Play, Users } from "lucide-react";

export const statusLabels: Record<string, string> = { scheduled: "Scheduled", traveling: "Traveling", reached: "Reached", meeting: "In meeting", completed: "Completed" };
export const statusClass = (status: string) => `status status-${status}`;

export const PageHeader = ({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) => <div className="page-header"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p className="page-description">{description}</p>}</div>{action && <div className="page-actions">{action}</div>}</div>;
export const StatCard = ({ label, value, hint, tone = "blue", icon }: { label: string; value: string | number; hint?: string; tone?: string; icon?: ReactNode }) => <div className={`stat-card stat-${tone}`}><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong>{hint && <small>{hint}</small>}</div>;
export const VisitStatus = ({ status }: { status: string }) => <span className={statusClass(status)}><span className="status-dot" />{statusLabels[status] ?? status}</span>;
export const EmptyState = ({ title, text, action }: { title: string; text: string; action?: ReactNode }) => <div className="empty-state"><div className="empty-icon"><MapPin size={20} /></div><h3>{title}</h3><p>{text}</p>{action}</div>;
export const IconLabel = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => <span className="icon-label">{icon}{children}</span>;
export const QuickAction = ({ icon, title, text, to }: { icon: ReactNode; title: string; text: string; to: string }) => <Link className="quick-action" to={to}><span className="quick-icon">{icon}</span><span><strong>{title}</strong><small>{text}</small></span><ArrowUpRight size={17} /></Link>;
export const JourneyIcon = ({ type }: { type: "done" | "current" | "next" }) => <span className={`journey-icon journey-${type}`}>{type === "done" ? <Check size={13} /> : type === "current" ? <Play size={12} fill="currentColor" /> : <Clock3 size={14} />}</span>;
export { MapPin, Navigation, Users };
