import { useEffect, useState } from "react";
import {
  Building2,
  ClipboardCheck,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, StatCard } from "../../components/ui";
import { DeleteConfirmationModal } from "../../components/DeleteConfirmationModal";
import { ValidationModal } from "../../components/ValidationModal";
import {
  adminService,
  DEFAULT_ORG_SETTINGS,
  type AuditLogItem,
  type ClientDirectoryItem,
  type OrganizationSettings,
} from "../../services/api/adminService";
import type { Employee, EmployeeRole } from "../../types/auth.types";

function formatAuditTime(createdAt: AuditLogItem["createdAt"]): string {
  if (!createdAt) return "-";
  if (typeof createdAt === "string") return new Date(createdAt).toLocaleString("en-IN");
  if (typeof createdAt.toDate === "function") return createdAt.toDate().toLocaleString("en-IN");
  if (typeof createdAt.seconds === "number") {
    return new Date(createdAt.seconds * 1000).toLocaleString("en-IN");
  }
  return "-";
}

export const AdminDashboard = () => {
  const [users, setUsers] = useState<Employee[]>([]);
  const [clients, setClients] = useState<ClientDirectoryItem[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    void Promise.all([
      adminService.listAllUsers().then(setUsers),
      adminService.listClients().then(setClients),
      adminService.listAuditLogs(8).then(setLogs),
    ]).catch((error) => {
      setErrorMsg(
        (error as { message?: string }).message ||
          "Unable to load admin data. Ensure your account has admin role and firestore.rules are deployed."
      );
    });
  }, []);

  const employees = users.filter((u) => u.role === "employee").length;
  const managers = users.filter((u) => u.role === "manager" || u.role === "admin").length;
  const activeUsers = users.filter((u) => u.isActive !== false).length;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Admin console"
        description="Manage roles, team assignments, clients, and organization settings."
        action={
          <Link className="button-primary" to="/admin/users">
            <Users size={14} />
            Manage users
          </Link>
        }
      />
      {errorMsg && (
        <div className="notice" style={{ marginBottom: 14 }}>
          <span>!</span>
          <div>{errorMsg}</div>
        </div>
      )}
      <div className="stat-grid">
        <StatCard
          label="Total users"
          value={users.length}
          hint={`${activeUsers} active accounts`}
          tone="blue"
          icon={<Users size={15} />}
        />
        <StatCard
          label="Field executives"
          value={employees}
          hint="Employee accounts"
          tone="lime"
          icon={<UserCheck size={15} />}
        />
        <StatCard
          label="Managers & admins"
          value={managers}
          hint="Privileged accounts"
          tone="teal"
          icon={<ShieldCheck size={15} />}
        />
        <StatCard
          label="Master clients"
          value={clients.length}
          hint="Shared directory"
          tone="orange"
          icon={<Building2 size={15} />}
        />
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Recent audit activity</h2>
            <p>Latest administrative changes</p>
          </div>
          <Link className="panel-link" to="/admin/audit-logs">
            View all logs →
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Target</th>
                <th>Actor role</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "#71827b" }}>
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td data-label="Time">{formatAuditTime(log.createdAt)}</td>
                    <td data-label="Action">
                      <strong>{log.action}</strong>
                    </td>
                    <td data-label="Target">
                      {log.targetCollection}/{log.targetId}
                    </td>
                    <td data-label="Actor role" style={{ textTransform: "capitalize" }}>
                      {log.actorRole}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export const AdminUsers = () => {
  const [users, setUsers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let active = true;
    void adminService
      .listAllUsers()
      .then((list) => {
        if (active) setUsers(list);
      })
      .catch((error) => {
        if (active) {
          setFeedback((error as { message?: string }).message || "Unable to load users.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const managers = users.filter((u) => u.role === "manager" || u.role === "admin");

  const changeRole = async (uid: string, role: EmployeeRole) => {
    setBusyUid(uid);
    setFeedback("");
    try {
      await adminService.setUserRole(uid, role);
      setUsers((prev) => prev.map((u) => (u.id === uid ? { ...u, role } : u)));
      setFeedback("Role updated. User should refresh or re-login to apply token claims.");
    } catch (error) {
      setFeedback((error as { message?: string }).message || "Unable to update role.");
    } finally {
      setBusyUid(null);
    }
  };

  const changeManager = async (uid: string, managerId: string) => {
    setBusyUid(uid);
    setFeedback("");
    try {
      const value = managerId || null;
      await adminService.assignManager(uid, value);
      setUsers((prev) => prev.map((u) => (u.id === uid ? { ...u, managerId: value } : u)));
    } catch (error) {
      setFeedback((error as { message?: string }).message || "Unable to assign manager.");
    } finally {
      setBusyUid(null);
    }
  };

  const toggleActive = async (user: Employee) => {
    const nextActive = user.isActive === false;
    setBusyUid(user.id);
    setFeedback("");
    try {
      await adminService.setUserActiveStatus(user.id, nextActive);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, isActive: nextActive } : u)));
    } catch (error) {
      setFeedback((error as { message?: string }).message || "Unable to update account status.");
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Users & roles"
        description="Assign roles, link employees to managers, or deactivate accounts."
      />
      {feedback && (
        <div className="notice" style={{ marginBottom: 14 }}>
          <span>i</span>
          <div>{feedback}</div>
        </div>
      )}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Directory ({users.length})</h2>
            <p>All registered FieldFlow accounts</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Manager</th>
                <th>Status</th>
                <th className="action-column">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center" }}>
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td data-label="User">
                      <strong>{u.name}</strong>
                      <small>{u.email}</small>
                    </td>
                    <td data-label="Role">
                      <select
                        aria-label={`Role for ${u.name}`}
                        value={u.role}
                        disabled={busyUid === u.id}
                        onChange={(e) => void changeRole(u.id, e.target.value as EmployeeRole)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #dce5dc",
                          background: "#fbfcfa",
                        }}
                      >
                        <option value="employee">Employee</option>
                        <option value="manager">Manager</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td data-label="Manager">
                      <select
                        aria-label={`Manager for ${u.name}`}
                        value={u.managerId || ""}
                        disabled={busyUid === u.id || u.role !== "employee"}
                        onChange={(e) => void changeManager(u.id, e.target.value)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 8,
                          border: "1px solid #dce5dc",
                          background: "#fbfcfa",
                        }}
                      >
                        <option value="">Unassigned</option>
                        {managers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td data-label="Status">
                      <span
                        className={`status ${u.isActive === false ? "status-reached" : "status-completed"}`}
                      >
                        {u.isActive === false ? "Disabled" : "Active"}
                      </span>
                    </td>
                    <td data-label="Action" className="action-column">
                      <button
                        type="button"
                        className="button-quiet"
                        disabled={busyUid === u.id}
                        onClick={() => void toggleActive(u)}
                        style={{ minHeight: 32, padding: "5px 10px", fontSize: 11 }}
                      >
                        {u.isActive === false ? "Activate" : "Disable"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export const AdminClients = () => {
  const [clients, setClients] = useState<ClientDirectoryItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ClientDirectoryItem | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setClients(await adminService.listClients());
    } catch (error) {
      setErrors([(error as { message?: string }).message || "Unable to load clients."]);
    }
  };

  useEffect(() => {
    let active = true;
    void adminService
      .listClients()
      .then((list) => {
        if (active) setClients(list);
      })
      .catch((error) => {
        if (active) setErrors([(error as { message?: string }).message || "Unable to load clients."]);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    if (!clientName.trim() || !address.trim()) {
      setErrors(["Enter Client name and Address"]);
      return;
    }
    setSaving(true);
    try {
      await adminService.saveClient({
        clientName,
        address,
        city,
        phone,
        isActive: true,
      });
      setModalOpen(false);
      setClientName("");
      setAddress("");
      setCity("");
      setPhone("");
      await load();
    } catch (error) {
      setErrors([(error as { message?: string }).message || "Unable to save client."]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Client master directory"
        description="Shared client accounts across the organization."
        action={
          <button className="button-primary" onClick={() => setModalOpen(true)}>
            <Plus size={14} />
            Add client
          </button>
        }
      />
      <section className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client name</th>
                <th>City</th>
                <th>Phone</th>
                <th className="action-column">Action</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "#71827b" }}>
                    No master clients added yet.
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Client">
                      <strong>{c.clientName}</strong>
                      <small>{c.address}</small>
                    </td>
                    <td data-label="City">{c.city || "-"}</td>
                    <td data-label="Phone">{c.phone || "-"}</td>
                    <td data-label="Action" className="action-column">
                      <button
                        type="button"
                        className="icon-action delete-action"
                        aria-label={`Delete ${c.clientName}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="task-modal-overlay">
          <section className="task-modal" role="dialog" aria-modal="true">
            <header>
              <h2>Add master client</h2>
              <button type="button" className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </header>
            <div className="task-form">
              <div className="form-field">
                <label htmlFor="master-client-name">
                  Client name<span className="required-mark">*</span>
                </label>
                <input
                  id="master-client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="master-client-address">
                  Address<span className="required-mark">*</span>
                </label>
                <input
                  id="master-client-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="task-form-grid">
                <div className="form-field">
                  <label htmlFor="master-client-city">City</label>
                  <input
                    id="master-client-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="master-client-phone">Phone</label>
                  <input
                    id="master-client-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <footer>
              <button type="button" className="button-quiet" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="button-primary" disabled={saving} onClick={() => void save()}>
                <Save size={14} />
                {saving ? "Saving..." : "Save client"}
              </button>
            </footer>
          </section>
        </div>
      )}

      {deleteTarget && (
        <DeleteConfirmationModal
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            void adminService
              .deleteClient(deleteTarget.id)
              .then(load)
              .catch((error) => {
                setErrors([(error as { message?: string }).message || "Unable to delete client."]);
              });
            setDeleteTarget(null);
          }}
        />
      )}
      {errors.length > 0 && <ValidationModal messages={errors} onClose={() => setErrors([])} />}
    </div>
  );
};

export const AdminSettings = () => {
  const [settings, setSettings] = useState<OrganizationSettings>(DEFAULT_ORG_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    void adminService
      .getOrgSettings()
      .then(setSettings)
      .catch((error) => {
        setErrorMsg((error as { message?: string }).message || "Unable to load organization settings.");
      });
  }, []);

  const save = async () => {
    setSaving(true);
    setSavedMsg("");
    setErrorMsg("");
    try {
      await adminService.saveOrgSettings(settings);
      setSavedMsg("Organization settings saved.");
    } catch (error) {
      setErrorMsg((error as { message?: string }).message || "Unable to save organization settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Organization settings"
        description="Configure office defaults, GPS interval, and geofence radius."
      />
      {errorMsg && (
        <div className="notice" style={{ marginBottom: 14 }}>
          <span>!</span>
          <div>{errorMsg}</div>
        </div>
      )}
      {savedMsg && (
        <div className="success-toast" role="status">
          {savedMsg}
        </div>
      )}
      <section className="panel form-panel">
        <div className="form-grid">
          <div className="form-field full">
            <label htmlFor="org-name">Company name</label>
            <input
              id="org-name"
              value={settings.companyName}
              onChange={(e) => setSettings((s) => ({ ...s, companyName: e.target.value }))}
            />
          </div>
          <div className="form-field full">
            <label htmlFor="org-address">Office address</label>
            <input
              id="org-address"
              value={settings.officeAddress}
              onChange={(e) => setSettings((s) => ({ ...s, officeAddress: e.target.value }))}
            />
          </div>
          <div className="form-field">
            <label htmlFor="org-geofence">Geofence radius (meters)</label>
            <input
              id="org-geofence"
              type="number"
              value={settings.geofenceRadiusMeters}
              onChange={(e) =>
                setSettings((s) => ({ ...s, geofenceRadiusMeters: Number(e.target.value) || 200 }))
              }
            />
          </div>
          <div className="form-field">
            <label htmlFor="org-gps-interval">GPS update interval (sec)</label>
            <input
              id="org-gps-interval"
              type="number"
              value={settings.locationUpdateIntervalSec}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  locationUpdateIntervalSec: Number(e.target.value) || 20,
                }))
              }
            />
          </div>
          <div className="form-field">
            <label htmlFor="org-start">Workday start</label>
            <input
              id="org-start"
              type="time"
              value={settings.workingHours.start}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  workingHours: { ...s.workingHours, start: e.target.value },
                }))
              }
            />
          </div>
          <div className="form-field">
            <label htmlFor="org-end">Workday end</label>
            <input
              id="org-end"
              type="time"
              value={settings.workingHours.end}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  workingHours: { ...s.workingHours, end: e.target.value },
                }))
              }
            />
          </div>
        </div>
        <div className="form-footer">
          <button className="button-primary" onClick={() => void save()} disabled={saving}>
            <Settings size={14} />
            {saving ? "Saving..." : "Save settings"}
          </button>
        </div>
      </section>
    </div>
  );
};

export const AdminAuditLogs = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  useEffect(() => {
    void adminService.listAuditLogs(100).then(setLogs).catch(() => {});
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Audit logs"
        description="Immutable security and administrative event trail."
      />
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Events ({logs.length})</h2>
            <p>Latest 100 actions</p>
          </div>
          <ClipboardCheck size={16} color="#6b8e3d" />
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Target</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", color: "#71827b" }}>
                    No audit logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td data-label="Time">{formatAuditTime(log.createdAt)}</td>
                    <td data-label="Action">
                      <strong>{log.action}</strong>
                    </td>
                    <td data-label="Target">
                      {log.targetCollection}/{log.targetId}
                    </td>
                    <td data-label="Actor">
                      {log.actorRole} ({log.actorId.slice(0, 8)})
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
