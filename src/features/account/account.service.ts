import { signOut } from 'firebase/auth';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth } from '@/src/firebase/auth';
import { db } from '@/src/firebase/firestore';
import { readCache } from '@/src/cache/read-cache';
import { unregisterPushToken } from '@/src/features/notifications/notification.service';

export async function signOutPausedAccount() {
  // Paused sessions cannot mutate notification documents. Removal is performed
  // before the request; local sign-out must still work after a pause.
  await signOut(auth);
  await readCache.clear();
}
export async function requestCustomerDeletion() {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before requesting deletion.');
  await unregisterPushToken(user.uid);
  const reference = doc(db, 'customerAccountDeletions', user.uid);
  await runTransaction(db, async transaction => {
    const previous = await transaction.get(reference);
    if (previous.exists() && previous.data().status === 'pending') return;
    transaction.set(reference, {
      uid: user.uid, email: user.email?.trim().toLowerCase() ?? null,
      phone: user.phoneNumber ?? null, status: 'pending', requestedAt: serverTimestamp(),
      restoredAt: null, restoredBy: null,
    });
  });
  await signOutPausedAccount();
}
export function accountErrorMessage(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
  if (code === 'permission-denied') return 'This request is not available for your account. Contact the café owner. Owner accounts must transfer ownership first.';
  if (code === 'unavailable' || code === 'deadline-exceeded') return 'Unable to confirm your request. Check your connection and try again, or contact the café to check its status.';
  return 'Unable to complete this request. Please try again or contact the café.';
}
