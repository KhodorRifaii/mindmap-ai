import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Send, Trash2, MessageCircle, AlertCircle } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import {
  subscribeToComments,
  postComment,
  deleteComment,
  timeAgo,
  type Comment,
} from "@/lib/comments";
import { ensureFirebaseAuth } from "@/lib/firebaseAuth";
import { useAuthStore } from "@/store/authStore";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

function Avatar({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false);
  const initials = (name || "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (url && !failed) {
    return (
      <Image
        source={{ uri: url }}
        onError={() => setFailed(true)}
        style={styles.avatarImg}
      />
    );
  }

  return (
    <LinearGradient
      colors={[VIOLET, CYAN]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.avatar}
    >
      <Text style={styles.avatarText}>{initials}</Text>
    </LinearGradient>
  );
}

export default function CommentsPanel({
  mapId,
  bottomInset,
}: {
  mapId: string;
  bottomInset: number;
}) {
  const user = useAuthStore((s: any) => s.user);

  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let cancelled = false;

    setLoading(true);
    setError(null);

    (async () => {
      const signedIn = await ensureFirebaseAuth();

      if (cancelled) return;

      if (!signedIn) {
        setError("Couldn't connect to the comment service. Pull down to retry.");
        setLoading(false);
        return;
      }

      unsubscribe = subscribeToComments(
        mapId,
        (rows) => {
          if (cancelled) return;
          setComments(rows);
          setLoading(false);
        },
        (e) => {
          if (cancelled) return;
          setError(e.message || "Couldn't load comments.");
          setLoading(false);
        },
      );
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [mapId]);

  const send = useCallback(async () => {
    const trimmed = body.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);

    try {
      await ensureFirebaseAuth();
      await postComment(
        mapId,
        {
          id: user?.id ?? "",
          name: user?.user_metadata?.full_name ?? user?.email ?? "Unknown",
          avatarUrl: user?.user_metadata?.avatar_url ?? null,
        },
        trimmed,
      );
      setBody("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't post that comment.");
    } finally {
      setSending(false);
    }
  }, [body, mapId, sending, user]);

  const confirmDelete = (comment: Comment) => {
    Alert.alert("Delete comment?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteComment(mapId, comment.id);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Couldn't delete that comment.");
          }
        },
      },
    ]);
  };

  const canSend = !!body.trim() && !sending;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={140}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <Animated.View entering={FadeIn.duration(260)} style={styles.errorBox}>
            <AlertCircle size={15} color="#fca5a5" strokeWidth={2} />
            <Text style={styles.errorText}>{error}</Text>
          </Animated.View>
        ) : null}

        {loading ? (
          <View style={{ gap: 10 }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.skeleton} />
            ))}
          </View>
        ) : null}

        {!loading && comments.length === 0 && !error ? (
          <Animated.View entering={FadeIn.delay(120).duration(460)} style={styles.empty}>
            <View style={styles.emptyIcon}>
              <MessageCircle size={20} color={VIOLET} strokeWidth={1.7} />
            </View>
            <Text style={styles.emptyTitle}>No comments yet</Text>
            <Text style={styles.emptyBody}>
              Start the discussion. Anyone with access to this map will see it live.
            </Text>
          </Animated.View>
        ) : null}

        {!loading
          ? comments.map((c, i) => {
              const mine = c.userId === user?.id;
              return (
                <Animated.View
                  key={c.id}
                  entering={FadeInDown.delay(Math.min(i, 8) * 45).duration(400)}
                  style={styles.row}
                >
                  <Avatar name={c.authorName} url={c.authorAvatar} />

                  <View style={styles.flex}>
                    <View style={styles.metaRow}>
                      <Text style={styles.author} numberOfLines={1}>
                        {c.authorName}
                      </Text>
                      <Text style={styles.time}>{timeAgo(c.createdAt)}</Text>
                    </View>

                    <Text style={styles.body}>{c.body}</Text>
                  </View>

                  {mine ? (
                    <Pressable
                      onPress={() => confirmDelete(c)}
                      hitSlop={10}
                      style={styles.delete}
                    >
                      <Trash2 size={13} color="rgba(248,113,113,0.5)" strokeWidth={2} />
                    </Pressable>
                  ) : null}
                </Animated.View>
              );
            })
          : null}
      </ScrollView>

      <View style={[styles.composer, { paddingBottom: bottomInset + 12 }]}>
        <View style={styles.inputWrap}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Add a comment..."
            placeholderTextColor="rgba(196,181,253,0.35)"
            multiline
            style={styles.input}
          />
        </View>

        <Pressable onPress={send} disabled={!canSend}>
          <View style={[styles.sendBtn, !canSend && styles.sendIdle]}>
            {canSend ? (
              <LinearGradient
                colors={[VIOLET, CYAN]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            {sending ? (
              <ActivityIndicator size="small" color="#0a0118" />
            ) : (
              <Send
                size={17}
                color={canSend ? "#0a0118" : "rgba(196,181,253,0.55)"}
                strokeWidth={2.4}
              />
            )}
          </View>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: "rgba(252,165,165,0.85)", fontSize: 12.5, flex: 1, lineHeight: 18 },

  skeleton: {
    height: 64,
    borderRadius: 14,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    opacity: 0.5,
  },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 13,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: { width: 32, height: 32, borderRadius: 999 },
  avatarText: { color: "#0a0118", fontSize: 12, fontWeight: "800" },

  metaRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  author: { color: "#f0ebff", fontSize: 13, fontWeight: "700", flexShrink: 1 },
  time: { color: FAINT, fontSize: 11 },
  body: { color: "rgba(210,215,240,0.78)", fontSize: 13, lineHeight: 19, marginTop: 4 },
  delete: { padding: 4 },

  empty: { alignItems: "center", marginTop: 40, paddingHorizontal: 20 },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    marginBottom: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(167,139,250,0.08)",
  },
  emptyTitle: { color: "#f4f0ff", fontSize: 15, fontWeight: "700", marginBottom: 5 },
  emptyBody: { color: MUTED, fontSize: 12.5, textAlign: "center", lineHeight: 19, maxWidth: 260 },

  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: "rgba(8,8,12,0.92)",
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
});