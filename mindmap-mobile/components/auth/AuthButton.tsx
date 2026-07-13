import { useEffect } from "react";
import { Text, Pressable, StyleSheet, ActivityIndicator, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowRight } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  withDelay,
  interpolate,
  Easing,
} from "react-native-reanimated";

export default function AuthButton({
  label,
  onPress,
  loading,
  colors,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  colors: [string, string];
}) {
  const press = useSharedValue(0);
  const shine = useSharedValue(0);

  useEffect(() => {
    shine.value = withDelay(
      900,
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.cubic) }),
        -1,
        false,
      ),
    );
  }, []);

  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - press.value * 0.03 }],
    shadowOpacity: 0.5 - press.value * 0.25,
  }));

  const shineStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(shine.value, [0, 1], [-220, 220]) },
      { rotate: "18deg" },
    ],
    opacity: interpolate(shine.value, [0, 0.2, 0.8, 1], [0, 0.5, 0.5, 0]),
  }));

  return (
    <Animated.View style={[styles.shadow, btnStyle, { shadowColor: colors[0] }]}>
      <Pressable
        onPress={onPress}
        disabled={loading}
        onPressIn={() => (press.value = withSpring(1, { damping: 18 }))}
        onPressOut={() => (press.value = withSpring(0, { damping: 14 }))}
        style={styles.press}
      >
        <LinearGradient
          colors={loading ? ["#3b2a63", "#2a3f52"] : colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.grad}
        >
          {!loading && (
            <Animated.View style={[styles.shineWrap, shineStyle]} pointerEvents="none">
              <LinearGradient
                colors={["transparent", "rgba(255,255,255,0.35)", "transparent"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          )}

          {loading ? (
            <ActivityIndicator color="#e9d5ff" size="small" />
          ) : (
            <View style={styles.row}>
              <Text style={styles.text}>{label}</Text>
              <ArrowRight size={17} color="#0a0118" strokeWidth={2.4} />
            </View>
          )}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    borderRadius: 14,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  press: { borderRadius: 14, overflow: "hidden" },
  grad: {
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  shineWrap: {
    position: "absolute",
    top: -30,
    bottom: -30,
    width: 70,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  text: {
    color: "#0a0118",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});