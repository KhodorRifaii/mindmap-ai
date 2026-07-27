import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Star, AlertCircle } from "lucide-react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { getRating, rateMap, type RatingSummary } from "@/lib/api";

const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const IDLE = "rgba(196,181,253,0.3)";

export default function MapRating({ mapId }: { mapId: string }) {
  const [data, setData] = useState<RatingSummary | null>(null);
  const [pending, setPending] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getRating(mapId)
      .then((d) => {
        if (alive) setData({ average: d.average ?? 0, count: d.count ?? 0, mine: d.mine ?? null });
      })
      .catch(() => {
        if (alive) setData({ average: 0, count: 0, mine: null });
      });
    return () => {
      alive = false;
    };
  }, [mapId]);

  const submit = async (value: number) => {
    if (submitting) return;
    setSubmitting(true);
    setPending(value);
    setError(null);
    const prev = data;
    setData((d) => (d ? { ...d, mine: value } : d));

    try {
      const d = await rateMap(mapId, value);
      setData({
        average: d.average ?? value,
        count: d.count ?? (prev?.count ?? 0) + (prev?.mine ? 0 : 1),
        mine: d.mine ?? value,
      });
    } catch (e) {
      setData(prev ?? null);
      setError(e instanceof Error ? e.message : "Couldn't save your rating.");
    } finally {
      setSubmitting(false);
      setPending(0);
    }
  };

  const active = pending || data?.mine || 0;
  const avg = data?.average ?? 0;
  const count = data?.count ?? 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((n) => {
            const filled = n <= active;
            return (
              <Pressable
                key={n}
                onPress={() => submit(n)}
                disabled={submitting}
                hitSlop={6}
                style={styles.starBtn}
              >
                <Star
                  size={22}
                  color={filled ? VIOLET : IDLE}
                  fill={filled ? VIOLET : "transparent"}
                  strokeWidth={2}
                />
              </Pressable>
            );
          })}
        </View>

        {submitting ? (
          <ActivityIndicator size="small" color={VIOLET} style={{ marginLeft: 4 }} />
        ) : null}

        {data ? (
          count > 0 ? (
            <Text style={styles.summary}>
              <Text style={styles.avg}>{avg.toFixed(1)}</Text>
              <Text style={styles.dot}>{"  ·  "}</Text>
              {count} rating{count === 1 ? "" : "s"}
            </Text>
          ) : (
            <Text style={styles.summary}>Be the first to rate</Text>
          )
        ) : null}
      </View>

      {error ? (
        <Animated.View entering={FadeIn.duration(220)} style={styles.errorBox}>
          <AlertCircle size={13} color="#fca5a5" strokeWidth={2} />
          <Text style={styles.errorText}>{error}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  stars: { flexDirection: "row", alignItems: "center", gap: 2 },
  starBtn: { padding: 2 },
  summary: { color: MUTED, fontSize: 12.5 },
  avg: { color: "#f0ebff", fontSize: 13, fontWeight: "800" },
  dot: { color: FAINT },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  errorText: { color: "rgba(252,165,165,0.85)", fontSize: 12, flex: 1, lineHeight: 17 },
});