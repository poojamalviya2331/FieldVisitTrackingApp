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
