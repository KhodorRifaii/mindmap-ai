import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Search,
  X,
  ChevronLeft,
  AlertCircle,
  RotateCw,
  GitFork,
  Star,
  Check,
  Compass,
} from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import {
  getExplore,
  forkMap,
  rateMap,
  type ExploreMap,
  type ExploreSort,
} from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const AMBER = "#fbbf24";

const SORTS: { key: ExploreSort; label: string }[] = [
  { key: "popular", label: "Popular" },
  { key: "recent", label: "Recent" },
  { key: "forks", label: "Most forked" },
];

function Stars({
  value,
  onRate,
  busy,
}: {
  value: number;
  onRate: (v: number) => void;
  busy: boolean;
}) {
  return (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          onPress={() => !busy && onRate(n)}
          hitSlop={6}
          disabled={busy}
        >
          <Star
            size={18}
            color={n <= value ? AMBER : "rgba(255,255,255,0.18)"}
            fill={n <= value ? AMBER : "transparent"}
            strokeWidth={2}
          />
        </Pressable>
      ))}
    </View>
  );
}

function ExploreCard({
  map,
  index,
  onForked,
}: {
  map: ExploreMap;
  index: number;
  onForked: (id: string) => void;
}) {
  const accent = index % 2 ? CYAN : VIOLET;
  const nodes = map._count?.nodes ?? 0;

  const [forking, setForking] = useState(false);
  const [forked, setForked] = useState(map.isForkedByMe);
  const [myRating, setMyRating] = useState(0);
  const [rating, setRating] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const doFork = async () => {
    if (forking || forked) return;
    setForking(true);
    setNote(null);
    try {
      const res = await forkMap(map.id);
      setForked(true);
      setNote(res.alreadyForked ? "Already in your maps" : "Added to your maps");
      onForked(map.id);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Couldn't fork this map.");
    } finally {
      setForking(false);
    }
  };

  const doRate = async (v: number) => {
    setRating(true);
    const prev = myRating;
    setMyRating(v);
    try {
      await rateMap(map.id, v);
    } catch {
      setMyRating(prev);
      setNote("Couldn't save your rating.");
    } finally {
      setRating(false);
    }
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 55).duration(480)}
      style={styles.card}
    >
      <LinearGradient
        colors={[`${accent}10`, "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Pressable onPress={() => router.push(`/map/${map.id}`)}>
        <View style={styles.cardHead}>
          <View style={styles.flex}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {map.title}
            </Text>
            <Text style={styles.cardMeta}>
              {map.owner?.name ?? "Unknown"} · {nodes}{" "}
              {nodes === 1 ? "concept" : "concepts"}
            </Text>
          </View>

          <View
            style={[
              styles.forkPill,
              { borderColor: `${accent}30`, backgroundColor: `${accent}14` },
            ]}
          >
            <GitFork size={12} color={accent} strokeWidth={2.2} />
            <Text style={[styles.forkPillText, { color: accent }]}>
              {map.forks}
            </Text>
          </View>
        </View>

        {map.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>
            {map.description}
          </Text>
        ) : null}
      </Pressable>

      <View style={styles.cardActions}>
        <Stars value={myRating} onRate={doRate} busy={rating} />

        <Pressable onPress={doFork} disabled={forking || forked}>
          <View
            style={[
              styles.forkBtn,
              forked && styles.forkBtnDone,
            ]}
          >
            {!forked ? (
              <LinearGradient
                colors={[VIOLET, CYAN]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            {forking ? (
              <ActivityIndicator size="small" color="#0a0118" />
            ) : forked ? (
              <>
                <Check size={14} color={GREEN} strokeWidth={2.6} />
                <Text style={[styles.forkBtnText, { color: GREEN }]}>
                  Forked
                </Text>
              </>
            ) : (
              <>
                <GitFork size={14} color="#0a0118" strokeWidth={2.6} />
                <Text style={styles.forkBtnText}>Fork</Text>
              </>
            )}
          </View>
        </Pressable>
      </View>

      {note ? <Text style={styles.note}>{note}</Text> : null}
    </Animated.View>
  );
}

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ExploreSort>("popular");
  const [maps, setMaps] = useState<ExploreMap[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(
    async (opts: { q: string; sort: ExploreSort; page: number; append?: boolean }) => {
      if (opts.append) setLoadingMore(true);
      else if (!refreshing) setLoading(true);
      setError(null);

      try {
        const data = await getExplore({
          q: opts.q,
          sort: opts.sort,
          page: opts.page,
        });
        setMaps((prev) =>
          opts.append ? [...prev, ...(data.maps ?? [])] : data.maps ?? [],
        );
        setPage(data.page ?? opts.page);
        setTotalPages(data.totalPages ?? 1);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load maps.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [refreshing],
  );

  useEffect(() => {
    load({ q: query.trim(), sort, page: 1 });
  }, [sort]);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      load({ q: query.trim(), sort, page: 1 });
    }, 400);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query]);

  const onRefresh = () => {
    setRefreshing(true);
    load({ q: query.trim(), sort, page: 1 });
  };

  const loadMore = () => {
    if (loadingMore || page >= totalPages) return;
    load({ q: query.trim(), sort, page: page + 1, append: true });
  };

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <View style={styles.headRow}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
            <ChevronLeft size={22} color={FAINT} strokeWidth={2.2} />
          </Pressable>
          <Text style={styles.h1}>Explore</Text>
        </View>

        <View style={styles.search}>
          <Search size={16} color={FAINT} strokeWidth={2} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search community maps"
            placeholderTextColor="rgba(196,181,253,0.35)"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => setQuery("")} hitSlop={10}>
              <X size={15} color={FAINT} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortRow}
        >
          {SORTS.map((s) => {
            const active = sort === s.key;
            return (
              <Pressable key={s.key} onPress={() => setSort(s.key)}>
                <View style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {s.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={VIOLET}
          />
        }
        onMomentumScrollEnd={(e) => {
          const { layoutMeasurement, contentOffset, contentSize } =
            e.nativeEvent;
          const nearBottom =
            layoutMeasurement.height + contentOffset.y >=
            contentSize.height - 60;
          if (nearBottom) loadMore();
        }}
      >
        {error ? (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
            <View style={styles.flex}>
              <Text style={styles.errorTitle}>Couldn&apos;t load</Text>
              <Text style={styles.errorBody}>{error}</Text>
            </View>
            <Pressable
              onPress={() => load({ q: query.trim(), sort, page: 1 })}
              hitSlop={8}
              style={styles.retry}
            >
              <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
            </Pressable>
          </Animated.View>
        ) : null}

        {loading && !error ? (
          <View style={{ gap: 10 }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.skeleton} />
            ))}
          </View>
        ) : null}

        {!loading && !error
          ? maps.map((m, i) => (
              <ExploreCard key={m.id} map={m} index={i} onForked={() => {}} />
            ))
          : null}

        {loadingMore ? (
          <View style={styles.moreRow}>
            <ActivityIndicator size="small" color={VIOLET} />
          </View>
        ) : null}

        {!loading && !error && maps.length === 0 ? (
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
              <Compass size={22} color={VIOLET} strokeWidth={1.6} />
            </View>
            <Text style={styles.emptyTitle}>
              {query.trim() ? "No matches" : "Nothing to explore yet"}
            </Text>
            <Text style={styles.emptyBody}>
              {query.trim()
                ? `Nothing matches "${query.trim()}". Try a different search.`
                : "Public community maps will appear here."}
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

  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 16 },
  back: { padding: 2 },
  h1: {
    color: "#f4f0ff",
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.16)",
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: { flex: 1, color: "#fff", fontSize: 14 },

  sortRow: { gap: 8, paddingTop: 14, paddingRight: 20 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
  },
  chipActive: {
    borderColor: "rgba(167,139,250,0.5)",
    backgroundColor: "rgba(167,139,250,0.14)",
  },
  chipText: { color: MUTED, fontSize: 12.5, fontWeight: "600" },
  chipTextActive: { color: "#f4f0ff" },

  scroll: { paddingHorizontal: 20, paddingTop: 8 },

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
    height: 120,
    borderRadius: 18,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    opacity: 0.5,
  },

  card: {
    backgroundColor: CARD,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 12,
    overflow: "hidden",
  },
  cardHead: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cardTitle: { color: "#fff", fontSize: 15.5, fontWeight: "700" },
  cardMeta: { color: MUTED, fontSize: 12, marginTop: 3 },
  cardDesc: {
    color: "rgba(210,215,240,0.7)",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },

  forkPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  forkPillText: { fontSize: 11.5, fontWeight: "700" },

  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
  },
  starRow: { flexDirection: "row", gap: 4 },

  forkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 12,
    overflow: "hidden",
    minWidth: 96,
  },
  forkBtnDone: {
    backgroundColor: "rgba(52,211,153,0.1)",
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.3)",
  },
  forkBtnText: { color: "#0a0118", fontSize: 13, fontWeight: "700" },

  note: {
    color: MUTED,
    fontSize: 11.5,
    marginTop: 10,
    fontStyle: "italic",
  },

  moreRow: { paddingVertical: 20, alignItems: "center" },

  empty: { alignItems: "center", marginTop: 50, paddingHorizontal: 20 },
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