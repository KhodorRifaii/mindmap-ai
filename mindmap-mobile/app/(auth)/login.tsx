import { useState, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing,
} from "react-native-reanimated";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";

const AnimatedView = Animated.View;
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const SUBTLE = "rgba(196,181,253,0.5)";

function useEntrance(delay: number) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);
  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
    translateY.value = withDelay(delay, withTiming(0, { duration: 600, easing: Easing.out(Easing.cubic) }));
  }, []);
  return useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));
}

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const headerStyle = useEntrance(0);
  const fieldsStyle = useEntrance(120);
  const ctaStyle = useEntrance(240);

  const handleLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) Alert.alert("Login failed", error.message);
    else router.replace("/(tabs)/dashboard");
  };

  const fieldStyle = (key: string) => ({
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: "#fff",
    borderWidth: 1,
    borderColor: focused === key ? "rgba(167,139,250,0.7)" : "rgba(167,139,250,0.15)",
    backgroundColor: focused === key ? "rgba(124,58,237,0.12)" : "rgba(255,255,255,0.05)",
  });

  return (
    <View style={{ flex: 1, backgroundColor: "#050410" }}>
      <LinearGradient
        colors={["rgba(124,58,237,0.18)", "rgba(34,211,238,0.06)", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: "70%" }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1, justifyContent: "center", padding: 24,
            maxWidth: 440, width: "100%", alignSelf: "center",
          }}
          keyboardShouldPersistTaps="handled"
        >
          <AnimatedView style={[headerStyle, { marginBottom: 40 }]}>
            <Text style={{ fontSize: 13, fontWeight: "600", letterSpacing: 2, marginBottom: 8, color: VIOLET }}>
              MINDMAP AI
            </Text>
            <Text style={{ color: "#fff", fontSize: 30, fontWeight: "700", marginBottom: 6, letterSpacing: -0.5 }}>
              Welcome back
            </Text>
            <Text style={{ fontSize: 14, color: SUBTLE }}>
              Sign in to continue studying
            </Text>
          </AnimatedView>

          <AnimatedView style={[fieldsStyle, { gap: 12, marginBottom: 20 }]}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocused("email")}
              onBlur={() => setFocused(null)}
              placeholder="Email"
              placeholderTextColor="rgba(196,181,253,0.35)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              style={fieldStyle("email")}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocused("password")}
              onBlur={() => setFocused(null)}
              placeholder="Password"
              placeholderTextColor="rgba(196,181,253,0.35)"
              secureTextEntry
              style={fieldStyle("password")}
            />
          </AnimatedView>

          <AnimatedView style={ctaStyle}>
            <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.85} style={{ marginBottom: 16 }}>
              <LinearGradient
                colors={loading ? ["#4c1d95", "#4c1d95"] : [VIOLET, CYAN]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ borderRadius: 12, padding: 16, alignItems: "center" }}
              >
                <Text style={{ fontWeight: "600", fontSize: 15, color: "#0a0118" }}>
                  {loading ? "Signing in…" : "Sign in"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push("/(auth)/register")} style={{ alignItems: "center" }}>
              <Text style={{ fontSize: 14, color: SUBTLE }}>
                No account?{" "}
                <Text style={{ fontWeight: "600", color: VIOLET }}>Create one</Text>
              </Text>
            </TouchableOpacity>
          </AnimatedView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}