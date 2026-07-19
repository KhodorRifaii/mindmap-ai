import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  RefreshControl,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  BellOff,
  AlertCircle,
  RotateCw,
  CheckCheck,
  ChevronLeft,
} from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import AuthBackdrop from "@/components/auth/AuthBackdrop";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "@/lib/api";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";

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

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const d = await getNotifications();
      setItems(d?.notifications ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load notifications.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unread = items.filter((n) => !n.read).length;

  const openItem = async (n: AppNotification) => {
    if (!n.read) {
      setItems((cur) =>
        cur.map((x) => (x.id === n.id ? { ...x, read: true } : x)),
      );
      try {
        await markNotificationRead(n.id);
      } catch {
      }
    }
    if (n.link) {
      const mapMatch = n.link.match(/\/maps\/([\w-]+)/);
      if (mapMatch) router.push(`/map/${mapMatch[1]}`);
    }
  };

  const markAll = async () => {
    const previous = items;
    setItems((cur) => cur.map((x) => ({ ...x, read: true })));
    try {
      await markAllNotificationsRead();
    } catch (e) {
      setItems(previous);
      setError(e instanceof Error ? e.message : "Couldn't update notifications.");
    }
  };

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={VIOLET}
            colors={[VIOLET]}
            progressBackgroundColor="#16161f"
          />
        }
      >
        <Animated.View entering={FadeInDown.duration(500)}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back}>
            <ChevronLeft size={18} color={MUTED} strokeWidth={2} />
            <Text style={styles.backText}>Settings</Text>
          </Pressable>

          <View style={styles.titleRow}>
            <View style={styles.flex}>
              <Text style={styles.h1}>Notifications</Text>
              <Text style={styles.subline}>
                {unread > 0
                  ? `${unread} unread`
                  : items.length > 0
                    ? "You're all caught up"
                    : "Invites and updates appear here"}
              </Text>
            </View>

            {unread > 0 ? (
              <Pressable onPress={markAll} hitSlop={8} style={styles.markAll}>
                <CheckCheck size={14} color={VIOLET} strokeWidth={2} />
                <Text style={styles.markAllText}>Mark all</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>

        {error ? (
          <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
            <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
            <View style={styles.flex}>
              <Text style={styles.errorTitle}>Couldn&apos;t load notifications</Text>
              <Text style={styles.errorBody}>{error}</Text>
            </View>
            <Pressable onPress={() => load()} hitSlop={8} style={styles.retry}>
              <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
            </Pressable>
          </Animated.View>
        ) : null}

        {loading ? (
          <View style={{ gap: 10 }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.skeleton} />
            ))}
          </View>
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <Animated.View entering={FadeIn.delay(120).duration(500)} style={styles.empty}>
            <View style={styles.emptyIcon}>
              <BellOff size={22} color={VIOLET} strokeWidth={1.6} />
            </View>
            <Text style={styles.emptyTitle}>Nothing yet</Text>
            <Text style={styles.emptyBody}>
              When someone invites you to a map or shares something, you&apos;ll see it here.
            </Text>
          </Animated.View>
        ) : null}

        {!loading && items.length > 0 ? (
          <View style={{ gap: 10 }}>
            {items.map((n, i) => (
              <Animated.View
                key={n.id}
                entering={FadeInDown.delay(Math.min(i, 8) * 50).duration(420)}
              >
                <Pressable
                  onPress={() => openItem(n)}
                  style={[styles.card, !n.read && styles.cardUnread]}
                >
                  <View style={[styles.dot, n.read ? styles.dotRead : styles.dotUnread]} />

                  <View style={styles.flex}>
                    <Text style={[styles.message, !n.read && styles.messageUnread]}>
                      {n.message}
                    </Text>
                    <Text style={styles.meta}>{timeAgo(n.createdAt)}</Text>
                  </View>

                  <Bell size={15} color={n.read ? FAINT : VIOLET} strokeWidth={2} />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  body: { flexGrow: 1, paddingHorizontal: 20 },

  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    alignSelf: "flex-start",
    marginBottom: 14,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: { color: MUTED, fontSize: 14 },

  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  h1: { color: "#f4f0ff", fontSize: 28, fontWeight: "800", letterSpacing: -0.8, marginBottom: 5 },
  subline: { color: MUTED, fontSize: 13, marginBottom: 22 },

  markAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.3)",
    backgroundColor: "rgba(124,58,237,0.12)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 4,
  },
  markAllText: { color: VIOLET, fontSize: 12, fontWeight: "600" },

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
  errorBody: { color: "rgba(252,165,165,0.7)", fontSize: 12, marginTop: 2, lineHeight: 17 },
  retry: { padding: 4 },

  skeleton: {
    height: 74,
    borderRadius: 16,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    opacity: 0.5,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 15,
  },
  cardUnread: {
    borderColor: "rgba(167,139,250,0.28)",
    backgroundColor: "rgba(124,58,237,0.08)",
  },
  dot: { width: 7, height: 7, borderRadius: 999 },
  dotUnread: { backgroundColor: VIOLET },
  dotRead: { backgroundColor: "rgba(255,255,255,0.12)" },
  message: { color: "rgba(240,235,255,0.75)", fontSize: 13.5, lineHeight: 19 },
  messageUnread: { color: "#f0ebff", fontWeight: "600" },
  meta: { color: FAINT, fontSize: 11.5, marginTop: 5 },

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
    backgroundColor: "rgba(167,139,250,0.08)",
  },
  emptyTitle: { color: "#f4f0ff", fontSize: 16, fontWeight: "700", marginBottom: 6 },
  emptyBody: { color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 20, maxWidth: 280 },
});