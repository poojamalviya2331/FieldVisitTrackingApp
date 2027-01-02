import { useEffect, useState } from "react";
import { Bell, Check, Construction, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useNotificationStore } from "../../store/notificationStore";
import { notificationService } from "../../services/notifications/notificationService";

export const NotificationBell = () => {
  const userId = useAuthStore((state) => state.user?.id);
  const items = useNotificationStore((state) => state.items);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const hasError = useNotificationStore((state) => state.hasError);
  const subscribe = useNotificationStore((state) => state.subscribe);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [underConstructionOpen, setUnderConstructionOpen] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(
    typeof Notification !== "undefined" && Notification.permission === "granted"
  );

  useEffect(() => {
    if (!userId) return;
    const unsubFirestore = subscribe(userId);
    let unsubForeground: (() => void) | undefined;

    void notificationService
      .subscribeForegroundMessages(() => {
        // Firestore listener automatically updates the bell list.
      })
      .then((unsub) => {
        unsubForeground = unsub;
      });

    return () => {
      unsubFirestore();
      unsubForeground?.();
    };
  }, [userId, subscribe]);

  const enablePush = async () => {
    try {
      const token = await notificationService.registerWebPushToken();
      if (token) {
        setPushEnabled(true);
        return;
      }
    } catch {
      // Fall through to under-construction notice when push is unavailable
    }
    setOpen(false);
    setUnderConstructionOpen(true);
  };

  const handleBellClick = () => {
    const notificationsUnavailable = !userId || hasError || items.length === 0;

    if (notificationsUnavailable) {
      setOpen(false);
      setUnderConstructionOpen(true);
      return;
    }

    setOpen((prev) => !prev);
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        className="icon-action"
        aria-label="Notifications"
        onClick={handleBellClick}
        style={{ position: "relative" }}
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -4,
              right: -4,
              minWidth: 16,
              height: 16,
              padding: "0 4px",
              borderRadius: 99,
              background: "#c2df59",
              color: "#142a29",
              fontSize: 10,
              fontWeight: 800,
              display: "grid",
              placeItems: "center",
              border: "1.5px solid #ffffff",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label="Notifications panel" className="notification-dropdown">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderBottom: "1px solid #edf1ed",
            }}
          >
            <strong style={{ fontSize: 13, color: "#193032" }}>Notifications</strong>
            {!pushEnabled && typeof Notification !== "undefined" && (
              <button
                type="button"
                className="button-quiet"
                style={{ minHeight: 28, padding: "4px 9px", fontSize: 11 }}
                onClick={() => void enablePush()}
              >
                Enable push
              </button>
            )}
          </div>
          <div style={{ maxHeight: 300, overflowY: "auto" }}>
            {items.length === 0 ? (
              <p style={{ padding: 18, margin: 0, fontSize: 12, color: "#71827b", textAlign: "center" }}>
                No notifications yet.
              </p>
            ) : (
              items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    void markAsRead(item.id);
                    setOpen(false);
                    if (item.data?.route) navigate(item.data.route);
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "11px 14px",
                    border: 0,
                    borderBottom: "1px solid #f0f4ef",
                    background: item.read ? "#ffffff" : "#f7fce9",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <strong style={{ display: "block", fontSize: 12, color: "#203838" }}>
                      {item.title}
                    </strong>
                    <small style={{ display: "block", marginTop: 2, fontSize: 11, color: "#647670" }}>
                      {item.body}
                    </small>
                  </div>
                  {!item.read && <Check size={13} color="#6b8e3d" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {underConstructionOpen && (
        <div
          className="validation-overlay"
          role="presentation"
          onClick={() => setUnderConstructionOpen(false)}
        >
          <section
            className="validation-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="notification-under-construction-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2 id="notification-under-construction-title">
                Under Construction <Construction size={22} />
              </h2>
              <button
                type="button"
                onClick={() => setUnderConstructionOpen(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </header>
            <div className="validation-message-list">
              <p>Notifications are currently under construction and will be available soon.</p>
            </div>
            <footer>
              <button
                type="button"
                className="button-primary"
                onClick={() => setUnderConstructionOpen(false)}
              >
                OK
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
};
