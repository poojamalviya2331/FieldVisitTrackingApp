const admin = require("firebase-admin");

/**
 * Write an immutable entry to auditLogs using Admin SDK.
 */
async function writeAuditLog({ actorId, actorRole, action, targetCollection, targetId, metadata = {} }) {
  try {
    await admin.firestore().collection("auditLogs").add({
      actorId: actorId || "system",
      actorRole: actorRole || "system",
      action,
      targetCollection,
      targetId,
      metadata,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}

module.exports = { writeAuditLog };
