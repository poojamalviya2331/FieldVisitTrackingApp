export type TaskPriority = "low" | "medium" | "high";

export interface EmployeeDirectoryEntry {
  id: string;
  name: string;
  role: string;
}

export interface EmployeeTask {
  id: string;
  assignedBy: string;
  assignedTo: string;
  clientId: string;
  clientName: string;
  title: string;
  instructions: string;
  dueDate: string;
  priority: TaskPriority;
  externalLink: string;
  status: "assigned";
  createdAt: string;
}
