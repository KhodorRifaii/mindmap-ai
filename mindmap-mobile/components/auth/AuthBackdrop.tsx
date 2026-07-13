import { useEffect, useMemo } from "react";
import { StyleSheet, Dimensions } from "react-native";
import Svg, { Circle, Line, Defs, RadialGradient, Stop, Rect } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";

const ACircle = Animated.createAnimatedComponent(Circle);
const { width, height } = Dimensions.get("window");

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

type Node = { x: number; y: number; r: number; delay: number; tint: string };

function Pulse({ node, tint }: { node: Node; tint: string }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withDelay(
      node.delay,
      withRepeat(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      ),
    );
  }, []);

  const props = useAnimatedProps(() => ({
    r: node.r * (0.75 + t.value * 0.5),
    opacity: 0.25 + t.value * 0.45,
  }));

  return <ACircle cx={node.x} cy={node.y} fill={tint} animatedProps={props} />;
}

export default function AuthBackdrop({
  tint = "violet",
}: {
  tint?: "violet" | "teal";
}) {
  const drift = useSharedValue(0);

  useEffect(() => {
    drift.value = withRepeat(
      withTiming(1, { duration: 18000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, []);

  const palette =
    tint === "teal"
      ? { a: "#2dd4bf", b: "#22d3ee", edge: "#14b8a6" }
      : { a: "#a78bfa", b: "#22d3ee", edge: "#7c3aed" };

  const { nodes, edges } = useMemo(() => {
    const rand = rng(tint === "teal" ? 42 : 77);
    const N = 26;
    const ns: Node[] = [];

    for (let i = 0; i < N; i++) {
      ns.push({
        x: rand() * width,
        y: rand() * height * 0.75,
        r: 1.6 + rand() * 2.8,
        delay: rand() * 2600,
        tint: rand() > 0.55 ? palette.b : palette.a,
      });
    }

    const es: [Node, Node][] = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = ns[i].x - ns[j].x;
        const dy = ns[i].y - ns[j].y;
        if (Math.hypot(dx, dy) < width * 0.28) es.push([ns[i], ns[j]]);
      }
    }

    return { nodes: ns, edges: es };
  }, [tint]);

  const driftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -14 + drift.value * 28 },
      { translateY: -10 + drift.value * 20 },
      { scale: 1.06 },
    ],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, driftStyle]} pointerEvents="none">
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="bgGlow" cx="18%" cy="12%" r="70%">
            <Stop offset="0%" stopColor={palette.edge} stopOpacity={0.22} />
            <Stop offset="55%" stopColor={palette.b} stopOpacity={0.05} />
            <Stop offset="100%" stopColor="#050409" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect x={0} y={0} width={width} height={height} fill="url(#bgGlow)" />

        {edges.map(([a, b], i) => (
          <Line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={palette.edge}
            strokeWidth={0.7}
            opacity={0.13}
          />
        ))}

        {nodes.map((n, i) => (
          <Pulse key={i} node={n} tint={n.tint} />
        ))}
      </Svg>

      <LinearGradient
        colors={["transparent", "rgba(5,4,9,0.55)", "rgba(5,4,9,0.92)"]}
        locations={[0.25, 0.62, 1]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}