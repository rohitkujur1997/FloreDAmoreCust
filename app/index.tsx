import { Redirect } from "expo-router";
import LoadingScreen from "@/src/components/LoadingScreen";
import ErrorState from "@/src/components/ErrorState";
import { useAuth } from "@/src/features/auth/useAuth";
import { useCustomer } from "@/src/features/customers/useCustomer";
export default function Index() {
  const { user, isInitializing } = useAuth();
  const { customer, loading, error, retry } = useCustomer();
  if (isInitializing) return <LoadingScreen />;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (loading) return <LoadingScreen />;
  if (error) return <ErrorState onRetry={retry} error={error} message="Unable to load your profile. Please reconnect and try again." />;
  return <Redirect href={customer ? "/(tabs)" : "/(auth)/complete-profile"} />;
}
