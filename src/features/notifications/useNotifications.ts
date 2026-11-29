import { useAuth } from "@/src/features/auth/useAuth";
import { useSubscription } from "@/src/hooks/useSubscription";
import type { AppNotification } from "./notification.types";
import { subscribeToNotifications } from "./notification.service";
const empty: AppNotification[] = [];
export function useNotifications() {
  const { user } = useAuth();
  const { value, loading, error } = useSubscription(user?.uid ?? null, empty, subscribeToNotifications);
  return { notifications: value, loading, error,
    unreadCount: value.filter(item => !item.readAt).length, };
}
