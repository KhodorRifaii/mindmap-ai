import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  Easing,
  runOnJS,
} from "react-native-reanimated";

import MoleculeLogo from "@/components/MoleculeLogo";
import { useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

const { width } = Dimensions.get("window");
const MIN_SPLASH_MS = 1600;

export default function Splash() {
  const router = useRouter();

  const session = useAuthStore((s) => s.session);
  const authLoading = useAuthStore((s) => s.isLoading);

  const hasSeen = useOnboardingStore((s) => s.hasSeen);
  const onbHydrated = useOnboardingStore((s) => s.isHydrated);
  const hydrate = useOnboardingStore((s) => s.hydrate);

  const [minElapsed, setMinElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const logoScale = useSharedValue(0.7);
  const logoOpacity = useSharedValue(0);
  const titleY = useSharedValue(24);
  const titleOpacity = useSharedValue(0);
  const tagOpacity = useSharedValue(0);
  const barProgress = useSharedValue(0);
  const rootOpacity = useSharedValue(1);
  const glowScale = useSharedValue(0.85);

  useEffect(() => {
    hydrate();
    SplashScreen.hideAsync().catch(() => {});

    const t = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, [hydrate]);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.back(1.4)) });

    glowScale.value = withRepeat(
      withTiming(1.1, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );

    titleOpacity.value = withDelay(400, withTiming(1, { duration: 700 }));
    titleY.value = withDelay(
      400,
      withTiming(0, { duration: 800, easing: Easing.out(Easing.cubic) }),
    );

    tagOpacity.value = withDelay(650, withTiming(1, { duration: 700 }));

    barProgress.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  useEffect(() => {
    if (exiting) return;
    if (!minElapsed || authLoading || !onbHydrated) return;

    setExiting(true);

    const target = session
      ? "/(tabs)"
      : hasSeen
        ? "/(auth)/login"
        : "/onboarding";

    logoScale.value = withTiming(1.08, { duration: 400, easing: Easing.in(Easing.cubic) });
    rootOpacity.value = withTiming(
      0,
      { duration: 450, easing: Easing.in(Easing.cubic) },
      (done) => {
        if (done) runOnJS(router.replace)(target as never);
      },
    );
  }, [minElapsed, authLoading, onbHydrated, session, hasSeen, exiting, router]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: rootOpacity.value }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value * 0.55,
    transform: [{ scale: glowScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const tagStyle = useAnimatedStyle(() => ({ opacity: tagOpacity.value }));

  const barStyle = useAnimatedStyle(() => ({
    width: `${barProgress.value * 100}%`,
    opacity: 0.35 + barProgress.value * 0.5,
  }));

  return (
    <Animated.View style={[styles.root, rootStyle]}>
      <LinearGradient
        colors={["#0d0820", "#050409", "#050409"]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.center}>
        <View style={styles.logoWrap}>
          <Animated.View style={[styles.glow, glowStyle]} pointerEvents="none">
            <LinearGradient
              colors={["rgba(139,92,246,0.35)", "rgba(34,211,238,0.08)", "transparent"]}
              style={styles.glowInner}
            />
          </Animated.View>

          <Animated.View style={logoStyle}>
            <MoleculeLogo size={132} />
          </Animated.View>
        </View>

        <Animated.Text style={[styles.title, titleStyle]}>
          MindMap AI
        </Animated.Text>

        <Animated.Text style={[styles.tagline, tagStyle]}>
          Knowledge, mapped.
        </Animated.Text>
      </View>

      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFillWrap, barStyle]}>
          <LinearGradient
            colors={["#22d3ee", "#8b5cf6"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#050409",
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
  },
  logoWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  glow: {
    position: "absolute",
    width: 300,
    height: 300,
    alignItems: "center",
    justifyContent: "center",
  },
  glowInner: {
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  title: {
    color: "#f4f0ff",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  tagline: {
    marginTop: 10,
    color: "rgba(196,181,253,0.5)",
    fontSize: 13,
    letterSpacing: 0.3,
  },
  barTrack: {
    position: "absolute",
    bottom: 90,
    width: width * 0.22,
    height: 3,
    borderRadius: 999,
    backgroundColor: "rgba(139,92,246,0.15)",
    overflow: "hidden",
  },
  barFillWrap: {
    height: "100%",
    borderRadius: 999,
    overflow: "hidden",
  },
});