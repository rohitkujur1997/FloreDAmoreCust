import { Stack } from "expo-router";
import PageHeader from "@/src/components/PageHeader";
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }}>
    <Stack.Screen name="complete-profile" options={{ headerShown: true, header: () => <PageHeader title="Your profile" exitProfile /> }} />
  </Stack>;
}
