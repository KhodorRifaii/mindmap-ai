import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Mail, Lock, User } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
  FadeIn,
  LinearTransition,
} from "react-native-reanimated";

import { supabase } from "@/lib/supabase";
import { signInWithGoogle } from "@/lib/googleAuth";
import MoleculeLogo from "@/components/MoleculeLogo";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import AuthField from "@/components/auth/AuthField";
import AuthButton from "@/components/auth/AuthButton";
import GoogleButton from "@/components/auth/GoogleButton";
import Divider from "@/components/auth/Divider";

const TEAL = "#2dd4bf";
const CYAN = "#22d3ee";
const VIOLET = "#a78bfa";

const RULES = [
  { label: "8+ chars", test: (p: string) => p.length >= 8 },
  { label: "A number", test: (p: string) => /[0-9]/.test(p) },
  { label: "A letter", test: (p: string) => /[a-zA-Z]/.test(p) },
];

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

function StrengthBar({ index, active }: { index: number; active: boolean }) {
  const v = useSharedValue(0);

  useEffect(() => {
    v.value = withDelay(index * 70, withSpring(active ? 1 : 0, { damping: 16 }));
  }, [active]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.12 + v.value * 0.88,
    transform: [{ scaleX: 0.4 + v.value * 0.6 }],
    backgroundColor: active ? TEAL : "rgba(255,255,255,0.1)",
  }));

  return <Animated.View style={[styles.bar, style]} />;
}

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logo = useEntrance(0, 12);
  const header = useEntrance(120);
  const social = useEntrance(240);
  const fields = useEntrance(360);
  const cta = useEntrance(500);
  const foot = useEntrance(620);

  const busy = loading || googleLoading;

  const passed = useMemo(() => RULES.map((r) => r.test(password)), [password]);

  const handleRegister = async () => {
    if (busy) return;
    setError(null);

    if (!name.trim() || !email.trim() || !password) {
      setError("Fill in every field to continue.");
      return;
    }

    if (!passed.every(Boolean)) {
      setError("Your password doesn't meet the requirements yet.");
      return;
    }

    setLoading(true);
    const { error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } },
    });
    setLoading(false);

    if (err) {
      setError(err.message);
      return;
    }

    router.replace({
      pathname: "/(auth)/login",
      params: { checkEmail: "1" },
    });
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

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="teal" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.logoRow, logo]}>
            <MoleculeLogo size={34} animate={false} />
            <Text style={styles.wordmark}>
              MINDMAP<Text style={{ color: TEAL }}>·AI</Text>
            </Text>
          </Animated.View>

          <Animated.View style={[styles.header, header]}>
            <View style={styles.pill}>
              <View style={styles.pillDot} />
              <Text style={styles.pillText}>Free forever · No card</Text>
            </View>

            <Text style={styles.h1}>Study</Text>
            <Text style={[styles.h1, styles.h1Accent]}>smarter.</Text>

            <Text style={styles.sub}>
              Turn everything you read into a graph you can walk through.
            </Text>
          </Animated.View>

          <Animated.View style={social}>
            <GoogleButton
              onPress={handleGoogle}
              loading={googleLoading}
              disabled={loading}
            />
            <Divider label="or with email" />
          </Animated.View>

          <Animated.View style={fields}>
            <AuthField
              label="Full name"
              Icon={User}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
              accent={TEAL}
              editable={!busy}
            />

            <AuthField
              label="Email"
              Icon={Mail}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              accent={TEAL}
              editable={!busy}
            />

            <AuthField
              label="Password"
              Icon={Lock}
              value={password}
              onChangeText={setPassword}
              autoComplete="password-new"
              isPassword
              accent={TEAL}
              editable={!busy}
            />

            {password.length > 0 && (
              <Animated.View
                entering={FadeIn.duration(260)}
                layout={LinearTransition.springify()}
                style={styles.strength}
              >
                <View style={styles.bars}>
                  {RULES.map((_, i) => (
                    <StrengthBar key={i} index={i} active={passed[i]} />
                  ))}
                </View>

                <View style={styles.rules}>
                  {RULES.map((r, i) => (
                    <View key={r.label} style={styles.rule}>
                      <View style={[styles.ruleDot, passed[i] && styles.ruleDotOn]} />
                      <Text style={[styles.ruleText, passed[i] && styles.ruleTextOn]}>
                        {r.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </Animated.View>
            )}

            {error ? (
              <Animated.View
                entering={FadeIn.duration(240)}
                style={styles.errorBox}
              >
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            ) : null}
          </Animated.View>

          <Animated.View style={[styles.ctaWrap, cta]}>
            <AuthButton
              label="Create account"
              onPress={handleRegister}
              loading={loading}
              colors={[TEAL, VIOLET]}
            />

            <Text style={styles.legal}>
              By creating an account you agree to our Terms and Privacy Policy.
            </Text>
          </Animated.View>

          <Animated.View style={[styles.footer, foot]}>
            <Pressable
              onPress={() => router.push("/(auth)/login")}
              hitSlop={8}
              disabled={busy}
            >
              <Text style={styles.footText}>
                Already have an account?{" "}
                <Text style={styles.footLink}>Sign in</Text>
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
    marginBottom: 30,
  },
  wordmark: {
    color: "#e6fbf7",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  header: { marginBottom: 24 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(45,212,191,0.3)",
    backgroundColor: "rgba(13,148,136,0.15)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 18,
  },
  pillDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: TEAL,
  },
  pillText: {
    color: "#5eead4",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  h1: {
    color: "#f0fdfa",
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1.1,
    lineHeight: 44,
  },
  h1Accent: { color: CYAN },
  sub: {
    marginTop: 13,
    color: "rgba(153,246,228,0.45)",
    fontSize: 14,
    lineHeight: 21,
    maxWidth: 290,
  },
  strength: { marginTop: 2, marginBottom: 10 },
  bars: { flexDirection: "row", gap: 6, marginBottom: 10 },
  bar: {
    flex: 1,
    height: 3,
    borderRadius: 999,
    transformOrigin: "left center",
  },
  rules: { flexDirection: "row", gap: 14 },
  rule: { flexDirection: "row", alignItems: "center", gap: 5 },
  ruleDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  ruleDotOn: { backgroundColor: TEAL },
  ruleText: { fontSize: 11, color: "rgba(153,246,228,0.35)" },
  ruleTextOn: { color: TEAL },
  errorBox: {
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    backgroundColor: "rgba(248,113,113,0.09)",
    borderRadius: 12,
    padding: 13,
    marginTop: 4,
  },
  errorText: { color: "rgba(252,165,165,0.95)", fontSize: 13 },
  ctaWrap: { marginTop: 16 },
  legal: {
    marginTop: 14,
    textAlign: "center",
    color: "rgba(153,246,228,0.3)",
    fontSize: 11,
    lineHeight: 16,
  },
  footer: { marginTop: 24, alignItems: "center" },
  footText: { color: "rgba(153,246,228,0.4)", fontSize: 14 },
  footLink: { color: TEAL, fontWeight: "700" },
});