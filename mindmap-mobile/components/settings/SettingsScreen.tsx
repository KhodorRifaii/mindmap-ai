import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const MUTED = "rgba(196,181,253,0.42)";

export default function SettingsScreen({
  title,
  subtitle,
  children,
  scroll = true,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();

  const header = (
    <Animated.View entering={FadeInDown.duration(500)}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={10}
        style={styles.back}
      >
        <ChevronLeft size={18} color={MUTED} strokeWidth={2} />
        <Text style={styles.backText}>Settings</Text>
      </Pressable>

      <Text style={styles.h1}>{title}</Text>
      {subtitle ? <Text style={styles.subline}>{subtitle}</Text> : null}
    </Animated.View>
  );

  if (!scroll) {
    return (
      <View style={styles.root}>
        <AuthBackdrop tint="violet" />
        <View style={[styles.body, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }]}>
          {header}
          {children}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />
      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {header}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  body: { flexGrow: 1, paddingHorizontal: 20 },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    alignSelf: "flex-start",
    marginBottom: 14,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: { color: MUTED, fontSize: 14 },
  h1: {
    color: "#f4f0ff",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginBottom: 5,
  },
  subline: { color: MUTED, fontSize: 13, marginBottom: 22, lineHeight: 19 },
});