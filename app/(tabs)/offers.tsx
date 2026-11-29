import { useEffect, useRef, useState } from "react";
import AppButton from "@/src/components/AppButton";
import { useCoupons } from "@/src/features/coupons/useCoupons";
import { useAuth } from "@/src/features/auth/useAuth";
import EmptyState from "@/src/components/EmptyState";
import ErrorState from "@/src/components/ErrorState";
import LoadingScreen from "@/src/components/LoadingScreen";
import OfferCard from "@/src/components/OfferCard";
import Screen from "@/src/components/Screen";
import SectionIntro from "@/src/components/SectionIntro";
import { useOffers } from "@/src/features/offers/useOffers";
import { colors } from "@/src/theme/theme";
import { Platform, StyleSheet, Text, View } from "react-native";
export default function OffersScreen() {
  const { active, upcoming, loading, error, refresh: refreshOffers } = useOffers();
  const { refresh: refreshCoupons } = useCoupons();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<Error | null>(null);
  const busy = useRef(false);
  const generation = useRef(0);
  useEffect(() => {
    const currentGeneration = ++generation.current;
    return () => { generation.current = currentGeneration + 1; busy.current = false; };
  }, [user?.uid]);
  async function refresh() {
    if (busy.current || !user) return;
    busy.current = true;
    const request = generation.current;
    setRefreshing(true); setRefreshError(null);
    try {
      // Wait for both reads, including when one fails before the other completes.
      const results = await Promise.allSettled([refreshOffers(), refreshCoupons()]);
      const failure = results.find(result => result.status === "rejected");
      if (failure?.status === "rejected" && generation.current === request) {
        setRefreshError(failure.reason instanceof Error ? failure.reason : new Error("Please check your connection and try again."));
      }
    } finally {
      if (generation.current === request) { busy.current = false; setRefreshing(false); }
    }
  }
  if (loading) return <LoadingScreen />;
  return <Screen refreshing={refreshing} onRefresh={() => void refresh()} contentContainerStyle={{ flexGrow: 1 }}>
    <SectionIntro title="More to love." description="Little treats for your next café moment. Find an offer, claim it, and make it yours." icon="sparkles-outline" />
    {Platform.OS === "web" && <AppButton title="Refresh offers" variant="secondary" loading={refreshing} onPress={() => void refresh()} style={{ marginBottom: 16 }} />}
    {refreshError && !error && <ErrorState error={refreshError} message="We couldn’t refresh your offers and coupons. Please try again." onRetry={() => void refresh()} />}
    {error ? <ErrorState error={error} message="We couldn’t load the offers. Please reconnect and try again." onRetry={() => void refresh()} /> : <>
      <View style={styles.heading}><Text style={styles.title}>Ready to enjoy</Text><Text style={styles.count}>{active.length} live</Text></View>
      {active.length === 0 ? <EmptyState title="Good things are brewing" message="Fresh offers will appear here. Come back for a little more amore." /> : <View style={styles.list}>{active.map(offer => <OfferCard key={offer.id} offer={offer} />)}</View>}
      {upcoming.length > 0 && <><View style={styles.heading}><Text style={styles.title}>On the horizon</Text><Text style={styles.count}>{upcoming.length} upcoming</Text></View><View style={styles.list}>{upcoming.map(offer => <OfferCard key={offer.id} offer={offer} upcoming />)}</View></>}
    </>}
  </Screen>;
}
const styles = StyleSheet.create({ heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16, marginTop: 8 }, title: { flex: 1, color: colors.text, fontSize: 20, fontWeight: "700" }, count: { color: colors.primary, fontSize: 12, fontWeight: "600" }, list: { gap: 16, marginBottom: 24 } });
