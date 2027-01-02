import { useState } from "react";
import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { ROLE_LABELS } from "../constants/app";
import { formatLongDate, getInitials } from "../utils/dateUtils";
import { NotificationBell } from "../components/common/NotificationBell";
import { SignOutConfirmationModal } from "../components/SignOutConfirmationModal";

const ManagerLayout = () => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const currentDate = formatLongDate(new Date());
  const userName = user?.name || "Manager";
  const userInitials = getInitials(user?.name, "MG");
  const userRoleLabel = user?.role ? ROLE_LABELS[user.role] : "Manager";
  const isAdmin = user?.role === "admin";

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      window.alert(
        (error as { message?: string }).message || "Please wait for data sync before signing out."
      );
    }
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar manager-sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">ƒ</span>
          <span>
            field<span>flow</span>
          </span>
        </div>
        <nav onClick={closeMenu}>
          <p className="nav-label">Management</p>
          <NavLink to="/manager/dashboard">
            <LayoutDashboard size={18} />
            Overview
          </NavLink>
          <NavLink to="/manager/team">
            <Users size={18} />
            Team activity
          </NavLink>
          <NavLink to="/manager/location">
            <Navigation size={18} />
            Live locations
          </NavLink>
          <NavLink to="/manager/visits">
            <MapPin size={18} />
            All visits
          </NavLink>
          <NavLink to="/manager/schedule">
            <CalendarDays size={18} />
            Team schedule
          </NavLink>
          <NavLink to="/manager/reports">
            <BarChart3 size={18} />
            Reports
          </NavLink>
          {isAdmin && (
            <>
              <p className="nav-label nav-label-spaced">Administration</p>
              <NavLink to="/admin/dashboard">
                <ShieldCheck size={18} />
                Admin console
              </NavLink>
              <NavLink to="/admin/users">
                <Users size={18} />
                Users &amp; roles
              </NavLink>
              <NavLink to="/admin/clients">
                <Building2 size={18} />
                Clients
              </NavLink>
              <NavLink to="/admin/settings">
                <Settings size={18} />
                Settings
              </NavLink>
              <NavLink to="/admin/audit-logs">
                <ClipboardCheck size={18} />
                Audit logs
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <button className="logout-button" onClick={() => setLogoutConfirmOpen(true)}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={closeMenu} />}
      <main className="main-content">
        <header className="top-header">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            {menuOpen ? <X /> : <Menu />}
          </button>
          <div>
            <p className="manager-date">{currentDate}</p>
          </div>
          <div className="header-right">
            <span className="sync-indicator">
              <span />
              Live data
            </span>
            <NotificationBell />
            <div className="top-user-card">
              <span className="header-avatar manager-avatar">{userInitials}</span>
              <span>
                <strong>{userName}</strong>
                <small>{userRoleLabel}</small>
              </span>
            </div>
            <button
              type="button"
              className="mobile-logout-btn"
              onClick={() => setLogoutConfirmOpen(true)}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>
        <section className="page-content">
          <Outlet />
        </section>
        <nav
          className={isAdmin ? "mobile-bottom-nav mobile-bottom-nav-admin" : "mobile-bottom-nav"}
          aria-label="Mobile navigation"
        >
          <NavLink to="/manager/dashboard">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/manager/team">
            <Users size={18} />
            <span>Team</span>
          </NavLink>
          <NavLink to="/manager/location">
            <Navigation size={18} />
            <span>Map</span>
          </NavLink>
          <NavLink to="/manager/visits">
            <MapPin size={18} />
            <span>Visits</span>
          </NavLink>
          <NavLink to="/manager/schedule">
            <CalendarDays size={18} />
            <span>Schedule</span>
          </NavLink>
          <NavLink to="/manager/reports">
            <BarChart3 size={18} />
            <span>Reports</span>
          </NavLink>
          {isAdmin && (
            <>
              <NavLink to="/admin/dashboard">
                <ShieldCheck size={18} />
                <span>Admin</span>
              </NavLink>
              <NavLink to="/admin/users">
                <Users size={18} />
                <span>Users</span>
              </NavLink>
              <NavLink to="/admin/clients">
                <Building2 size={18} />
                <span>Clients</span>
              </NavLink>
              <NavLink to="/admin/settings">
                <Settings size={18} />
                <span>Settings</span>
              </NavLink>
              <NavLink to="/admin/audit-logs">
                <ClipboardCheck size={18} />
                <span>Logs</span>
              </NavLink>
            </>
          )}
        </nav>
      </main>
      {logoutConfirmOpen && (
        <SignOutConfirmationModal
          onCancel={() => setLogoutConfirmOpen(false)}
          onConfirm={() => void handleLogout()}
        />
      )}
    </div>
  );
};

export default ManagerLayout;
