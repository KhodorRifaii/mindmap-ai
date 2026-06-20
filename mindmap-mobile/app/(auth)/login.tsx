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
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [focused,  setFocused]  = useState<string | null>(null);

  const headerStyle = useEntrance(0);
  const fieldsStyle = useEntrance(120);
  const ctaStyle    = useEntrance(240);

  const handleLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) Alert.alert("Login failed", error.message);
    else router.replace("/(tabs)/dashboard");
  };

  const fieldClass = (key: string) =>
    `rounded-xl px-4 py-3.5 text-[15px] text-white border ${
      focused === key ? "border-violet-500/70 bg-violet-500/10" : "border-violet-500/15 bg-white/5"
    }`;

  return (
    <View className="flex-1" style={{ backgroundColor: "#050410" }}>
      <LinearGradient
        colors={["rgba(124,58,237,0.18)", "rgba(34,211,238,0.06)", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: "70%" }}
      />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
          <AnimatedView style={headerStyle} className="mb-10">
            <Text className="text-[13px] font-semibold tracking-[2px] mb-2" style={{ color: "#a78bfa" }}>
              MINDMAP AI
            </Text>
            <Text className="text-white text-3xl font-bold mb-1.5">Welcome back</Text>
            <Text className="text-[14px]" style={{ color: "rgba(196,181,253,0.5)" }}>
              Sign in to continue studying
            </Text>
          </AnimatedView>

          <AnimatedView style={fieldsStyle} className="gap-3 mb-5">
            <TextInput
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocused("email")}
              onBlur={() => setFocused(null)}
              placeholder="Email"
              placeholderTextColor="rgba(196,181,253,0.35)"
              keyboardType="email-address"
              autoCapitalize="none"
              className={fieldClass("email")}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocused("password")}
              onBlur={() => setFocused(null)}
              placeholder="Password"
              placeholderTextColor="rgba(196,181,253,0.35)"
              secureTextEntry
              className={fieldClass("password")}
            />
          </AnimatedView>

          <AnimatedView style={ctaStyle}>
            <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.85} className="mb-4">
              <LinearGradient
                colors={loading ? ["#4c1d95", "#4c1d95"] : ["#a78bfa", "#22d3ee"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ borderRadius: 12, padding: 15, alignItems: "center" }}
              >
                <Text className="font-semibold text-[15px]" style={{ color: "#0a0118" }}>
                  {loading ? "Signing in..." : "Sign in"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push("/(auth)/register")} className="items-center">
              <Text className="text-[14px]" style={{ color: "rgba(196,181,253,0.5)" }}>
                No account?{" "}
                <Text className="font-semibold" style={{ color: "#a78bfa" }}>Create one</Text>
              </Text>
            </TouchableOpacity>
          </AnimatedView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}