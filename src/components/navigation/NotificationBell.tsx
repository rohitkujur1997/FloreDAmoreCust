import { useEffect, useRef } from "react";
import { Pressable, StyleProp, Text, TextStyle, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { colors } from "@/src/theme/theme";
import { hapticSelection } from "@/src/utils/haptics";

type Props = { unreadIds: string[]; loading: boolean; style: StyleProp<ViewStyle>; countStyle: StyleProp<TextStyle> };
export default function NotificationBell({ unreadIds, loading, style, countStyle }: Props) {
  const previous = useRef<Set<string> | null>(null);
  const reduced = useReducedMotion();
  const rotation = useSharedValue(0);
  const badgeScale = useSharedValue(1);
  const lift = useSharedValue(0);
  useEffect(() => {
    if (loading) { previous.current = null; return; }
    const arrived = previous.current !== null && unreadIds.some(id => !previous.current!.has(id));
    previous.current = new Set(unreadIds);
    if (!arrived || reduced) return;
    rotation.set(withSequence(withTiming(-10, { duration: 90 }), withTiming(10, { duration: 100 }), withTiming(-5, { duration: 90 }), withTiming(0, { duration: 120 })));
    lift.set(withSequence(withTiming(-2, { duration: 120 }), withTiming(0, { duration: 200 })));
    badgeScale.set(withSequence(withTiming(1.12, { duration: 140 }), withTiming(1, { duration: 180 })));
  }, [unreadIds, loading, reduced, rotation, badgeScale, lift]);
  useEffect(() => () => { cancelAnimation(rotation); cancelAnimation(badgeScale); cancelAnimation(lift); }, [rotation, badgeScale, lift]);
  const bell = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }, { rotate: `${rotation.value}deg` }] }));
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: badgeScale.value }] }));
  return <Pressable accessibilityRole="button" accessibilityLabel={`Notifications, ${unreadIds.length} unread`} style={style} onPress={() => { void hapticSelection(); router.push("/notifications"); }}>
    <Animated.View style={bell}><Ionicons name="notifications-outline" size={22} color={colors.primary} /></Animated.View>
    {unreadIds.length > 0 && <Animated.View style={badge}><Text accessibilityLiveRegion="polite" style={countStyle}>{unreadIds.length}</Text></Animated.View>}
  </Pressable>;
}
