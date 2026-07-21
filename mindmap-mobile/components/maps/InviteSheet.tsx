import { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, AlertCircle, Check, UserPlus } from "lucide-react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { inviteCollaborator } from "@/lib/mapGeneration";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

type Role = "VIEWER" | "EDITOR";

export default function InviteSheet({
  visible,
  mapId,
  mapTitle,
  onClose,
}: {
  visible: boolean;
  mapId: string;
  mapTitle?: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("EDITOR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const reset = () => {
    setEmail("");
    setRole("EDITOR");
    setBusy(false);
    setError(null);
    setSent(false);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await inviteCollaborator(mapId, email, role);
      setSent(true);
      setTimeout(() => {
        reset();
        onClose();
      }, 1400);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send the invite.");
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.grabber} />

            <View style={styles.headRow}>
              <Text style={styles.h2}>Invite a collaborator</Text>
              <Pressable onPress={close} hitSlop={10} disabled={busy}>
                <X size={18} color={busy ? FAINT : MUTED} strokeWidth={2} />
              </Pressable>
            </View>

            <Text style={styles.sub} numberOfLines={2}>
              {mapTitle
                ? `They'll get access to "${mapTitle}".`
                : "They'll get access to this map."}
            </Text>

            {sent ? (
              <Animated.View entering={FadeIn.duration(240)} style={styles.sentBox}>
                <View style={styles.sentIcon}>
                  <Check size={20} color="#4ade80" strokeWidth={2.6} />
                </View>
                <Text style={styles.sentText}>Invite sent</Text>
              </Animated.View>
            ) : (
              <>
                <Text style={styles.label}>Email address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="them@example.com"
                  placeholderTextColor="rgba(196,181,253,0.25)"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  editable={!busy}
                  style={styles.input}
                />

                <Text style={[styles.label, styles.labelSpaced]}>Access level</Text>
                <View style={styles.roleRow}>
                  {(["EDITOR", "VIEWER"] as Role[]).map((r) => {
                    const active = role === r;
                    return (
                      <Pressable
                        key={r}
                        onPress={() => setRole(r)}
                        disabled={busy}
                        style={[styles.roleChip, active && styles.roleChipActive]}
                      >
                        <Text
                          style={[styles.roleText, active && styles.roleTextActive]}
                        >
                          {r === "EDITOR" ? "Can edit" : "Can view"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.note}>
                  They need a MindMap account with this email already.
                </Text>
              </>
            )}

            {error ? (
              <Animated.View entering={FadeIn.duration(240)} style={styles.errorBox}>
                <AlertCircle size={15} color="#fca5a5" strokeWidth={2} />
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            ) : null}

            {!sent ? (
              <Pressable
                onPress={submit}
                disabled={!email.trim() || busy}
                style={[styles.cta, (!email.trim() || busy) && styles.ctaDisabled]}
              >
                <LinearGradient
                  colors={[VIOLET, CYAN]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                {busy ? (
                  <ActivityIndicator color="#0a0118" />
                ) : (
                  <View style={styles.ctaRow}>
                    <UserPlus size={16} color="#0a0118" strokeWidth={2.4} />
                    <Text style={styles.ctaText}>Send invite</Text>
                  </View>
                )}
              </Pressable>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(4,3,8,0.72)", justifyContent: "flex-end" },
  sheetWrap: { width: "100%" },
  sheet: {
    backgroundColor: "#0d0b16",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(139,92,246,0.2)",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: "rgba(196,181,253,0.2)",
    alignSelf: "center",
    marginBottom: 16,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  h2: { color: "#f4f0ff", fontSize: 18, fontWeight: "800", letterSpacing: -0.4, flex: 1 },
  sub: { color: MUTED, fontSize: 13, lineHeight: 19, marginBottom: 20 },

  label: {
    color: "rgba(196,181,253,0.6)",
    fontSize: 12.5,
    fontWeight: "600",
    marginBottom: 8,
  },
  labelSpaced: { marginTop: 16 },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: "#fff",
    fontSize: 14.5,
    outlineWidth: 0,
  },

  roleRow: { flexDirection: "row", gap: 9 },
  roleChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
  },
  roleChipActive: {
    borderColor: "rgba(167,139,250,0.55)",
    backgroundColor: "rgba(124,58,237,0.16)",
  },
  roleText: { color: "rgba(196,181,253,0.45)", fontSize: 13, fontWeight: "600" },
  roleTextActive: { color: "#ddd6fe" },

  note: { color: FAINT, fontSize: 11.5, marginTop: 12, lineHeight: 17 },

  sentBox: { alignItems: "center", paddingVertical: 26, gap: 12 },
  sentIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(74,222,128,0.12)",
    borderWidth: 1,
    borderColor: "rgba(74,222,128,0.28)",
  },
  sentText: { color: "#f0ebff", fontSize: 15, fontWeight: "700" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  errorText: { color: "rgba(252,165,165,0.9)", fontSize: 12.5, flex: 1, lineHeight: 18 },

  cta: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginTop: 20,
  },
  ctaDisabled: { opacity: 0.4 },
  ctaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  ctaText: { color: "#0a0118", fontSize: 15, fontWeight: "800" },
});