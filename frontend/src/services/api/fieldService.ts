import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
  type DocumentData,
  type Query,
} from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import type { ScheduleClient, VisitNote, FieldActivity, VisitStatus } from "../../types/visit.types";
import type { EmployeeDirectoryEntry, EmployeeTask } from "../../types/task.types";

const uid = () => {
  if (!firebaseAuth.currentUser) throw new Error("Authentication required");
  return firebaseAuth.currentUser.uid;
};

const read = <T>(snapshot: { id: string; data: () => DocumentData }): T =>
  ({ id: snapshot.id, ...snapshot.data() } as T);

const all = async <T>(name: string, filters: Array<[string, "==", unknown]> = []) => {
  let ref: Query<DocumentData> = collection(firestore, name);
  for (const filter of filters) {
    ref = query(ref, where(filter[0], filter[1], filter[2]));
  }
  const result = await getDocs(ref);
  return result.docs.map((item) => read<T>(item));
};

async function getCurrentRole(): Promise<string> {
  const user = firebaseAuth.currentUser;
  if (!user) return "employee";
  try {
    const token = await user.getIdTokenResult();
    if (token.claims.role) return String(token.claims.role);
  } catch {
    // Fall back to Firestore profile doc
  }
  const profile = await getDoc(doc(firestore, "users", user.uid));
  return String(profile.data()?.role || "employee");
}

export const fieldService = {
  listVisits: async (date?: string) =>
    (await all<ScheduleClient>("visits", [["employeeId", "==", uid()]]))
      .filter((visit) => !date || visit.visitDate === date)
      .sort((a, b) => `${a.visitDate}${a.plannedTime}`.localeCompare(`${b.visitDate}${b.plannedTime}`)),

  listAllVisits: async () => all<ScheduleClient>("visits"),

  createVisit: async (visit: ScheduleClient) => {
    const { id, ...details } = visit;
    const ownerUid = uid();
    const created = {
      ...details,
      status: "scheduled" as const,
      employeeId: ownerUid,
      updatedAt: new Date().toISOString(),
    };
    const visitRef = id ? doc(firestore, "visits", id) : doc(collection(firestore, "visits"));
    await setDoc(visitRef, created);
    return { ...created, id: visitRef.id };
  },

  // Fix: do NOT overwrite employeeId on update (prevents manager edits from stealing ownership).
  updateVisit: async (id: string, visit: Partial<ScheduleClient>) => {
    const { id: _ignored, ...patch } = visit;
    void _ignored;
    await setDoc(
      doc(firestore, "visits", id),
      { ...patch, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    return { ...(await fieldService.getVisit(id)) };
  },

  getVisit: async (id: string) =>
    read<ScheduleClient>((await getDoc(doc(firestore, "visits", id))) as never),

  deleteVisit: async (id: string) => deleteDoc(doc(firestore, "visits", id)),

  updateVisitStatus: async (id: string, status: VisitStatus) =>
    fieldService.updateVisit(id, { status }),

  // Fix: include employeeId filter for employees so Firestore security rules permit the query.
  listNotes: async (visitId: string) => {
    const role = await getCurrentRole();
    const filters: Array<[string, "==", unknown]> =
      role === "manager" || role === "admin"
        ? [["visitId", "==", visitId]]
        : [
            ["visitId", "==", visitId],
            ["employeeId", "==", uid()],
          ];
    return all<VisitNote>("visitNotes", filters);
  },

  // Fix: batch-fetch all notes for current employee in ONE query instead of N+1 per visit.
  listMyNotes: async () => all<VisitNote>("visitNotes", [["employeeId", "==", uid()]]),

  // Fix: respect provided note id via setDoc so client navigation ID matches Firestore document ID.
  createNote: async (
    visitId: string,
    note: Omit<VisitNote, "id" | "clientId" | "createdAt"> & { id?: string; createdAt?: string }
  ) => {
    const { id, createdAt, ...rest } = note;
    const ownerUid = uid();
    const noteRef = id ? doc(firestore, "visitNotes", id) : doc(collection(firestore, "visitNotes"));
    const created = {
      ...rest,
      visitId,
      clientId: visitId,
      employeeId: ownerUid,
      createdAt: createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(noteRef, created);
    return { ...created, id: noteRef.id } as VisitNote;
  },

  updateVisitNote: async (id: string, note: Partial<VisitNote>) => {
    const { id: _ignored, ...patch } = note;
    void _ignored;
    await setDoc(
      doc(firestore, "visitNotes", id),
      { ...patch, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  },

  currentActivity: async () => {
    const snapshot = await getDoc(doc(firestore, "fieldActivities", uid()));
    return snapshot.exists()
      ? read<FieldActivity>(snapshot as never)
      : { isActive: false, startTime: null, endTime: null, currentClientId: null, returnReached: false };
  },

  saveActivity: async (activity: FieldActivity) => {
    await setDoc(doc(firestore, "fieldActivities", uid()), activity);
    return activity;
  },

  startActivity: async () =>
    fieldService.saveActivity({
      isActive: true,
      startTime: new Date().toISOString(),
      endTime: null,
      currentClientId: null,
      returnReached: false,
    }),

  endActivity: async () =>
    fieldService.saveActivity({
      ...(await fieldService.currentActivity()),
      isActive: false,
      endTime: new Date().toISOString(),
      currentClientId: null,
      returnReached: false,
    }),

  setCurrentClient: async (clientId: string | null) =>
    fieldService.saveActivity({ ...(await fieldService.currentActivity()), currentClientId: clientId }),

  returnReached: async () =>
    fieldService.saveActivity({ ...(await fieldService.currentActivity()), returnReached: true }),

  listDailyNotes: async () =>
    all<{ id: string; note: string }>("dailyNotes", [["employeeId", "==", uid()]]),

  createDailyNote: async (note: string) => {
    const created = { note, employeeId: uid(), date: new Date().toISOString().slice(0, 10) };
    const result = await addDoc(collection(firestore, "dailyNotes"), created);
    return { ...created, id: result.id };
  },

  listTasks: async () => {
    const user = uid();
    const role = await getCurrentRole();
    const result =
      role === "manager" || role === "admin"
        ? await getDocs(collection(firestore, "tasks"))
        : await getDocs(query(collection(firestore, "tasks"), where("assignedTo", "==", user)));
    return result.docs.map((item) => read<EmployeeTask>(item));
  },

  createTask: async (task: Omit<EmployeeTask, "id" | "assignedBy" | "createdAt" | "status">) => {
    const created = {
      ...task,
      assignedBy: uid(),
      status: "assigned" as const,
      createdAt: new Date().toISOString(),
    };
    const result = await addDoc(collection(firestore, "tasks"), created);
    return { ...created, id: result.id };
  },

  listEmployees: async () => all<EmployeeDirectoryEntry>("users", [["role", "==", "employee"]]),

  dashboardSummary: async () => {
    const visits = await fieldService.listAllVisits();
    const completed = visits.filter((visit) => visit.status === "completed").length;
    return {
      totalVisits: visits.length,
      completedVisits: completed,
      remainingVisits: visits.length - completed,
      activeVisits: visits.filter((visit) => ["traveling", "reached", "meeting"].includes(visit.status)).length,
      taskCount: 0,
      visits,
    };
  },
};
