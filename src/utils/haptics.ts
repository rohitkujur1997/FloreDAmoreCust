import * as Haptics from "expo-haptics";

// Optional device feedback must never turn a successful sign-in or claim into an error.
async function safely(action: () => Promise<void>) {
  try { await action(); } catch { /* Unsupported or unavailable device feedback. */ }
}

export const hapticSelection = () => safely(() => Haptics.selectionAsync());
export const hapticLight = () => safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const hapticMedium = () => safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const hapticSuccess = () => safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const hapticError = () => safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
export const hapticWarning = () => safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
