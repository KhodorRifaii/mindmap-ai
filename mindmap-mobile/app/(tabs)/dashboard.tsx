import { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { getMaps } from "@/lib/api";

export default function DashboardScreen() {
  const { user }  = useAuthStore();
  const [maps,    setMaps]     = useState<any[]>([]);
  const [loading, setLoading]  = useState(true);
  const firstName = user?.user_metadata?.full_name?.split(" ")[0] ?? "there";

  const load = async () => {
    setLoading(true);
    try { const d = await getMaps(); setMaps(d.maps ?? []); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const stats = [
    { label: "Maps",    value: maps.length },
    { label: "Studied", value: "Today" },
    { label: "Streak",  value: "3 days" },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#0a0a0f" }}
      contentContainerStyle={{ padding: 20, paddingTop: 60 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#7c3aed" />}
    >
      <Text style={{ color: "#9ca3af", fontSize: 13, marginBottom: 4 }}>Good to see you,</Text>
      <Text style={{ color: "#fff", fontSize: 26, fontWeight: "600", marginBottom: 24 }}>
        {firstName} 👋
      </Text>

      <View style={{ flexDirection: "row", gap: 10, marginBottom: 28 }}>
        {stats.map(({ label, value }) => (
          <View key={label} style={{
            flex: 1, backgroundColor: "#111118", borderRadius: 14,
            borderWidth: 1, borderColor: "#1f2937", padding: 14,
          }}>
            <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700" }}>{value}</Text>
            <Text style={{ color: "#6b7280", fontSize: 11, marginTop: 2 }}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>Recent maps</Text>
        <TouchableOpacity onPress={() => router.push("/(tabs)/maps")}>
          <Text style={{ color: "#7c3aed", fontSize: 13 }}>See all</Text>
        </TouchableOpacity>
      </View>

      {maps.slice(0, 4).map((map) => (
        <TouchableOpacity
          key={map.id}
          onPress={() => router.push(`/map/${map.id}`)}
          style={{
            backgroundColor: "#111118", borderRadius: 14, borderWidth: 1,
            borderColor: "#1f2937", padding: 14, marginBottom: 10,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }} numberOfLines={1}>{map.title}</Text>
          <Text style={{ color: "#6b7280", fontSize: 12, marginTop: 3 }}>
            {map._count?.nodes ?? 0} nodes
          </Text>
        </TouchableOpacity>
      ))}

      {maps.length === 0 && !loading && (
        <Text style={{ color: "#6b7280", fontSize: 13, textAlign: "center", marginTop: 20 }}>
          No maps yet. Create one on the web app!
        </Text>
      )}
    </ScrollView>
  );
}