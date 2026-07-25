import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
} from "react-native-svg";
import {
  Sparkles,
  RotateCcw,
  Check,
  X,
  AlertCircle,
  RotateCw,
  ChevronLeft,
  Trophy,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  useAnimatedReaction,
  runOnJS,
  withSpring,
  withTiming,
  withRepeat,
  withDelay,
  withSequence,
  interpolate,
  Extrapolation,
  Easing,
  FadeIn,
  FadeInDown,
  SlideInRight,
  SlideOutLeft,
  SharedValue,
} from "react-native-reanimated";

import { getMaps, getFlashcards, generateQuiz, saveSession } from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const RED = "#f87171";
const AMBER = "#fbbf24";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Screen = "pick" | "generating" | "quiz" | "done";

type MapItem = {
  id: string;
  title: string;
  _count?: { nodes?: number };
};

type Card = {
  id: string;
  question: string;
  answer: string;
};

type Point = { x: number; y: number };

const GLYPH_POINTS: Point[] = [
  { x: 4, y: 4 },
  { x: 18, y: 7 },
  { x: 11, y: 14 },
  { x: 24, y: 16 },
  { x: 7, y: 22 },
  { x: 20, y: 25 },
  { x: 14, y: 5 },
  { x: 3, y: 16 },
  { x: 25, y: 6 },
];

function GlyphDot({
  point,
  color,
  index,
  pulse,
}: {
  point: Point;
  color: string;
  index: number;
  pulse: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const shifted = (pulse.value + (index % 3) * 0.33) % 1;
    const wave = Math.sin(shifted * Math.PI);
    return {
      opacity: 0.45 + wave * 0.55,
      transform: [{ scale: 0.85 + wave * 0.35 }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.glyphDot,
        style,
        {
          left: point.x,
          top: point.y,
          backgroundColor: color,
          shadowColor: color,
        },
      ]}
    />
  );
}

function NodeGlyph({ count, color }: { count: number; color: string }) {
  const total = Math.min(Math.max(count, 1), GLYPH_POINTS.length);
  const points = GLYPH_POINTS.slice(0, total);

  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, []);

  return (
    <View style={styles.glyph}>
      {points.map((point, i) => (
        <GlyphDot
          key={i}
          point={point}
          color={color}
          index={i}
          pulse={pulse}
        />
      ))}
    </View>
  );
}

function ScoreRing({
  pct,
  tone,
  size = 140,
  stroke = 10,
}: {
  pct: number;
  tone: string;
  size?: number;
  stroke?: number;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const progress = useSharedValue(0);
  const count = useSharedValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    progress.value = withDelay(
      200,
      withTiming(pct / 100, {
        duration: 1100,
        easing: Easing.out(Easing.cubic),
      }),
    );
    count.value = withDelay(
      200,
      withTiming(pct, { duration: 1100, easing: Easing.out(Easing.cubic) }),
    );
  }, [pct]);

  useAnimatedReaction(
    () => Math.round(count.value),
    (v) => runOnJS(setDisplay)(v),
  );

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={VIOLET} />
            <Stop offset="1" stopColor={tone} />
          </SvgGradient>
        </Defs>

        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={stroke}
          fill="none"
        />

        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={[styles.ringCenter, { width: size, height: size }]}>
        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <Text style={[styles.scorePct, { color: tone }]}>{display}</Text>
          <Text style={[styles.scoreSign, { color: tone }]}>%</Text>
        </View>
      </View>
    </View>
  );
}

function PressCard({
  children,
  onPress,
  accent,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  accent?: string;
  style?: object;
}) {
  const scale = useSharedValue(1);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.975, { damping: 20, stiffness: 400 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 15, stiffness: 300 });
      }}
    >
      <Animated.View style={[styles.pickCard, anim, style]}>
        {accent ? (
          <LinearGradient
            colors={[`${accent}12`, "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {children}
      </Animated.View>
    </Pressable>
  );
}

function SkeletonCard({ index }: { index: number }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withDelay(
      index * 110,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 820, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 820, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: 0.32 + shimmer.value * 0.36,
  }));

  return (
    <Animated.View style={[styles.skeleton, style]}>
      <View style={styles.skelIcon} />
      <View style={styles.flex}>
        <View style={styles.skelLineA} />
        <View style={styles.skelLineB} />
      </View>
    </Animated.View>
  );
}

