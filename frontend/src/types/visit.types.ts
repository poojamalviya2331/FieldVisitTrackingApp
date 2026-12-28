export type VisitStatus =
  | "scheduled"
  | "traveling"
  | "reached"
  | "meeting"
  | "completed";

export interface ScheduleClient {
  id: string;
  clientName: string;
  address: string;
  visitDate: string;
  plannedTime: string;
  purpose: string;
  status: VisitStatus;
}

export interface FieldActivity {
  isActive: boolean;
  startTime: string | null;
  endTime: string | null;
  currentClientId: string | null;
  returnReached: boolean;
}

export interface VisitNoteContact {
  clientName: string;
  clientNumber: string;
  email: string;
  designation: string;
}

export interface VisitAttachment {
  name: string;
  type: string;
  dataUrl: string;
}

export interface VisitNote {
  id: string;
  clientId: string;
  clientName: string;
  contactPerson: string;
  clientNumber: string;
  email: string;
  designation: string;
  date: string;
  duration: string;
  purpose: string;
  summary: string;
  requirements: string;
  challenges: string;
  productsDiscussed: string;
  outcome: string;
  followUpDate: string;
  followUpTime: string;
  nextAction: string;
  followUpDiscussion: string;
  employeeRemarks: string;
  pendingWork: string;
  additionalContacts: VisitNoteContact[];
  attachments: string[];
  attachmentFiles: VisitAttachment[];
  createdAt: string;
}
