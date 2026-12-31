importScripts("https://www.gstatic.com/firebasejs/11.0.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.0.0/firebase-messaging-compat.js");

self.addEventListener("push", (event) => {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const title = payload.notification?.title || "FieldFlow";
    const options = {
      body: payload.notification?.body || "You have a new update.",
      icon: "/favicon.svg",
      badge: "/favicon.svg",
      data: payload.data || {},
    };
    event.waitUntil(self.registration.showNotification(title, options));
  } catch {
    // Ignore malformed push payloads
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetRoute = event.notification?.data?.route || "/dashboard";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ("focus" in client) {
          client.focus();
          client.postMessage({ type: "OPEN_ROUTE", route: targetRoute });
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetRoute);
      }
      return undefined;
    })
  );
});
