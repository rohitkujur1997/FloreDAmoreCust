import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppButton from '@/src/components/AppButton';
import AppInput from '@/src/components/AppInput';
import { colors, spacing } from '@/src/theme/theme';
import { accountErrorMessage, requestCustomerDeletion } from './account.service';

export default function AccountDeletionCard() {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  async function submit() {
    if (submitting.current || confirmation !== 'DELETE') return;
    submitting.current = true; setBusy(true); setError('');
    try { await requestCustomerDeletion(); }
    catch (problem) { setError(accountErrorMessage(problem)); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>Delete account</Text>
    <Text style={styles.description}>Requesting deletion pauses access for this account and signs you out. Contact the café owner within 30 days to restore access.</Text>
    <Text style={styles.description}>After 30 days, the owner handles permanent login deletion manually. Deletion is not automatic. Purchase history and café business records are retained. If you use this same login in the staff app, its access is paused too.</Text>
    {!open ? <AppButton title="Request account deletion" variant="danger" onPress={() => setOpen(true)} /> : <>
      <AppInput label="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} editable={!busy} autoCapitalize="characters" autoCorrect={false} />
      <AppButton title="Pause access and request deletion" variant="danger" disabled={confirmation !== 'DELETE'} loading={busy} onPress={() => void submit()} />
      <AppButton title="Keep my account" variant="secondary" disabled={busy} onPress={() => { setOpen(false); setConfirmation(''); setError(''); }} />
    </>}
    {!!error && <Text accessibilityRole="alert" style={styles.description}>{error}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  card: { padding: spacing.lg, marginTop: spacing.xl, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  title: { color: colors.text, fontSize: 21, fontWeight: '700' },
  description: { color: colors.muted, lineHeight: 22 },
});
