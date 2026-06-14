import { View, Text, TouchableOpacity, Alert, ScrollView } from "react-native";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { router } from "expo-router";
import { LogOut, User, Bell, Shield } from "lucide-react-native";

export default function SettingsScreen() {
  const { user } = useAuthStore();
  const name     = user?.user_metadata?.full_name ?? user?.email ?? "User";
  const email    = user?.email ?? "";
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const signOut = async () => {
    Alert.alert("Sign out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out", style: "destructive",
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const rows = [
    { icon: User,   label: "Profile",      sub: name },
    { icon: Bell,   label: "Notifications", sub: "Enabled" },
    { icon: Shield, label: "Privacy",       sub: "Your data is encrypted" },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#0a0a0f" }}
      contentContainerStyle={{ padding: 20, paddingTop: 60 }}>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "600", marginBottom: 24 }}>Settings</Text>

      <View style={{ alignItems: "center", marginBottom: 32 }}>
        <View style={{
          width: 72, height: 72, borderRadius: 36, backgroundColor: "#7c3aed",
          alignItems: "center", justifyContent: "center", marginBottom: 10,
        }}>
          <Text style={{ color: "#fff", fontSize: 26, fontWeight: "700" }}>{initials}</Text>
        </View>
        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>{name}</Text>
        <Text style={{ color: "#6b7280", fontSize: 13, marginTop: 2 }}>{email}</Text>
      </View>

      <View style={{ gap: 2, marginBottom: 24 }}>
        {rows.map(({ icon: Icon, label, sub }) => (
          <TouchableOpacity key={label} style={{
            flexDirection: "row", alignItems: "center", gap: 14,
            backgroundColor: "#111118", borderRadius: 14, borderWidth: 1,
            borderColor: "#1f2937", padding: 16,
          }}>
            <Icon size={18} color="#6b7280" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }}>{label}</Text>
              <Text style={{ color: "#6b7280", fontSize: 12, marginTop: 1 }}>{sub}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity onPress={signOut} style={{
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
        backgroundColor: "#1a0a0a", borderRadius: 14, borderWidth: 1,
        borderColor: "#7f1d1d", padding: 15,
      }}>
        <LogOut size={16} color="#ef4444" />
        <Text style={{ color: "#ef4444", fontWeight: "600", fontSize: 14 }}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}