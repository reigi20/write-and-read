/**
 * FILE: pages/Notifications.tsx - list of notifications (wireframe W09).
 * Only reachable through <ProtectedRoute>, so someone is always logged in here.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { AppNotification } from "../api/types";
import { useNotifications } from "../utils/useNotifications";

function describe(n: AppNotification): string {
  if (n.type === "new_comment") {
    return `${n.actor?.displayName ?? "Someone"} commented on chapter ${n.chapter.number} of ${n.work.title}`;
  }
  return `New chapter in ${n.work.title}: ${n.chapter.number}. ${n.chapter.title}`;
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data, isPending, isError, error } = useNotifications(true);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const markRead = useMutation({
    mutationFn: (id: number) => api.post<void>(`/notifications/${id}/read`),
    onSuccess: refresh,
  });
  const markAll = useMutation({
    mutationFn: () => api.post<void>("/notifications/read-all"),
    onSuccess: refresh,
  });

  if (isPending) return <p className="text-slate-500">Loading notifications...</p>;
  if (isError)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error.message}
      </p>
    );

  function open(n: AppNotification) {
    if (!n.isRead) markRead.mutate(n.id);
    navigate(`/works/${n.work.id}/chapters/${n.chapter.number}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-slate-900">Notifications</h1>
        {data.unreadCount > 0 && (
          <button className="btn-secondary" onClick={() => markAll.mutate()} disabled={markAll.isPending}>
            Mark all as read
          </button>
        )}
      </div>

      {(markRead.isError || markAll.isError) && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          Could not update the notifications. Please try again.
        </p>
      )}

      {data.items.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white p-6 text-center text-slate-500">
          You have no notifications yet. <Link to="/" className="text-brand-700 hover:underline">Find authors to follow</Link>.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
          {data.items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => open(n)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 ${n.isRead ? "" : "bg-brand-50"}`}
              >
                <span
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.isRead ? "bg-transparent" : "bg-blue-600"}`}
                  aria-label={n.isRead ? "Read" : "Unread"}
                />
                <span className="flex-1">
                  <span className={`block text-sm ${n.isRead ? "text-slate-600" : "font-semibold text-slate-900"}`}>
                    {describe(n)}
                  </span>
                  <span className="block text-xs text-slate-500">{new Date(n.createdAt).toLocaleString()}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}