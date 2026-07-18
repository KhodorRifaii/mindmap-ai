import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import {
  sendResetCode,
  verifyResetCode,
  updatePassword,
} from "@/lib/passwordReset";

type Step = "request" | "reset";

const RESEND_SECONDS = 60;

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
    if (busy || cooldown > 0) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const clean = await sendResetCode(email);
      setEmail(clean);
      setStep("reset");
      setCooldown(RESEND_SECONDS);
      setNotice(`We sent a 6-digit code to ${clean}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (busy || cooldown > 0) return;
    setBusy(true);
    setError(null);
    try {
      await sendResetCode(email);
      setCooldown(RESEND_SECONDS);
      setNotice("New code sent.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't resend the code.");
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await verifyResetCode(email, code);
      await updatePassword(password, confirm);
      router.replace("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't reset your password.");
    } finally {
      setBusy(false);
    }
  };

  const requestDisabled = busy || !email.trim();
  const resetDisabled =
    busy || code.trim().length !== 6 || !password || !confirm;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Account recovery</Text>
          <Text style={styles.title}>
            {step === "request" ? "Forgot password" : "Set a new password"}
          </Text>
          <Text style={styles.subtitle}>
            {step === "request"
              ? "Enter the email you signed up with and we'll send you a reset code."
              : "Enter the code we emailed you, then choose a new password."}
          </Text>
        </View>

        <View style={styles.card}>
          {step === "request" ? (
            <>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor="rgba(196,181,253,0.35)"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                editable={!busy}
                style={styles.input}
                onSubmitEditing={handleSend}
                returnKeyType="send"
              />
            </>
          ) : (
            <>
              <Text style={styles.label}>6-digit code</Text>
              <TextInput
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                placeholderTextColor="rgba(196,181,253,0.35)"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                editable={!busy}
                style={[styles.input, styles.codeInput]}
              />

              <Text style={[styles.label, styles.labelSpaced]}>New password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                placeholderTextColor="rgba(196,181,253,0.35)"
                secureTextEntry
                autoCapitalize="none"
                textContentType="newPassword"
                editable={!busy}
                style={styles.input}
              />

              <Text style={[styles.label, styles.labelSpaced]}>
                Confirm new password
              </Text>
              <TextInput
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Re-enter your password"
                placeholderTextColor="rgba(196,181,253,0.35)"
                secureTextEntry
                autoCapitalize="none"
                textContentType="newPassword"
                editable={!busy}
                style={styles.input}
                onSubmitEditing={handleReset}
                returnKeyType="done"
              />
            </>
          )}

          {notice && !error ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={step === "request" ? handleSend : handleReset}
            disabled={step === "request" ? requestDisabled : resetDisabled}
            style={({ pressed }) => [
              styles.primaryBtn,
              (step === "request" ? requestDisabled : resetDisabled) &&
                styles.btnDisabled,
              pressed && styles.btnPressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#0a0118" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {step === "request" ? "Send reset code" : "Reset password"}
              </Text>
            )}
          </Pressable>

          {step === "reset" ? (
            <Pressable
              onPress={handleResend}
              disabled={busy || cooldown > 0}
              style={styles.linkBtn}
            >
              <Text
                style={[
                  styles.linkText,
                  (busy || cooldown > 0) && styles.linkTextMuted,
                ]}
              >
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>Back to sign in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#040308" },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  header: { marginBottom: 28 },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.6,
    textTransform: "uppercase",
    color: "#a78bfa",
    marginBottom: 10,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: "#f4f0ff",
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "rgba(196,181,253,0.55)",
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(139,92,246,0.18)",
    borderRadius: 20,
    padding: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(196,181,253,0.65)",
    marginBottom: 8,
  },
  labelSpaced: { marginTop: 16 },
  input: {
    borderWidth: 1,
    borderColor: "rgba(139,92,246,0.22)",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#f0ebff",
  },
  codeInput: {
    fontSize: 22,
    letterSpacing: 8,
    textAlign: "center",
    fontWeight: "700",
  },
  notice: {
    marginTop: 16,
    backgroundColor: "rgba(52,211,153,0.1)",
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.25)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noticeText: { fontSize: 13, color: "#34d399", lineHeight: 18 },
  errorBox: {
    marginTop: 16,
    backgroundColor: "rgba(248,113,113,0.1)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: { fontSize: 13, color: "#f87171", lineHeight: 18 },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: "#a78bfa",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#0a0118",
    fontSize: 15,
    fontWeight: "700",
  },
  btnDisabled: { opacity: 0.4 },
  btnPressed: { opacity: 0.85 },
  linkBtn: { marginTop: 14, alignItems: "center" },
  linkText: { fontSize: 13, fontWeight: "600", color: "#a78bfa" },
  linkTextMuted: { color: "rgba(196,181,253,0.35)" },
  backBtn: { marginTop: 24, alignItems: "center" },
  backText: { fontSize: 14, color: "rgba(196,181,253,0.5)" },
});