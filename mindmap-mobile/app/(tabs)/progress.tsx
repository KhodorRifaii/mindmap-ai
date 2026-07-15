import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Path,
  Line,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
} from "react-native-svg";
import {
  Map as MapIcon,
  Brain,
  BookOpen,
  Target,
  Flame,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  RotateCw,
  Sparkles,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
  FadeIn,
  FadeInDown,
  SharedValue,
} from "react-native-reanimated";

import { getAnalytics, type AnalyticsResponse } from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.05)";
const CARD_BORDER = "rgba(139,92,246,0.16)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const GREEN = "#4ade80";
const AMBER = "#fbbf24";
const RED = "#f87171";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

function toneFor(v: number) {
  return v >= 80 ? GREEN : v >= 50 ? AMBER : RED;
}

function computeStreak(daily: { date: string; sessions: number }[]) {
  let streak = 0;
  for (let i = daily.length - 1; i >= 0; i--) {
    if (daily[i].sessions > 0) streak++;
    else break;
  }
  return streak;
}

function CountUp({ value, style }: { value: number; style?: object }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value <= 0) {
      setDisplay(0);
      return;
    }
    const duration = 900;
    const start = Date.now() + 150;
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed < 0) return;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t >= 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [value]);

  return <Text style={style}>{Math.round(display)}</Text>;
}

function WeekRing({ value }: { value: number }) {
  const r = 26;
  const size = 72;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const color = toneFor(value);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      200,
      withTiming(value / 100, { duration: 1100, easing: Easing.out(Easing.cubic) }),
    );
  }, [value]);

  const animProps = useAnimatedProps(() => ({
    strokeDashoffset: circ * (1 - progress.value),
  }));

  return (
    <Svg width={size} height={size}>
      <Defs>
        <SvgGradient id="weekRing" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={color} />
          <Stop offset="100%" stopColor={CYAN} />
        </SvgGradient>
      </Defs>
      <Circle cx={c} cy={c} r={r} fill="none" stroke="rgba(139,92,246,0.15)" strokeWidth={6} />
      <AnimatedCircle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke="url(#weekRing)"
        strokeWidth={6}
        strokeDasharray={circ}
        animatedProps={animProps}
        strokeLinecap="round"
        transform={`rotate(-90 ${c} ${c})`}
      />
    </Svg>
  );
}

function StatTile({
  label,
  value,
  Icon,
  color,
  index,
  suffix,
}: {
  label: string;
  value: number;
  Icon: any;
  color: string;
  index: number;
  suffix?: string;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(150 + index * 70).duration(500)}
      style={styles.statTile}
    >
      <View style={[styles.statIcon, { backgroundColor: `${color}1a`, borderColor: `${color}33` }]}>
        <Icon size={16} color={color} strokeWidth={2} />
      </View>
      <View style={styles.flex}>
        <View style={styles.statValueRow}>
          <CountUp value={value} style={styles.statValue} />
          {suffix ? <Text style={styles.statSuffix}>{suffix}</Text> : null}
        </View>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
}

function MasteryLine({ points }: { points: { avgScore: number }[] }) {
  const { width } = useWindowDimensions();
  const w = width - 40 - 32;
  const h = 120;
  const padX = 6;
  const padY = 14;

  const active = points.filter((p) => p.avgScore > 0);

  const { path, lastPt } = useMemo(() => {
    if (active.length === 0) return { path: "", lastPt: null as null | { x: number; y: number } };

    const series = active.length === 1 ? [active[0], active[0]] : active;
    const n = series.length;
    const maxV = 100;
    const stepX = (w - padX * 2) / (n - 1 || 1);

    const coords = series.map((p, i) => ({
      x: padX + i * stepX,
      y: padY + (1 - p.avgScore / maxV) * (h - padY * 2),
    }));

    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const cur = coords[i];
      const midX = (prev.x + cur.x) / 2;
      d += ` C ${midX} ${prev.y}, ${midX} ${cur.y}, ${cur.x} ${cur.y}`;
    }

    return { path: d, lastPt: coords[coords.length - 1] };
  }, [active, w]);

  const dash = useSharedValue(0);
  useEffect(() => {
    dash.value = withDelay(200, withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) }));
  }, [path]);

  const animProps = useAnimatedProps(() => ({
    strokeDashoffset: 600 * (1 - dash.value),
  }));

  if (active.length === 0) {
    return (
      <View style={[styles.lineEmpty, { height: h }]}>
        <Text style={styles.lineEmptyText}>
          No quiz scores yet. Take a quiz to start tracking mastery.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.lineWrap}>
      <Svg width={w} height={h}>
        <Defs>
          <SvgGradient id="masteryStroke" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={VIOLET} />
            <Stop offset="100%" stopColor={CYAN} />
          </SvgGradient>
        </Defs>
        {[0.5].map((f, i) => (
          <Line
            key={i}
            x1={0}
            y1={padY + f * (h - padY * 2)}
            x2={w}
            y2={padY + f * (h - padY * 2)}
            stroke="rgba(139,92,246,0.08)"
            strokeWidth={1}
          />
        ))}
        <AnimatedPath
          d={path}
          fill="none"
          stroke="url(#masteryStroke)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={600}
          animatedProps={animProps}
        />
        {lastPt ? (
          <Circle cx={lastPt.x} cy={lastPt.y} r={5} fill={CYAN} stroke={BG} strokeWidth={2} />
        ) : null}
      </Svg>
    </View>
  );
}

