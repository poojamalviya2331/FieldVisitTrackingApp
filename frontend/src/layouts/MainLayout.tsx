import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { BarChart3, CalendarDays, LayoutDashboard, LogOut, MapPin, Menu, Navigation, Plus, RefreshCw, Route, X } from "lucide-react";
import { useState } from "react";

const MainLayout = () => {
  const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
    logout();
    navigate("/login");
    };

  const pageName = location.pathname === "/dashboard" ? "Overview" : location.pathname.includes("schedule") ? "Schedule" : location.pathname.includes("visit") ? "Visits" : location.pathname.includes("summary") ? "Reports" : "Sync centre";
  const closeMenu = () => setMenuOpen(false);
  return (
    <div className="app-layout">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><span className="brand-mark"><Route size={19} /></span><span>field<span>flow</span></span></div>
        <div className="workspace"><span className="workspace-avatar">PM</span><span><strong>Pooja Malviya</strong><small>Field executive</small></span></div>
        <p className="nav-label">Workspace</p>
        <nav onClick={closeMenu}>
          <NavLink to="/dashboard"><LayoutDashboard size={18} />Overview</NavLink>
          <NavLink to="/schedule"><CalendarDays size={18} />Daily schedule</NavLink>
          <NavLink to="/schedule/add-client"><Plus size={18} />Add client</NavLink>
          <NavLink to="/visits"><MapPin size={18} />Visit tracking</NavLink>
          <NavLink to="/visits/active"><Navigation size={18} />Active journey</NavLink>
          <p className="nav-label nav-label-spaced">Insights</p>
          <NavLink to="/summary"><BarChart3 size={18} />Daily summary</NavLink>
          <NavLink to="/sync-status"><RefreshCw size={18} />Sync centre</NavLink>
        </nav>
        <div className="sidebar-bottom"><div className="offline-pill"><span />Offline-ready</div><button className="logout-button" onClick={handleLogout}><LogOut size={17} />Sign out</button></div>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={closeMenu} />}
      <main className="main-content">
        <header className="top-header">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X /> : <Menu />}</button>
          <div><p className="top-eyebrow">Field operations / {pageName}</p><h3>{pageName}</h3></div>
          <div className="header-right"><span className="sync-indicator"><span />All changes synced</span><span className="header-date">Friday, 26 Dec 2026</span><span className="header-avatar">PM</span></div>
        </header>
        <section className="page-content">
          <Outlet />
        </section>
      </main>

    </div>
  );
};

export default MainLayout;
