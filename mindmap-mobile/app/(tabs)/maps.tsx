import { useEffect, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput, RefreshControl } from "react-native";
import { router } from "expo-router";
import { getMaps } from "@/lib/api";
import { Search, Globe, Lock } from "lucide-react-native";

export default function MapsScreen() {
  const [maps,    setMaps]    = useState<any[]>([]);
  const [query,   setQuery]   = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { const d = await getMaps(); setMaps(d.maps ?? []); } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = maps.filter((m) =>
    m.title.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f" }}>
      <View style={{ padding: 20, paddingTop: 60 }}>
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "600", marginBottom: 14 }}>My Maps</Text>
        <View style={{
          flexDirection: "row", alignItems: "center", gap: 8,
          backgroundColor: "#111118", borderRadius: 12, borderWidth: 1,
          borderColor: "#1f2937", paddingHorizontal: 12, marginBottom: 4,
        }}>
          <Search size={16} color="#6b7280" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search maps..."
            placeholderTextColor="#4b5563"
            style={{ flex: 1, color: "#fff", paddingVertical: 11, fontSize: 14 }}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#7c3aed" />}
        renderItem={({ item: map }) => (
          <TouchableOpacity
            onPress={() => router.push(`/map/${map.id}`)}
            style={{
              backgroundColor: "#111118", borderRadius: 14, borderWidth: 1,
              borderColor: "#1f2937", padding: 16, marginBottom: 10,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500", flex: 1 }} numberOfLines={2}>
                {map.title}
              </Text>
              {map.isPublic
                ? <Globe  size={14} color="#6b7280" style={{ marginLeft: 8 }} />
                : <Lock   size={14} color="#6b7280" style={{ marginLeft: 8 }} />}
            </View>
            {map.description && (
              <Text style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }} numberOfLines={1}>
                {map.description}
              </Text>
            )}
            <Text style={{ color: "#4b5563", fontSize: 11, marginTop: 8 }}>
              {map._count?.nodes ?? 0} nodes
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !loading ? (
            <Text style={{ color: "#6b7280", textAlign: "center", marginTop: 40, fontSize: 13 }}>
              No maps found
            </Text>
          ) : null
        }
      />
    </View>
  );
}