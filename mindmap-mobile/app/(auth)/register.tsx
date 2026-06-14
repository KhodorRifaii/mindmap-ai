import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";

export default function RegisterScreen() {
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) return;
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: name } },
    });
    setLoading(false);
    if (error) Alert.alert("Registration failed", error.message);
    else {
      Alert.alert("Check your email", "We sent you a confirmation link.");
      router.replace("/(auth)/login");
    }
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
          <Text style={{ color: "#fff", fontSize: 28, fontWeight: "600", marginBottom: 6 }}>Create account</Text>
          <Text style={{ color: "#6b7280", fontSize: 14 }}>Start mapping your knowledge</Text>
        </View>

        <View style={{ gap: 12, marginBottom: 20 }}>
          {[
            { val: name,     set: setName,     ph: "Full name",  type: "default",       secure: false },
            { val: email,    set: setEmail,    ph: "Email",      type: "email-address", secure: false },
            { val: password, set: setPassword, ph: "Password",   type: "default",       secure: true  },
          ].map(({ val, set, ph, type, secure }) => (
            <TextInput
              key={ph}
              value={val}
              onChangeText={set}
              placeholder={ph}
              placeholderTextColor="#4b5563"
              keyboardType={type as any}
              autoCapitalize={type === "email-address" ? "none" : "words"}
              secureTextEntry={secure}
              style={{
                backgroundColor: "#111118", borderWidth: 1, borderColor: "#1f2937",
                borderRadius: 12, padding: 14, color: "#fff", fontSize: 15,
              }}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={handleRegister}
          disabled={loading}
          style={{
            backgroundColor: loading ? "#4c1d95" : "#7c3aed",
            borderRadius: 12, padding: 15, alignItems: "center", marginBottom: 16,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "600", fontSize: 15 }}>
            {loading ? "Creating account..." : "Create account"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/(auth)/login")} style={{ alignItems: "center" }}>
          <Text style={{ color: "#6b7280", fontSize: 14 }}>
            Already have an account?{" "}
            <Text style={{ color: "#7c3aed", fontWeight: "600" }}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}