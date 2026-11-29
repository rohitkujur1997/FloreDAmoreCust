export const APP_CONFIG = {
  businessId: process.env.EXPO_PUBLIC_BUSINESS_ID ?? "flore-damore",
  functionsRegion:
    process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION ?? "asia-south1",
  birthdayWindowDaysBefore: 3,
  birthdayWindowDaysAfter: 3,
} as const;
