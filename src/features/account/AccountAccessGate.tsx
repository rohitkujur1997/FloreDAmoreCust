import { type PropsWithChildren, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/src/firebase/firestore';
import { useAuthContext } from '@/src/features/auth/AuthProvider';
import LoadingScreen from '@/src/components/LoadingScreen';
import Screen from '@/src/components/Screen';
import AppButton from '@/src/components/AppButton';
import { openSupportLink, SUPPORT_EMAIL } from '@/src/components/SupportLinks';
import { colors, spacing } from '@/src/theme/theme';
import { readCache } from '@/src/cache/read-cache';
import { signOutPausedAccount } from './account.service';

export default function AccountAccessGate({ children }: PropsWithChildren) {
  const { user, isInitializing } = useAuthContext();
  const uid = user?.uid;
  const [state, setState] = useState<{ uid: string; ready: boolean; paused: boolean; error: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!uid) return;
    let active = true;
    const results = new Map<string, { paused: boolean; error: boolean }>();
    const publish = () => {
      if (!active) return;
      const values = [...results.values()];
      const paused = values.some(value => value.paused);
      setState({ uid, ready: results.size === 2, paused, error: values.some(value => value.error) });
      if (paused) void readCache.clear().catch(() => {});
    };
    const timeout = setTimeout(() => {
      for (const name of ['customerAccountDeletions', 'staffAccountDeletions']) {
        if (!results.has(name)) results.set(name, { paused: false, error: true });
      }
      publish();
    }, 10000);
    const stops = ['customerAccountDeletions', 'staffAccountDeletions'].map(name => onSnapshot(doc(db, name, uid), { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache) return;
      results.set(name, { paused: snapshot.exists() && snapshot.data().status !== 'restored', error: false }); publish();
    }, error => {
      // Compatible with older rules during rollout. Actual data permissions are
      // always enforced by Firestore; connectivity failures are not bypassed.
      results.set(name, { paused: false, error: error.code !== 'permission-denied' }); publish();
    }));
    return () => { active = false; clearTimeout(timeout); stops.forEach(stop => stop()); };
  }, [uid, attempt]);
  if (isInitializing || (uid && (state?.uid !== uid || !state.ready))) return <LoadingScreen />;
  if (!uid || (!state?.paused && !state?.error)) return children;
  return <Screen><View style={{ gap: spacing.lg, paddingVertical: spacing.xl }}>
    <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 28, fontWeight: '700' }}>{state.paused ? 'Account access paused' : 'Unable to check account access'}</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>{state.paused ? 'You requested account deletion. Contact the café owner within 30 days to restore access. After that, the owner handles permanent login deletion manually. Your access stays paused until the owner handles your request.' : 'Check your internet connection and try again.'}</Text>
    <AppButton title="Check access again" variant="secondary" onPress={() => { setState(null); setAttempt(value => value + 1); }} />
    <AppButton title="Sign out" loading={busy} onPress={async () => { setBusy(true); setMessage(''); try { await signOutPausedAccount(); } catch { setMessage('Unable to finish signing out. Please try again.'); } finally { setBusy(false); } }} />
    {!!message && <Text accessibilityRole="alert" style={{ color: colors.muted }}>{message}</Text>}
    <AppButton title="Contact the café" variant="secondary" onPress={() => void openSupportLink(`mailto:${SUPPORT_EMAIL}`)} />
  </View></Screen>;
}
