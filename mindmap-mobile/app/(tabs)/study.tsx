import { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { getMaps, getFlashcards, generateQuiz, saveSession } from "@/lib/api";
import { Sparkles, RotateCcw, CheckCircle, XCircle } from "lucide-react-native";
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, interpolate, Extrapolation,
} from "react-native-reanimated";

type Screen = "pick" | "quiz" | "done";

export default function StudyScreen() {
  const [maps,       setMaps]       = useState<any[]>([]);
  const [selectedMap,setSelectedMap]= useState<any | null>(null);
  const [flashcards, setFlashcards] = useState<any[]>([]);
  const [screen,     setScreen]     = useState<Screen>("pick");
  const [cardIndex,  setCardIndex]  = useState(0);
  const [flipped,    setFlipped]    = useState(false);
  const [results,    setResults]    = useState<{ flashcardId: string; isCorrect: boolean }[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [generating, setGenerating] = useState(false);

  const flipAnim = useSharedValue(0);

  useEffect(() => {
    getMaps().then((d) => setMaps(d.maps ?? []));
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
      Alert.alert("Error", e.message);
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
      await saveSession({ mapId: selectedMap.id, score: correct, total: next.length, answers: next });
      setScreen("done");
    } else {
      setTimeout(() => setCardIndex((i) => i + 1), 200);
    }
  };

  if (screen === "pick") {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: "#0a0a0f" }}
        contentContainerStyle={{ padding: 20, paddingTop: 60 }}>
        <Text style={{ color: "#fff", fontSize: 24, fontWeight: "600", marginBottom: 4 }}>Study</Text>
        <Text style={{ color: "#6b7280", fontSize: 13, marginBottom: 24 }}>Pick a map to review</Text>

        {loading && <ActivityIndicator color="#7c3aed" style={{ marginTop: 40 }} />}

        {maps.map((map) => (
          <TouchableOpacity key={map.id} onPress={() => startStudy(map)}
            style={{
              backgroundColor: "#111118", borderRadius: 14, borderWidth: 1,
              borderColor: "#1f2937", padding: 16, marginBottom: 10,
              flexDirection: "row", alignItems: "center", justifyContent: "space-between",
            }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }} numberOfLines={1}>{map.title}</Text>
              <Text style={{ color: "#6b7280", fontSize: 12, marginTop: 2 }}>
                {map._count?.nodes ?? 0} concepts
              </Text>
            </View>
            <Sparkles size={16} color="#7c3aed" style={{ marginLeft: 10 }} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  }

  if (screen === "quiz") {
    const card  = flashcards[cardIndex];
    const total = flashcards.length;

    if (generating) return (
      <View style={{ flex: 1, backgroundColor: "#0a0a0f", alignItems: "center", justifyContent: "center", gap: 12 }}>
        <ActivityIndicator color="#7c3aed" size="large" />
        <Text style={{ color: "#6b7280", fontSize: 13 }}>Generating quiz with AI...</Text>
      </View>
    );

    return (
      <View style={{ flex: 1, backgroundColor: "#0a0a0f", padding: 20, paddingTop: 60 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 28 }}>
          <View style={{ flex: 1, height: 4, backgroundColor: "#1f2937", borderRadius: 2 }}>
            <View style={{ width: `${(cardIndex / total) * 100}%`, height: 4, backgroundColor: "#7c3aed", borderRadius: 2 }} />
          </View>
          <Text style={{ color: "#6b7280", fontSize: 12 }}>{cardIndex + 1}/{total}</Text>
        </View>

        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <TouchableOpacity onPress={flip} activeOpacity={0.9}
            style={{ width: "100%", height: 220 }}>

            <Animated.View style={[{
              position: "absolute", width: "100%", height: "100%",
              backgroundColor: "#111118", borderRadius: 20, borderWidth: 1,
              borderColor: "#1f2937", padding: 24, alignItems: "center", justifyContent: "center",
              backfaceVisibility: "hidden",
            }, frontStyle]}>
              <Text style={{ color: "#7c3aed", fontSize: 11, fontWeight: "600", letterSpacing: 1.5, marginBottom: 14 }}>
                QUESTION
              </Text>
              <Text style={{ color: "#fff", fontSize: 16, textAlign: "center", lineHeight: 24 }}>
                {card.question}
              </Text>
              <Text style={{ color: "#4b5563", fontSize: 12, marginTop: 16 }}>Tap to flip</Text>
            </Animated.View>

            <Animated.View style={[{
              position: "absolute", width: "100%", height: "100%",
              backgroundColor: "#13111f", borderRadius: 20, borderWidth: 1,
              borderColor: "#3730a3", padding: 24, alignItems: "center", justifyContent: "center",
              backfaceVisibility: "hidden",
            }, backStyle]}>
              <Text style={{ color: "#a78bfa", fontSize: 11, fontWeight: "600", letterSpacing: 1.5, marginBottom: 14 }}>
                ANSWER
              </Text>
              <Text style={{ color: "#fff", fontSize: 15, textAlign: "center", lineHeight: 24 }}>
                {card.answer}
              </Text>
            </Animated.View>
          </TouchableOpacity>

          {flipped && (
            <View style={{ flexDirection: "row", gap: 12, marginTop: 24, width: "100%" }}>
              <TouchableOpacity onPress={() => answer(false)}
                style={{
                  flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
                  gap: 8, backgroundColor: "#1a0a0a", borderRadius: 14, borderWidth: 1,
                  borderColor: "#7f1d1d", padding: 14,
                }}>
                <XCircle size={18} color="#ef4444" />
                <Text style={{ color: "#ef4444", fontWeight: "600", fontSize: 13 }}>Still learning</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => answer(true)}
                style={{
                  flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
                  gap: 8, backgroundColor: "#0a1a0a", borderRadius: 14, borderWidth: 1,
                  borderColor: "#14532d", padding: 14,
                }}>
                <CheckCircle size={18} color="#22c55e" />
                <Text style={{ color: "#22c55e", fontWeight: "600", fontSize: 13 }}>Got it</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }

  const correct = results.filter((r) => r.isCorrect).length;
  const pct     = Math.round((correct / results.length) * 100);
  const color   = pct >= 80 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0f", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <View style={{
        width: 100, height: 100, borderRadius: 50, borderWidth: 3,
        borderColor: color, alignItems: "center", justifyContent: "center", marginBottom: 24,
      }}>
        <Text style={{ color, fontSize: 28, fontWeight: "700" }}>{pct}%</Text>
      </View>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "600", marginBottom: 6 }}>Quiz complete!</Text>
      <Text style={{ color: "#6b7280", fontSize: 14, marginBottom: 36 }}>
        {correct} of {results.length} correct
      </Text>
      <TouchableOpacity
        onPress={() => { setScreen("pick"); setSelectedMap(null); }}
        style={{
          flexDirection: "row", alignItems: "center", gap: 8,
          backgroundColor: "#111118", borderRadius: 12, borderWidth: 1,
          borderColor: "#1f2937", paddingHorizontal: 24, paddingVertical: 13,
        }}>
        <RotateCcw size={16} color="#6b7280" />
        <Text style={{ color: "#fff", fontSize: 14, fontWeight: "500" }}>Study another map</Text>
      </TouchableOpacity>
    </View>
  );
}