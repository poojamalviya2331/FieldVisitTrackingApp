export type EmployeeRole = "employee" | "manager" | "admin";

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: EmployeeRole;
  phone?: string;
  photoUrl?: string;
  designation?: string;
  managerId?: string | null;
  isActive?: boolean;
}
