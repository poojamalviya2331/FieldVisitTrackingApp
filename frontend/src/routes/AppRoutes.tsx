import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "../pages/auth/Login";
import Dashboard from "../pages/dashboard/Dashboard";

import DailySchedule from "../pages/schedule/DailySchedule";
import AddClient from "../pages/schedule/AddClient";
import ScheduleSummary from "../pages/schedule/ScheduleSummary";

import VisitTracking from "../pages/visits/VisitTracking";
import ActiveJourney from "../pages/visits/ActiveJourney";

import DailySummary from "../pages/summary/DailySummary";
import SyncStatus from "../pages/sync/SyncStatus";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";
import NotFound from "../pages/NotFound";

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}
        <Route path="/login" element={<Login />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>

            <Route
              path="/"
              element={<Navigate to="/dashboard" replace />}
            />

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            <Route
              path="/schedule"
              element={<DailySchedule />}
            />

            <Route
              path="/schedule/add-client"
              element={<AddClient />}
            />

            <Route
              path="/schedule/summary"
              element={<ScheduleSummary />}
            />

            <Route
              path="/visits"
              element={<VisitTracking />}
            />

            <Route
              path="/visits/active"
              element={<ActiveJourney />}
            />

            <Route
              path="/summary"
              element={<DailySummary />}
            />

            <Route
              path="/sync-status"
              element={<SyncStatus />}
            />

          </Route>
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;