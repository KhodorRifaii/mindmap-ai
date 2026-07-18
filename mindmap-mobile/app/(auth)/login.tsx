import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Mail, Lock, CheckCircle2 } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  FadeIn,
} from "react-native-reanimated";

import { supabase } from "@/lib/supabase";
import { signInWithGoogle } from "@/lib/googleAuth";
import MoleculeLogo from "@/components/MoleculeLogo";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import AuthField from "@/components/auth/AuthField";
import AuthButton from "@/components/auth/AuthButton";
import GoogleButton from "@/components/auth/GoogleButton";
import Divider from "@/components/auth/Divider";

const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

function useEntrance(delay: number, dy = 20) {
  const o = useSharedValue(0);
  const y = useSharedValue(dy);

  useEffect(() => {
    o.value = withDelay(
      delay,
      withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
    );
    y.value = withDelay(
      delay,
      withTiming(0, { duration: 800, easing: Easing.out(Easing.cubic) }),
    );
  }, []);

  return useAnimatedStyle(() => ({
    opacity: o.value,
    transform: [{ translateY: y.value }],
  }));
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { checkEmail } = useLocalSearchParams<{ checkEmail?: string }>();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logo = useEntrance(0, 12);
  const header = useEntrance(120);
  const social = useEntrance(240);
  const fields = useEntrance(360);
  const cta = useEntrance(480);
  const foot = useEntrance(600);

  const busy = loading || googleLoading;

  const handleLogin = async () => {
    if (busy) return;
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (err) setError(err.message);
    else router.replace("/(tabs)/dashboard");
  };

  const handleGoogle = async () => {
    if (busy) return;
    setError(null);
    setGoogleLoading(true);

    try {
      const res = await signInWithGoogle();
      if (res.cancelled) return;
      router.replace("/(tabs)/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign-in failed.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgot = () => {
    if (busy) return;
    router.push({
      pathname: "/(auth)/forgot-password",
      params: email.trim() ? { email: email.trim() } : undefined,
    });
  };

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.logoRow, logo]}>
            <MoleculeLogo size={34} animate={false} />
            <Text style={styles.wordmark}>
              MINDMAP<Text style={{ color: VIOLET }}>·AI</Text>
            </Text>
          </Animated.View>

          <Animated.View style={[styles.header, header]}>
            <View style={styles.pill}>
              <View style={styles.pillDot} />
              <Text style={styles.pillText}>Pick up where you left off</Text>
            </View>

            <Text style={styles.h1}>Welcome</Text>
            <Text style={[styles.h1, styles.h1Accent]}>back.</Text>

            <Text style={styles.sub}>
              Sign in to continue your knowledge graph.
            </Text>
          </Animated.View>

          {checkEmail === "1" && (
            <Animated.View entering={FadeIn.duration(300)} style={styles.notice}>
              <CheckCircle2 size={16} color="#5eead4" strokeWidth={2} />
              <Text style={styles.noticeText}>
                Account created. Check your email to confirm, then sign in.
              </Text>
            </Animated.View>
          )}

          <Animated.View style={social}>
            <GoogleButton
              onPress={handleGoogle}
              loading={googleLoading}
              disabled={loading}
            />
            <Divider />
          </Animated.View>

          <Animated.View style={fields}>
            <AuthField
              label="Email"
              Icon={Mail}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              accent={VIOLET}
              editable={!busy}
            />

            <AuthField
              label="Password"
              Icon={Lock}
              value={password}
              onChangeText={setPassword}
              autoComplete="current-password"
              isPassword
              accent={VIOLET}
              editable={!busy}
            />

            {error ? (
              <Animated.View
                entering={FadeIn.duration(240)}
                style={styles.errorBox}
              >
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            ) : null}

            <Pressable
              style={styles.forgot}
              hitSlop={8}
              onPress={handleForgot}
              disabled={busy}
            >
              <Text style={[styles.forgotText, busy && styles.forgotTextMuted]}>
                Forgot password?
              </Text>
            </Pressable>
          </Animated.View>

          <Animated.View style={[styles.ctaWrap, cta]}>
            <AuthButton
              label="Sign in"
              onPress={handleLogin}
              loading={loading}
              colors={[VIOLET, CYAN]}
            />
          </Animated.View>

          <Animated.View style={[styles.footer, foot]}>
            <Pressable
              onPress={() => router.push("/(auth)/register")}
              hitSlop={8}
              disabled={busy}
            >
              <Text style={styles.footText}>
                No account?{" "}
                <Text style={styles.footLink}>Create one free</Text>
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050409" },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 26,
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 40,
  },
  wordmark: {
    color: "#ede9fe",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  header: { marginBottom: 26 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(139,92,246,0.3)",
    backgroundColor: "rgba(76,29,149,0.18)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 18,
  },
  pillDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: VIOLET,
  },
  pillText: {
    color: "#c4b5fd",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  h1: {
    color: "#f4f0ff",
    fontSize: 42,
    fontWeight: "800",
    letterSpacing: -1.2,
    lineHeight: 46,
  },
  h1Accent: { color: CYAN },
  sub: {
    marginTop: 14,
    color: "rgba(196,181,253,0.5)",
    fontSize: 14,
    lineHeight: 21,
    maxWidth: 280,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "rgba(45,212,191,0.25)",
    backgroundColor: "rgba(13,148,136,0.12)",
    borderRadius: 12,
    padding: 13,
    marginBottom: 20,
  },
  noticeText: {
    flex: 1,
    color: "rgba(153,246,228,0.85)",
    fontSize: 12.5,
    lineHeight: 18,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    backgroundColor: "rgba(248,113,113,0.09)",
    borderRadius: 12,
    padding: 13,
    marginBottom: 4,
  },
  errorText: { color: "rgba(252,165,165,0.95)", fontSize: 13 },
  forgot: { alignSelf: "flex-end", marginTop: 2, padding: 4 },
  forgotText: { color: "rgba(167,139,250,0.6)", fontSize: 13 },
  forgotTextMuted: { color: "rgba(196,181,253,0.28)" },
  ctaWrap: { marginTop: 20 },
  footer: { marginTop: 26, alignItems: "center" },
  footText: { color: "rgba(196,181,253,0.45)", fontSize: 14 },
  footLink: { color: VIOLET, fontWeight: "700" },
});