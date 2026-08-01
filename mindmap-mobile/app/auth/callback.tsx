import { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";

import { supabase } from "@/lib/supabase";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

export default function AuthCallbackScreen() {
  const orbit = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    orbit.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1, false);
    breathe.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, []);

  useEffect(() => {
    let active = true;
    let settled = false;

    const goDashboard = () => {
      if (settled) return;
      settled = true;
      router.replace("/(tabs)/dashboard");
    };

    const goLogin = () => {
      if (settled) return;
      settled = true;
      router.replace("/(auth)/login");
    };

    // Catch the session event if it lands while we're mounted.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) goDashboard();
    });

    // Poll for the session — exchangeCodeForSession in googleAuth may have
    // already fired (and been missed by the listener above), so getSession
    // will return it within a moment. Retry a handful of times.
    const poll = async (attempt: number) => {
      if (!active || settled) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active || settled) return;

      if (session) {
        goDashboard();
        return;
      }

      if (attempt >= 20) {
        goLogin();
        return;
      }

      setTimeout(() => poll(attempt + 1), 250);
    };

    poll(0);

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + breathe.value * 0.2 }],
    opacity: 0.7 + breathe.value * 0.3,
  }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbit.value * 360}deg` }],
  }));

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />
      <View style={styles.centered}>
        <View style={styles.genWrap}>
          <Animated.View style={[styles.genRing, ringStyle]}>
            <View style={[styles.genSat, { top: 0, left: 44, backgroundColor: CYAN }]} />
            <View style={[styles.genSat, { bottom: 8, left: 10, backgroundColor: VIOLET }]} />
            <View style={[styles.genSat, { bottom: 8, right: 10, backgroundColor: CYAN }]} />
          </Animated.View>
          <Animated.View style={[styles.genCore, coreStyle]}>
            <LinearGradient
              colors={[VIOLET, CYAN]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050409" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  genWrap: { width: 96, height: 96, alignItems: "center", justifyContent: "center" },
  genRing: { position: "absolute", width: 96, height: 96 },
  genSat: { position: "absolute", width: 8, height: 8, borderRadius: 999 },
  genCore: { width: 40, height: 40, borderRadius: 999, overflow: "hidden" },
});