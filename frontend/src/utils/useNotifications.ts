/** FILE: utils/useNotifications.ts - one shared query, so the bell and the page never disagree. */
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { NotificationList } from "../api/types";

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get<NotificationList>("/notifications"),
    enabled,                  // visitors have no notifications: do not even ask
    refetchInterval: 60_000,  // no real time: we ask again every minute
  });
}