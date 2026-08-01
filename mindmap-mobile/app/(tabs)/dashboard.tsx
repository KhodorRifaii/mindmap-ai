import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUpRight,
  Map as MapIcon,
  Flame,
  BookOpen,
  AlertCircle,
  Plus,
  RotateCw,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withTiming,
  withDelay,
  withSpring,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolation,
  Easing,
  FadeIn,
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { useAuthStore } from "@/store/authStore";
import { getMaps, getAnalytics, type AnalyticsOverview } from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";

type MapItem = {
  id: string;
  title: string;
  _count?: { nodes?: number };
  updated_at?: string;
  updatedAt?: string;
};

function formatRelative(iso: string | null): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "—";

  const diffMs = Date.now() - then;
  if (diffMs < 0) return "Just now";

  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;

  const years = Math.floor(days / 365);
  return `${years}y ago`;
}

function NodeGlyph({ count, color }: { count: number; color: string }) {
  const dots = Math.min(Math.max(count, 1), 9);
  const pts = [
    [4, 4], [18, 7], [11, 14], [24, 16], [7, 22],
    [20, 25], [14, 5], [3, 16], [25, 6],
  ].slice(0, dots);

  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, []);

  return (
    <View style={styles.glyph}>
      {pts.map(([x, y], i) => (
        <GlyphDot key={i} x={x} y={y} color={color} index={i} pulse={pulse} />
      ))}
    </View>
  );
}

function GlyphDot({
  x, y, color, index, pulse,
}: {
  x: number;
  y: number;
  color: string;
  index: number;
  pulse: Animated.SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const offset = (index % 3) * 0.33;
    const p = (pulse.value + offset) % 1;
    return {
      opacity: 0.45 + Math.sin(p * Math.PI) * 0.55,
      transform: [{ scale: 0.85 + Math.sin(p * Math.PI) * 0.35 }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.glyphDot,
        style,
        { left: x, top: y, backgroundColor: color, shadowColor: color },
      ]}
    />
  );
}