function MapBar({
  title,
  mastery,
  trend,
  index,
}: {
  title: string;
  mastery: number;
  trend: number;
  index: number;
}) {
  const fill = useSharedValue(0);

  useEffect(() => {
    fill.value = withDelay(
      200 + index * 80,
      withTiming(mastery / 100, { duration: 900, easing: Easing.out(Easing.cubic) }),
    );
  }, [mastery]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${fill.value * 100}%`,
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(150 + index * 60).duration(450)}
      style={styles.mapBarRow}
    >
      <View style={styles.mapBarHead}>
        <Text style={styles.mapBarTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.mapBarMeta}>
          {trend !== 0 ? (
            trend > 0 ? (
              <TrendingUp size={12} color={GREEN} strokeWidth={2.4} />
            ) : (
              <TrendingDown size={12} color={RED} strokeWidth={2.4} />
            )
          ) : null}
          <Text style={styles.mapBarPct}>{mastery}%</Text>
        </View>
      </View>
      <View style={styles.mapBarTrack}>
        <Animated.View style={[styles.mapBarFill, barStyle]}>
          <LinearGradient
            colors={[VIOLET, CYAN]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

function SkeletonBlock({ h, index }: { h: number; index: number }) {
  const shimmer = useSharedValue(0);
  useEffect(() => {
    shimmer.value = withDelay(
      index * 120,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 800, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: 0.3 + shimmer.value * 0.3 }));
  return <Animated.View style={[styles.skeleton, { height: h }, style]} />;
}

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();

  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAnalytics();
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your progress.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const overview = data?.overview;
  const streak = data ? computeStreak(data.dailyActivity) : 0;
  const weekColor = overview ? toneFor(overview.weekAvg) : VIOLET;

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(600)}>
          <Text style={styles.h1}>Progress</Text>
          <Text style={styles.subline}>Your study activity and mastery over time</Text>
        </Animated.View>

        {error ? (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
            <View style={styles.flex}>
              <Text style={styles.errorTitle}>Couldn&apos;t load progress</Text>
              <Text style={styles.errorBody}>{error}</Text>
            </View>
            <Pressable onPress={load} hitSlop={8} style={styles.retry}>
              <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
            </Pressable>
          </Animated.View>
        ) : null}

        {loading ? (
          <View style={{ gap: 12 }}>
            <SkeletonBlock h={92} index={0} />
            <SkeletonBlock h={140} index={1} />
            <SkeletonBlock h={160} index={2} />
          </View>
        ) : null}

        {!loading && !error && overview ? (
          <>
            <Animated.View entering={FadeInDown.duration(500)} style={styles.weekCard}>
              <LinearGradient
                colors={[`${weekColor}14`, "transparent"]}
                start={{ x: 1, y: 0.5 }}
                end={{ x: 0, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.flex}>
                <Text style={styles.weekKicker}>THIS WEEK</Text>
                <View style={styles.weekValueRow}>
                  <Text style={[styles.weekPct, { color: weekColor }]}>
                    {overview.weekAvg}%
                  </Text>
                  <Text style={styles.weekLabel}>average score</Text>
                </View>
                <Text style={styles.weekSub}>
                  {overview.weekSessions} quiz session
                  {overview.weekSessions !== 1 ? "s" : ""} completed
                </Text>
              </View>
              <WeekRing value={overview.weekAvg} />
            </Animated.View>

            <View style={styles.tileGrid}>
              <StatTile label="maps" value={overview.totalMaps} Icon={MapIcon} color="#38bdf8" index={0} />
              <StatTile label="nodes" value={overview.totalNodes} Icon={Brain} color={VIOLET} index={1} />
              <StatTile label="flashcards" value={overview.totalFlashcards} Icon={BookOpen} color={AMBER} index={2} />
              <StatTile label="quizzes" value={overview.totalSessions} Icon={Target} color={GREEN} index={3} />
            </View>

            <View style={styles.streakTile}>
              <View style={[styles.statIcon, { backgroundColor: "rgba(251,146,60,0.14)", borderColor: "rgba(251,146,60,0.3)" }]}>
                <Flame size={16} color="#fb923c" strokeWidth={2} />
              </View>
              <View style={styles.flex}>
                <View style={styles.statValueRow}>
                  <Text style={styles.statValue}>{streak}</Text>
                  <Text style={styles.statSuffix}>
                    day{streak !== 1 ? "s" : ""}
                  </Text>
                </View>
                <Text style={styles.statLabel}>current streak</Text>
              </View>
            </View>

            <Text style={styles.sectionLabel}>MASTERY OVER TIME</Text>
            <View style={styles.chartCard}>
              <MasteryLine points={data.dailyActivity} />
            </View>

            <Text style={styles.sectionLabel}>PER-MAP PROGRESS</Text>
            {data.mapMastery.length > 0 ? (
              <View style={styles.mapBars}>
                {data.mapMastery.map((m, i) => (
                  <MapBar
                    key={m.id}
                    title={m.title}
                    mastery={m.mastery}
                    trend={m.trend}
                    index={i}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <LinearGradient
                    colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
                </View>
                <Text style={styles.emptyTitle}>No maps yet</Text>
                <Text style={styles.emptyBody}>
                  Create a map and take a quiz to see per-map mastery here.
                </Text>
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  h1: { color: "#f4f0ff", fontSize: 30, fontWeight: "800", letterSpacing: -0.9, marginBottom: 5 },
  subline: { color: MUTED, fontSize: 13, marginBottom: 22 },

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
  errorTitle: { color: "#fca5a5", fontSize: 13, fontWeight: "600" },
  errorBody: { color: "rgba(252,165,165,0.75)", fontSize: 12, lineHeight: 17, marginTop: 2 },
  retry: { padding: 4 },

  skeleton: {
    backgroundColor: CARD,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CARD_BORDER,
  },

  weekCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: CARD,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    padding: 18,
    marginBottom: 14,
    overflow: "hidden",
  },
  weekKicker: { color: "rgba(167,139,250,0.6)", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  weekValueRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 5 },
  weekPct: { fontSize: 26, fontWeight: "800", letterSpacing: -0.6 },
  weekLabel: { color: "rgba(196,181,253,0.45)", fontSize: 13 },
  weekSub: { color: "rgba(196,181,253,0.4)", fontSize: 12, marginTop: 6 },

  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 10 },
  statTile: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    padding: 14,
  },
  streakTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    padding: 14,
    marginBottom: 22,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  statValueRow: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  statValue: { color: "#f0ebff", fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
  statSuffix: { color: MUTED, fontSize: 12, fontWeight: "600" },
  statLabel: { color: "rgba(196,181,253,0.4)", fontSize: 12, marginTop: 3 },

  sectionLabel: {
    color: MUTED,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 12,
    marginTop: 2,
  },
  chartCard: {
    backgroundColor: CARD,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    padding: 16,
    marginBottom: 22,
  },
  lineWrap: { alignItems: "center" },
  lineEmpty: { alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  lineEmptyText: { color: MUTED, fontSize: 12.5, textAlign: "center", lineHeight: 19 },

  mapBars: { gap: 18 },
  mapBarRow: {},
  mapBarHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 9 },
  mapBarTitle: { color: "#fff", fontSize: 14, fontWeight: "600", flex: 1, marginRight: 10 },
  mapBarMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  mapBarPct: { color: "rgba(196,181,253,0.55)", fontSize: 13, fontWeight: "600" },
  mapBarTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  mapBarFill: { height: "100%", borderRadius: 999, overflow: "hidden" },

  empty: { alignItems: "center", marginTop: 12, paddingHorizontal: 20 },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  emptyTitle: { color: "#f4f0ff", fontSize: 16, fontWeight: "700", marginBottom: 6 },
  emptyBody: { color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 20, maxWidth: 280 },
});