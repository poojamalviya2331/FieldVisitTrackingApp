import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where, type DocumentData, type Query } from "firebase/firestore";
import { firebaseAuth, firestore } from "../firebase";
import type { ScheduleClient, VisitNote, FieldActivity, VisitStatus } from "../../types/visit.types";
import type { EmployeeDirectoryEntry, EmployeeTask } from "../../types/task.types";

const uid = () => { if (!firebaseAuth.currentUser) throw new Error("Authentication required"); return firebaseAuth.currentUser.uid; };
const read = <T>(snapshot: { id: string; data: () => DocumentData }): T => ({ id: snapshot.id, ...snapshot.data() } as T);
const all = async <T>(name: string, filters: Array<[string, "==", unknown]> = []) => { let ref: Query<DocumentData> = collection(firestore, name); for (const filter of filters) ref = query(ref, where(filter[0], filter[1], filter[2])); const result = await getDocs(ref); return result.docs.map((item) => read<T>(item)); };

export const fieldService = {
  listVisits: async (date?: string) => (await all<ScheduleClient>("visits", [["employeeId", "==", uid()]] )).filter((visit) => !date || visit.visitDate === date).sort((a, b) => `${a.visitDate}${a.plannedTime}`.localeCompare(`${b.visitDate}${b.plannedTime}`)),
  listAllVisits: async () => all<ScheduleClient>("visits"),
  createVisit: async (visit: ScheduleClient) => { const { id, ...details } = visit; const created = { ...details, status: "scheduled" as const, employeeId: uid() }; const visitRef = id ? doc(firestore, "visits", id) : doc(collection(firestore, "visits")); await setDoc(visitRef, created); return { ...created, id: visitRef.id }; },
  updateVisit: async (id: string, visit: Partial<ScheduleClient>) => { const employeeId = uid(); await setDoc(doc(firestore, "visits", id), { ...visit, employeeId }, { merge: true }); return { ...(await fieldService.getVisit(id)) }; },
  getVisit: async (id: string) => read<ScheduleClient>((await getDoc(doc(firestore, "visits", id))) as never),
  deleteVisit: async (id: string) => deleteDoc(doc(firestore, "visits", id)),
  updateVisitStatus: async (id: string, status: VisitStatus) => fieldService.updateVisit(id, { status }),
  listNotes: async (id: string) => all<VisitNote>("visitNotes", [["visitId", "==", id]]),
  createNote: async (id: string, note: Omit<VisitNote, "id" | "clientId" | "createdAt">) => { const created = { ...note, visitId: id, employeeId: uid(), createdAt: new Date().toISOString() }; const result = await addDoc(collection(firestore, "visitNotes"), created); return { ...created, id: result.id, clientId: id } as VisitNote; },
  currentActivity: async () => { const snapshot = await getDoc(doc(firestore, "fieldActivities", uid())); return snapshot.exists() ? read<FieldActivity>(snapshot as never) : { isActive: false, startTime: null, endTime: null, currentClientId: null, returnReached: false }; },
  saveActivity: async (activity: FieldActivity) => { await setDoc(doc(firestore, "fieldActivities", uid()), activity); return activity; },
  startActivity: async () => fieldService.saveActivity({ isActive: true, startTime: new Date().toISOString(), endTime: null, currentClientId: null, returnReached: false }),
  endActivity: async () => fieldService.saveActivity({ ...(await fieldService.currentActivity()), isActive: false, endTime: new Date().toISOString(), currentClientId: null, returnReached: false }),
  setCurrentClient: async (clientId: string | null) => fieldService.saveActivity({ ...(await fieldService.currentActivity()), currentClientId: clientId }),
  returnReached: async () => fieldService.saveActivity({ ...(await fieldService.currentActivity()), returnReached: true }),
  listDailyNotes: async () => all<{ id: string; note: string }>("dailyNotes", [["employeeId", "==", uid()]]),
  createDailyNote: async (note: string) => { const created = { note, employeeId: uid(), date: new Date().toISOString().slice(0, 10) }; const result = await addDoc(collection(firestore, "dailyNotes"), created); return { ...created, id: result.id }; },
  listTasks: async () => { const user = uid(); const profile = await getDoc(doc(firestore, "users", user)); const role = profile.data()?.role; const result = role === "manager" || role === "admin" ? await getDocs(collection(firestore, "tasks")) : await getDocs(query(collection(firestore, "tasks"), where("assignedTo", "==", user))); return result.docs.map((item) => read<EmployeeTask>(item)); },
  createTask: async (task: Omit<EmployeeTask, "id" | "assignedBy" | "createdAt" | "status">) => { const created = { ...task, assignedBy: uid(), status: "assigned" as const, createdAt: new Date().toISOString() }; const result = await addDoc(collection(firestore, "tasks"), created); return { ...created, id: result.id }; },
  listEmployees: async () => all<EmployeeDirectoryEntry>("users", [["role", "==", "employee"]]),
  dashboardSummary: async () => { const visits = await fieldService.listAllVisits(); const completed = visits.filter((visit) => visit.status === "completed").length; return { totalVisits: visits.length, completedVisits: completed, remainingVisits: visits.length - completed, activeVisits: visits.filter((visit) => ["traveling", "reached", "meeting"].includes(visit.status)).length, taskCount: 0, visits }; },
};
