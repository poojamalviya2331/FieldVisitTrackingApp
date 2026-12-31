const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const { writeAuditLog } = require("../utils/audit");

const VALID_ROLES = new Set(["employee", "manager", "admin"]);

async function assertAdmin(request) {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required");
  }
  const tokenRole = request.auth.token?.role;
  if (tokenRole === "admin") return { uid: request.auth.uid, role: "admin" };

  const userDoc = await admin.firestore().collection("users").doc(request.auth.uid).get();
  if (userDoc.exists && userDoc.data()?.role === "admin" && userDoc.data()?.isActive !== false) {
    return { uid: request.auth.uid, role: "admin" };
  }
  throw new HttpsError("permission-denied", "Admin privileges required");
}

/**
 * Sync the caller's Auth custom claim from their authoritative Firestore role
 * (never accepts a role parameter from the client).
 */
exports.syncMyClaims = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Authentication required");
  }
  const uid = request.auth.uid;
  const userRef = admin.firestore().collection("users").doc(uid);
  const snapshot = await userRef.get();
  const role = snapshot.exists && VALID_ROLES.has(snapshot.data()?.role)
    ? snapshot.data().role
    : "employee";
  const isActive = snapshot.exists ? snapshot.data()?.isActive !== false : true;

  await admin.auth().setCustomUserClaims(uid, { role });
  return { role, isActive };
});

/**
 * Admin-only: change a user's role in both Auth Custom Claims and Firestore.
 */
exports.setUserRole = onCall({ cors: true }, async (request) => {
  const actor = await assertAdmin(request);
  const targetUid = String(request.data?.uid || "").trim();
  const newRole = String(request.data?.role || "").trim();

  if (!targetUid || !VALID_ROLES.has(newRole)) {
    throw new HttpsError("invalid-argument", "Provide a valid uid and role (employee, manager, admin)");
  }

  await admin.auth().setCustomUserClaims(targetUid, { role: newRole });
  await admin.firestore().collection("users").doc(targetUid).set(
    {
      role: newRole,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await writeAuditLog({
    actorId: actor.uid,
    actorRole: actor.role,
    action: "user.role.updated",
    targetCollection: "users",
    targetId: targetUid,
    metadata: { role: newRole },
  });

  return { success: true, uid: targetUid, role: newRole };
});

/**
 * Admin-only: assign or clear an employee's manager.
 */
exports.assignManager = onCall({ cors: true }, async (request) => {
  const actor = await assertAdmin(request);
  const targetUid = String(request.data?.uid || "").trim();
  const managerId = request.data?.managerId ? String(request.data.managerId).trim() : null;

  if (!targetUid) {
    throw new HttpsError("invalid-argument", "Provide a valid user uid");
  }

  await admin.firestore().collection("users").doc(targetUid).set(
    {
      managerId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await writeAuditLog({
    actorId: actor.uid,
    actorRole: actor.role,
    action: "user.manager.assigned",
    targetCollection: "users",
    targetId: targetUid,
    metadata: { managerId },
  });

  return { success: true, uid: targetUid, managerId };
});

/**
 * Admin-only: activate or deactivate a user account.
 */
exports.setUserActiveStatus = onCall({ cors: true }, async (request) => {
  const actor = await assertAdmin(request);
  const targetUid = String(request.data?.uid || "").trim();
  const isActive = Boolean(request.data?.isActive);

  if (!targetUid) {
    throw new HttpsError("invalid-argument", "Provide a valid user uid");
  }
  if (targetUid === actor.uid && !isActive) {
    throw new HttpsError("failed-precondition", "Admins cannot deactivate their own account");
  }

  await admin.auth().updateUser(targetUid, { disabled: !isActive });
  await admin.firestore().collection("users").doc(targetUid).set(
    {
      isActive,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await writeAuditLog({
    actorId: actor.uid,
    actorRole: actor.role,
    action: isActive ? "user.activated" : "user.deactivated",
    targetCollection: "users",
    targetId: targetUid,
    metadata: { isActive },
  });

  return { success: true, uid: targetUid, isActive };
});
