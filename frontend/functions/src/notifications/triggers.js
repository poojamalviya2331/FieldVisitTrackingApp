const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");

async function dispatchUserNotification({ recipientId, type, title, body, data = {} }) {
  if (!recipientId) return;
  const db = admin.firestore();

  // 1. Always persist in-app notification document
  await db.collection("notifications").add({
    recipientId,
    type,
    title,
    body,
    data,
    read: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // 2. Send FCM push to all registered device tokens (if any)
  const userSnap = await db.collection("users").doc(recipientId).get();
  if (!userSnap.exists) return;

  const tokenMap = userSnap.data()?.fcmTokens || {};
  const entries = Object.entries(tokenMap).filter(([, item]) => Boolean(item?.token));
  if (entries.length === 0) return;

  const tokens = entries.map(([, item]) => item.token);
  const response = await admin.messaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: {
      type,
      route: String(data.route || "/dashboard"),
      entityId: String(data.entityId || ""),
    },
    android: {
      priority: "high",
      notification: {
        channelId: "fieldflow_updates",
        sound: "default",
      },
    },
  });

  // Clean up invalid/unregistered tokens
  const staleDeletes = {};
  response.responses.forEach((res, index) => {
    if (!res.success) {
      const code = res.error?.code || "";
      if (
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token"
      ) {
        const deviceId = entries[index][0];
        staleDeletes[`fcmTokens.${deviceId}`] = admin.firestore.FieldValue.delete();
      }
    }
  });

  if (Object.keys(staleDeletes).length > 0) {
    await db.collection("users").doc(recipientId).update(staleDeletes);
  }
}

exports.onTaskCreated = onDocumentCreated("tasks/{taskId}", async (event) => {
  const task = event.data?.data();
  if (!task || !task.assignedTo) return;
  await dispatchUserNotification({
    recipientId: task.assignedTo,
    type: "task_assigned",
    title: "New Task Assigned",
    body: `${task.title}${task.clientName ? ` · ${task.clientName}` : ""}`,
    data: { route: "/tasks", entityId: event.params.taskId },
  });
});

exports.onVisitCreated = onDocumentCreated("visits/{visitId}", async (event) => {
  const visit = event.data?.data();
  if (!visit || !visit.employeeId) return;
  // Notify only when a manager/admin assigns a visit to an employee
  if (!visit.assignedBy || visit.assignedBy === visit.employeeId) return;
  await dispatchUserNotification({
    recipientId: visit.employeeId,
    type: "visit_assigned",
    title: "New Client Visit Assigned",
    body: `${visit.clientName} on ${visit.visitDate} at ${visit.plannedTime}`,
    data: { route: "/schedule", entityId: event.params.visitId },
  });
});
