import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { useAuthStore } from "../store/authStore";
import { useSyncStore } from "../store/syncStore";
import { useVisitStore } from "../store/visitStore";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { useLocationTracking } from "../hooks/useLocationTracking";
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  RefreshCw,
  Route,
  X,
} from "lucide-react";
import { useState } from "react";
import { ROLE_LABELS } from "../constants/app";
import { formatLongDate, getInitials, getTodayKey } from "../utils/dateUtils";
import { NotificationBell } from "../components/common/NotificationBell";
import { SignOutConfirmationModal } from "../components/SignOutConfirmationModal";

const MainLayout = () => {
  useNetworkStatus();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const isOnline = useSyncStore((state) => state.isOnline);
  const syncStatus = useSyncStore((state) => state.status);
  const pendingCount = useSyncStore((state) => state.pendingCount);
  const schedule = useVisitStore((state) => state.schedule);
  const activity = useVisitStore((state) => state.fieldActivity);
  const navigate = useNavigate();

  const todayDate = getTodayKey();
  const todaySchedule = schedule.filter((item) => item.visitDate === todayDate);
  const currentVisit =
    todaySchedule.find((item) => item.id === activity.currentClientId) ??
    todaySchedule.find((item) => item.status !== "completed");
  const currentStatus = currentVisit?.status ?? "idle";

  useLocationTracking(Boolean(user && activity.isActive), {
    employeeName: user?.name,
    managerId: user?.managerId ?? null,
    status: !activity.isActive
      ? "ended"
      : currentStatus === "completed" || currentStatus === "scheduled"
        ? "idle"
        : currentStatus,
    currentVisitId: currentVisit?.id ?? null,
  });
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      window.alert((error as { message?: string }).message || "Please wait for data sync before signing out.");
    }
  };
  const currentDate = formatLongDate(new Date());
  const userName = user?.name || "Field Executive";
  const userInitials = getInitials(user?.name, "FE");
  const userRoleLabel = user?.role ? ROLE_LABELS[user.role] : "Field executive";

  const syncLabel = !isOnline
    ? "Offline mode"
    : syncStatus === "syncing"
      ? "Syncing..."
      : pendingCount > 0
        ? `${pendingCount} pending`
        : "All changes synced";

  const closeMenu = () => setMenuOpen(false);
  const isAndroidApp = Capacitor.getPlatform() === "android";
  const modalFrom = (location.state as { from?: string } | null)?.from;
  return (
    <div className="app-layout">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">
            <Route size={19} />
          </span>
          <span>
            field<span>flow</span>
          </span>
        </div>
        <nav onClick={closeMenu}>
          <NavLink to="/dashboard">
            <LayoutDashboard size={18} />
            Overview
          </NavLink>
          <NavLink
            to="/schedule"
            end
            className={() =>
              modalFrom === "/schedule" || (location.pathname === "/schedule" && !modalFrom)
                ? "active"
                : ""
            }
          >
            <CalendarDays size={18} />
            Visit Schedule
          </NavLink>
          <NavLink
            to="/visits/active"
            className={() =>
              modalFrom === "/visits/active" ||
              (location.pathname === "/visits/active" && !modalFrom)
                ? "active"
                : ""
            }
          >
            <Navigation size={18} />
            Active journey
          </NavLink>
          <NavLink to="/visits/notes">
            <FileText size={18} />
            Visit notes
          </NavLink>
          <NavLink to="/tasks">
            <ClipboardList size={18} />
            Tasks
          </NavLink>
          <NavLink to="/summary">
            <BarChart3 size={18} />
            Daily summary
          </NavLink>
          <NavLink to="/sync-status">
            <RefreshCw size={18} />
            Sync centre
          </NavLink>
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
            <NavLink to="/sync-status" className="sync-indicator" title={syncLabel} aria-label={`Sync status: ${syncLabel}`}>
              <span
                style={!isOnline ? { background: "#d49a47" } : syncStatus === "error" ? { background: "#c95e52" } : undefined}
              />
              <RefreshCw size={14} className={`sync-mobile-icon${isAndroidApp ? " sync-mobile-icon-visible" : ""}`} />
              {!isAndroidApp && <span className="sync-label-text">{syncLabel}</span>}
            </NavLink>
            <NotificationBell />
            <div className="top-user-card">
              <span className="header-avatar">{userInitials}</span>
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
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <NavLink to="/dashboard">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/schedule"
            end
            className={() =>
              modalFrom === "/schedule" || (location.pathname === "/schedule" && !modalFrom)
                ? "active"
                : ""
            }
          >
            <CalendarDays size={18} />
            <span>Schedule</span>
          </NavLink>
          <NavLink
            to="/visits/active"
            className={() =>
              modalFrom === "/visits/active" ||
              (location.pathname === "/visits/active" && !modalFrom)
                ? "active"
                : ""
            }
          >
            <Navigation size={18} />
            <span>Journey</span>
          </NavLink>
          <NavLink to="/visits/notes">
            <FileText size={18} />
            <span>Notes</span>
          </NavLink>
          <NavLink to="/tasks">
            <ClipboardList size={18} />
            <span>Tasks</span>
          </NavLink>
          <NavLink to="/summary">
            <BarChart3 size={18} />
            <span>Summary</span>
          </NavLink>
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

export default MainLayout;
