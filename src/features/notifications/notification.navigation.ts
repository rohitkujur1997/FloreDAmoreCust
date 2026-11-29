import { router } from "expo-router";

export function openNotificationTarget(data?: Record<string, unknown>) {
  const valid = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/");
  if (valid(data?.couponId)) router.push({ pathname: "/coupon/[couponId]", params: { couponId: data.couponId } });
  else if (valid(data?.offerId)) router.push({ pathname: "/offer/[offerId]", params: { offerId: data.offerId } });
  else router.push("/notifications");
}
