import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import type { Employee } from "../../types/auth.types";
import type { ScheduleClient, VisitNote } from "../../types/visit.types";
import type { EmployeeTask } from "../../types/task.types";

export interface LiveLocationRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  managerId?: string | null;
  latitude: number;
  longitude: number;
  accuracy?: number;
  status?: "idle" | "traveling" | "reached" | "meeting" | "ended";
  currentVisitId?: string | null;
  updatedAt: string;
}

const read = <T>(snapshot: { id: string; data: () => DocumentData }): T =>
  ({ id: snapshot.id, ...snapshot.data() } as T);

export const managerService = {
  async listTeamMembers(): Promise<Employee[]> {
    const current = firebaseAuth.currentUser;
    if (!current) return [];
    const snap = await getDocs(
      query(collection(firestore, "users"), where("role", "==", "employee"))
    );
    return snap.docs
      .map((d) => read<Employee>(d))
      .filter((member) => member.isActive !== false);
  },

  subscribeTeamMembers(
    onChange: (members: Employee[]) => void,
    onError?: (err: unknown) => void
  ): Unsubscribe {
    return onSnapshot(
      query(collection(firestore, "users"), where("role", "==", "employee")),
      (snap) => {
        onChange(
          snap.docs
            .map((d) => read<Employee>(d))
            .filter((member) => member.isActive !== false)
        );
      },
      (error) => onError?.(error)
    );
  },

  async listAllTeamVisits(): Promise<ScheduleClient[]> {
    const snap = await getDocs(collection(firestore, "visits"));
    return snap.docs
      .map((d) => read<ScheduleClient>(d))
      .sort((a, b) => `${b.visitDate}${b.plannedTime}`.localeCompare(`${a.visitDate}${a.plannedTime}`));
  },

  subscribeTeamVisits(
    onChange: (visits: ScheduleClient[]) => void,
    onError?: (err: unknown) => void
  ): Unsubscribe {
    return onSnapshot(
      collection(firestore, "visits"),
      (snap) => {
        const list = snap.docs
          .map((d) => read<ScheduleClient>(d))
          .sort((a, b) => `${b.visitDate}${b.plannedTime}`.localeCompare(`${a.visitDate}${a.plannedTime}`));
        onChange(list);
      },
      (error) => onError?.(error)
    );
  },

  async listTeamVisitNotes(): Promise<VisitNote[]> {
    const snap = await getDocs(collection(firestore, "visitNotes"));
    return snap.docs.map((d) => read<VisitNote>(d));
  },

  async getVisitNoteById(noteId: string): Promise<VisitNote | null> {
    const snap = await getDoc(doc(firestore, "visitNotes", noteId));
    return snap.exists() ? read<VisitNote>(snap) : null;
  },

  async listTeamTasks(): Promise<EmployeeTask[]> {
    const snap = await getDocs(collection(firestore, "tasks"));
    return snap.docs.map((d) => read<EmployeeTask>(d));
  },

  async listLocations(): Promise<LiveLocationRecord[]> {
    const snap = await getDocs(collection(firestore, "locations"));
    return snap.docs.map((d) => read<LiveLocationRecord>(d));
  },

  subscribeLocations(
    onChange: (locations: LiveLocationRecord[]) => void,
    onError?: (err: unknown) => void
  ): Unsubscribe {
    return onSnapshot(
      collection(firestore, "locations"),
      (snap) => {
        onChange(snap.docs.map((d) => read<LiveLocationRecord>(d)));
      },
      (error) => onError?.(error)
    );
  },

  subscribeLocationHistory(
    employeeId: string,
    dateKey: string,
    onChange: (points: Array<{ latitude: number; longitude: number; recordedAt: string }>) => void
  ): Unsubscribe {
    return onSnapshot(
      query(collection(firestore, "locations", employeeId, "history"), where("date", "==", dateKey)),
      (snap) => {
        const points = snap.docs
          .map((d) => d.data() as { latitude: number; longitude: number; recordedAt: string })
          .filter((p) => typeof p.latitude === "number" && typeof p.longitude === "number")
          .sort((a, b) => (a.recordedAt || "").localeCompare(b.recordedAt || ""));
        onChange(points);
      },
      () => {
        onChange([]);
      }
    );
  },

  async assignVisit(input: {
    employeeId: string;
    employeeName: string;
    clientName: string;
    address: string;
    visitDate: string;
    plannedTime: string;
    purpose: string;
    purposeCategory?: string;
  }): Promise<ScheduleClient> {
    const current = firebaseAuth.currentUser;
    if (!current) throw new Error("Authentication required");
    const ref = doc(collection(firestore, "visits"));
    const nowIso = new Date().toISOString();
    const record: ScheduleClient = {
      id: ref.id,
      clientName: input.clientName.trim(),
      address: input.address.trim(),
      visitDate: input.visitDate,
      plannedTime: input.plannedTime,
      purpose: input.purpose.trim(),
      purposeCategory: input.purposeCategory || "Sales",
      status: "scheduled",
      employeeId: input.employeeId,
      employeeName: input.employeeName,
      managerId: current.uid,
    };
    await setDoc(ref, {
      ...record,
      assignedBy: current.uid,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    return record;
  },
};
