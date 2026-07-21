import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  X,
  Plus,
  MessageSquare,
  Trash2,
  AlertCircle,
} from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import {
  getThreads,
  createThread,
  deleteThread,
  type ChatThreadRow,
} from "@/lib/api";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const min = 60000, hr = 3600000, day = 86400000;
  if (diff < min) return "just now";
  if (diff < hr) return `${Math.floor(diff / min)}m ago`;
  if (diff < day) return `${Math.floor(diff / hr)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function ChatThreadsDrawer({
  visible,
  mapId,
  activeThreadId,
  onClose,
  onSelect,
  onCreated,
}: {
  visible: boolean;
  mapId: string;
  activeThreadId: string | null;
  onClose: () => void;
  onSelect: (threadId: string) => void;
  onCreated: (threadId: string) => void;
}) {
  const insets = useSafeAreaInsets();

  const [threads, setThreads] = useState<ChatThreadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await getThreads();
      setThreads(d?.threads ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  const startNew = async () => {
    if (creating) return;
    setCreating(true);
    setError(null);
    try {
      const d = await createThread(mapId);
      onCreated(d.thread.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start a conversation.");
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = (thread: ChatThreadRow) => {
    Alert.alert(
      "Delete conversation?",
      `"${thread.title}" and all its messages will be removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const previous = threads;
            setThreads((cur) => cur.filter((t) => t.id !== thread.id));
            try {
              await deleteThread(thread.id);
            } catch {
              setThreads(previous);
            }
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={[styles.panel, { paddingTop: insets.top + 16 }]}>
          <View style={styles.head}>
            <Text style={styles.h2}>Conversations</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <X size={17} color={MUTED} strokeWidth={2.2} />
            </Pressable>
          </View>

          <Pressable onPress={startNew} disabled={creating} style={styles.newBtn}>
            <LinearGradient
              colors={[VIOLET, CYAN]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {creating ? (
              <ActivityIndicator color="#0a0118" size="small" />
            ) : (
              <>
                <Plus size={16} color="#0a0118" strokeWidth={2.6} />
                <Text style={styles.newBtnText}>New chat</Text>
              </>
            )}
          </Pressable>

          {error ? (
            <Animated.View entering={FadeIn.duration(240)} style={styles.errorBox}>
              <AlertCircle size={14} color="#fca5a5" strokeWidth={2} />
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          ) : null}

          <ScrollView
            contentContainerStyle={[
              styles.list,
              { paddingBottom: insets.bottom + 24 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View style={{ gap: 9 }}>
                {[0, 1, 2].map((i) => (
                  <View key={i} style={styles.skeleton} />
                ))}
              </View>
            ) : null}

            {!loading && threads.length === 0 && !error ? (
              <Animated.View entering={FadeIn.delay(100).duration(420)} style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <MessageSquare size={19} color={VIOLET} strokeWidth={1.7} />
                </View>
                <Text style={styles.emptyTitle}>No conversations yet</Text>
                <Text style={styles.emptyBody}>
                  Start a new chat and it&apos;ll show up here.
                </Text>
              </Animated.View>
            ) : null}

            {!loading
              ? threads.map((t, i) => {
                  const active = t.id === activeThreadId;
                  return (
                    <Animated.View
                      key={t.id}
                      entering={FadeInDown.delay(Math.min(i, 8) * 45).duration(400)}
                    >
                      <Pressable
                        onPress={() => onSelect(t.id)}
                        onLongPress={() => confirmDelete(t)}
                        delayLongPress={420}
                        style={[styles.row, active && styles.rowActive]}
                      >
                        <View style={styles.flex}>
                          <Text
                            style={[styles.rowTitle, active && styles.rowTitleActive]}
                            numberOfLines={1}
                          >
                            {t.title}
                          </Text>
                          <Text style={styles.rowMeta} numberOfLines={1}>
                            {t.mapTitle} · {t.messageCount}{" "}
                            {t.messageCount === 1 ? "message" : "messages"}
                          </Text>
                          <Text style={styles.rowTime}>{timeAgo(t.updatedAt)}</Text>
                        </View>

                        <Pressable
                          onPress={() => confirmDelete(t)}
                          hitSlop={10}
                          style={styles.rowDelete}
                        >
                          <Trash2 size={14} color="rgba(248,113,113,0.5)" strokeWidth={2} />
                        </Pressable>
                      </Pressable>
                    </Animated.View>
                  );
                })
              : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(4,3,8,0.7)", flexDirection: "row" },
  panel: {
    width: "84%",
    maxWidth: 340,
    height: "100%",
    backgroundColor: "#0d0b16",
    borderRightWidth: 1,
    borderRightColor: "rgba(139,92,246,0.2)",
    paddingHorizontal: 16,
  },

  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  h2: { color: "#f4f0ff", fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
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

  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    borderRadius: 13,
    overflow: "hidden",
    marginBottom: 18,
  },
  newBtnText: { color: "#0a0118", fontSize: 14, fontWeight: "800" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 11,
    padding: 11,
    marginBottom: 14,
  },
  errorText: { color: "rgba(252,165,165,0.85)", fontSize: 12, flex: 1, lineHeight: 17 },

  list: { gap: 9 },
  skeleton: {
    height: 66,
    borderRadius: 14,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    opacity: 0.5,
  },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 13,
  },
  rowActive: {
    borderColor: "rgba(167,139,250,0.45)",
    backgroundColor: "rgba(124,58,237,0.12)",
  },
  rowTitle: { color: "rgba(240,235,255,0.8)", fontSize: 13.5, fontWeight: "600" },
  rowTitleActive: { color: "#f4f0ff" },
  rowMeta: { color: MUTED, fontSize: 11.5, marginTop: 4 },
  rowTime: { color: FAINT, fontSize: 10.5, marginTop: 3 },
  rowDelete: { padding: 3 },

  empty: { alignItems: "center", marginTop: 36, paddingHorizontal: 16 },
  emptyIcon: {
    width: 50,
    height: 50,
    borderRadius: 17,
    marginBottom: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(167,139,250,0.08)",
  },
  emptyTitle: { color: "#f4f0ff", fontSize: 14.5, fontWeight: "700", marginBottom: 5 },
  emptyBody: { color: MUTED, fontSize: 12.5, textAlign: "center", lineHeight: 19 },
});