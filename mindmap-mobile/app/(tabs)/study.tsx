import { useEffect, useState, useRef } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert, Animated as RNAnimated } from "react-native";
import { getMaps, getFlashcards, generateQuiz, saveSession } from "@/lib/api";
import { Sparkles, RotateCcw, CheckCircle, XCircle } from "lucide-react-native";
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, interpolate, Extrapolation,
} from "react-native-reanimated";

const BG = "#08080c";
const CARD = "#111118";
const BORDER = "#1c1c28";
const MUTED = "#6b7280";
const VIOLET = "#7c3aed";
const CYAN = "#22d3ee";

type Screen = "pick" | "quiz" | "done";

function NodeGlyph({ count, color = VIOLET }: { count: number; color?: string }) {
  const dots = Math.min(Math.max(count, 0), 9);
  const positions = [
    [4, 4], [18, 7], [11, 14], [24, 16], [7, 22],
    [20, 25], [14, 5], [3, 16], [25, 6],
  ].slice(0, dots);
  return (
    <View style={{ width: 30, height: 30, opacity: 0.9 }}>
      {positions.map(([x, y], i) => (
        <View
          key={i}
          style={{
            position: "absolute", left: x, top: y,
            width: 3.5, height: 3.5, borderRadius: 2,
            backgroundColor: color,
            shadowColor: color, shadowOpacity: 0.8, shadowRadius: 3,
          }}
        />
      ))}
    </View>
  );
}

function PressCard({ children, onPress }: any) {
  const s = useRef(new RNAnimated.Value(1)).current;
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => RNAnimated.spring(s, { toValue: 0.97, useNativeDriver: true, speed: 50 }).start()}
      onPressOut={() => RNAnimated.spring(s, { toValue: 1, useNativeDriver: true, speed: 50 }).start()}
    >
      <RNAnimated.View style={{
        transform: [{ scale: s }],
        backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
        padding: 16, marginBottom: 10,
        flexDirection: "row", alignItems: "center",
      }}>
        {children}
      </RNAnimated.View>
    </Pressable>
  );
}

