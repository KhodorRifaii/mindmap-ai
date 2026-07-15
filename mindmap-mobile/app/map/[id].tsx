import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router, Stack } from "expo-router";
import {
  Sparkles,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  AlertCircle,
  RotateCw,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withDelay,
  withSequence,
  Easing,
  FadeIn,
  FadeInDown,
  SharedValue,
} from "react-native-reanimated";

import { getMap, streamChat } from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

interface Message {
  role: "user" | "assistant";
  content: string;
}

type MapNode = {
  id: string;
  label: string;
  summary?: string;
  aiGenerated?: boolean;
};

type MapData = {
  id: string;
  title: string;
  nodes?: MapNode[];
};

type Tab = "nodes" | "chat";

function TypingDots() {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
  }, []);

  return (
    <View style={styles.typing}>
      {[0, 1, 2].map((i) => (
        <TypingDot key={i} phase={i} t={t} />
      ))}
    </View>
  );
}

function TypingDot({ phase, t }: { phase: number; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const shifted = (t.value + phase * 0.22) % 1;
    const wave = Math.sin(shifted * Math.PI);
    return {
      opacity: 0.35 + wave * 0.55,
      transform: [{ translateY: -wave * 3 }],
    };
  });

  return <Animated.View style={[styles.typingDot, style]} />;
}

function NodeCard({ node, index }: { node: MapNode; index: number }) {
  const accent = index % 2 ? CYAN : VIOLET;

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 55).duration(500)}
      style={styles.nodeCard}
    >
      <LinearGradient
        colors={[`${accent}0f`, "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.nodeHead}>
        <View style={[styles.nodeDot, { backgroundColor: accent, shadowColor: accent }]} />
        <Text style={styles.nodeLabel} numberOfLines={2}>
          {node.label}
        </Text>
        {node.aiGenerated ? (
          <View style={[styles.aiBadge, { borderColor: `${accent}38`, backgroundColor: `${accent}1a` }]}>
            <Sparkles size={11} color={accent} strokeWidth={2} />
          </View>
        ) : null}
      </View>

      {node.summary ? (
        <Text style={styles.nodeSummary}>{node.summary}</Text>
      ) : null}
    </Animated.View>
  );
}

