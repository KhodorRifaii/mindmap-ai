import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Image,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  X,
  Sparkles,
  Lightbulb,
  CheckCircle2,
  Link2,
  AlertCircle,
  RotateCw,
} from "lucide-react-native";
import Animated, { FadeIn, FadeInDown, SlideInDown } from "react-native-reanimated";

import { explainNode, type NodeExplanation } from "@/lib/api";
import MarkdownText from "@/components/MarkdownText";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const ACCENT2 = "#5ce1e6";

export type DetailNode = {
  id: string;
  label: string;
  summary?: string;
  aiGenerated?: boolean;
  color?: string;
};

export default function NodeDetailSheet({
  node,
  color,
  mapTitle,
  related,
  onClose,
  onPickRelated,
  bottomInset,
}: {
  node: DetailNode;
  color: string;
  mapTitle?: string;
  related: DetailNode[];
  onClose: () => void;
  onPickRelated: (n: DetailNode) => void;
  bottomInset: number;
}) {
  const insets = useSafeAreaInsets();

  const [data, setData] = useState<NodeExplanation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    setImgFailed(false);
    try {
      const d = await explainNode({
        label: node.label,
        summary: node.summary,
        mapTitle,
      });
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't explain this concept.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setLoading(true);
    setError(null);
    setImgFailed(false);

    (async () => {
      try {
        const d = await explainNode({
          label: node.label,
          summary: node.summary,
          mapTitle,
        });
        if (!cancelled) setData(d);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Couldn't explain this concept.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [node.id]);

  const showImage = !!data?.imageUrl && !imgFailed;

  return (
    <Animated.View
      entering={SlideInDown.duration(300)}
      style={[styles.sheet, { paddingTop: insets.top + 8 }]}
    >
      <View style={[styles.accent, { backgroundColor: color }]} />

      <View style={styles.head}>
        <View style={styles.headLeft}>
          <View
            style={[
              styles.atom,
              { backgroundColor: color, shadowColor: color },
            ]}
          />
          <Text style={styles.title} numberOfLines={2}>
            {node.label}
          </Text>
        </View>

        <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
          <X size={17} color={MUTED} strokeWidth={2.2} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: bottomInset + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {showImage ? (
          <Animated.View entering={FadeIn.duration(400)} style={styles.imageWrap}>
            <Image
              source={{ uri: data!.imageUrl! }}
              onError={() => setImgFailed(true)}
              style={styles.image}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", "rgba(8,8,12,0.95)"]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ) : null}

        <View style={styles.body}>
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={color} />
              <Text style={styles.loadingText}>Generating explanation…</Text>
            </View>
          ) : null}

          {error ? (
            <Animated.View entering={FadeIn.duration(280)} style={styles.errorBox}>
              <AlertCircle size={15} color="#fca5a5" strokeWidth={2} />
              <Text style={styles.errorText}>{error}</Text>
              <Pressable onPress={load} hitSlop={8} style={styles.retry}>
                <RotateCw size={14} color="#fca5a5" strokeWidth={2} />
              </Pressable>
            </Animated.View>
          ) : null}

          {!loading ? (
            <>
              <Text style={styles.sectionLabel}>OVERVIEW</Text>
              <MarkdownText color="rgba(210,215,240,0.85)" size={14}>
                {data?.overview || node.summary || "No summary yet."}
              </MarkdownText>

              {data?.keyPoints && data.keyPoints.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHead}>
                    <CheckCircle2 size={12} color={MUTED} strokeWidth={2.2} />
                    <Text style={styles.sectionLabel}>KEY POINTS</Text>
                  </View>

                  <View style={{ gap: 10 }}>
                    {data.keyPoints.map((pt, i) => (
                      <Animated.View
                        key={i}
                        entering={FadeInDown.delay(i * 60).duration(400)}
                        style={styles.pointRow}
                      >
                        <View
                          style={[
                            styles.pointDot,
                            { backgroundColor: color, shadowColor: color },
                          ]}
                        />
                        <View style={styles.flex}>
                          <MarkdownText color="rgba(210,215,240,0.78)" size={13}>
                            {pt}
                          </MarkdownText>
                        </View>
                      </Animated.View>
                    ))}
                  </View>
                </View>
              ) : null}

              {data?.examples && data.examples.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHead}>
                    <Lightbulb size={12} color={MUTED} strokeWidth={2.2} />
                    <Text style={styles.sectionLabel}>EXAMPLES</Text>
                  </View>

                  <View style={{ gap: 9 }}>
                    {data.examples.map((ex, i) => (
                      <Animated.View
                        key={i}
                        entering={FadeInDown.delay(i * 70).duration(420)}
                        style={styles.exampleCard}
                      >
                        <Text style={styles.exampleTitle}>{ex.title}</Text>
                        <Text style={styles.exampleDetail}>{ex.detail}</Text>
                      </Animated.View>
                    ))}
                  </View>
                </View>
              ) : null}

              {node.aiGenerated ? (
                <View
                  style={[
                    styles.aiBadge,
                    { borderColor: `${color}44`, backgroundColor: `${color}1f` },
                  ]}
                >
                  <Sparkles size={11} color={color} strokeWidth={2} />
                  <Text style={[styles.aiBadgeText, { color }]}>AI generated</Text>
                </View>
              ) : null}

              {related.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHead}>
                    <Link2 size={12} color={MUTED} strokeWidth={2.2} />
                    <Text style={styles.sectionLabel}>
                      CONNECTED · {related.length}
                    </Text>
                  </View>

                  <View style={styles.bondsWrap}>
                    {related.map((rel) => (
                      <Pressable
                        key={rel.id}
                        onPress={() => onPickRelated(rel)}
                        style={styles.bondChip}
                      >
                        <View
                          style={[
                            styles.bondDot,
                            { backgroundColor: rel.color || ACCENT2 },
                          ]}
                        />
                        <Text style={styles.bondText} numberOfLines={1}>
                          {rel.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#0b0a13",
    zIndex: 50,
  },
  accent: { position: "absolute", top: 0, left: 0, right: 0, height: 2 },

  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  headLeft: { flexDirection: "row", alignItems: "center", gap: 11, flex: 1 },
  atom: {
    width: 26,
    height: 26,
    borderRadius: 999,
    shadowOpacity: 0.8,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  title: {
    flex: 1,
    color: "#f2f4ff",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.4,
    lineHeight: 24,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: BORDER,
  },

  scroll: { flexGrow: 1 },
  imageWrap: { height: 168, width: "100%", position: "relative" },
  image: { width: "100%", height: 168 },

  body: { paddingHorizontal: 20, paddingTop: 18 },

  loading: { alignItems: "center", paddingVertical: 34, gap: 11 },
  loadingText: { color: MUTED, fontSize: 13 },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { color: "rgba(252,165,165,0.85)", fontSize: 12.5, flex: 1, lineHeight: 18 },
  retry: { padding: 4 },

  section: { marginTop: 24 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 11 },
  sectionLabel: {
    color: MUTED,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 9,
  },

  pointRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  pointDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
    shadowOpacity: 0.9,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },

  exampleCard: {
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 11,
    backgroundColor: "rgba(124,156,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(124,156,255,0.13)",
  },
  exampleTitle: { color: "#f2f4ff", fontSize: 13, fontWeight: "700" },
  exampleDetail: {
    color: "rgba(180,190,240,0.7)",
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 4,
  },

  aiBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    marginTop: 22,
  },
  aiBadgeText: { fontSize: 11, fontWeight: "600" },

  bondsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bondChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: "rgba(124,156,255,0.14)",
    maxWidth: "100%",
  },
  bondDot: { width: 6, height: 6, borderRadius: 3 },
  bondText: {
    color: "rgba(210,215,240,0.85)",
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
  },
});