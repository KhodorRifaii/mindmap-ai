import { useEffect, useState, forwardRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  TextInputProps,
} from "react-native";
import { LucideIcon, Eye, EyeOff } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolateColor,
  Easing,
} from "react-native-reanimated";

type Props = TextInputProps & {
  label: string;
  Icon: LucideIcon;
  value: string;
  error?: string | null;
  accent?: string;
  isPassword?: boolean;
};

const AuthField = forwardRef<TextInput, Props>(function AuthField(
  { label, Icon, value, error, accent = "#a78bfa", isPassword, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!isPassword);

  const focus = useSharedValue(0);
  const lift = useSharedValue(value ? 1 : 0);
  const shake = useSharedValue(0);

  useEffect(() => {
    focus.value = withTiming(focused ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [focused]);

  useEffect(() => {
    lift.value = withSpring(focused || value ? 1 : 0, {
      damping: 18,
      stiffness: 220,
    });
  }, [focused, value]);

  useEffect(() => {
    if (error) {
      shake.value = withTiming(1, { duration: 60 }, () => {
        shake.value = withTiming(-1, { duration: 60 }, () => {
          shake.value = withTiming(0, { duration: 60 });
        });
      });
    }
  }, [error]);

  const wrapStyle = useAnimatedStyle(() => ({
    borderColor: error
      ? "rgba(248,113,113,0.6)"
      : interpolateColor(
          focus.value,
          [0, 1],
          ["rgba(167,139,250,0.14)", accent],
        ),
    backgroundColor: interpolateColor(
      focus.value,
      [0, 1],
      ["rgba(255,255,255,0.035)", "rgba(124,58,237,0.1)"],
    ),
    transform: [{ translateX: shake.value * 5 }],
    shadowOpacity: focus.value * 0.45,
  }));

  const labelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -10 - lift.value * 11 },
      { scale: 1 - lift.value * 0.16 },
    ],
    opacity: 0.5 + lift.value * 0.5,
  }));

  const iconStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + focus.value * 0.6,
    transform: [{ scale: 1 + focus.value * 0.08 }],
  }));

  return (
    <View style={styles.outer}>
      <Animated.View
        style={[
          styles.wrap,
          wrapStyle,
          { shadowColor: accent },
        ]}
      >
        <Animated.View style={iconStyle}>
          <Icon size={17} color={accent} strokeWidth={1.7} />
        </Animated.View>

        <View style={styles.inputCol}>
          <Animated.Text
            style={[styles.label, labelStyle, { color: accent }]}
            pointerEvents="none"
          >
            {label}
          </Animated.Text>

          <TextInput
            ref={ref}
            value={value}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            secureTextEntry={hidden}
            placeholderTextColor="transparent"
            style={styles.input}
            {...rest}
          />
        </View>

        {isPassword && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            style={styles.eye}
          >
            {hidden ? (
              <EyeOff size={16} color="rgba(196,181,253,0.45)" />
            ) : (
              <Eye size={16} color="rgba(196,181,253,0.7)" />
            )}
          </Pressable>
        )}
      </Animated.View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

export default AuthField;

const styles = StyleSheet.create({
  outer: { marginBottom: 14 },
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingTop: 22,
    paddingBottom: 10,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
  },
  inputCol: { flex: 1, justifyContent: "flex-end" },
  label: {
    position: "absolute",
    top: 10,
    left: 0,
    fontSize: 13,
    fontWeight: "500",
    transformOrigin: "left center",
  },
  input: {
    color: "#fff",
    fontSize: 15,
    padding: 0,
    height: 22,
  },
  eye: { padding: 4 },
  error: {
    marginTop: 6,
    marginLeft: 4,
    color: "rgba(248,113,113,0.85)",
    fontSize: 12,
  },
});