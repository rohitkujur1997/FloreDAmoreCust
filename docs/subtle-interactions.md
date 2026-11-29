# Subtle interactions

Only the three requested interactions were added to the restored interface:

- Haptics: selection feedback on tabs, menu/coupon categories, branch selection and notification navigation; light feedback on enabled AppButtons; success/error patterns for claims, sign-in and profile saving. Unsupported-device errors are swallowed. Apple success feedback now waits for successful Firebase sign-in.
- Tab bar: the original green surface, cream 52×32 pill, icon sizes, labels and safe-area height remain. The pill and a small gold indicator slide together over 220 ms. Icons scale up to 1.06 and smoothly change tint. Existing navigation events and web links are preserved; order history remains hidden from the bar.
- Notification badge: existing live notification subscriptions drive the count. New unread IDs trigger a short 2 px bell bounce/wiggle and subtle count pulse. Initial history, mark-as-read and ordinary renders do not trigger the animation. The original badge dimensions and colors are unchanged.

Animations respect system reduced-motion preferences. No new dependencies, native configuration, backend, toasts, sheets or page designs were introduced. Nothing was published.

Validation: TypeScript, Expo lint and Android/iOS/web exports. Check haptics on a physical device; also check tab switching, reduced motion, a new unread notification, marking it read and returning to Home.

Offers now also supports native pull-to-refresh with the existing theme's indicator. Both campaigns and personal coupons are read from the server using the same scoped queries as their live subscriptions. The indicator waits for both results, retries are available after failure, repeated pulls are guarded, and late responses from an old account/unmounted subscription are ignored. Empty/short Offers pages remain pullable. Web has a matching manual refresh button. No new packages or backend changes are needed.
