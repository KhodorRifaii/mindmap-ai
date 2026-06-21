import { useEffect, useState, useRef } from "react";
import { View, Text, ScrollView, Pressable, RefreshControl, Animated, Easing } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ArrowUpRight, Map as MapIcon, Flame, BookOpen } from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";
import { getMaps } from "@/lib/api";

const BG = "#08080c";
const CARD = "#111118";
const BORDER = "#1c1c28";
const MUTED = "#6b7280";
const VIOLET = "#7c3aed";
const CYAN = "#22d3ee";

function NodeGlyph({ count, color = VIOLET }: { count: number; color?: string }) {
  const dots = Math.min(Math.max(count, 0), 9);
  const positions = [
    [4, 4], [18, 7], [11, 14], [24, 16], [7, 22],
    [20, 25], [14, 5], [3, 16], [25, 6],
  ].slice(0, dots);
  return (
    <View style={{ width: 30, height: 30, opacity: 0.9 }}>
      {positions.map(([x, y], i) => (
        <View
          key={i}
          style={{
            position: "absolute", left: x, top: y,
            width: 3.5, height: 3.5, borderRadius: 2,
            backgroundColor: color,
            shadowColor: color, shadowOpacity: 0.8, shadowRadius: 3,
          }}
        />
      ))}
    </View>
  );
}

function StatCard({ icon, value, label, accent, delay }: any) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, {
      toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    }).start();
  }, []);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: a,
        transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }}
    >
      <View style={{
        backgroundColor: CARD, borderRadius: 18, borderWidth: 1, borderColor: BORDER,
        padding: 14, overflow: "hidden",
      }}>
        <LinearGradient
          colors={[`${accent}22`, "transparent"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ position: "absolute", top: 0, left: 0, right: 0, height: 40 }}
        />
        <View style={{
          width: 28, height: 28, borderRadius: 9, marginBottom: 12,
          alignItems: "center", justifyContent: "center",
          backgroundColor: `${accent}1f`, borderWidth: 1, borderColor: `${accent}33`,
        }}>
          {icon}
        </View>
        <Text style={{ color: "#fff", fontSize: 19, fontWeight: "700", letterSpacing: -0.5 }}>{value}</Text>
        <Text style={{ color: MUTED, fontSize: 11, marginTop: 2, fontWeight: "500" }}>{label}</Text>
      </View>
    </Animated.View>
  );
}

function PressCard({ children, onPress, style }: any) {
  const s = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => Animated.spring(s, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start()}
      onPressOut={() => Animated.spring(s, { toValue: 1, useNativeDriver: true, speed: 50 }).start()}
    >
      <Animated.View style={[{ transform: [{ scale: s }] }, style]}>{children}</Animated.View>
    </Pressable>
  );
}

function SkeletonCard() {
  const p = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(p, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(p, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={{
      backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
      padding: 16, marginBottom: 10, opacity: p,
    }}>
      <View style={{ height: 13, width: "55%", borderRadius: 6, backgroundColor: "#1f1f2b" }} />
      <View style={{ height: 10, width: "30%", borderRadius: 6, backgroundColor: "#1a1a24", marginTop: 10 }} />
    </Animated.View>
  );
}

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const [maps, setMaps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const firstName = user?.user_metadata?.full_name?.split(" ")[0] ?? "there";

  const load = async () => {
    setLoading(true);
    try { const d = await getMaps(); setMaps(d.maps ?? []); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: BG }}
      contentContainerStyle={{ padding: 20, paddingTop: 64, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={VIOLET} />}
    >
      <Text style={{ color: MUTED, fontSize: 13, marginBottom: 6, fontWeight: "500" }}>Good to see you,</Text>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 28 }}>
        <Text style={{ fontSize: 30, fontWeight: "700", letterSpacing: -0.8 }}>
          <Text style={{ color: "#fff" }}>{firstName}</Text>
        </Text>
        <Text style={{ fontSize: 26, marginLeft: 6 }}>👋</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginBottom: 30 }}>
        <StatCard
          delay={0} accent={VIOLET}
          icon={<MapIcon size={15} color={VIOLET} />}
          value={maps.length} label="Knowledge maps"
        />
        <StatCard
          delay={80} accent={CYAN}
          icon={<BookOpen size={15} color={CYAN} />}
          value="Today" label="Last studied"
        />
        <StatCard
          delay={160} accent="#f59e0b"
          icon={<Flame size={15} color="#f59e0b" />}
          value="3 days" label="Study streak"
        />
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <Text style={{ color: "#fff", fontSize: 17, fontWeight: "700", letterSpacing: -0.3 }}>Recent maps</Text>
        <Pressable onPress={() => router.push("/(tabs)/maps")} hitSlop={8}>
          <Text style={{ color: VIOLET, fontSize: 13, fontWeight: "600" }}>See all</Text>
        </Pressable>
      </View>

      {loading && maps.length === 0 ? (
        <>
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </>
      ) : (
        maps.slice(0, 4).map((map, i) => (
          <PressCard
            key={map.id}
            onPress={() => router.push(`/map/${map.id}`)}
            style={{
              backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
              padding: 16, marginBottom: 10, flexDirection: "row", alignItems: "center",
            }}
          >
            <View style={{
              width: 44, height: 44, borderRadius: 12, marginRight: 14,
              alignItems: "center", justifyContent: "center",
              backgroundColor: "#16161f", borderWidth: 1, borderColor: BORDER,
            }}>
              <NodeGlyph count={map._count?.nodes ?? 0} color={i % 2 ? CYAN : VIOLET} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600" }} numberOfLines={1}>{map.title}</Text>
              <Text style={{ color: MUTED, fontSize: 12, marginTop: 3 }}>
                {map._count?.nodes ?? 0} nodes
              </Text>
            </View>
            <ArrowUpRight size={18} color="#3f3f50" />
          </PressCard>
        ))
      )}

      {maps.length === 0 && !loading && (
        <View style={{ alignItems: "center", marginTop: 32, paddingHorizontal: 20 }}>
          <View style={{
            width: 56, height: 56, borderRadius: 18, marginBottom: 16,
            alignItems: "center", justifyContent: "center",
            backgroundColor: "#16161f", borderWidth: 1, borderColor: BORDER,
          }}>
            <MapIcon size={24} color={VIOLET} />
          </View>
          <Text style={{ color: "#fff", fontSize: 15, fontWeight: "600", marginBottom: 6 }}>No maps yet</Text>
          <Text style={{ color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 19 }}>
            Build your first knowledge map on the web app, and it'll show up here.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}