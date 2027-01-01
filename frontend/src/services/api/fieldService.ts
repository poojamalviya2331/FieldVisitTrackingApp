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
import { getTodayKey } from "../../utils/dateUtils";
import type {
  ScheduleClient,
  VisitNote,
  FieldActivity,
  VisitStatus,
  GeoPoint,
} from "../../types/visit.types";
import type { EmployeeDirectoryEntry, EmployeeTask, TaskStatus } from "../../types/task.types";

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

async function getCurrentUserMeta() {
  const user = firebaseAuth.currentUser;
  if (!user) return { employeeName: "Employee", managerId: null as string | null };
  try {
    const snap = await getDoc(doc(firestore, "users", user.uid));
    const data = snap.data();
    return {
      employeeName: String(data?.name || user.displayName || user.email?.split("@")[0] || "Employee"),
      managerId: (data?.managerId as string | null | undefined) ?? null,
    };
  } catch {
    return {
      employeeName: user.displayName || user.email?.split("@")[0] || "Employee",
      managerId: null,
    };
  }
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
    const meta = await getCurrentUserMeta();
    const created = {
      ...details,
      status: "scheduled" as const,
      employeeId: ownerUid,
      employeeName: details.employeeName || meta.employeeName,
      managerId: details.managerId ?? meta.managerId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const visitRef = id ? doc(firestore, "visits", id) : doc(collection(firestore, "visits"));
    await setDoc(visitRef, created);
    return { ...created, id: visitRef.id };
  },

  updateVisit: async (id: string, visit: Partial<ScheduleClient>) => {
    const { id: _ignored, ...patch } = visit;
    void _ignored;
    await setDoc(
      doc(firestore, "visits", id),
      { ...patch, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    try {
      return { ...(await fieldService.getVisit(id)) };
    } catch {
      return { id, ...patch } as ScheduleClient;
    }
  },

  getVisit: async (id: string) =>
    read<ScheduleClient>((await getDoc(doc(firestore, "visits", id))) as never),

  deleteVisit: async (id: string) => deleteDoc(doc(firestore, "visits", id)),

  updateVisitStatus: async (id: string, status: VisitStatus, geo?: GeoPoint, existingVisit?: ScheduleClient) => {
    let existing = existingVisit;
    if (!existing) {
      try {
        existing = await fieldService.getVisit(id);
      } catch {
        existing = undefined;
      }
    }
    const nowIso = new Date().toISOString();
    const timeline = { ...(existing?.timeline ?? {}) };

    if (status === "traveling" && !timeline.travelStartedAt) {
      timeline.travelStartedAt = nowIso;
    } else if (status === "reached") {
      timeline.reachedAt = nowIso;
      if (geo) timeline.reachedLocation = geo;
    } else if (status === "meeting") {
      timeline.meetingStartedAt = nowIso;
    } else if (status === "completed") {
      timeline.completedAt = nowIso;
      if (geo) timeline.completedLocation = geo;
    }

    let durationMinutes = existing?.durationMinutes;
    if (status === "completed" && timeline.meetingStartedAt) {
      durationMinutes = Math.max(
        1,
        Math.round((Date.now() - new Date(timeline.meetingStartedAt).getTime()) / 60000)
      );
    }

    const updated = await fieldService.updateVisit(id, {
      status,
      timeline,
      ...(typeof durationMinutes === "number" ? { durationMinutes } : {}),
    });
    return existing ? { ...existing, ...updated, status, timeline } : updated;
  },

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

  listMyNotes: async () => all<VisitNote>("visitNotes", [["employeeId", "==", uid()]]),

  createNote: async (
    visitId: string,
    note: Omit<VisitNote, "id" | "clientId" | "createdAt"> & { id?: string; createdAt?: string }
  ) => {
    const { id, createdAt, ...rest } = note;
    const ownerUid = uid();
    const meta = await getCurrentUserMeta();
    const noteRef = id ? doc(firestore, "visitNotes", id) : doc(collection(firestore, "visitNotes"));
    const created = {
      ...rest,
      visitId,
      clientId: visitId,
      employeeId: ownerUid,
      managerId: meta.managerId,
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

  // Saves primary fieldActivities/{uid} doc first; writes daily history subcollection
  // best-effort so older deployed Firestore rules never block starting a visit.
  saveActivity: async (activity: FieldActivity) => {
    const ownerUid = uid();
    const dateKey = activity.date || getTodayKey();
    const payload: FieldActivity = {
      ...activity,
      date: dateKey,
    };
    await setDoc(doc(firestore, "fieldActivities", ownerUid), payload);
    void getCurrentUserMeta()
      .then((meta) =>
        setDoc(
          doc(firestore, "fieldActivities", ownerUid, "days", dateKey),
          {
            ...payload,
            employeeId: ownerUid,
            managerId: meta.managerId,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        )
      )
      .catch((error) => {
        console.warn("Daily activity history write skipped (deploy updated firestore.rules):", error);
      });
    return payload;
  },

  // Atomically starts field activity with selected client in ONE Firestore write.
  startActivityWithClient: async (clientId: string | null, startLocation?: GeoPoint) =>
    fieldService.saveActivity({
      isActive: true,
      date: getTodayKey(),
      startTime: new Date().toISOString(),
      endTime: null,
      currentClientId: clientId,
      returnReached: false,
      returnReachedAt: null,
      totalDistanceKm: 0,
      ...(startLocation ? { startLocation } : {}),
    }),

  startActivity: async (startLocation?: GeoPoint) =>
    fieldService.startActivityWithClient(null, startLocation),

  endActivity: async (endLocation?: GeoPoint) => {
    const current = await fieldService.currentActivity();
    return fieldService.saveActivity({
      ...current,
      isActive: false,
      endTime: new Date().toISOString(),
      currentClientId: null,
      ...(endLocation ? { endLocation } : {}),
    });
  },

  setCurrentClient: async (clientId: string | null) =>
    fieldService.saveActivity({ ...(await fieldService.currentActivity()), currentClientId: clientId }),

  returnReached: async () =>
    fieldService.saveActivity({
      ...(await fieldService.currentActivity()),
      returnReached: true,
      returnReachedAt: new Date().toISOString(),
    }),

  listDailyNotes: async () =>
    all<{ id: string; note: string; date?: string }>("dailyNotes", [["employeeId", "==", uid()]]),

  createDailyNote: async (note: string) => {
    const meta = await getCurrentUserMeta();
    const created = {
      note,
      employeeId: uid(),
      managerId: meta.managerId,
      date: getTodayKey(),
      createdAt: new Date().toISOString(),
    };
    const result = await addDoc(collection(firestore, "dailyNotes"), created);
    return { ...created, id: result.id };
  },

  listTasks: async () => {
    const user = uid();
    const role = await getCurrentRole();
    if (role === "admin") {
      const result = await getDocs(collection(firestore, "tasks"));
      return result.docs.map((item) => read<EmployeeTask>(item));
    }
    const [assigned, created] = await Promise.all([
      getDocs(query(collection(firestore, "tasks"), where("assignedTo", "==", user))),
      getDocs(query(collection(firestore, "tasks"), where("assignedBy", "==", user))),
    ]);
    const byId = new Map<string, EmployeeTask>();
    [...assigned.docs, ...created.docs].forEach((item) => byId.set(item.id, read<EmployeeTask>(item)));
    return [...byId.values()];
  },

  createTask: async (task: Omit<EmployeeTask, "id" | "assignedBy" | "createdAt" | "status">) => {
    const meta = await getCurrentUserMeta();
    const created = {
      ...task,
      assignedBy: uid(),
      assignedByName: meta.employeeName,
      status: "assigned" as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const result = await addDoc(collection(firestore, "tasks"), created);
    return { ...created, id: result.id };
  },

  updateTaskStatus: async (id: string, status: TaskStatus, completionNote?: string) => {
    const nowIso = new Date().toISOString();
    await setDoc(
      doc(firestore, "tasks", id),
      {
        status,
        updatedAt: nowIso,
        ...(status === "completed" ? { completedAt: nowIso } : { completedAt: null }),
        ...(typeof completionNote === "string" ? { completionNote } : {}),
      },
      { merge: true }
    );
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