function SkeletonCard() {
  const p = useRef(new RNAnimated.Value(0.4)).current;
  useEffect(() => {
    RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(p, { toValue: 1, duration: 700, useNativeDriver: true }),
        RNAnimated.timing(p, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <RNAnimated.View style={{
      backgroundColor: CARD, borderRadius: 16, borderWidth: 1, borderColor: BORDER,
      padding: 16, marginBottom: 10, opacity: p,
    }}>
      <View style={{ height: 13, width: "55%", borderRadius: 6, backgroundColor: "#1f1f2b" }} />
      <View style={{ height: 10, width: "30%", borderRadius: 6, backgroundColor: "#1a1a24", marginTop: 10 }} />
    </RNAnimated.View>
  );
}

export default function StudyScreen() {
  const [maps, setMaps] = useState<any[]>([]);
  const [selectedMap, setSelectedMap] = useState<any | null>(null);
  const [flashcards, setFlashcards] = useState<any[]>([]);
  const [screen, setScreen] = useState<Screen>("pick");
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ flashcardId: string; isCorrect: boolean }[]>([]);
  const [loading, setLoading] = useState(false);
  const [mapsLoading, setMapsLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const flipAnim = useSharedValue(0);

  useEffect(() => {
    getMaps()
      .then((d) => setMaps(d.maps ?? []))
      .catch((e) => console.error("Failed to load maps:", e))
      .finally(() => setMapsLoading(false));
  }, []);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${interpolate(flipAnim.value, [0, 1], [0, 180], Extrapolation.CLAMP)}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ rotateY: `${interpolate(flipAnim.value, [0, 1], [180, 360], Extrapolation.CLAMP)}deg` }],
  }));

  const flip = () => {
    setFlipped((f) => !f);
    flipAnim.value = withSpring(flipped ? 0 : 1, { damping: 14 });
  };

  const startStudy = async (map: any) => {
    setSelectedMap(map);
    setLoading(true);
    try {
      const d = await getFlashcards(map.id);
      if (d.flashcards.length === 0) {
        setGenerating(true);
        const g = await generateQuiz(map.id);
        setFlashcards(g.flashcards);
        setGenerating(false);
      } else {
        setFlashcards(d.flashcards);
      }
      setCardIndex(0);
      setResults([]);
      setFlipped(false);
      flipAnim.value = 0;
      setScreen("quiz");
    } catch (e: any) {
      setGenerating(false);
      Alert.alert("Couldn't start study", e.message);
    }
    setLoading(false);
  };

  const answer = async (isCorrect: boolean) => {
    const card = flashcards[cardIndex];
    const next = [...results, { flashcardId: card.id, isCorrect }];
    setResults(next);
    setFlipped(false);
    flipAnim.value = 0;

    if (cardIndex + 1 >= flashcards.length) {
      const correct = next.filter((r) => r.isCorrect).length;
      try {
        await saveSession({ mapId: selectedMap.id, score: correct, total: next.length, answers: next });
      } catch (e) {
        console.error("Failed to save session:", e);
      }
      setScreen("done");
    } else {
      setTimeout(() => setCardIndex((i) => i + 1), 200);
    }
  };

  if (screen === "pick") {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: BG }}
        contentContainerStyle={{ padding: 20, paddingTop: 64, paddingBottom: 40 }}
      >
        <Text style={{ color: "#fff", fontSize: 28, fontWeight: "700", letterSpacing: -0.8, marginBottom: 4 }}>
          Study
        </Text>
        <Text style={{ color: MUTED, fontSize: 13, marginBottom: 22 }}>
          Pick a map to review with AI-generated flashcards
        </Text>

        {mapsLoading ? (
          <View>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </View>
        ) : maps.length === 0 ? (
          <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 24 }}>
            <View style={{
              width: 52, height: 52, borderRadius: 16, marginBottom: 14,
              alignItems: "center", justifyContent: "center",
              backgroundColor: "#16161f", borderWidth: 1, borderColor: BORDER,
            }}>
              <Sparkles size={22} color={VIOLET} />
            </View>
            <Text style={{ color: "#fff", fontSize: 15, fontWeight: "600", marginBottom: 5 }}>
              No maps to study
            </Text>
            <Text style={{ color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 19 }}>
              Create a knowledge map first, then come back to generate a quiz from it.
            </Text>
          </View>
        ) : (
          maps.map((map, i) => (
            <PressCard key={map.id} onPress={() => startStudy(map)}>
              <View style={{
                width: 44, height: 44, borderRadius: 12, marginRight: 14,
                alignItems: "center", justifyContent: "center",
                backgroundColor: "#16161f", borderWidth: 1, borderColor: BORDER,
              }}>
                <NodeGlyph count={map._count?.nodes ?? 0} color={i % 2 ? CYAN : VIOLET} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontSize: 14.5, fontWeight: "600" }} numberOfLines={1}>
                  {map.title}
                </Text>
                <Text style={{ color: MUTED, fontSize: 12, marginTop: 3 }}>
                  {map._count?.nodes ?? 0} concepts
                </Text>
              </View>
              <Sparkles size={16} color={VIOLET} style={{ marginLeft: 10 }} />
            </PressCard>
          ))
        )}

        {loading && !generating && (
          <ActivityIndicator color={VIOLET} style={{ marginTop: 24 }} />
        )}
      </ScrollView>
    );
  }

  if (screen === "quiz") {
    const card = flashcards[cardIndex];
    const total = flashcards.length;

    if (generating) return (
      <View style={{ flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 }}>
        <ActivityIndicator color={VIOLET} size="large" />
        <Text style={{ color: "#fff", fontSize: 15, fontWeight: "600" }}>Generating your quiz</Text>
        <Text style={{ color: MUTED, fontSize: 13, textAlign: "center" }}>
          AI is turning this map into flashcards…
        </Text>
      </View>
    );

    return (
      <View style={{ flex: 1, backgroundColor: BG, padding: 20, paddingTop: 64 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 28 }}>
          <View style={{ flex: 1, height: 4, backgroundColor: BORDER, borderRadius: 2, overflow: "hidden" }}>
            <View style={{ width: `${(cardIndex / total) * 100}%`, height: 4, backgroundColor: VIOLET, borderRadius: 2 }} />
          </View>
          <Text style={{ color: MUTED, fontSize: 12, fontWeight: "600" }}>{cardIndex + 1}/{total}</Text>
        </View>

        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Pressable onPress={flip} style={{ width: "100%", height: 320 }}>
            <Animated.View style={[{
              position: "absolute", width: "100%", height: "100%",
              backgroundColor: CARD, borderRadius: 20, borderWidth: 1,
              borderColor: BORDER, overflow: "hidden",
              backfaceVisibility: "hidden",
            }, frontStyle]}>
              <ScrollView
                contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
                showsVerticalScrollIndicator={false}
              >
                <Text style={{ color: VIOLET, fontSize: 11, fontWeight: "600", letterSpacing: 1.5, marginBottom: 14 }}>
                  QUESTION
                </Text>
                <Text style={{ color: "#fff", fontSize: 16, textAlign: "center", lineHeight: 24 }}>
                  {card.question}
                </Text>
                <Text style={{ color: "#4b5563", fontSize: 12, marginTop: 16 }}>Tap to flip</Text>
              </ScrollView>
            </Animated.View>

            <Animated.View style={[{
              position: "absolute", width: "100%", height: "100%",
              backgroundColor: "#13111f", borderRadius: 20, borderWidth: 1,
              borderColor: "#3730a3", overflow: "hidden",
              backfaceVisibility: "hidden",
            }, backStyle]}>
              <ScrollView
                contentContainerStyle={{ flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
                showsVerticalScrollIndicator={false}
              >
                <Text style={{ color: "#a78bfa", fontSize: 11, fontWeight: "600", letterSpacing: 1.5, marginBottom: 14 }}>
                  ANSWER
                </Text>
                <Text style={{ color: "#fff", fontSize: 15, textAlign: "center", lineHeight: 24 }}>
                  {card.answer}
                </Text>
              </ScrollView>
            </Animated.View>
          </Pressable>

          {flipped && (
            <View style={{ flexDirection: "row", gap: 12, marginTop: 24, width: "100%" }}>
              <Pressable onPress={() => answer(false)}
                style={{
                  flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
                  gap: 8, backgroundColor: "#1a0a0a", borderRadius: 14, borderWidth: 1,
                  borderColor: "#7f1d1d", padding: 14,
                }}>
                <XCircle size={18} color="#ef4444" />
                <Text style={{ color: "#ef4444", fontWeight: "600", fontSize: 13 }}>Still learning</Text>
              </Pressable>
              <Pressable onPress={() => answer(true)}
                style={{
                  flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
                  gap: 8, backgroundColor: "#0a1a0a", borderRadius: 14, borderWidth: 1,
                  borderColor: "#14532d", padding: 14,
                }}>
                <CheckCircle size={18} color="#22c55e" />
                <Text style={{ color: "#22c55e", fontWeight: "600", fontSize: 13 }}>Got it</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    );
  }

  const correct = results.filter((r) => r.isCorrect).length;
  const pct = Math.round((correct / results.length) * 100);
  const color = pct >= 80 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <View style={{ flex: 1, backgroundColor: BG, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <View style={{
        width: 100, height: 100, borderRadius: 50, borderWidth: 3,
        borderColor: color, alignItems: "center", justifyContent: "center", marginBottom: 24,
      }}>
        <Text style={{ color, fontSize: 28, fontWeight: "700" }}>{pct}%</Text>
      </View>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", letterSpacing: -0.5, marginBottom: 6 }}>
        Quiz complete
      </Text>
      <Text style={{ color: MUTED, fontSize: 14, marginBottom: 36 }}>
        {correct} of {results.length} correct
      </Text>
      <Pressable
        onPress={() => { setScreen("pick"); setSelectedMap(null); }}
        style={{
          flexDirection: "row", alignItems: "center", gap: 8,
          backgroundColor: CARD, borderRadius: 12, borderWidth: 1,
          borderColor: BORDER, paddingHorizontal: 24, paddingVertical: 13,
        }}>
        <RotateCcw size={16} color={MUTED} />
        <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }}>Study another map</Text>
      </Pressable>
    </View>
  );
}