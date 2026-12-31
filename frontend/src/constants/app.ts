import type { EmployeeRole } from "../types/auth.types";

export const APP_NAME = "FieldFlow";

export const ROLE_LABELS: Record<EmployeeRole, string> = {
  employee: "Field executive",
  manager: "Manager",
  admin: "Administrator",
};

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENTS_PER_NOTE = 10;

export const ALLOWED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export const DEFAULT_STORE_KEYS = {
  auth: "field-visit-auth",
  visits: "field-visit-data-v3",
  tasks: "field-visit-tasks-v3",
  emailForSignIn: "fieldflow-email-for-signin",
  pendingProfile: "fieldflow-pending-profile",
};
