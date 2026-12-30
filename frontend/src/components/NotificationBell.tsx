/** FILE: components/NotificationBell.tsx - link to /notifications with the unread counter. */
import { Link } from "react-router-dom";
import { useNotifications } from "../utils/useNotifications";

export default function NotificationBell() {
  const { data } = useNotifications(true);
  const unread = data?.unreadCount ?? 0;

  return (
    <Link
      to="/notifications"
      className="relative text-sm text-slate-600 hover:text-brand-700"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
    >
      <span aria-hidden="true">🔔</span>
      {unread > 0 && (
        <span className="absolute -right-3 -top-2 rounded-full bg-red-600 px-1.5 text-xs font-semibold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}