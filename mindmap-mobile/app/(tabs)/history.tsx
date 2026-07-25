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
import { AlertCircle, RotateCw, History as HistoryIcon } from "lucide-react-native";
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
  const pct = item.total ? Math.round((item.score / item.total) * 100) : 0;
  const tone = toneFor(pct);

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 10) * 45).duration(460)}
      style={styles.row}
    >
      <View style={[styles.pctBadge, { borderColor: `${tone}44` }]}>
        <Text style={[styles.pctText, { color: tone }]}>{pct}</Text>
        <Text style={[styles.pctSign, { color: tone }]}>%</Text>
      </View>

      <View style={styles.flex}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.mapTitle}
        </Text>
        <Text style={styles.rowMeta}>
          {item.score}/{item.total} correct · {relativeDate(item.completedAt)}
        </Text>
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
          sessions.reduce(
            (sum, s) => sum + (s.total ? (s.score / s.total) * 100 : 0),
            0,
          ) / total,
        )
      : 0;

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
          <Animated.View
            entering={FadeInDown.delay(80).duration(560)}
            style={styles.summary}
          >
            <View style={styles.summaryCell}>
              <Text style={styles.summaryNum}>{total}</Text>
              <Text style={styles.summaryLabel}>Quizzes</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryNum, { color: toneFor(avg) }]}>
                {avg}%
              </Text>
              <Text style={styles.summaryLabel}>Avg score</Text>
            </View>
          </Animated.View>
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
  subline: { color: MUTED, fontSize: 13, marginBottom: 20 },

  summary: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    paddingVertical: 18,
    marginBottom: 18,
  },
  summaryCell: { flex: 1, alignItems: "center" },
  summaryNum: {
    color: "#f4f0ff",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  summaryLabel: {
    color: MUTED,
    fontSize: 11,
    marginTop: 5,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  summaryDivider: {
    width: 1,
    height: 34,
    backgroundColor: "rgba(255,255,255,0.07)",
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
    height: 66,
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
  },
  pctBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  pctText: { fontSize: 18, fontWeight: "800", letterSpacing: -0.5 },
  pctSign: { fontSize: 10, fontWeight: "700", marginLeft: 1 },

  rowTitle: { color: "#fff", fontSize: 14.5, fontWeight: "600" },
  rowMeta: { color: MUTED, fontSize: 12, marginTop: 4 },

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