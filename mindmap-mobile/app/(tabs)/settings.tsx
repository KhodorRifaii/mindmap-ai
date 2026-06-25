import { useRef } from "react";
import { View, Text, Pressable, Alert, ScrollView, Animated } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { router } from "expo-router";
import { LogOut, User, Bell, Shield, ChevronRight, Sparkles } from "lucide-react-native";

const BG = "#08080c";
const CARD = "#111118";
const BORDER = "#1c1c28";
const MUTED = "#6b7280";
const VIOLET = "#7c3aed";
const CYAN = "#22d3ee";

function PressRow({ children, onPress }: any) {
  const s = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => Animated.spring(s, { toValue: 0.98, useNativeDriver: true, speed: 50 }).start()}
      onPressOut={() => Animated.spring(s, { toValue: 1, useNativeDriver: true, speed: 50 }).start()}
    >
      <Animated.View style={{ transform: [{ scale: s }] }}>{children}</Animated.View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { user } = useAuthStore();
  const name = user?.user_metadata?.full_name ?? user?.email ?? "User";
  const email = user?.email ?? "";
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const signOut = async () => {
    Alert.alert("Sign out", "You'll need to sign back in to reach your maps.", [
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

  const account = [
    { icon: User, label: "Profile", sub: name, tint: VIOLET, onPress: () => router.push("/profile") },
    { icon: Bell, label: "Notifications", sub: "Study reminders on", tint: CYAN, onPress: undefined },
    { icon: Shield, label: "Privacy & data", sub: "End-to-end encrypted", tint: "#34d399", onPress: undefined },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: BG }}
      contentContainerStyle={{ padding: 20, paddingTop: 64, paddingBottom: 40 }}
    >
      <Text style={{ color: "#fff", fontSize: 28, fontWeight: "700", letterSpacing: -0.8, marginBottom: 28 }}>
        Settings
      </Text>

      <View style={{
        alignItems: "center", marginBottom: 32, paddingVertical: 28, paddingHorizontal: 20,
        backgroundColor: CARD, borderRadius: 22, borderWidth: 1, borderColor: BORDER, overflow: "hidden",
      }}>
        <LinearGradient
          colors={[`${VIOLET}1f`, "transparent"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ position: "absolute", top: 0, left: 0, right: 0, height: 90 }}
        />
        <View style={{ padding: 2.5, borderRadius: 41, marginBottom: 14 }}>
          <LinearGradient
            colors={[VIOLET, CYAN]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ padding: 2.5, borderRadius: 41 }}
          >
            <View style={{
              width: 72, height: 72, borderRadius: 38, backgroundColor: "#16161f",
              alignItems: "center", justifyContent: "center",
            }}>
              <Text style={{ color: "#fff", fontSize: 26, fontWeight: "700", letterSpacing: 0.5 }}>{initials}</Text>
            </View>
          </LinearGradient>
        </View>
        <Text style={{ color: "#fff", fontSize: 17, fontWeight: "700", letterSpacing: -0.3 }}>{name}</Text>
        <Text style={{ color: MUTED, fontSize: 13, marginTop: 3 }}>{email}</Text>

        <View style={{
          flexDirection: "row", alignItems: "center", gap: 5, marginTop: 12,
          paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
          backgroundColor: `${VIOLET}1a`, borderWidth: 1, borderColor: `${VIOLET}33`,
        }}>
          <Sparkles size={12} color={VIOLET} />
          <Text style={{ color: "#c4b5fd", fontSize: 11.5, fontWeight: "600" }}>Free plan</Text>
        </View>
      </View>

      <Text style={{ color: MUTED, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 10, marginLeft: 4 }}>
        ACCOUNT
      </Text>
      <View style={{ borderRadius: 18, borderWidth: 1, borderColor: BORDER, backgroundColor: CARD, overflow: "hidden", marginBottom: 28 }}>
        {account.map(({ icon: Icon, label, sub, tint, onPress }, i) => (
          <PressRow key={label} onPress={onPress}>
            <View style={{
              flexDirection: "row", alignItems: "center", gap: 13, padding: 15,
              borderTopWidth: i === 0 ? 0 : 1, borderTopColor: BORDER,
            }}>
              <View style={{
                width: 34, height: 34, borderRadius: 10,
                alignItems: "center", justifyContent: "center",
                backgroundColor: `${tint}1a`, borderWidth: 1, borderColor: `${tint}2e`,
              }}>
                <Icon size={16} color={tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600" }}>{label}</Text>
                <Text style={{ color: MUTED, fontSize: 12, marginTop: 1.5 }}>{sub}</Text>
              </View>
              <ChevronRight size={17} color="#3f3f50" />
            </View>
          </PressRow>
        ))}
      </View>

      <PressRow onPress={signOut}>
        <View style={{
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
          backgroundColor: "#1a0c0c", borderRadius: 16, borderWidth: 1, borderColor: "#7f1d1d55", padding: 16,
        }}>
          <LogOut size={16} color="#ef4444" />
          <Text style={{ color: "#ef4444", fontWeight: "700", fontSize: 14 }}>Sign out</Text>
        </View>
      </PressRow>

      <Text style={{ color: "#3f3f50", fontSize: 11, textAlign: "center", marginTop: 22 }}>
        MindMap AI · v1.0.0
      </Text>
    </ScrollView>
  );
}