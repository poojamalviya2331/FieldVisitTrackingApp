export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "assigned" | "in_progress" | "completed";

export interface EmployeeDirectoryEntry {
  id: string;
  name: string;
  role: string;
  email?: string;
  isActive?: boolean;
}

export interface EmployeeTask {
  id: string;
  assignedBy: string;
  assignedByName?: string;
  assignedTo: string;
  assignedToName?: string;
  clientId: string;
  clientName: string;
  title: string;
  instructions: string;
  dueDate: string;
  priority: TaskPriority;
  externalLink: string;
  status: TaskStatus;
  completedAt?: string | null;
  completionNote?: string;
  createdAt: string;
  updatedAt?: string;
}
