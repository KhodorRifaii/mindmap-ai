import { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput } from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { getMap, streamChat } from "@/lib/api";
import { Sparkles, ArrowLeft, Send, BookOpen } from "lucide-react-native";

interface Message { role: "user" | "assistant"; content: string; }

export default function MapDetailScreen() {
  const { id }  = useLocalSearchParams<{ id: string }>();
  const [map,   setMap]      = useState<any>(null);
  const [loading,setLoading] = useState(true);
  const [tab,    setTab]     = useState<"nodes" | "chat">("nodes");
  const [messages,setMessages]= useState<Message[]>([]);
  const [input,  setInput]   = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    getMap(id).then((d) => setMap(d.map)).finally(() => setLoading(false));
  }, [id]);

  const send = async () => {
    if (!input.trim() || chatLoading) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatLoading(true);

    let   text = "";
    const nodeLabels = (map?.nodes ?? []).map((n: any) => n.label);
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    await streamChat({
      messages:   [...messages, userMsg],
      mapTitle:   map?.title ?? "",
      nodeLabels,
      onChunk: (chunk) => {
        text += chunk;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: "assistant", content: text };
          return updated;
        });
      },
    });
    setChatLoading(false);
  };

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f", alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#7c3aed" />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f" }}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={{ padding: 20, paddingTop: 60, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={{ color: "#fff", fontSize: 17, fontWeight: "600", flex: 1 }} numberOfLines={1}>
          {map?.title}
        </Text>
        <TouchableOpacity onPress={() => router.push(`/(tabs)/study`)}>
          <BookOpen size={20} color="#7c3aed" />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: "row", marginHorizontal: 20, gap: 8, marginBottom: 16 }}>
        {(["nodes", "chat"] as const).map((t) => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={{
            flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: "center",
            backgroundColor: tab === t ? "#7c3aed" : "#111118",
            borderWidth: 1, borderColor: tab === t ? "#7c3aed" : "#1f2937",
          }}>
            <Text style={{ color: tab === t ? "#fff" : "#6b7280", fontSize: 13, fontWeight: "600" }}>
              {t === "nodes" ? "Concepts" : "AI Tutor"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "nodes" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}>
          {(map?.nodes ?? []).map((node: any) => (
            <View key={node.id} style={{
              backgroundColor: "#111118", borderRadius: 14, borderWidth: 1,
              borderColor: "#1f2937", padding: 14, marginBottom: 10,
            }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#7c3aed" }} />
                <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>{node.label}</Text>
                {node.aiGenerated && (
                  <Sparkles size={12} color="#7c3aed" style={{ marginLeft: "auto" }} />
                )}
              </View>
              {node.summary && (
                <Text style={{ color: "#9ca3af", fontSize: 12, lineHeight: 18, paddingLeft: 16 }}>
                  {node.summary}
                </Text>
              )}
            </View>
          ))}
          {(map?.nodes ?? []).length === 0 && (
            <Text style={{ color: "#6b7280", textAlign: "center", marginTop: 40, fontSize: 13 }}>
              No concepts yet. Add nodes on the web app.
            </Text>
          )}
        </ScrollView>
      )}

      {tab === "chat" && (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 10, flexGrow: 1 }}>
            {messages.length === 0 && (
              <View style={{ alignItems: "center", marginTop: 40 }}>
                <Sparkles size={32} color="#4b5563" />
                <Text style={{ color: "#6b7280", fontSize: 13, marginTop: 10, textAlign: "center" }}>
                  Ask anything about {map?.title}
                </Text>
              </View>
            )}
            {messages.map((msg, i) => (
              <View key={i} style={{ alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}>
                <View style={{
                  maxWidth: "82%", borderRadius: 16, padding: 12,
                  backgroundColor: msg.role === "user" ? "#7c3aed" : "#111118",
                  borderWidth: msg.role === "assistant" ? 1 : 0,
                  borderColor: "#1f2937",
                }}>
                  <Text style={{ color: "#fff", fontSize: 14, lineHeight: 20 }}>
                    {msg.content || "..."}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={{
            flexDirection: "row", alignItems: "center", gap: 10,
            padding: 14, paddingBottom: 28,
            borderTopWidth: 1, borderTopColor: "#111118", backgroundColor: "#0a0a0f",
          }}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about a concept..."
              placeholderTextColor="#4b5563"
              multiline
              style={{
                flex: 1, color: "#fff", fontSize: 14,
                backgroundColor: "#111118", borderRadius: 12, borderWidth: 1,
                borderColor: "#1f2937", paddingHorizontal: 14, paddingVertical: 10,
                maxHeight: 100,
              }}
            />
            <TouchableOpacity
              onPress={send}
              disabled={!input.trim() || chatLoading}
              style={{
                width: 40, height: 40, borderRadius: 12, backgroundColor: "#7c3aed",
                alignItems: "center", justifyContent: "center", opacity: (!input.trim() || chatLoading) ? 0.4 : 1,
              }}
            >
              <Send size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}