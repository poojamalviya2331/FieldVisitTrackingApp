import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/auth/Login";
import VerifyEmail from "../pages/auth/VerifyEmail";
import Dashboard from "../pages/dashboard/Dashboard";

import DailySchedule from "../pages/schedule/DailySchedule";
import AddClient from "../pages/schedule/AddClient";
import ScheduleSummary from "../pages/schedule/ScheduleSummary";

import VisitTracking from "../pages/visits/VisitTracking";
import ActiveJourney from "../pages/visits/ActiveJourney";
import VisitNotes from "../pages/visits/VisitNotes";

import DailySummary from "../pages/summary/DailySummary";
import MeetingReport from "../pages/summary/MeetingReport";
import SyncStatus from "../pages/sync/SyncStatus";
import Tasks from "../pages/tasks/Tasks";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";
import NotFound from "../pages/NotFound";
import ManagerLayout from "../layouts/ManagerLayout";
import ManagerDashboard from "../pages/manager/ManagerDashboard";
import {
  ManagerReports,
  ManagerSchedule,
  ManagerTeam,
  ManagerVisits,
} from "../pages/manager/ManagerPages";
import ManagerEmployeeReports from "../pages/manager/ManagerEmployeeReports";
import ManagerLocation from "../pages/manager/ManagerLocation";
import {
  AdminAuditLogs,
  AdminClients,
  AdminDashboard,
  AdminSettings,
  AdminUsers,
} from "../pages/admin/AdminPages";
import { useAuthStore } from "../store/authStore";
import { getDefaultRouteForRole, ROUTES } from "../constants/routes";

const RoleHomeRedirect = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
};

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Root redirects based on authenticated role */}
        <Route path="/" element={<RoleHomeRedirect />} />

        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        {/* Employee Protected Routes */}
        <Route element={<ProtectedRoute roles={["employee"]} />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/schedule" element={<DailySchedule />} />
            <Route path="/schedule/add-client" element={<AddClient />} />
            <Route path="/schedule/summary" element={<ScheduleSummary />} />
            <Route path="/visits" element={<VisitTracking />} />
            <Route path="/visits/active" element={<ActiveJourney />} />
            <Route path="/visits/notes" element={<VisitNotes />} />
            <Route path="/summary" element={<DailySummary />} />
            <Route path="/summary/report/:noteId" element={<MeetingReport />} />
            <Route path="/sync-status" element={<SyncStatus />} />
            <Route path="/tasks" element={<Tasks />} />
          </Route>
        </Route>

        {/* Manager / Admin Protected Routes */}
        <Route element={<ProtectedRoute roles={["manager", "admin"]} />}>
          <Route element={<ManagerLayout />}>
            <Route path="/manager" element={<Navigate to="/manager/dashboard" replace />} />
            <Route path="/manager/dashboard" element={<ManagerDashboard />} />
            <Route path="/manager/team" element={<ManagerTeam />} />
            <Route path="/manager/location" element={<ManagerLocation />} />
            <Route path="/manager/visits" element={<ManagerVisits />} />
            <Route path="/manager/schedule" element={<ManagerSchedule />} />
            <Route path="/manager/reports" element={<ManagerReports />} />
            <Route path="/manager/reports/:employeeId" element={<ManagerEmployeeReports />} />
            <Route path="/manager/reports/:employeeId/:noteId" element={<MeetingReport />} />
          </Route>
        </Route>

        {/* Admin-Only Protected Routes */}
        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route element={<ManagerLayout />}>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/clients" element={<AdminClients />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
          </Route>
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;
