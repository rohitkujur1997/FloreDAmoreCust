import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useBranches } from '@/src/features/branches/BranchProvider';
import { colors } from '@/src/theme/theme';
import AppButton from './AppButton';
export default function DeveloperTesting() {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const { testing, enterTesting, leaveTesting } = useBranches();
  return <View style={{ gap: 12, marginTop: 24 }}>
    <AppButton title={open ? 'Close developer options' : 'Developer testing'} variant="secondary" onPress={() => { setOpen(value => !value); setConfirmation(''); }} />
    {open && <>
      <Text style={{ color: colors.muted, lineHeight: 22 }}>Preview the Flore D’Amore testing branch menu for this session. This is not a separate database: offers and coupons remain shared. Do not claim real rewards just to test the menu.</Text>
      {testing ? <AppButton title="Exit testing branch" onPress={leaveTesting} /> : <>
        <Text style={{ color: colors.text }}>Type TEST to explicitly select the testing branch.</Text>
        <TextInput accessibilityLabel="Type TEST to enable testing branch" value={confirmation} onChangeText={setConfirmation} autoCorrect={false} autoCapitalize="characters" style={{ color: colors.text, padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }} />
        <AppButton title="Enter testing branch" disabled={confirmation !== 'TEST'} onPress={() => { enterTesting(); setConfirmation(''); }} />
      </>}
    </>}
  </View>;
}
