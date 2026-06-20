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

export default function RegisterScreen() {
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [focused,  setFocused]  = useState<string | null>(null);

  const headerStyle = useEntrance(0);
  const fieldsStyle = useEntrance(120);
  const ctaStyle    = useEntrance(240);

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

  const fields = [
    { key: "name",     val: name,     set: setName,     ph: "Full name", type: "default",       secure: false },
    { key: "email",    val: email,    set: setEmail,    ph: "Email",     type: "email-address", secure: false },
    { key: "password", val: password, set: setPassword, ph: "Password",  type: "default",       secure: true  },
  ] as const;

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
            <Text className="text-white text-3xl font-bold mb-1.5">Create account</Text>
            <Text className="text-[14px]" style={{ color: "rgba(196,181,253,0.5)" }}>
              Start mapping your knowledge
            </Text>
          </AnimatedView>

          <AnimatedView style={fieldsStyle} className="gap-3 mb-5">
            {fields.map(({ key, val, set, ph, type, secure }) => (
              <TextInput
                key={key}
                value={val}
                onChangeText={set}
                onFocus={() => setFocused(key)}
                onBlur={() => setFocused(null)}
                placeholder={ph}
                placeholderTextColor="rgba(196,181,253,0.35)"
                keyboardType={type as any}
                autoCapitalize={type === "email-address" ? "none" : "words"}
                secureTextEntry={secure}
                className={fieldClass(key)}
              />
            ))}
          </AnimatedView>

          <AnimatedView style={ctaStyle}>
            <TouchableOpacity onPress={handleRegister} disabled={loading} activeOpacity={0.85} className="mb-4">
              <LinearGradient
                colors={loading ? ["#4c1d95", "#4c1d95"] : ["#a78bfa", "#22d3ee"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ borderRadius: 12, padding: 15, alignItems: "center" }}
              >
                <Text className="font-semibold text-[15px]" style={{ color: "#0a0118" }}>
                  {loading ? "Creating account..." : "Create account"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push("/(auth)/login")} className="items-center">
              <Text className="text-[14px]" style={{ color: "rgba(196,181,253,0.5)" }}>
                Already have an account?{" "}
                <Text className="font-semibold" style={{ color: "#a78bfa" }}>Sign in</Text>
              </Text>
            </TouchableOpacity>
          </AnimatedView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}