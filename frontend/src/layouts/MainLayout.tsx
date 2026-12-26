import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

const MainLayout = () => {
  const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate();

    const handleLogout = () => {
    logout();
    navigate("/login");
    };

  return (
    <div className="app-layout">

      <aside className="sidebar">
        <h2>Field Tracker</h2>

        <nav>
          <NavLink to="/dashboard">Dashboard</NavLink>

          <NavLink to="/schedule">Daily Schedule</NavLink>

          <NavLink to="/schedule/add-client">
            Add Client
          </NavLink>

          <NavLink to="/schedule/summary">
            Schedule Summary
          </NavLink>

          <NavLink to="/visits">Visit Tracking</NavLink>

          <NavLink to="/visits/active">
            Active Journey
          </NavLink>

          <NavLink to="/summary">Daily Summary</NavLink>

          <NavLink to="/sync-status">Sync Status</NavLink>
        </nav>

        <button onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="main-content">
        <header className="top-header">
          <h3>Employee Field Visit App</h3>
          <span>Employee Portal</span>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>

    </div>
  );
};

export default MainLayout;