function GeneratingView({ title }: { title: string }) {
  const orbit = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    orbit.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.linear }),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, []);

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + breathe.value * 0.2 }],
    opacity: 0.7 + breathe.value * 0.3,
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbit.value * 360}deg` }],
  }));

  return (
    <View style={styles.centered}>
      <View style={styles.genWrap}>
        <Animated.View style={[styles.genRing, ringStyle]}>
          <View
            style={[styles.genSat, { top: 0, left: 44, backgroundColor: CYAN }]}
          />
          <View
            style={[
              styles.genSat,
              { bottom: 8, left: 10, backgroundColor: VIOLET },
            ]}
          />
          <View
            style={[
              styles.genSat,
              { bottom: 8, right: 10, backgroundColor: CYAN },
            ]}
          />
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

      <Text style={styles.genTitle}>Generating your quiz</Text>
      <Text style={styles.genBody}>
        Turning &ldquo;{title}&rdquo; into flashcards. This can take a moment.
      </Text>
    </View>
  );
}

export default function StudyScreen() {
  const insets = useSafeAreaInsets();

  const [maps, setMaps] = useState<MapItem[]>([]);
  const [selectedMap, setSelectedMap] = useState<MapItem | null>(null);
  const [flashcards, setFlashcards] = useState<Card[]>([]);
  const [screen, setScreen] = useState<Screen>("pick");
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<
    { flashcardId: string; isCorrect: boolean }[]
  >([]);

  const [mapsLoading, setMapsLoading] = useState(true);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const flip = useSharedValue(0);
  const progress = useSharedValue(0);

  const loadMaps = useCallback(async () => {
    setMapsLoading(true);
    setMapsError(null);

    try {
      const data = await getMaps();
      setMaps(data?.maps ?? []);
    } catch (e) {
      setMapsError(
        e instanceof Error ? e.message : "Couldn't load your maps.",
      );
    } finally {
      setMapsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaps();
  }, [loadMaps]);

  const frontStyle = useAnimatedStyle(() => {
    const deg = interpolate(flip.value, [0, 1], [0, 180], Extrapolation.CLAMP);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${deg}deg` }],
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const deg = interpolate(flip.value, [0, 1], [180, 360], Extrapolation.CLAMP);
    return {
      transform: [{ perspective: 1200 }, { rotateY: `${deg}deg` }],
    };
  });

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const doFlip = () => {
    const next = !flipped;
    setFlipped(next);
    flip.value = withSpring(next ? 1 : 0, { damping: 15, stiffness: 110 });
  };

  const startStudy = async (map: MapItem) => {
    setSelectedMap(map);
    setStartingId(map.id);
    setStartError(null);

    try {
      const existing = await getFlashcards(map.id);
      let cards: Card[] = existing?.flashcards ?? [];

      if (cards.length === 0) {
        setScreen("generating");
        const generated = await generateQuiz(map.id);
        cards = generated?.flashcards ?? [];
      }

      if (cards.length === 0) {
        setScreen("pick");
        setStartError(
          "No flashcards could be generated from this map. It may not have enough content yet.",
        );
        return;
      }

      setFlashcards(cards);
      setCardIndex(0);
      setResults([]);
      setFlipped(false);
      flip.value = 0;
      progress.value = 0;
      setScreen("quiz");
    } catch (e) {
      setScreen("pick");
      setStartError(
        e instanceof Error ? e.message : "Couldn't start this study session.",
      );
    } finally {
      setStartingId(null);
    }
  };

  const answer = async (isCorrect: boolean) => {
    const card = flashcards[cardIndex];
    if (!card) return;

    const next = results.concat({ flashcardId: card.id, isCorrect });

    setResults(next);
    setFlipped(false);
    flip.value = withTiming(0, { duration: 180 });

    progress.value = withTiming(next.length / flashcards.length, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });

    const finished = cardIndex + 1 >= flashcards.length;

    if (finished) {
      const correct = next.filter((r) => r.isCorrect).length;

      try {
        if (selectedMap) {
          await saveSession({
            mapId: selectedMap.id,
            score: correct,
            total: next.length,
            answers: next,
          });
        }
      } catch {
        setStartError(null);
      }

      setTimeout(() => setScreen("done"), 260);
    } else {
      setTimeout(() => setCardIndex((i) => i + 1), 220);
    }
  };

  const reset = () => {
    setScreen("pick");
    setSelectedMap(null);
    setFlashcards([]);
    setResults([]);
    setCardIndex(0);
    setFlipped(false);
    flip.value = 0;
    progress.value = 0;
  };

  if (screen === "pick") {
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
          <Animated.View entering={FadeInDown.duration(600)}>
            <Text style={styles.h1}>Study</Text>
            <Text style={styles.subline}>
              Pick a map to review with AI-generated flashcards
            </Text>
          </Animated.View>

          {startError ? (
            <Animated.View
              entering={FadeIn.duration(300)}
              style={styles.errorBox}
            >
              <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
              <Text style={styles.errorBody}>{startError}</Text>
            </Animated.View>
          ) : null}

          {mapsError ? (
            <Animated.View
              entering={FadeIn.duration(300)}
              style={styles.errorBox}
            >
              <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />

              <View style={styles.flex}>
                <Text style={styles.errorTitle}>Couldn&apos;t load maps</Text>
                <Text style={styles.errorBody}>{mapsError}</Text>
              </View>

              <Pressable onPress={loadMaps} hitSlop={8} style={styles.retry}>
                <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
              </Pressable>
            </Animated.View>
          ) : null}

          {mapsLoading && !mapsError ? (
            <View>
              <SkeletonCard index={0} />
              <SkeletonCard index={1} />
              <SkeletonCard index={2} />
            </View>
          ) : null}

          {!mapsLoading && !mapsError
            ? maps.map((map, i) => {
                const accent = i % 2 ? CYAN : VIOLET;
                const nodes = map._count?.nodes ?? 0;
                const busy = startingId === map.id;

                return (
                  <Animated.View
                    key={map.id}
                    entering={FadeInDown.delay(
                      Math.min(i, 8) * 60,
                    ).duration(520)}
                  >
                    <PressCard
                      onPress={() => {
                        if (!startingId) startStudy(map);
                      }}
                      accent={accent}
                      style={busy ? styles.cardBusy : undefined}
                    >
                      <View style={styles.pickIcon}>
                        <NodeGlyph count={nodes} color={accent} />
                      </View>

                      <View style={styles.flex}>
                        <Text style={styles.pickTitle} numberOfLines={1}>
                          {map.title}
                        </Text>
                        <Text style={styles.pickMeta}>
                          {nodes} {nodes === 1 ? "concept" : "concepts"}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.sparkBadge,
                          {
                            borderColor: `${accent}38`,
                            backgroundColor: `${accent}1a`,
                          },
                        ]}
                      >
                        <Sparkles size={14} color={accent} strokeWidth={2} />
                      </View>
                    </PressCard>
                  </Animated.View>
                );
              })
            : null}

          {!mapsLoading && !mapsError && maps.length === 0 ? (
            <Animated.View
              entering={FadeIn.delay(120).duration(500)}
              style={styles.empty}
            >
              <View style={styles.emptyIcon}>
                <LinearGradient
                  colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
              </View>

              <Text style={styles.emptyTitle}>Nothing to study yet</Text>
              <Text style={styles.emptyBody}>
                Create a knowledge map first, then come back to generate a quiz
                from it.
              </Text>
            </Animated.View>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  if (screen === "generating") {
    return (
      <View style={styles.root}>
        <AuthBackdrop tint="violet" />
        <GeneratingView title={selectedMap?.title ?? "this map"} />
      </View>
    );
  }

  if (screen === "quiz") {
    const card = flashcards[cardIndex];
    const total = flashcards.length;

    if (!card) {
      return (
        <View style={styles.root}>
          <AuthBackdrop tint="violet" />
          <View style={styles.centered}>
            <Text style={styles.emptyTitle}>Something went wrong</Text>
            <Pressable onPress={reset} style={styles.doneGhost} hitSlop={8}>
              <Text style={styles.doneGhostText}>Back to maps</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.root}>
        <AuthBackdrop tint="violet" />

        <View
          style={[
            styles.quizWrap,
            { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View style={styles.quizHead}>
            <Pressable onPress={reset} hitSlop={10} style={styles.back}>
              <ChevronLeft size={20} color={FAINT} strokeWidth={2.2} />
            </Pressable>

            <View style={styles.track}>
              <Animated.View style={[styles.trackFill, progressStyle]}>
                <LinearGradient
                  colors={[VIOLET, CYAN]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            </View>

            <Text style={styles.counter}>
              {cardIndex + 1}
              <Text style={styles.counterTotal}>/{total}</Text>
            </Text>
          </View>

          <View style={styles.cardArea}>
            <Animated.View
              key={card.id}
              entering={SlideInRight.duration(320).easing(
                Easing.out(Easing.cubic),
              )}
              exiting={SlideOutLeft.duration(220)}
              style={styles.flipWrap}
            >
              <Pressable onPress={doFlip} style={styles.flipPress}>
                <Animated.View
                  style={[styles.face, styles.faceFront, frontStyle]}
                >
                  <LinearGradient
                    colors={["rgba(167,139,250,0.08)", "transparent"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.6, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  <ScrollView
                    contentContainerStyle={styles.faceInner}
                    showsVerticalScrollIndicator={false}
                  >
                    <Text style={[styles.faceKicker, { color: VIOLET }]}>
                      QUESTION
                    </Text>

                    <Text style={styles.question}>{card.question}</Text>

                    <View style={styles.tapHint}>
                      <RotateCw size={11} color={FAINT} strokeWidth={2} />
                      <Text style={styles.tapHintText}>Tap to flip</Text>
                    </View>
                  </ScrollView>
                </Animated.View>

                <Animated.View
                  style={[styles.face, styles.faceBack, backStyle]}
                >
                  <LinearGradient
                    colors={["rgba(34,211,238,0.1)", "transparent"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0.6, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  <ScrollView
                    contentContainerStyle={styles.faceInner}
                    showsVerticalScrollIndicator={false}
                  >
                    <Text style={[styles.faceKicker, { color: CYAN }]}>
                      ANSWER
                    </Text>

                    <Text style={styles.answerText}>{card.answer}</Text>
                  </ScrollView>
                </Animated.View>
              </Pressable>
            </Animated.View>

            {flipped ? (
              <Animated.View
                entering={FadeInDown.duration(320).easing(
                  Easing.out(Easing.cubic),
                )}
                style={styles.answerRow}
              >
                <Pressable
                  onPress={() => answer(false)}
                  style={[styles.ansBtn, styles.ansWrong]}
                >
                  <X size={17} color={RED} strokeWidth={2.6} />
                  <Text style={[styles.ansText, { color: RED }]}>
                    Still learning
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => answer(true)}
                  style={[styles.ansBtn, styles.ansRight]}
                >
                  <Check size={17} color={GREEN} strokeWidth={2.6} />
                  <Text style={[styles.ansText, { color: GREEN }]}>Got it</Text>
                </Pressable>
              </Animated.View>
            ) : null}
          </View>
        </View>
      </View>
    );
  }

  const correct = results.filter((r) => r.isCorrect).length;
  const pct = results.length
    ? Math.round((correct / results.length) * 100)
    : 0;

  const tone = pct >= 80 ? GREEN : pct >= 50 ? AMBER : RED;

  const verdict =
    pct >= 80
      ? "Strong recall."
      : pct >= 50
        ? "Getting there."
        : "Worth another pass.";

  return (
    <View style={styles.root}>
      <AuthBackdrop tint="violet" />

      <View style={styles.doneWrap}>
        <View style={{ height: insets.top + 44 }} />

        <Animated.View entering={FadeIn.duration(500)} style={styles.ringHolder}>
          <ScoreRing pct={pct} tone={tone} />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(140).duration(600)}
          style={styles.doneCopy}
        >
          <View style={styles.doneTitleRow}>
            <Trophy size={17} color={tone} strokeWidth={2} />
            <Text style={styles.doneTitle}>{verdict}</Text>
          </View>

          <Text style={styles.doneMeta} numberOfLines={1}>
            {selectedMap ? selectedMap.title : "Quiz complete"}
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(240).duration(600)}
          style={styles.statRow}
        >
          <View style={styles.statCell}>
            <Text style={[styles.statNum, { color: GREEN }]}>{correct}</Text>
            <Text style={styles.statLabel}>Correct</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCell}>
            <Text style={[styles.statNum, { color: RED }]}>
              {results.length - correct}
            </Text>
            <Text style={styles.statLabel}>Missed</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCell}>
            <Text style={[styles.statNum, { color: "#f4f0ff" }]}>
              {results.length}
            </Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </Animated.View>

        {results.length ? (
          <Animated.View
            entering={FadeInDown.delay(320).duration(600)}
            style={styles.pipRow}
          >
            {results.map((r, i) => (
              <View
                key={i}
                style={[
                  styles.pip,
                  {
                    backgroundColor: r.isCorrect
                      ? "rgba(52,211,153,0.9)"
                      : "rgba(248,113,113,0.9)",
                  },
                ]}
              />
            ))}
          </Animated.View>
        ) : null}

        <View style={styles.flex} />

        <Animated.View
          entering={FadeInDown.delay(400).duration(600)}
          style={[styles.doneActions, { paddingBottom: insets.bottom + 28 }]}
        >
          <PressCard
            onPress={() => {
              if (selectedMap) startStudy(selectedMap);
            }}
            style={styles.doneCta}
          >
            <LinearGradient
              colors={[VIOLET, CYAN]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <RotateCcw size={15} color="#0a0118" strokeWidth={2.6} />
            <Text style={styles.doneCtaText}>Run it again</Text>
          </PressCard>

          <Pressable onPress={reset} style={styles.doneGhost} hitSlop={8}>
            <Text style={styles.doneGhostText}>Study another map</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },

  h1: {
    color: "#f4f0ff",
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.9,
    marginBottom: 5,
  },
  subline: { color: MUTED, fontSize: 13, marginBottom: 22 },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  errorTitle: { color: "#fca5a5", fontSize: 13, fontWeight: "600" },
  errorBody: {
    flex: 1,
    color: "rgba(252,165,165,0.75)",
    fontSize: 12,
    lineHeight: 17,
  },
  retry: { padding: 4 },

  pickCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  cardBusy: { opacity: 0.5 },
  pickIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    marginRight: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: BORDER,
  },
  pickTitle: { color: "#fff", fontSize: 14.5, fontWeight: "600" },
  pickMeta: { color: MUTED, fontSize: 12, marginTop: 3 },
  sparkBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginLeft: 10,
  },

  glyph: { width: 30, height: 30 },
  glyphDot: {
    position: "absolute",
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },

  skeleton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 16,
    marginBottom: 10,
  },
  skelIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  skelLineA: {
    height: 12,
    width: "58%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  skelLineB: {
    height: 9,
    width: "32%",
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.04)",
    marginTop: 9,
  },

  genWrap: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 26,
  },
  genRing: { position: "absolute", width: 96, height: 96 },
  genSat: { position: "absolute", width: 8, height: 8, borderRadius: 999 },
  genCore: { width: 40, height: 40, borderRadius: 999, overflow: "hidden" },
  genTitle: {
    color: "#f4f0ff",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 8,
  },
  genBody: {
    color: MUTED,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 280,
  },

  quizWrap: { flex: 1, paddingHorizontal: 20 },
  quizHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 26,
  },
  back: { padding: 2 },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.07)",
    overflow: "hidden",
  },
  trackFill: { height: "100%", borderRadius: 999, overflow: "hidden" },
  counter: { color: "#fff", fontSize: 13, fontWeight: "700" },
  counterTotal: { color: FAINT, fontWeight: "600" },

  cardArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  flipWrap: { width: "100%", height: 330 },
  flipPress: { width: "100%", height: "100%" },
  face: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    backfaceVisibility: "hidden",
  },
  faceFront: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderColor: BORDER,
  },
  faceBack: {
    backgroundColor: "rgba(19,17,31,0.92)",
    borderColor: "rgba(34,211,238,0.28)",
  },
  faceInner: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 26,
  },
  faceKicker: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 16,
  },
  question: {
    color: "#fff",
    fontSize: 17,
    textAlign: "center",
    lineHeight: 26,
    fontWeight: "500",
  },
  answerText: {
    color: "#f4f0ff",
    fontSize: 15.5,
    textAlign: "center",
    lineHeight: 25,
  },
  tapHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 22,
  },
  tapHintText: { color: FAINT, fontSize: 11.5 },

  answerRow: { flexDirection: "row", gap: 12, marginTop: 24, width: "100%" },
  ansBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 15,
  },
  ansWrong: {
    backgroundColor: "rgba(248,113,113,0.09)",
    borderColor: "rgba(248,113,113,0.28)",
  },
  ansRight: {
    backgroundColor: "rgba(52,211,153,0.09)",
    borderColor: "rgba(52,211,153,0.28)",
  },
  ansText: { fontWeight: "700", fontSize: 13 },

  doneWrap: { flex: 1, alignItems: "center", paddingHorizontal: 28 },
  ringHolder: { alignItems: "center", justifyContent: "center" },

  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  scorePct: { fontSize: 40, fontWeight: "800", letterSpacing: -1.5 },
  scoreSign: { fontSize: 18, fontWeight: "700", marginLeft: 1 },

  doneCopy: { alignItems: "center", marginTop: 28 },
  doneTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  doneTitle: {
    color: "#f4f0ff",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  doneMeta: {
    color: MUTED,
    fontSize: 13,
    marginTop: 7,
    textAlign: "center",
    maxWidth: 260,
  },

  statRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 30,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 8,
    width: "100%",
  },
  statCell: { flex: 1, alignItems: "center" },
  statNum: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  statLabel: {
    color: MUTED,
    fontSize: 11,
    marginTop: 5,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  statDivider: {
    width: 1,
    height: 34,
    backgroundColor: "rgba(255,255,255,0.07)",
  },

  pipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 7,
    marginTop: 20,
    maxWidth: 260,
  },
  pip: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },

  doneActions: { alignItems: "center", width: "100%" },
  doneCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    width: "100%",
    borderRadius: 15,
    borderWidth: 0,
    overflow: "hidden",
  },
  doneCtaText: { color: "#0a0118", fontSize: 14.5, fontWeight: "700" },
  doneGhost: { marginTop: 16, padding: 8 },
  doneGhostText: { color: MUTED, fontSize: 13.5, fontWeight: "600" },

  empty: { alignItems: "center", marginTop: 40, paddingHorizontal: 20 },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
  },
  emptyTitle: {
    color: "#f4f0ff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  emptyBody: {
    color: MUTED,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 280,
  },
});