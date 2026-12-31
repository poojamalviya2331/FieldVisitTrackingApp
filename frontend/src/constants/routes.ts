import type { EmployeeRole } from "../types/auth.types";

export const ROUTES = {
  LOGIN: "/login",
  VERIFY_EMAIL: "/verify-email",

  // Employee Panel
  DASHBOARD: "/dashboard",
  SCHEDULE: "/schedule",
  ADD_CLIENT: "/schedule/add-client",
  SCHEDULE_SUMMARY: "/schedule/summary",
  VISITS: "/visits",
  ACTIVE_JOURNEY: "/visits/active",
  VISIT_NOTES: "/visits/notes",
  DAILY_SUMMARY: "/summary",
  MEETING_REPORT: "/summary/report/:noteId",
  SYNC_STATUS: "/sync-status",
  TASKS: "/tasks",

  // Manager Panel
  MANAGER_DASHBOARD: "/manager/dashboard",
  MANAGER_TEAM: "/manager/team",
  MANAGER_LOCATION: "/manager/location",
  MANAGER_VISITS: "/manager/visits",
  MANAGER_SCHEDULE: "/manager/schedule",
  MANAGER_REPORTS: "/manager/reports",

  // Admin Panel (Phase 4)
  ADMIN_DASHBOARD: "/admin/dashboard",
  ADMIN_USERS: "/admin/users",
  ADMIN_CLIENTS: "/admin/clients",
  ADMIN_SETTINGS: "/admin/settings",
  ADMIN_AUDIT_LOGS: "/admin/audit-logs",

  NOT_FOUND: "*",
} as const;

export function getDefaultRouteForRole(role?: EmployeeRole | null): string {
  if (role === "manager" || role === "admin") {
    return ROUTES.MANAGER_DASHBOARD;
  }
  return ROUTES.DASHBOARD;
}
