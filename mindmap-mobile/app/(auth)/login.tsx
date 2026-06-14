import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";

export default function LoginScreen() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) Alert.alert("Login failed", error.message);
    else router.replace("/(tabs)/dashboard");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#0a0a0f" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
        <View style={{ marginBottom: 40 }}>
          <Text style={{ color: "#7c3aed", fontSize: 13, fontWeight: "600", letterSpacing: 2, marginBottom: 8 }}>
            MINDMAP AI
          </Text>
          <Text style={{ color: "#fff", fontSize: 28, fontWeight: "600", marginBottom: 6 }}>
            Welcome back
          </Text>
          <Text style={{ color: "#6b7280", fontSize: 14 }}>
            Sign in to continue studying
          </Text>
        </View>

        <View style={{ gap: 12, marginBottom: 20 }}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#4b5563"
            keyboardType="email-address"
            autoCapitalize="none"
            style={{
              backgroundColor: "#111118", borderWidth: 1, borderColor: "#1f2937",
              borderRadius: 12, padding: 14, color: "#fff", fontSize: 15,
            }}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor="#4b5563"
            secureTextEntry
            style={{
              backgroundColor: "#111118", borderWidth: 1, borderColor: "#1f2937",
              borderRadius: 12, padding: 14, color: "#fff", fontSize: 15,
            }}
          />
        </View>

        <TouchableOpacity
          onPress={handleLogin}
          disabled={loading}
          style={{
            backgroundColor: loading ? "#4c1d95" : "#7c3aed",
            borderRadius: 12, padding: 15, alignItems: "center", marginBottom: 16,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "600", fontSize: 15 }}>
            {loading ? "Signing in..." : "Sign in"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/(auth)/register")} style={{ alignItems: "center" }}>
          <Text style={{ color: "#6b7280", fontSize: 14 }}>
            No account?{" "}
            <Text style={{ color: "#7c3aed", fontWeight: "600" }}>Create one</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}