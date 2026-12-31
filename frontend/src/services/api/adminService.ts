import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { firebaseAuth, firebaseFunctions, firestore } from "../firebase";
import type { Employee, EmployeeRole } from "../../types/auth.types";

export interface ClientDirectoryItem {
  id: string;
  clientName: string;
  address: string;
  city?: string;
  phone?: string;
  email?: string;
  isActive: boolean;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrganizationSettings {
  companyName: string;
  officeAddress: string;
  geofenceRadiusMeters: number;
  workingHours: { start: string; end: string };
  locationUpdateIntervalSec: number;
  purposeCategories: string[];
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt?: { seconds?: number; toDate?: () => Date } | string;
}

export const DEFAULT_ORG_SETTINGS: OrganizationSettings = {
  companyName: "FieldFlow Operations",
  officeAddress: "Head Office",
  geofenceRadiusMeters: 200,
  workingHours: { start: "09:00", end: "18:00" },
  locationUpdateIntervalSec: 20,
  purposeCategories: ["Sales", "Collection", "Account Management", "Relationship", "Other"],
};

const read = <T>(snapshot: { id: string; data: () => DocumentData }): T =>
  ({ id: snapshot.id, ...snapshot.data() } as T);

export const adminService = {
  async listAllUsers(): Promise<Employee[]> {
    const snap = await getDocs(collection(firestore, "users"));
    return snap.docs
      .map((d) => read<Employee>(d))
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  },

  async setUserRole(uid: string, role: EmployeeRole): Promise<void> {
    const call = httpsCallable<{ uid: string; role: EmployeeRole }, { success: boolean }>(
      firebaseFunctions,
      "setUserRole"
    );
    await call({ uid, role });
  },

  async assignManager(uid: string, managerId: string | null): Promise<void> {
    const call = httpsCallable<{ uid: string; managerId: string | null }, { success: boolean }>(
      firebaseFunctions,
      "assignManager"
    );
    await call({ uid, managerId });
  },

  async setUserActiveStatus(uid: string, isActive: boolean): Promise<void> {
    const call = httpsCallable<{ uid: string; isActive: boolean }, { success: boolean }>(
      firebaseFunctions,
      "setUserActiveStatus"
    );
    await call({ uid, isActive });
  },

  async listClients(): Promise<ClientDirectoryItem[]> {
    const snap = await getDocs(collection(firestore, "clients"));
    return snap.docs
      .map((d) => read<ClientDirectoryItem>(d))
      .sort((a, b) => (a.clientName || "").localeCompare(b.clientName || ""));
  },

  async saveClient(client: Omit<ClientDirectoryItem, "id"> & { id?: string }): Promise<ClientDirectoryItem> {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error("Authentication required");
    const ref = client.id
      ? doc(firestore, "clients", client.id)
      : doc(collection(firestore, "clients"));
    const nowIso = new Date().toISOString();
    const record: ClientDirectoryItem = {
      id: ref.id,
      clientName: client.clientName.trim(),
      address: client.address.trim(),
      city: client.city?.trim() || "",
      phone: client.phone?.trim() || "",
      email: client.email?.trim() || "",
      isActive: client.isActive ?? true,
      createdBy: client.createdBy || user.uid,
      createdAt: client.createdAt || nowIso,
      updatedAt: nowIso,
    };
    await setDoc(ref, record, { merge: true });
    return record;
  },

  async deleteClient(id: string): Promise<void> {
    await deleteDoc(doc(firestore, "clients", id));
  },

  async getOrgSettings(): Promise<OrganizationSettings> {
    const snap = await getDoc(doc(firestore, "settings", "organization"));
    if (!snap.exists()) return DEFAULT_ORG_SETTINGS;
    return { ...DEFAULT_ORG_SETTINGS, ...(snap.data() as Partial<OrganizationSettings>) };
  },

  async saveOrgSettings(settings: OrganizationSettings): Promise<void> {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error("Authentication required");
    await setDoc(
      doc(firestore, "settings", "organization"),
      {
        ...settings,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      },
      { merge: true }
    );
  },

  async listAuditLogs(max = 50): Promise<AuditLogItem[]> {
    const snap = await getDocs(
      query(collection(firestore, "auditLogs"), orderBy("createdAt", "desc"), limit(max))
    );
    return snap.docs.map((d) => read<AuditLogItem>(d));
  },
};
