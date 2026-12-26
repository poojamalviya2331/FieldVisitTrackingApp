import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import type { EmployeeRole } from "../types/auth.types";

const ProtectedRoute = ({ roles }: { roles?: EmployeeRole[] }) => {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (roles && (!user || !roles.includes(user.role))) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
};

export default ProtectedRoute;