function LoadingView() {
  const orbit = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    orbit.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.linear }),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, []);

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + breathe.value * 0.2 }],
    opacity: 0.7 + breathe.value * 0.3,
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbit.value * 360}deg` }],
  }));

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />
      <View style={styles.centered}>
        <View style={styles.genWrap}>
          <Animated.View style={[styles.genRing, ringStyle]}>
            <View style={[styles.genSat, { top: 0, left: 44, backgroundColor: CYAN }]} />
            <View style={[styles.genSat, { bottom: 8, left: 10, backgroundColor: VIOLET }]} />
            <View style={[styles.genSat, { bottom: 8, right: 10, backgroundColor: CYAN }]} />
          </Animated.View>
          <Animated.View style={[styles.genCore, coreStyle]}>
            <LinearGradient
              colors={[VIOLET, CYAN]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

function SkeletonNode({ index }: { index: number }) {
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
    opacity: 0.3 + shimmer.value * 0.35,
  }));

  return (
    <Animated.View style={[styles.skeleton, style]}>
      <View style={styles.skelDot} />
      <View style={styles.flex}>
        <View style={styles.skelLineA} />
        <View style={styles.skelLineB} />
      </View>
    </Animated.View>
  );
}

export default function MapDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [map, setMap] = useState<MapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("nodes");

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const sendScale = useSharedValue(1);

  const loadMap = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const d = await getMap(id);
      setMap(d?.map ?? null);
    } catch (e) {
      setLoadError(
        e instanceof Error ? e.message : "Couldn't load this map.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMap();
  }, [id]);

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatLoading(true);

    let text = "";
    const nodeLabels = (map?.nodes ?? []).map((n) => n.label);
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    try {
      await streamChat({
        messages: [...messages, userMsg],
        mapTitle: map?.title ?? "",
        nodeLabels,
        onChunk: (chunk) => {
          text += chunk;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: "assistant", content: text };
            return updated;
          });
          scrollRef.current?.scrollToEnd({ animated: true });
        },
      });
    } catch {
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: "That response didn't come through. Try asking again.",
        };
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  const sendAnim = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
  }));

  const canSend = !!input.trim() && !chatLoading;

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <LoadingView />
      </>
    );
  }

  const nodes = map?.nodes ?? [];

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthBackdrop tint="violet" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ArrowLeft size={20} color={FAINT} strokeWidth={2.2} />
        </Pressable>

        <Text style={styles.title} numberOfLines={1}>
          {map?.title ?? "Untitled map"}
        </Text>

        <Pressable
          onPress={() => router.push(`/(tabs)/study`)}
          hitSlop={10}
          style={styles.studyBtn}
        >
          <BookOpen size={16} color={VIOLET} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.tabBar}>
        {(["nodes", "chat"] as const).map((t) => {
          const active = tab === t;
          return (
            <Pressable key={t} onPress={() => setTab(t)} style={styles.tabWrap}>
              <View style={[styles.tab, active && styles.tabActive]}>
                {active ? (
                  <LinearGradient
                    colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.06)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t === "nodes" ? "Concepts" : "AI Tutor"}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {loadError ? (
        <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
          <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
          <View style={styles.flex}>
            <Text style={styles.errorTitle}>Couldn&apos;t load this map</Text>
            <Text style={styles.errorBody}>{loadError}</Text>
          </View>
          <Pressable onPress={loadMap} hitSlop={8} style={styles.retry}>
            <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
          </Pressable>
        </Animated.View>
      ) : null}

      {tab === "nodes" ? (
        <ScrollView
          contentContainerStyle={[
            styles.nodesScroll,
            { paddingBottom: insets.bottom + 32 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View>
              <SkeletonNode index={0} />
              <SkeletonNode index={1} />
              <SkeletonNode index={2} />
            </View>
          ) : null}

          {!loadError &&
            nodes.map((node, i) => (
              <NodeCard key={node.id} node={node} index={i} />
            ))}

          {!loadError && nodes.length === 0 ? (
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
                <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
              </View>
              <Text style={styles.emptyTitle}>No concepts yet</Text>
              <Text style={styles.emptyBody}>
                Add nodes to this map on the web app, then they&apos;ll show up
                here to review.
              </Text>
            </Animated.View>
          ) : null}
        </ScrollView>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={insets.top + 90}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.chatScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {messages.length === 0 ? (
              <Animated.View
                entering={FadeIn.delay(80).duration(500)}
                style={styles.chatEmpty}
              >
                <View style={styles.emptyIcon}>
                  <LinearGradient
                    colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
                </View>
                <Text style={styles.emptyTitle}>Ask your tutor</Text>
                <Text style={styles.emptyBody}>
                  Ask anything about {map?.title ?? "this map"} — its concepts,
                  connections, or where to go deeper.
                </Text>
              </Animated.View>
            ) : null}

            {messages.map((msg, i) => {
              const isUser = msg.role === "user";
              const isLast = i === messages.length - 1;
              const streaming = !isUser && isLast && chatLoading && !msg.content;

              return (
                <Animated.View
                  key={i}
                  entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))}
                  style={[styles.bubbleRow, isUser ? styles.rowRight : styles.rowLeft]}
                >
                  {isUser ? (
                    <View style={styles.userBubble}>
                      <LinearGradient
                        colors={[VIOLET, CYAN]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <Text style={styles.userText}>{msg.content}</Text>
                    </View>
                  ) : (
                    <View style={styles.aiBubble}>
                      {streaming ? (
                        <TypingDots />
                      ) : (
                        <Text style={styles.aiText}>{msg.content}</Text>
                      )}
                    </View>
                  )}
                </Animated.View>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.composer,
              { paddingBottom: insets.bottom + 12 },
            ]}
          >
            <View style={styles.inputWrap}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Ask about a concept..."
                placeholderTextColor={FAINT}
                multiline
                style={styles.input}
              />
            </View>

            <Pressable
              onPress={send}
              disabled={!canSend}
              onPressIn={() => {
                if (canSend) sendScale.value = withSpring(0.9, { damping: 18, stiffness: 400 });
              }}
              onPressOut={() => {
                sendScale.value = withSpring(1, { damping: 14, stiffness: 300 });
              }}
            >
              <Animated.View style={[styles.sendBtn, sendAnim, !canSend && styles.sendDisabled]}>
                <LinearGradient
                  colors={[VIOLET, CYAN]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <ArrowUp size={18} color="#0a0118" strokeWidth={2.8} />
              </Animated.View>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  iconBtn: { padding: 2 },
  title: {
    flex: 1,
    color: "#f4f0ff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  studyBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.28)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },

  tabBar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  tabWrap: { flex: 1 },
  tab: {
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    overflow: "hidden",
  },
  tabActive: { borderColor: "rgba(167,139,250,0.4)" },
  tabText: { color: MUTED, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#f4f0ff" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 20,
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

  nodesScroll: { paddingHorizontal: 20 },
  nodeCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 15,
    marginBottom: 10,
    overflow: "hidden",
  },
  nodeHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  nodeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    shadowOpacity: 0.9,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
  nodeLabel: {
    flex: 1,
    color: "#fff",
    fontSize: 14.5,
    fontWeight: "600",
    lineHeight: 20,
  },
  aiBadge: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  nodeSummary: {
    color: MUTED,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 8,
    paddingLeft: 17,
  },

  skeleton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 15,
    marginBottom: 10,
  },
  skelDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  skelLineA: {
    height: 11,
    width: "62%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  skelLineB: {
    height: 9,
    width: "40%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.04)",
    marginTop: 8,
  },

  genWrap: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
  },
  genRing: { position: "absolute", width: 96, height: 96 },
  genSat: { position: "absolute", width: 8, height: 8, borderRadius: 999 },
  genCore: { width: 40, height: 40, borderRadius: 999, overflow: "hidden" },

  chatScroll: { paddingHorizontal: 20, paddingBottom: 20, gap: 10, flexGrow: 1 },
  chatEmpty: { alignItems: "center", marginTop: 48, paddingHorizontal: 16 },

  bubbleRow: { width: "100%" },
  rowRight: { alignItems: "flex-end" },
  rowLeft: { alignItems: "flex-start" },
  userBubble: {
    maxWidth: "82%",
    borderRadius: 18,
    borderBottomRightRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    overflow: "hidden",
  },
  userText: { color: "#0a0118", fontSize: 14, lineHeight: 20, fontWeight: "500" },
  aiBubble: {
    maxWidth: "86%",
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },
  aiText: { color: "#f4f0ff", fontSize: 14, lineHeight: 21 },

  typing: { flexDirection: "row", gap: 5, paddingVertical: 4 },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: VIOLET,
  },

  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: "rgba(8,8,12,0.9)",
  },
  inputWrap: {
    flex: 1,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  input: {
    color: "#fff",
    fontSize: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
    maxHeight: 110,
    lineHeight: 20,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  sendDisabled: { opacity: 0.4 },

  empty: { alignItems: "center", marginTop: 48, paddingHorizontal: 20 },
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