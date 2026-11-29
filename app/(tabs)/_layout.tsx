import AnimatedTabBar from "@/src/components/navigation/AnimatedTabBar";
import { Redirect, Tabs } from "expo-router";
import LoadingScreen from "@/src/components/LoadingScreen";
import ErrorState from "@/src/components/ErrorState";
import { useAuth } from "@/src/features/auth/useAuth";
import { useCustomer } from "@/src/features/customers/useCustomer";
import { APP_CONFIG } from "@/src/constants/config";
const tabs = [
  { name: "index", title: "Home" },
  { name: "menu", title: "Menu" },
  { name: "offers", title: "Offers" },
  { name: "coupons", title: "Coupons" },
  { name: "profile", title: "Profile" },
];
export default function TabsLayout() {
  const { user, isInitializing } = useAuth();
  const { customer, loading, error, retry } = useCustomer();
  if (isInitializing) return <LoadingScreen />;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (loading) return <LoadingScreen />;
  if (error) return <ErrorState onRetry={retry} error={error} message="Unable to load your profile. Please reconnect and try again." />;
  if (!customer) return <Redirect href="/(auth)/complete-profile" />;
  if (customer.status !== "active" || customer.businessId !== APP_CONFIG.businessId)
    return <ErrorState error={error} message="Your customer account is unavailable. Please contact the cafe." />;
  return <Tabs tabBar={props => <AnimatedTabBar {...props} />} screenOptions={{ headerShown: false }}>
    {tabs.map(tab => <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />)}
    <Tabs.Screen name="orders" options={{ href: null }} />
  </Tabs>;
}
