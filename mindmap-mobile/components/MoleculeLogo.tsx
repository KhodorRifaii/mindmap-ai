import { useEffect } from "react";
import Svg, { Circle, Line, Defs, RadialGradient, Stop } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";

const ACircle = Animated.createAnimatedComponent(Circle);

const NODES = [
  { cx: 22, cy: 22, r: 7, fill: "#22d3ee", delay: 0 },
  { cx: 78, cy: 22, r: 6, fill: "#a78bfa", delay: 200 },
  { cx: 22, cy: 78, r: 6, fill: "#22d3ee", delay: 400 },
  { cx: 78, cy: 78, r: 7, fill: "#a78bfa", delay: 600 },
];

function PulsingNode({
  cx, cy, r, fill, delay, animate,
}: (typeof NODES)[number] & { animate: boolean }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!animate) return;
    scale.value = withDelay(
      delay,
      withRepeat(
        withTiming(1.28, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      ),
    );
  }, [animate, delay, scale]);

  const props = useAnimatedProps(() => ({ r: r * scale.value }));

  return (
    <ACircle
      cx={cx}
      cy={cy}
      fill={fill}
      animatedProps={props}
      opacity={0.95}
    />
  );
}

export default function MoleculeLogo({
  size = 120,
  animate = true,
}: {
  size?: number;
  animate?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="core" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#c4b5fd" />
          <Stop offset="100%" stopColor="#8b5cf6" />
        </RadialGradient>
      </Defs>

      {NODES.map((n, i) => (
        <Line
          key={i}
          x1={50}
          y1={50}
          x2={n.cx}
          y2={n.cy}
          stroke="#7c3aed"
          strokeWidth={2.2}
          strokeLinecap="round"
          opacity={0.55}
        />
      ))}

      <Circle cx={50} cy={50} r={18} fill="url(#core)" />

      {NODES.map((n, i) => (
        <PulsingNode key={i} {...n} animate={animate} />
      ))}
    </Svg>
  );
}