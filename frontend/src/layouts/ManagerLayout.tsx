import { useState } from "react";
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Users,
  X,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { ROLE_LABELS } from "../constants/app";
import { formatLongDate, getInitials } from "../utils/dateUtils";

const ManagerLayout = () => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const currentDate = formatLongDate(new Date());
  const userName = user?.name || "Manager";
  const userInitials = getInitials(user?.name, "MG");
  const userRoleLabel = user?.role ? ROLE_LABELS[user.role] : "Manager";

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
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
        </nav>
        <div className="sidebar-bottom">
          <button className="logout-button" onClick={handleLogout}>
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
            <div className="top-user-card">
              <span className="header-avatar manager-avatar">{userInitials}</span>
              <span>
                <strong>{userName}</strong>
                <small>{userRoleLabel}</small>
              </span>
            </div>
          </div>
        </header>
        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
};

export default ManagerLayout;
