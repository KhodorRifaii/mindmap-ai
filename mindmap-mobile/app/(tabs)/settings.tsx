import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Modal,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LogOut,
  User,
  Bell,
  Shield,
  ChevronRight,
  Sparkles,
  FileText,
  HelpCircle,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";

import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.24)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const RED = "#f87171";

function PressRow({
  children,
  onPress,
  disabled,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const s = useSharedValue(1);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: s.value }],
    opacity: disabled ? 0.45 : 1,
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      onPressIn={() =>
        onPress && (s.value = withSpring(0.985, { damping: 20, stiffness: 400 }))
      }
      onPressOut={() =>
        (s.value = withSpring(1, { damping: 15, stiffness: 300 }))
      }
    >
      <Animated.View style={style}>{children}</Animated.View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const name = user?.user_metadata?.full_name ?? user?.email ?? "User";
  const email = user?.email ?? "";
  const avatarUrl = user?.user_metadata?.avatar_url ?? null;
  const showAvatar = !!avatarUrl && !avatarFailed;

  const initials = name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const doSignOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace("/(auth)/login");
  };

  const ACCOUNT = [
    {
      icon: User,
      label: "Profile",
      sub: name,
      tint: VIOLET,
      onPress: () => router.push("/profile"),
    },
    {
      icon: Bell,
      label: "Notifications",
      sub: "Invites and updates",
      tint: CYAN,
      onPress: () => router.push("/settings/notifications"),
    },
    {
      icon: Shield,
      label: "Privacy & data",
      sub: "How we handle your uploads",
      tint: GREEN,
      onPress: () => router.push("/settings/privacy-data"),
    },
  ];

  const ABOUT = [
    {
      icon: FileText,
      label: "Terms of Service",
      tint: VIOLET,
      onPress: () => router.push("/settings/terms"),
    },
    {
      icon: Shield,
      label: "Privacy Policy",
      tint: CYAN,
      onPress: () => router.push("/settings/privacy-policy"),
    },
    {
      icon: HelpCircle,
      label: "Help & support",
      tint: MUTED,
      onPress: () => router.push("/settings/help"),
    },
  ];

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.Text entering={FadeInDown.duration(600)} style={styles.h1}>
          Settings
        </Animated.Text>

        <Animated.View
          entering={FadeInDown.delay(80).duration(600)}
          style={styles.profile}
        >
          <LinearGradient
            colors={["rgba(167,139,250,0.16)", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={styles.profileGlow}
          />

          <LinearGradient
            colors={[VIOLET, CYAN]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarRing}
          >
            <View style={styles.avatar}>
              {showAvatar ? (
                <Image
                  source={{ uri: avatarUrl }}
                  onError={() => setAvatarFailed(true)}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.initials}>{initials}</Text>
              )}
            </View>
          </LinearGradient>

          <Text style={styles.name}>{name}</Text>
          {email ? <Text style={styles.email}>{email}</Text> : null}

          <View style={styles.plan}>
            <Sparkles size={11} color={VIOLET} strokeWidth={2.2} />
            <Text style={styles.planText}>Free plan</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(160).duration(600)}>
          <Text style={styles.sectionLabel}>ACCOUNT</Text>

          <View style={styles.group}>
            {ACCOUNT.map(({ icon: Icon, label, sub, tint, onPress }, i) => (
              <PressRow key={label} onPress={onPress} disabled={!onPress}>
                <View style={[styles.row, i > 0 && styles.rowDivided]}>
                  <View
                    style={[
                      styles.rowIcon,
                      {
                        backgroundColor: `${tint}1a`,
                        borderColor: `${tint}2e`,
                      },
                    ]}
                  >
                    <Icon size={16} color={tint} strokeWidth={1.9} />
                  </View>

                  <View style={styles.flex}>
                    <Text style={styles.rowLabel}>{label}</Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {sub}
                    </Text>
                  </View>

                  {onPress && (
                    <ChevronRight size={17} color={FAINT} strokeWidth={2} />
                  )}
                </View>
              </PressRow>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(240).duration(600)}>
          <Text style={styles.sectionLabel}>ABOUT</Text>

          <View style={styles.group}>
            {ABOUT.map(({ icon: Icon, label, tint, onPress }, i) => (
              <PressRow key={label} onPress={onPress} disabled={!onPress}>
                <View style={[styles.row, i > 0 && styles.rowDivided]}>
                  <View
                    style={[
                      styles.rowIcon,
                      {
                        backgroundColor: `${tint}1a`,
                        borderColor: `${tint}2e`,
                      },
                    ]}
                  >
                    <Icon size={16} color={tint} strokeWidth={1.9} />
                  </View>

                  <Text style={[styles.rowLabel, styles.flex]}>{label}</Text>

                  {onPress && (
                    <ChevronRight size={17} color={FAINT} strokeWidth={2} />
                  )}
                </View>
              </PressRow>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(320).duration(600)}>
          <PressRow onPress={() => setConfirming(true)}>
            <View style={styles.signOut}>
              <LogOut size={16} color={RED} strokeWidth={2.2} />
              <Text style={styles.signOutText}>Sign out</Text>
            </View>
          </PressRow>
        </Animated.View>

        <Text style={styles.version}>MindMap AI · v1.0.0</Text>
      </ScrollView>

      <Modal
        visible={confirming}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirming(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => !signingOut && setConfirming(false)}
        >
          <Animated.View
            entering={FadeIn.duration(220)}
            style={styles.sheet}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.sheetIcon}>
              <LogOut size={20} color={RED} strokeWidth={2} />
            </View>

            <Text style={styles.sheetTitle}>Sign out?</Text>
            <Text style={styles.sheetBody}>
              You&apos;ll need to sign back in to reach your maps.
            </Text>

            <View style={styles.sheetActions}>
              <Pressable
                onPress={() => setConfirming(false)}
                disabled={signingOut}
                style={[styles.sheetBtn, styles.sheetCancel]}
              >
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                onPress={doSignOut}
                disabled={signingOut}
                style={[styles.sheetBtn, styles.sheetConfirm]}
              >
                <Text style={styles.sheetConfirmText}>
                  {signingOut ? "Signing out…" : "Sign out"}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  h1: {
    color: "#f4f0ff",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.9,
    marginBottom: 26,
  },

  profile: {
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 20,
    backgroundColor: CARD,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
    marginBottom: 30,
  },
  profileGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  avatarRing: {
    padding: 2.5,
    borderRadius: 999,
    marginBottom: 14,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 999,
    backgroundColor: "#16161f",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: 72, height: 72 },
  initials: {
    color: "#fff",
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  name: {
    color: "#f4f0ff",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  email: { color: MUTED, fontSize: 13, marginTop: 3 },
  plan: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 13,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(167,139,250,0.12)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.28)",
  },
  planText: { color: "#c4b5fd", fontSize: 11.5, fontWeight: "700" },

  sectionLabel: {
    color: FAINT,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 10,
    marginLeft: 4,
  },
  group: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    overflow: "hidden",
    marginBottom: 26,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
  },
  rowDivided: { borderTopWidth: 1, borderTopColor: BORDER },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  rowLabel: { color: "#fff", fontSize: 14.5, fontWeight: "600" },
  rowSub: { color: MUTED, fontSize: 12, marginTop: 2 },

  signOut: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(248,113,113,0.08)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.24)",
    padding: 16,
  },
  signOutText: { color: RED, fontWeight: "700", fontSize: 14 },

  version: {
    color: FAINT,
    fontSize: 11,
    textAlign: "center",
    marginTop: 24,
  },

  backdrop: {
    flex: 1,
    backgroundColor: "rgba(3,2,8,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },
  sheet: {
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    backgroundColor: "#12121a",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 26,
  },
  sheetIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(248,113,113,0.1)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.25)",
    marginBottom: 16,
  },
  sheetTitle: {
    color: "#f4f0ff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 7,
  },
  sheetBody: {
    color: MUTED,
    fontSize: 13.5,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  sheetActions: { flexDirection: "row", gap: 10, width: "100%" },
  sheetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  sheetCancel: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderColor: BORDER,
  },
  sheetCancelText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  sheetConfirm: {
    backgroundColor: "rgba(248,113,113,0.14)",
    borderColor: "rgba(248,113,113,0.3)",
  },
  sheetConfirmText: { color: RED, fontSize: 14, fontWeight: "700" },
});