import { ComponentProps, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { PlatformPressable, useLinkBuilder } from "expo-router/react-navigation";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { colors } from "@/src/theme/theme";
import { hapticSelection } from "@/src/utils/haptics";

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
type IconName = ComponentProps<typeof Ionicons>["name"];
const icons: Record<string, [IconName, IconName]> = {
  index: ["home-outline", "home"],
  menu: ["restaurant-outline", "restaurant"],
  offers: ["sparkles-outline", "sparkles"],
  coupons: ["ticket-outline", "ticket"],
  profile: ["person-outline", "person"],
};

const AnimatedIcon = Animated.createAnimatedComponent(Ionicons);

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const tint = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    scale.set(withTiming(focused ? 1.06 : 1, { duration: reduced ? 0 : 200 }));
    tint.set(withTiming(focused ? 1 : 0, { duration: reduced ? 0 : 220 }));
  }, [focused, reduced, scale, tint]);
  const motion = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glyphColor = useAnimatedStyle(() => ({ color: interpolateColor(tint.value, [0, 1], [colors.muted, colors.background]) }));
  return <Animated.View style={[styles.icon, motion]}>
    <AnimatedIcon name={icons[name][focused ? 1 : 0]} size={23} style={[styles.glyph, glyphColor]} />
  </Animated.View>;
}

/** Keeps the original cream pill, tab sizing, labels and green background. */
export default function AnimatedTabBar({ state, descriptors, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { buildHref } = useLinkBuilder();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const routes = state.routes.filter(route => route.name in icons);
  const focused = routes.findIndex(route => route.key === state.routes[state.index]?.key);
  const tabWidth = width / routes.length;
  const offset = useSharedValue(0);
  const placed = useRef(false);
  useEffect(() => {
    if (!width) return;
    const next = Math.max(0, focused) * tabWidth + (tabWidth - 52) / 2;
    offset.set(reduced || !placed.current ? next : withTiming(next, { duration: 220 }));
    placed.current = true;
  }, [focused, tabWidth, width, reduced, offset]);
  const movement = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  return <View style={[styles.bar, {
    height: 66 + Math.max(insets.bottom, 8),
    paddingBottom: Math.max(insets.bottom, 8),
    paddingLeft: insets.left,
    paddingRight: insets.right,
  }]}>
    <View style={styles.row} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && focused >= 0 && <>
        <Animated.View pointerEvents="none" style={[styles.highlight, movement]} />
        <Animated.View pointerEvents="none" style={[styles.indicator, movement]} />
      </>}
      {routes.map(route => {
        const selected = route.key === state.routes[state.index]?.key;
        const options = descriptors[route.key].options;
        return <PlatformPressable href={buildHref(route.name, route.params)} key={route.key} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={options.tabBarAccessibilityLabel ?? options.title ?? route.name}
          onPress={() => {
            const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!selected && !event.defaultPrevented) {
              void hapticSelection();
              navigation.navigate(route.name, route.params);
            }
          }}
          onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
          style={styles.tab}>
          <TabIcon name={route.name} focused={selected} />
          <Text numberOfLines={1} style={[styles.label, selected && styles.selectedLabel]}>{options.title ?? route.name}</Text>
        </PlatformPressable>;
      })}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  bar: { paddingTop: 7, backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  row: { flex: 1, flexDirection: "row" },
  tab: { flex: 1, alignItems: "center", justifyContent: "flex-start", minHeight: 48 },
  icon: { width: 52, height: 32, alignItems: "center", justifyContent: "center" },
  glyph: { width: 26, height: 26, lineHeight: 26, textAlign: "center" },
  highlight: { position: "absolute", top: 0, left: 0, width: 52, height: 32, borderRadius: 16, backgroundColor: colors.cream },
  label: { marginTop: 3, color: colors.muted, fontSize: 11, fontWeight: "600" },
  selectedLabel: { color: colors.cream },
  indicator: { position: "absolute", left: 20, bottom: 1, width: 12, height: 2, borderRadius: 1, backgroundColor: colors.primary },
});
