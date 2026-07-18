import { useEffect, useRef, useState } from "react";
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
import { Mail, Lock, KeyRound, ArrowLeft, CheckCircle2 } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  FadeIn,
} from "react-native-reanimated";

import MoleculeLogo from "@/components/MoleculeLogo";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import AuthField from "@/components/auth/AuthField";
import AuthButton from "@/components/auth/AuthButton";
import {
  sendResetCode,
  verifyResetCode,
  updatePassword,
} from "@/lib/passwordReset";

const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const RESEND_SECONDS = 60;

type Step = "request" | "reset";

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

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();

  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const logo = useEntrance(0, 12);
  const header = useEntrance(120);
  const fields = useEntrance(280);
  const cta = useEntrance(420);
  const foot = useEntrance(540);

  useEffect(() => {
    if (cooldown <= 0) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [cooldown]);

  const handleSend = async () => {
    if (loading) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const clean = await sendResetCode(email);
      setEmail(clean);
      setStep("reset");
      setCooldown(RESEND_SECONDS);
      setNotice(`We sent a 6-digit code to ${clean}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (loading || cooldown > 0) return;
    setError(null);
    setLoading(true);
    try {
      await sendResetCode(email);
      setCooldown(RESEND_SECONDS);
      setNotice("New code sent.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't resend the code.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (loading) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await verifyResetCode(email, code);
      await updatePassword(password, confirm);
      router.replace("/(tabs)/dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't reset your password.");
    } finally {
      setLoading(false);
    }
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
              <Text style={styles.pillText}>
                {step === "request" ? "Account recovery" : "Check your inbox"}
              </Text>
            </View>

            <Text style={styles.h1}>
              {step === "request" ? "Forgot" : "Set a new"}
            </Text>
            <Text style={[styles.h1, styles.h1Accent]}>
              {step === "request" ? "password?" : "password."}
            </Text>

            <Text style={styles.sub}>
              {step === "request"
                ? "Enter your email and we'll send you a 6-digit reset code."
                : `Enter the code we sent to ${email}, then choose a new password.`}
            </Text>
          </Animated.View>

          {notice && !error ? (
            <Animated.View entering={FadeIn.duration(300)} style={styles.notice}>
              <CheckCircle2 size={16} color="#5eead4" strokeWidth={2} />
              <Text style={styles.noticeText}>{notice}</Text>
            </Animated.View>
          ) : null}

          <Animated.View style={fields}>
            {step === "request" ? (
              <AuthField
                label="Email"
                Icon={Mail}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                accent={VIOLET}
                editable={!loading}
              />
            ) : (
              <>
                <AuthField
                  label="6-digit code"
                  Icon={KeyRound}
                  value={code}
                  onChangeText={(t: string) =>
                    setCode(t.replace(/\D/g, "").slice(0, 6))
                  }
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  accent={CYAN}
                  editable={!loading}
                  maxLength={6}
                  placeholder="000000"
                />

                <AuthField
                  label="New password"
                  Icon={Lock}
                  value={password}
                  onChangeText={setPassword}
                  autoComplete="new-password"
                  isPassword
                  accent={VIOLET}
                  editable={!loading}
                />

                <AuthField
                  label="Confirm new password"
                  Icon={Lock}
                  value={confirm}
                  onChangeText={setConfirm}
                  autoComplete="new-password"
                  isPassword
                  accent={VIOLET}
                  editable={!loading}
                />
              </>
            )}

            {error ? (
              <Animated.View
                entering={FadeIn.duration(240)}
                style={styles.errorBox}
              >
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            ) : null}

            {step === "reset" ? (
              <Pressable
                style={styles.forgot}
                hitSlop={8}
                onPress={handleResend}
                disabled={loading || cooldown > 0}
              >
                <Text
                  style={[
                    styles.forgotText,
                    (loading || cooldown > 0) && styles.forgotTextMuted,
                  ]}
                >
                  {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
                </Text>
              </Pressable>
            ) : null}
          </Animated.View>

          <Animated.View style={[styles.ctaWrap, cta]}>
            <AuthButton
              label={step === "request" ? "Send reset code" : "Reset password"}
              onPress={step === "request" ? handleSend : handleReset}
              loading={loading}
              colors={[VIOLET, CYAN]}
            />
          </Animated.View>

          <Animated.View style={[styles.footer, foot]}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={8}
              disabled={loading}
              style={styles.backRow}
            >
              <ArrowLeft size={14} color="rgba(196,181,253,0.45)" strokeWidth={2} />
              <Text style={styles.footText}>
                Back to <Text style={styles.footLink}>sign in</Text>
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
    maxWidth: 300,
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
  backRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  footText: { color: "rgba(196,181,253,0.45)", fontSize: 14 },
  footLink: { color: VIOLET, fontWeight: "700" },
});