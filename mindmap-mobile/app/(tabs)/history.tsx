import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AlertCircle,
  RotateCw,
  History as HistoryIcon,
  Trophy,
  Clock,
  Layers,
} from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { getSessions, type QuizHistoryRow } from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const RED = "#f87171";
const AMBER = "#fbbf24";

function toneFor(pct: number): string {
  return pct >= 80 ? GREEN : pct >= 50 ? AMBER : RED;
}

function pctOf(row: QuizHistoryRow): number {
  return row.total ? Math.round((row.score / row.total) * 100) : 0;
}

function relativeDate(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const min = 60000;
  const hr = 3600000;
  const day = 86400000;

  if (diff < min) return "just now";
  if (diff < hr) return `${Math.floor(diff / min)}m ago`;
  if (diff < day) return `${Math.floor(diff / hr)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return new Date(iso).toLocaleDateString();
}

function Row({ item, index }: { item: QuizHistoryRow; index: number }) {
  const pct = pctOf(item);
  const tone = toneFor(pct);

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 10) * 55).duration(480)}
      style={styles.row}
    >
      <LinearGradient
        colors={[`${tone}0f`, "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View
        style={[
          styles.badge,
          { backgroundColor: `${tone}1a`, borderColor: `${tone}3a` },
        ]}
      >
        <View style={styles.badgeInner}>
          <Text style={[styles.badgePct, { color: tone }]}>{pct}</Text>
          <Text style={[styles.badgeSign, { color: tone }]}>%</Text>
        </View>
      </View>

      <View style={styles.flex}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.mapTitle}
        </Text>
        <Text style={styles.rowMeta}>
          {item.score}/{item.total} correct · {relativeDate(item.completedAt)}
        </Text>

        <View style={styles.miniTrack}>
          <View
            style={[
              styles.miniFill,
              { width: `${pct}%`, backgroundColor: tone },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();

  const [sessions, setSessions] = useState<QuizHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError(null);

    try {
      const data = await getSessions();
      setSessions(data?.sessions ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your history.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load(true);
  };

  const total = sessions.length;

  const avg =
    total > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + pctOf(s), 0) / total,
        )
      : 0;

  const best =
    total > 0 ? Math.max(...sessions.map((s) => pctOf(s))) : 0;

  const latest = total > 0 ? relativeDate(sessions[0].completedAt) : "—";

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={VIOLET}
          />
        }
      >
        <Animated.View entering={FadeInDown.duration(600)}>
          <Text style={styles.h1}>History</Text>
          <Text style={styles.subline}>Every quiz you&apos;ve completed</Text>
        </Animated.View>

        {!loading && !error && total > 0 ? (
          <>
            <Animated.View
              entering={FadeInDown.delay(80).duration(560)}
              style={styles.hero}
            >
              <LinearGradient
                colors={["rgba(167,139,250,0.14)", "rgba(34,211,238,0.05)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.heroMain}>
                <Text style={styles.heroNum}>{avg}</Text>
                <Text style={styles.heroPct}>%</Text>
              </View>
              <Text style={styles.heroLabel}>Average score</Text>

              <View style={styles.heroBar}>
                <View style={[styles.heroBarFill, { width: `${avg}%` }]}>
                  <LinearGradient
                    colors={[VIOLET, CYAN]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>
              </View>
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(140).duration(560)}
              style={styles.statStrip}
            >
              <View style={styles.statCell}>
                <View style={styles.statIconRow}>
                  <Layers size={13} color={VIOLET} strokeWidth={2.2} />
                  <Text style={styles.statNum}>{total}</Text>
                </View>
                <Text style={styles.statLabel}>Attempts</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <View style={styles.statIconRow}>
                  <Trophy size={13} color={toneFor(best)} strokeWidth={2.2} />
                  <Text style={[styles.statNum, { color: toneFor(best) }]}>
                    {best}%
                  </Text>
                </View>
                <Text style={styles.statLabel}>Best</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <View style={styles.statIconRow}>
                  <Clock size={13} color={CYAN} strokeWidth={2.2} />
                  <Text style={styles.statNumSm}>{latest}</Text>
                </View>
                <Text style={styles.statLabel}>Latest</Text>
              </View>
            </Animated.View>

            <Animated.Text
              entering={FadeIn.delay(200).duration(500)}
              style={styles.sectionLabel}
            >
              ALL QUIZZES
            </Animated.Text>
          </>
        ) : null}

        {error ? (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
            <View style={styles.flex}>
              <Text style={styles.errorTitle}>Couldn&apos;t load history</Text>
              <Text style={styles.errorBody}>{error}</Text>
            </View>
            <Pressable onPress={() => load()} hitSlop={8} style={styles.retry}>
              <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
            </Pressable>
          </Animated.View>
        ) : null}

        {loading && !error ? (
          <View style={{ gap: 10 }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={styles.skeleton} />
            ))}
          </View>
        ) : null}

        {!loading && !error
          ? sessions.map((s, i) => <Row key={s.id} item={s} index={i} />)
          : null}

        {!loading && !error && total === 0 ? (
          <Animated.View
            entering={FadeIn.delay(120).duration(500)}
            style={styles.empty}
          >
            <View style={styles.emptyIcon}>
              <LinearGradient
                colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <HistoryIcon size={22} color={VIOLET} strokeWidth={1.6} />
            </View>
            <Text style={styles.emptyTitle}>No quizzes yet</Text>
            <Text style={styles.emptyBody}>
              Finish a quiz from the Study tab and your scores will show up here.
            </Text>
          </Animated.View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  h1: {
    color: "#f4f0ff",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.9,
    marginBottom: 5,
  },
  subline: { color: MUTED, fontSize: 13, marginBottom: 22 },

  hero: {
    alignItems: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.18)",
    borderRadius: 22,
    paddingVertical: 24,
    paddingHorizontal: 20,
    overflow: "hidden",
  },
  heroMain: { flexDirection: "row", alignItems: "baseline" },
  heroNum: {
    color: "#f4f0ff",
    fontSize: 46,
    fontWeight: "800",
    letterSpacing: -2,
  },
  heroPct: {
    color: MUTED,
    fontSize: 20,
    fontWeight: "700",
    marginLeft: 2,
  },
  heroLabel: {
    color: MUTED,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.4,
    marginTop: 4,
    marginBottom: 16,
  },
  heroBar: {
    width: "100%",
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  heroBarFill: { height: "100%", borderRadius: 999, overflow: "hidden" },

  statStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 12,
  },
  statCell: { flex: 1, alignItems: "center" },
  statIconRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  statNum: {
    color: "#f4f0ff",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  statNumSm: {
    color: "#f4f0ff",
    fontSize: 13,
    fontWeight: "700",
  },
  statLabel: {
    color: MUTED,
    fontSize: 10.5,
    marginTop: 5,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.07)",
  },

  sectionLabel: {
    color: FAINT,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginTop: 26,
    marginBottom: 12,
  },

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
  errorBody: {
    color: "rgba(252,165,165,0.75)",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  retry: { padding: 4 },

  skeleton: {
    height: 78,
    borderRadius: 16,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    opacity: 0.5,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 14,
    marginBottom: 10,
    overflow: "hidden",
  },
  badge: {
    width: 54,
    height: 54,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeInner: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  badgePct: { fontSize: 19, fontWeight: "800", letterSpacing: -0.5 },
  badgeSign: { fontSize: 10, fontWeight: "700", marginLeft: 1 },

  rowTitle: { color: "#fff", fontSize: 14.5, fontWeight: "600" },
  rowMeta: { color: MUTED, fontSize: 12, marginTop: 4, marginBottom: 9 },

  miniTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
    overflow: "hidden",
  },
  miniFill: { height: "100%", borderRadius: 999 },

  empty: { alignItems: "center", marginTop: 60, paddingHorizontal: 20 },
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
  emptyTitle: {
    color: "#f4f0ff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  emptyBody: {
    color: MUTED,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 280,
  },
});