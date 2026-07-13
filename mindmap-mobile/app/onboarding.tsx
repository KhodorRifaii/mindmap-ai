import { useCallback, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Network, Sparkles, TrendingUp } from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolation,
  withTiming,
  withSpring,
  Easing,
  FadeIn,
} from "react-native-reanimated";

import MoleculeLogo from "@/components/MoleculeLogo";
import { useOnboardingStore } from "@/store/onboardingStore";

const { width, height } = Dimensions.get("window");

const SLIDES = [
  {
    key: "graph",
    Icon: Network,
    title: "Your notes, as a\nliving map",
    body: "Upload a document and watch AI build a 3D knowledge graph you can actually explore.",
    tint: ["rgba(139,92,246,0.25)", "rgba(34,211,238,0.05)"] as const,
  },
  {
    key: "tutor",
    Icon: Sparkles,
    title: "A tutor that read\nyour material",
    body: "Ask anything. Every answer is grounded in your own documents, with the source cited.",
    tint: ["rgba(34,211,238,0.22)", "rgba(139,92,246,0.05)"] as const,
  },
  {
    key: "recall",
    Icon: TrendingUp,
    title: "Turn knowing\ninto remembering",
    body: "The gaps in your graph become your quiz. Study what you actually haven't learned yet.",
    tint: ["rgba(52,211,153,0.2)", "rgba(139,92,246,0.05)"] as const,
  },
];

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const complete = useOnboardingStore((s) => s.complete);

  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    setIndex(i);
  };

  const finish = useCallback(async () => {
    await complete();
    router.replace("/(auth)/register");
  }, [complete, router]);

  const next = useCallback(() => {
    if (index < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
      setIndex(index + 1);
    } else {
      finish();
    }
  }, [index, finish]);

  const skip = useCallback(async () => {
    await complete();
    router.replace("/(auth)/login");
  }, [complete, router]);

  const isLast = index === SLIDES.length - 1;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={["#0d0820", "#050409"]}
        locations={[0, 0.6]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <MoleculeLogo size={28} animate={false} />
        <Text style={styles.wordmark}>
          MINDMAP<Text style={styles.wordmarkAccent}>·AI</Text>
        </Text>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        style={styles.scroll}
      >
        {SLIDES.map((slide, i) => (
          <Slide key={slide.key} slide={slide} index={i} scrollX={scrollX} />
        ))}
      </Animated.ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <Dot key={i} index={i} scrollX={scrollX} />
          ))}
        </View>

        <Pressable onPress={next} style={styles.ctaPress}>
          {({ pressed }) => (
            <Animated.View
              style={[styles.cta, pressed && styles.ctaPressed]}
              entering={FadeIn.duration(400)}
            >
              <LinearGradient
                colors={["#8b5cf6", "#22d3ee"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.ctaText}>
                {isLast ? "Get started" : "Next"}
              </Text>
            </Animated.View>
          )}
        </Pressable>

        <Pressable onPress={skip} hitSlop={12} style={styles.skip}>
          <Text style={styles.skipText}>
            {isLast ? "I already have an account" : "Skip"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Slide({
  slide,
  index,
  scrollX,
}: {
  slide: (typeof SLIDES)[number];
  index: number;
  scrollX: Animated.SharedValue<number>;
}) {
  const { Icon } = slide;

  const cardStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];

    const scale = interpolate(scrollX.value, input, [0.86, 1, 0.86], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, input, [0.3, 1, 0.3], Extrapolation.CLAMP);
    const rotateY = interpolate(scrollX.value, input, [18, 0, -18], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ perspective: 800 }, { scale }, { rotateY: `${rotateY}deg` }],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];

    const opacity = interpolate(scrollX.value, input, [0, 1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, input, [30, 0, 30], Extrapolation.CLAMP);

    return { opacity, transform: [{ translateY }] };
  });

  return (
    <View style={styles.slide}>
      <Animated.View style={[styles.card, cardStyle]}>
        <LinearGradient
          colors={slide.tint}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {index === 0 ? (
          <MoleculeLogo size={120} />
        ) : (
          <View style={styles.iconRing}>
            <Icon size={44} color="#c4b5fd" strokeWidth={1.4} />
          </View>
        )}
      </Animated.View>

      <Animated.View style={[styles.copy, textStyle]}>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.body}>{slide.body}</Text>
      </Animated.View>
    </View>
  );
}

function Dot({
  index,
  scrollX,
}: {
  index: number;
  scrollX: Animated.SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];

    const w = interpolate(scrollX.value, input, [7, 24, 7], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, input, [0.25, 1, 0.25], Extrapolation.CLAMP);

    return { width: w, opacity };
  });

  return (
    <Animated.View style={[styles.dot, style]}>
      <LinearGradient
        colors={["#22d3ee", "#8b5cf6"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const CARD_W = width * 0.66;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#050409",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  wordmark: {
    color: "#ede9fe",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  wordmarkAccent: {
    color: "#a78bfa",
  },
  scroll: {
    flex: 1,
  },
  slide: {
    width,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  card: {
    width: CARD_W,
    height: CARD_W,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  iconRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.3)",
    backgroundColor: "rgba(139,92,246,0.1)",
  },
  copy: {
    marginTop: 40,
    alignItems: "center",
  },
  title: {
    color: "#f4f0ff",
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 32,
    textAlign: "center",
    letterSpacing: -0.4,
  },
  body: {
    marginTop: 14,
    maxWidth: 300,
    color: "rgba(196,181,253,0.55)",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: 32,
    alignItems: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 28,
  },
  dot: {
    height: 7,
    borderRadius: 999,
    overflow: "hidden",
  },
  ctaPress: {
    width: "100%",
  },
  cta: {
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#8b5cf6",
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  ctaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  ctaText: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  skip: {
    marginTop: 16,
    padding: 6,
  },
  skipText: {
    color: "rgba(167,139,250,0.45)",
    fontSize: 13,
  },
});