function StatCard({
  icon,
  value,
  label,
  accent,
  delay,
  soft,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  accent: string;
  delay: number;
  soft?: boolean;
}) {
  const o = useSharedValue(0);
  const y = useSharedValue(16);
  const s = useSharedValue(0.94);

  useEffect(() => {
    o.value = withDelay(delay, withTiming(1, { duration: 600 }));
    y.value = withDelay(
      delay,
      withTiming(0, { duration: 700, easing: Easing.out(Easing.cubic) }),
    );
    s.value = withDelay(delay, withSpring(1, { damping: 16, stiffness: 160 }));
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: o.value,
    transform: [{ translateY: y.value }, { scale: s.value }],
  }));

  return (
    <Animated.View style={[styles.statWrap, style]}>
      <View style={styles.statCard}>
        <LinearGradient
          colors={[`${accent}26`, "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={styles.statGlow}
        />

        <View
          style={[
            styles.statIcon,
            { backgroundColor: `${accent}1f`, borderColor: `${accent}38` },
          ]}
        >
          {icon}
        </View>

        <Text style={[styles.statValue, soft && styles.statValueSoft]}>
          {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
}

function PressCard({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: object;
}) {
  const s = useSharedValue(1);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: s.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => (s.value = withSpring(0.975, { damping: 20, stiffness: 400 }))}
      onPressOut={() => (s.value = withSpring(1, { damping: 15, stiffness: 300 }))}
    >
      <Animated.View style={[anim, style]}>{children}</Animated.View>
    </Pressable>
  );
}

function SkeletonCard({ index }: { index: number }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withDelay(
      index * 120,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 850, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 850, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: 0.35 + shimmer.value * 0.35,
  }));

  return (
    <Animated.View style={[styles.skeleton, style]}>
      <View style={styles.skelIcon} />
      <View style={styles.flex}>
        <View style={styles.skelLineA} />
        <View style={styles.skelLineB} />
      </View>
    </Animated.View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const [maps, setMaps] = useState<MapItem[]>([]);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const firstName =
    user?.user_metadata?.full_name?.split(" ")[0] ?? "there";

  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError(null);

    try {
      const [mapsRes, analyticsRes] = await Promise.allSettled([
        getMaps(),
        getAnalytics(),
      ]);

      if (mapsRes.status === "fulfilled") {
        setMaps(mapsRes.value?.maps ?? []);
      } else {
        throw mapsRes.reason instanceof Error
          ? mapsRes.reason
          : new Error("Couldn't load your maps.");
      }

      setOverview(
        analyticsRes.status === "fulfilled" ? analyticsRes.value.overview : null,
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Couldn't load your maps.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalNodes = maps.reduce(
    (acc, m) => acc + (m._count?.nodes ?? 0),
    0,
  );

  const lastStudied = useMemo(() => {
    let latest: number | null = null;
    for (const m of maps) {
      const raw = m.updated_at ?? m.updatedAt;
      if (!raw) continue;
      const t = new Date(raw).getTime();
      if (Number.isFinite(t) && (latest === null || t > latest)) latest = t;
    }
    return latest === null ? null : new Date(latest).toISOString();
  }, [maps]);

  const streakValue =
    overview && overview.streak > 0 ? String(overview.streak) : "—";
  const lastStudiedValue = formatRelative(lastStudied);

  const headerStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, 90],
      [1, 0.35],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollY.value,
      [0, 120],
      [0, -18],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ translateY }] };
  });

  const showEmpty = !loading && !error && maps.length === 0;

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <Animated.ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 40 },
        ]}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={VIOLET}
            colors={[VIOLET]}
            progressBackgroundColor="#16161f"
          />
        }
      >
        <Animated.View
          style={[headerStyle]}
          entering={FadeInDown.duration(600).easing(Easing.out(Easing.cubic))}
        >
          <Text style={styles.greeting}>Good to see you,</Text>

          <View style={styles.nameRow}>
            <Text style={styles.name}>{firstName}</Text>
            <Text style={styles.wave}>👋</Text>
          </View>

          {totalNodes > 0 && (
            <Animated.Text
              entering={FadeIn.delay(400).duration(600)}
              style={styles.subline}
            >
              {totalNodes.toLocaleString()} nodes across{" "}
              {maps.length} {maps.length === 1 ? "map" : "maps"}
            </Animated.Text>
          )}
        </Animated.View>

        <View style={styles.stats}>
          <StatCard
            delay={80}
            accent={VIOLET}
            icon={<MapIcon size={15} color={VIOLET} strokeWidth={1.9} />}
            value={maps.length}
            label="Knowledge maps"
          />
          <StatCard
            delay={170}
            accent={CYAN}
            icon={<BookOpen size={15} color={CYAN} strokeWidth={1.9} />}
            value={lastStudiedValue}
            label="Last studied"
            soft={lastStudiedValue === "—"}
          />
          <StatCard
            delay={260}
            accent={AMBER}
            icon={<Flame size={15} color={AMBER} strokeWidth={1.9} />}
            value={streakValue}
            label="Study streak"
            soft={streakValue === "—"}
          />
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Recent maps</Text>

          {maps.length > 0 && (
            <Pressable
              onPress={() => router.push("/(tabs)/maps")}
              hitSlop={10}
            >
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          )}
        </View>

        {error && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />

            <View style={styles.flex}>
              <Text style={styles.errorTitle}>Couldn&apos;t load your maps</Text>
              <Text style={styles.errorBody}>{error}</Text>
            </View>

            <Pressable
              onPress={() => load()}
              hitSlop={8}
              style={styles.retry}
            >
              <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
            </Pressable>
          </Animated.View>
        )}

        {loading && maps.length === 0 && !error && (
          <View>
            {[0, 1, 2].map((i) => (
              <SkeletonCard key={i} index={i} />
            ))}
          </View>
        )}

        {maps.slice(0, 4).map((map, i) => (
          <Animated.View
            key={map.id}
            entering={FadeInDown.delay(320 + i * 80)
              .duration(600)
              .easing(Easing.out(Easing.cubic))}
            layout={LinearTransition.springify().damping(18)}
          >
            <PressCard
              onPress={() => router.push(`/map/${map.id}`)}
              style={styles.mapCard}
            >
              <LinearGradient
                colors={[
                  i % 2 ? "rgba(34,211,238,0.07)" : "rgba(167,139,250,0.07)",
                  "transparent",
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.mapIcon}>
                <NodeGlyph
                  count={map._count?.nodes ?? 0}
                  color={i % 2 ? CYAN : VIOLET}
                />
              </View>

              <View style={styles.flex}>
                <Text style={styles.mapTitle} numberOfLines={1}>
                  {map.title}
                </Text>
                <Text style={styles.mapMeta}>
                  {map._count?.nodes ?? 0}{" "}
                  {(map._count?.nodes ?? 0) === 1 ? "node" : "nodes"}
                </Text>
              </View>

              <ArrowUpRight size={17} color="rgba(196,181,253,0.28)" />
            </PressCard>
          </Animated.View>
        ))}

        {showEmpty && (
          <Animated.View
            entering={FadeIn.delay(200).duration(600)}
            style={styles.empty}
          >
            <View style={styles.emptyIcon}>
              <LinearGradient
                colors={["rgba(167,139,250,0.18)", "rgba(34,211,238,0.05)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <MapIcon size={24} color={VIOLET} strokeWidth={1.6} />
            </View>

            <Text style={styles.emptyTitle}>Nothing mapped yet</Text>
            <Text style={styles.emptyBody}>
              Upload a document and MindMap will turn it into a graph you can
              walk through.
            </Text>

            <PressCard
              onPress={() => router.push("/(tabs)/maps")}
              style={styles.emptyCta}
            >
              <LinearGradient
                colors={[VIOLET, CYAN]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Plus size={16} color="#0a0118" strokeWidth={2.6} />
              <Text style={styles.emptyCtaText}>Create your first map</Text>
            </PressCard>
          </Animated.View>
        )}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20 },

  greeting: {
    color: MUTED,
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 5,
  },
  nameRow: { flexDirection: "row", alignItems: "center" },
  name: {
    color: "#f4f0ff",
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -1,
  },
  wave: { fontSize: 25, marginLeft: 7 },
  subline: {
    marginTop: 8,
    color: "rgba(196,181,253,0.35)",
    fontSize: 12.5,
  },

  stats: { flexDirection: "row", gap: 10, marginTop: 26, marginBottom: 30 },
  statWrap: { flex: 1 },
  statCard: {
    backgroundColor: CARD,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 14,
    overflow: "hidden",
  },
  statGlow: { position: "absolute", top: 0, left: 0, right: 0, height: 52 },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  statValue: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  statValueSoft: { color: "rgba(255,255,255,0.28)" },
  statLabel: {
    color: MUTED,
    fontSize: 10.5,
    marginTop: 3,
    fontWeight: "500",
  },

  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#f4f0ff",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  seeAll: { color: VIOLET, fontSize: 13, fontWeight: "600" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  errorTitle: {
    color: "#fca5a5",
    fontSize: 13,
    fontWeight: "600",
  },
  errorBody: {
    color: "rgba(252,165,165,0.6)",
    fontSize: 11.5,
    marginTop: 2,
  },
  retry: { padding: 4 },

  skeleton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 10,
  },
  skelIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  skelLineA: {
    height: 12,
    width: "58%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  skelLineB: {
    height: 9,
    width: "32%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.04)",
    marginTop: 9,
  },

  mapCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  mapIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    marginRight: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: BORDER,
  },
  mapTitle: { color: "#fff", fontSize: 14.5, fontWeight: "600" },
  mapMeta: { color: MUTED, fontSize: 11.5, marginTop: 3 },

  glyph: { width: 30, height: 30 },
  glyphDot: {
    position: "absolute",
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },

  empty: { alignItems: "center", marginTop: 30, paddingHorizontal: 16 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    marginBottom: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  emptyTitle: {
    color: "#f4f0ff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 7,
  },
  emptyBody: {
    color: MUTED,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 270,
  },
  emptyCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 22,
    height: 46,
    paddingHorizontal: 22,
    borderRadius: 13,
    overflow: "hidden",
  },
  emptyCtaText: {
    color: "#0a0118",
    fontSize: 14,
    fontWeight: "700",
  },
});