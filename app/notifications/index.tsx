import { Alert, Pressable, StyleSheet, Text } from "react-native";
import SectionIntro from "@/src/components/SectionIntro";
import { openNotificationTarget } from "@/src/features/notifications/notification.navigation";
import ErrorState from "@/src/components/ErrorState";

import Screen from "@/src/components/Screen";
import LoadingScreen from "@/src/components/LoadingScreen";
import EmptyState from "@/src/components/EmptyState";
import {
  markNotificationRead,
} from "@/src/features/notifications/notification.service";
import { useNotifications } from "@/src/features/notifications/useNotifications";
import { formatDateTime } from "@/src/utils/date.utils";
import { colors, spacing } from "@/src/theme/theme";

export default function NotificationsScreen() {
  const { notifications, loading, error } = useNotifications();

  if (loading) return <LoadingScreen />;
  if (error) return <Screen><ErrorState error={error} message="Unable to load. Please reconnect and try again." /></Screen>;

  return (
    <Screen>
      <SectionIntro title="A little news for you." description="Rewards, reminders and little reasons to stop by." icon="notifications-outline" />

      {notifications.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          message="Offers, coupon reminders and birthday rewards will appear here."
        />
      ) : (
        notifications.map((item) => (
          <Pressable
            key={item.id}
            style={[styles.card, !item.readAt && styles.unread]}
            onPress={() => { openNotificationTarget(item.data); void markNotificationRead(item.id).catch(() => Alert.alert("Unable to update notification", "Please try again.")); }}
          >
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.meta}>{formatDateTime(item.createdAt)}</Text>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  unread: { borderColor: colors.primary },
  cardTitle: { color: colors.text, fontWeight: "900", fontSize: 16 },
  body: { color: colors.muted, marginTop: 6, lineHeight: 20 },
  meta: { color: colors.primary, marginTop: 10, fontSize: 12 },
});
