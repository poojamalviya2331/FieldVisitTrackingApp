export type VisitStatus =
  | "scheduled"
  | "traveling"
  | "reached"
  | "meeting"
  | "completed";

export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface VisitTimeline {
  travelStartedAt?: string;
  reachedAt?: string;
  reachedLocation?: GeoPoint;
  meetingStartedAt?: string;
  completedAt?: string;
  completedLocation?: GeoPoint;
}

export interface ScheduleClient {
  id: string;
  clientName: string;
  address: string;
  visitDate: string;
  plannedTime: string;
  purpose: string;
  status: VisitStatus;
  employeeId?: string;
  employeeName?: string;
  managerId?: string | null;
  purposeCategory?: string;
  timeline?: VisitTimeline;
  durationMinutes?: number;
  distanceKm?: number;
}

export interface FieldActivity {
  isActive: boolean;
  startTime: string | null;
  endTime: string | null;
  currentClientId: string | null;
  returnReached: boolean;
  date?: string;
  startLocation?: GeoPoint;
  endLocation?: GeoPoint;
  returnReachedAt?: string | null;
  totalDistanceKm?: number;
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
  dataUrl?: string;
  downloadUrl?: string;
  storagePath?: string;
  sizeBytes?: number;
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
  requiredActions: string[];
  followUpDate: string;
  followUpTime: string;
  nextAction: string;
  additionalContacts: VisitNoteContact[];
  attachments: string[];
  attachmentFiles: VisitAttachment[];
  createdAt: string;
  employeeId?: string;
  visitId?: string;
}
