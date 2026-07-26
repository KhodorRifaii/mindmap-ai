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
import { Sparkles, ArrowLeft, ArrowUp, PanelLeft } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  Easing,
  FadeIn,
  FadeInDown,
  SharedValue,
} from "react-native-reanimated";

import {
  getMap,
  streamChat,
  getThreads,
  createThread,
  getThreadMessages,
  saveThreadMessage,
} from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import MarkdownText from "@/components/MarkdownText";
import ChatThreadsDrawer from "@/components/maps/ChatThreadsDrawer";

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

type MapNode = { id: string; label: string };
type MapLite = { id: string; title: string; nodes?: MapNode[] };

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
    return { opacity: 0.35 + wave * 0.55, transform: [{ translateY: -wave * 3 }] };
  });
  return <Animated.View style={[styles.typingDot, style]} />;
}

export default function TutorScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [map, setMap] = useState<MapLite | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const sendScale = useSharedValue(1);

  // Fetch the map so we have title + node labels for streamChat.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await getMap(id);
        if (!cancelled) setMap(d?.map ?? null);
      } catch {
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Load latest thread + its messages.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setHistoryLoading(true);
      try {
        const list = await getThreads(id);
        const latest = list?.threads?.[0];

        if (latest) {
          if (cancelled) return;
          setThreadId(latest.id);
          const d = await getThreadMessages(latest.id);
          if (!cancelled) {
            setMessages(
              (d?.messages ?? []).map((m) => ({ role: m.role, content: m.content })),
            );
          }
        } else if (!cancelled) {
          setThreadId(null);
          setMessages([]);
        }
      } catch {
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const openThread = async (nextId: string) => {
    setDrawerOpen(false);
    if (nextId === threadId) return;
    setThreadId(nextId);
    setHistoryLoading(true);
    setMessages([]);
    try {
      const d = await getThreadMessages(nextId);
      setMessages((d?.messages ?? []).map((m) => ({ role: m.role, content: m.content })));
    } catch {
    } finally {
      setHistoryLoading(false);
    }
  };

  const startedThread = (newId: string) => {
    setDrawerOpen(false);
    setThreadId(newId);
    setMessages([]);
  };

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatLoading(true);

    let activeThread = threadId;
    if (!activeThread) {
      try {
        const created = await createThread(id);
        activeThread = created.thread.id;
        setThreadId(activeThread);
      } catch {
      }
    }

    let text = "";
    const nodeLabels = (map?.nodes ?? []).map((n) => n.label);
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    if (activeThread) {
      saveThreadMessage(activeThread, "user", trimmed).catch(() => {});
    }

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

      if (text.trim() && activeThread) {
        saveThreadMessage(activeThread, "assistant", text).catch(() => {});
      }
    } catch (e) {
      const detail = e instanceof Error && e.message ? e.message : "Try asking again.";
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: `That response didn't come through. ${detail}`,
        };
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  const sendAnim = useAnimatedStyle(() => ({ transform: [{ scale: sendScale.value }] }));
  const canSend = !!input.trim() && !chatLoading;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthBackdrop tint="violet" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ArrowLeft size={20} color={FAINT} strokeWidth={2.2} />
        </Pressable>
        <View style={styles.headTitleWrap}>
          <Text style={styles.headKicker}>Tutor</Text>
          <Text style={styles.title} numberOfLines={1}>
            {map?.title ?? "Untitled map"}
          </Text>
        </View>
        <Pressable onPress={() => setDrawerOpen(true)} hitSlop={10} style={styles.threadsIconBtn}>
          <PanelLeft size={16} color={VIOLET} strokeWidth={2} />
        </Pressable>
      </View>

      <ChatThreadsDrawer
        visible={drawerOpen}
        mapId={id}
        activeThreadId={threadId}
        onClose={() => setDrawerOpen(false)}
        onSelect={openThread}
        onCreated={startedThread}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={insets.top + 60}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {messages.length === 0 && !historyLoading ? (
            <Animated.View entering={FadeIn.delay(80).duration(500)} style={styles.chatEmpty}>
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
                Ask anything about {map?.title ?? "this map"} — its concepts, connections, or where to
                go deeper.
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
                      <MarkdownText color="#f4f0ff" size={14}>
                        {msg.content}
                      </MarkdownText>
                    )}
                  </View>
                )}
              </Animated.View>
            );
          })}
        </ScrollView>

        <View style={[styles.composer, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.inputWrap}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about a concept..."
              placeholderTextColor="rgba(196,181,253,0.4)"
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
            <Animated.View style={[styles.sendBtn, sendAnim, !canSend && styles.sendIdle]}>
              {canSend ? (
                <LinearGradient
                  colors={[VIOLET, CYAN]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              ) : null}
              <ArrowUp
                size={19}
                color={canSend ? "#0a0118" : "rgba(196,181,253,0.55)"}
                strokeWidth={2.8}
              />
            </Animated.View>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  iconBtn: { padding: 2 },
  headTitleWrap: { flex: 1 },
  headKicker: {
    color: VIOLET,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    marginBottom: 1,
  },
  title: { color: "#f4f0ff", fontSize: 18, fontWeight: "700", letterSpacing: -0.4 },
  threadsIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.28)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },

  chatScroll: { paddingHorizontal: 20, paddingBottom: 20, paddingTop: 4, gap: 10, flexGrow: 1 },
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
  typing: { flexDirection: "row", gap: 5, paddingVertical: 4 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: VIOLET },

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
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.16)",
  },
  input: {
    color: "#fff",
    fontSize: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
    maxHeight: 110,
    lineHeight: 20,
    outlineWidth: 0,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: VIOLET,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  sendIdle: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.22)",
    shadowOpacity: 0,
    elevation: 0,
  },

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