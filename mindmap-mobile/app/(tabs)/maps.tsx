import { useEffect, useState, useRef } from "react";
import { View, Text, FlatList, Pressable, TextInput, RefreshControl, Animated, Easing } from "react-native";
import { router } from "expo-router";
import { getMaps } from "@/lib/api";
import { Search, Globe, Lock, X } from "lucide-react-native";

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

function PressCard({ children, onPress }: any) {
  const s = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => Animated.spring(s, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start()}
      onPressOut={() => Animated.spring(s, { toValue: 1, useNativeDriver: true, speed: 50 }).start()}
    >
      <Animated.View style={{
        transform: [{ scale: s }],
        backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
        padding: 16, marginBottom: 10,
      }}>
        {children}
      </Animated.View>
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
      <View style={{ height: 13, width: "60%", borderRadius: 6, backgroundColor: "#1f1f2b" }} />
      <View style={{ height: 10, width: "40%", borderRadius: 6, backgroundColor: "#1a1a24", marginTop: 10 }} />
    </Animated.View>
  );
}

export default function MapsScreen() {
  const [maps, setMaps] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const focus = useRef(new Animated.Value(0)).current;

  const load = async () => {
    setLoading(true);
    try {
      const d = await getMaps();
      setMaps(d.maps ?? []);
    } catch (e) {
      console.error("Failed to load maps:", e);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filtered = maps.filter((m) =>
    m.title.toLowerCase().includes(query.toLowerCase())
  );

  const borderColor = focus.interpolate({
    inputRange: [0, 1], outputRange: [BORDER, VIOLET],
  });

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <View style={{ padding: 20, paddingTop: 64 }}>
        <Text style={{ color: "#fff", fontSize: 28, fontWeight: "700", letterSpacing: -0.8, marginBottom: 4 }}>
          My Maps
        </Text>
        <Text style={{ color: MUTED, fontSize: 13, marginBottom: 18 }}>
          {maps.length} {maps.length === 1 ? "map" : "maps"} in your library
        </Text>

        <Animated.View style={{
          flexDirection: "row", alignItems: "center", gap: 9,
          backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor,
          paddingHorizontal: 13,
        }}>
          <Search size={16} color={MUTED} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => Animated.timing(focus, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: false }).start()}
            onBlur={() => Animated.timing(focus, { toValue: 0, duration: 180, useNativeDriver: false }).start()}
            placeholder="Search your maps"
            placeholderTextColor="#4b5563"
            style={{ flex: 1, color: "#fff", paddingVertical: 12, fontSize: 14.5 }}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <X size={15} color={MUTED} />
            </Pressable>
          )}
        </Animated.View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={VIOLET} />}
        renderItem={({ item: map, index }) => (
          <PressCard onPress={() => router.push(`/map/${map.id}`)}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{
                width: 44, height: 44, borderRadius: 12, marginRight: 14,
                alignItems: "center", justifyContent: "center",
                backgroundColor: "#16161f", borderWidth: 1, borderColor: BORDER,
              }}>
                <NodeGlyph count={map._count?.nodes ?? 0} color={index % 2 ? CYAN : VIOLET} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600", flex: 1 }} numberOfLines={1}>
                    {map.title}
                  </Text>
                  {map.isPublic
                    ? <Globe size={13} color={CYAN} />
                    : <Lock size={13} color={MUTED} />}
                </View>
                {map.description ? (
                  <Text style={{ color: MUTED, fontSize: 12, marginTop: 3 }} numberOfLines={1}>
                    {map.description}
                  </Text>
                ) : null}
                <Text style={{ color: "#4b5563", fontSize: 11, marginTop: 6, fontWeight: "500" }}>
                  {map._count?.nodes ?? 0} nodes
                </Text>
              </View>
            </View>
          </PressCard>
        )}
        ListEmptyComponent={
          loading ? (
            <View>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : (
            <View style={{ alignItems: "center", marginTop: 48, paddingHorizontal: 24 }}>
              <View style={{
                width: 52, height: 52, borderRadius: 16, marginBottom: 14,
                alignItems: "center", justifyContent: "center",
                backgroundColor: "#16161f", borderWidth: 1, borderColor: BORDER,
              }}>
                <Search size={22} color={MUTED} />
              </View>
              <Text style={{ color: "#fff", fontSize: 15, fontWeight: "600", marginBottom: 5 }}>
                {query ? "No matches" : "No maps yet"}
              </Text>
              <Text style={{ color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 19 }}>
                {query ? `Nothing matches "${query}". Try a different search.` : "Your maps will appear here once you create them."}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
}