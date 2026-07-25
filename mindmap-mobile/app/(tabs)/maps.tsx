import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  RefreshControl,
  StyleSheet,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Search,
  Globe,
  Lock,
  X,
  AlertCircle,
  RotateCw,
  Plus,
  SlidersHorizontal,
  Trash2,
  Compass,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withDelay,
  withSequence,
  interpolateColor,
  Easing,
  FadeIn,
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { getMaps } from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import UploadSheet from "@/components/maps/UploadSheet";
import { deleteMap } from "@/lib/mapGeneration";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

type MapItem = {
  id: string;
  title: string;
  description?: string | null;
  isPublic?: boolean;
  _count?: { nodes?: number; collaborators?: number };
};

type SortKey = "recent" | "nodes" | "title";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "recent", label: "Recent" },
  { key: "nodes", label: "Largest" },
  { key: "title", label: "A–Z" },
];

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
    const p = (pulse.value + (index % 3) * 0.33) % 1;
    const wave = Math.sin(p * Math.PI);
    return {
      opacity: 0.45 + wave * 0.55,
      transform: [{ scale: 0.85 + wave * 0.35 }],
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

function NodeGlyph({ count, color }: { count: number; color: string }) {
  const dots = Math.min(Math.max(count, 1), 9);
  const pts = [
    [4, 4], [18, 7], [11, 14], [24, 16], [7, 22],
    [20, 25], [14, 5], [3, 16], [25, 6],
  ].slice(0, dots);

  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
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

function PressCard({
  children,
  onPress,
  onLongPress,
  accent,
}: {
  children: React.ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  accent: string;
}) {
  const s = useSharedValue(1);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: s.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={450}
      onPressIn={() =>
        (s.value = withSpring(0.975, { damping: 20, stiffness: 400 }))
      }
      onPressOut={() =>
        (s.value = withSpring(1, { damping: 15, stiffness: 300 }))
      }
    >
      <Animated.View style={[styles.card, anim]}>
        <LinearGradient
          colors={[`${accent}12`, "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {children}
      </Animated.View>
    </Pressable>
  );
}

function SkeletonCard({ index }: { index: number }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withDelay(
      index * 110,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 820, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 820, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: 0.32 + shimmer.value * 0.36,
  }));

  return (
    <Animated.View style={[styles.skeleton, style]}>
      <View style={styles.skelIcon} />
      <View style={styles.flex}>
        <View style={styles.skelLineA} />
        <View style={styles.skelLineB} />
        <View style={styles.skelLineC} />
      </View>
    </Animated.View>
  );
}

function SortChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const v = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    v.value = withTiming(active ? 1 : 0, { duration: 220 });
  }, [active]);

  const style = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      v.value,
      [0, 1],
      ["rgba(255,255,255,0.08)", "rgba(167,139,250,0.55)"],
    ),
    backgroundColor: interpolateColor(
      v.value,
      [0, 1],
      ["rgba(255,255,255,0.03)", "rgba(124,58,237,0.16)"],
    ),
  }));

  const textStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      v.value,
      [0, 1],
      ["rgba(196,181,253,0.4)", "#ddd6fe"],
    ),
  }));

  return (
    <Pressable onPress={onPress} hitSlop={6}>
      <Animated.View style={[styles.chip, style]}>
        <Animated.Text style={[styles.chipText, textStyle]}>
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

export default function MapsScreen() {
  const insets = useSafeAreaInsets();

  const [maps, setMaps] = useState<MapItem[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const focus = useSharedValue(0);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError(null);

    try {
      const d = await getMaps();
      setMaps(d?.maps ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your maps.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreated = useCallback(
    (mapId: string) => {
      setUploadOpen(false);
      load();
      router.push(`/map/${mapId}`);
    },
    [load],
  );

  const confirmDelete = useCallback(
    (map: MapItem) => {
      Alert.alert(
        "Delete map?",
        `"${map.title}" and everything in it will be permanently removed.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: async () => {
              setDeletingId(map.id);
              const previous = maps;
              setMaps((cur) => cur.filter((m) => m.id !== map.id));
              try {
                await deleteMap(map.id);
              } catch (e) {
                setMaps(previous);
                setError(e instanceof Error ? e.message : "Couldn't delete that map.");
              } finally {
                setDeletingId(null);
              }
            },
          },
        ],
      );
    },
    [maps],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = q
      ? maps.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            (m.description ?? "").toLowerCase().includes(q),
        )
      : maps;

    const sorted = [...matched];

    if (sort === "nodes") {
      sorted.sort(
        (a, b) => (b._count?.nodes ?? 0) - (a._count?.nodes ?? 0),
      );
    } else if (sort === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }

    return sorted;
  }, [maps, query, sort]);

  const searchStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focus.value,
      [0, 1],
      ["rgba(255,255,255,0.08)", VIOLET],
    ),
    backgroundColor: interpolateColor(
      focus.value,
      [0, 1],
      ["rgba(255,255,255,0.035)", "rgba(124,58,237,0.1)"],
    ),
    shadowOpacity: focus.value * 0.4,
  }));

  const totalNodes = maps.reduce(
    (acc, m) => acc + (m._count?.nodes ?? 0),
    0,
  );

  const showSkeletons = loading && maps.length === 0 && !error;
  const showEmpty = !loading && !error && filtered.length === 0;

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <View style={[styles.header, { paddingTop: insets.top + 24 }]}>
        <Animated.View
          entering={FadeInDown.duration(600)}
          style={styles.titleBar}
        >
          <View style={styles.flex}>
            <Text style={styles.h1}>My Maps</Text>

            <Text style={styles.subline}>
              {maps.length} {maps.length === 1 ? "map" : "maps"}
              {totalNodes > 0 && (
                <Text style={styles.sublineFaint}>
                  {"  ·  "}
                  {totalNodes.toLocaleString()} nodes
                </Text>
              )}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/explore")}
            style={styles.exploreBtn}
            hitSlop={6}
          >
            <LinearGradient
              colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.06)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Compass size={18} color={VIOLET} strokeWidth={2.2} />
            <Text style={styles.exploreBtnText}>Explore</Text>
          </Pressable>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(90).duration(600)}
          style={[styles.search, searchStyle]}
        >
          <Search size={16} color={FAINT} strokeWidth={2} />

          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => (focus.value = withTiming(1, { duration: 200 }))}
            onBlur={() => (focus.value = withTiming(0, { duration: 200 }))}
            placeholder="Search titles and descriptions"
            placeholderTextColor="rgba(196,181,253,0.25)"
            style={styles.input}
            returnKeyType="search"
          />

          {query.length > 0 && (
            <Animated.View entering={FadeIn.duration(160)}>
              <Pressable onPress={() => setQuery("")} hitSlop={10}>
                <X size={15} color={FAINT} strokeWidth={2.2} />
              </Pressable>
            </Animated.View>
          )}
        </Animated.View>

        {maps.length > 1 && (
          <Animated.View
            entering={FadeInDown.delay(160).duration(600)}
            style={styles.sortRow}
          >
            <SlidersHorizontal size={13} color={FAINT} strokeWidth={2} />

            {SORTS.map((s) => (
              <SortChip
                key={s.key}
                label={s.label}
                active={sort === s.key}
                onPress={() => setSort(s.key)}
              />
            ))}
          </Animated.View>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(m) => m.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 96 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={VIOLET}
            colors={[VIOLET]}
            progressBackgroundColor="#16161f"
          />
        }
        ListHeaderComponent={
          error ? (
            <Animated.View
              entering={FadeIn.duration(300)}
              style={styles.errorBox}
            >
              <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />

              <View style={styles.flex}>
                <Text style={styles.errorTitle}>
                  Couldn&apos;t load your maps
                </Text>
                <Text style={styles.errorBody}>{error}</Text>
              </View>

              <Pressable onPress={() => load()} hitSlop={8} style={styles.retry}>
                <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
              </Pressable>
            </Animated.View>
          ) : null
        }
        renderItem={({ item: map, index }) => {
          const accent = index % 2 ? CYAN : VIOLET;
          const nodes = map._count?.nodes ?? 0;

          return (
            <Animated.View
              entering={FadeInDown.delay(Math.min(index, 8) * 55)
                .duration(520)
                .easing(Easing.out(Easing.cubic))}
              layout={LinearTransition.springify().damping(18)}
            >
              <PressCard
                onPress={() => router.push(`/map/${map.id}`)}
                onLongPress={() => confirmDelete(map)}
                accent={accent}
              >
                <View style={styles.row}>
                  <View style={styles.cardIcon}>
                    <NodeGlyph count={nodes} color={accent} />
                  </View>

                  <View style={styles.flex}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title} numberOfLines={1}>
                        {map.title}
                      </Text>

                      {map.isPublic ? (
                        <Globe size={13} color={CYAN} strokeWidth={2} />
                      ) : (
                        <Lock size={13} color={FAINT} strokeWidth={2} />
                      )}
                    </View>

                    {map.description ? (
                      <Text style={styles.desc} numberOfLines={1}>
                        {map.description}
                      </Text>
                    ) : null}

                    <View style={styles.metaRow}>
                      <View
                        style={[styles.metaDot, { backgroundColor: accent }]}
                      />
                      <Text style={styles.meta}>
                        {nodes} {nodes === 1 ? "node" : "nodes"}
                      </Text>

                      {deletingId === map.id && (
                        <>
                          <Text style={styles.metaSep}>·</Text>
                          <Text style={styles.meta}>deleting…</Text>
                        </>
                      )}

                      {(map._count?.collaborators ?? 0) > 0 && (
                        <>
                          <Text style={styles.metaSep}>·</Text>
                          <Text style={styles.meta}>
                            {map._count?.collaborators} shared
                          </Text>
                        </>
                      )}
                    </View>
                  </View>

                  <Pressable
                    onPress={() => confirmDelete(map)}
                    hitSlop={10}
                    style={styles.cardDelete}
                  >
                    <Trash2 size={15} color="rgba(248,113,113,0.55)" strokeWidth={2} />
                  </Pressable>
                </View>
              </PressCard>
            </Animated.View>
          );
        }}
        ListEmptyComponent={
          showSkeletons ? (
            <View>
              {[0, 1, 2, 3].map((i) => (
                <SkeletonCard key={i} index={i} />
              ))}
            </View>
          ) : showEmpty ? (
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
                <Search size={22} color={VIOLET} strokeWidth={1.6} />
              </View>

              <Text style={styles.emptyTitle}>
                {query ? "No matches" : "Nothing mapped yet"}
              </Text>

              <Text style={styles.emptyBody}>
                {query
                  ? `Nothing matches "${query.trim()}". Try a different search.`
                  : "Upload a document and MindMap will turn it into a graph you can walk through."}
              </Text>

              {query ? (
                <Pressable
                  onPress={() => setQuery("")}
                  style={styles.emptyGhost}
                  hitSlop={8}
                >
                  <Text style={styles.emptyGhostText}>Clear search</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => setUploadOpen(true)}
                  style={styles.emptyCta}
                >
                  <LinearGradient
                    colors={[VIOLET, CYAN]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Plus size={16} color="#0a0118" strokeWidth={2.6} />
                  <Text style={styles.emptyCtaText}>Create a map</Text>
                </Pressable>
              )}
            </Animated.View>
          ) : null
        }
      />

      {!showEmpty && !showSkeletons ? (
        <Animated.View
          entering={FadeIn.delay(300).duration(400)}
          style={[styles.fabWrap, { bottom: insets.bottom + 20 }]}
        >
          <Pressable onPress={() => setUploadOpen(true)} style={styles.fab}>
            <LinearGradient
              colors={[VIOLET, CYAN]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Plus size={19} color="#0a0118" strokeWidth={2.8} />
            <Text style={styles.fabText}>New map</Text>
          </Pressable>
        </Animated.View>
      ) : null}

      <UploadSheet
        visible={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onCreated={handleCreated}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },

  header: { paddingHorizontal: 20, paddingBottom: 16 },

  titleBar: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  exploreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.28)",
    overflow: "hidden",
    marginTop: 2,
  },
  exploreBtnText: { color: "#ddd6fe", fontSize: 13, fontWeight: "700" },

  h1: {
    color: "#f4f0ff",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.9,
    marginBottom: 5,
  },
  subline: { color: MUTED, fontSize: 13, marginBottom: 18 },
  sublineFaint: { color: FAINT },

  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    shadowColor: VIOLET,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  input: {
    flex: 1,
    color: "#fff",
    paddingVertical: 13,
    fontSize: 14.5,
    outlineWidth: 0,
  },

  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 14,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5.5,
  },
  chipText: { fontSize: 11.5, fontWeight: "600" },

  list: { paddingHorizontal: 20 },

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
    color: "rgba(252,165,165,0.6)",
    fontSize: 11.5,
    marginTop: 2,
  },
  retry: { padding: 4 },

  card: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center" },
  cardIcon: {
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
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: {
    color: "#fff",
    fontSize: 14.5,
    fontWeight: "600",
    flex: 1,
  },
  desc: { color: MUTED, fontSize: 12, marginTop: 3 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 7,
  },
  metaDot: { width: 4, height: 4, borderRadius: 999 },
  meta: { color: FAINT, fontSize: 11, fontWeight: "500" },
  metaSep: { color: "rgba(196,181,253,0.18)", fontSize: 11 },
  cardDelete: { padding: 6, marginLeft: 8, alignSelf: "flex-start" },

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
    width: "62%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  skelLineB: {
    height: 9,
    width: "42%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.04)",
    marginTop: 9,
  },
  skelLineC: {
    height: 8,
    width: "24%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.03)",
    marginTop: 8,
  },

  fabWrap: { position: "absolute", right: 20 },
  fab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 50,
    paddingHorizontal: 20,
    borderRadius: 25,
    overflow: "hidden",
    shadowColor: VIOLET,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabText: { color: "#0a0118", fontSize: 14.5, fontWeight: "800" },

  empty: { alignItems: "center", marginTop: 44, paddingHorizontal: 20 },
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
  emptyCtaText: { color: "#0a0118", fontSize: 14, fontWeight: "700" },
  emptyGhost: {
    marginTop: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
  },
  emptyGhostText: { color: VIOLET, fontSize: 13, fontWeight: "600" },
});