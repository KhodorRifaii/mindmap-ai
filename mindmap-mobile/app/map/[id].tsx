import { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, {
  Line,
  Circle,
  G,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
} from "react-native-svg";
import {
  Sparkles,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  AlertCircle,
  RotateCw,
  Link2,
  X,
  Trash2,
  PanelLeft,
} from "lucide-react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useAnimatedProps,
  withSpring,
  withTiming,
  withRepeat,
  cancelAnimation,
  runOnJS,
  Easing,
  FadeIn,
  FadeInDown,
  SlideInDown,
  SharedValue,
} from "react-native-reanimated";

import {
  getMap,
  streamChat,
  getThreads,
  createThread,
  getThreadMessages,
  saveThreadMessage,
} from "@/lib/api";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import MarkdownText from "@/components/MarkdownText";
import ChatThreadsDrawer from "@/components/maps/ChatThreadsDrawer";
import CollaboratorsPanel, {
  type Collaborator,
  type Person,
} from "@/components/maps/CollaboratorsPanel";

const BG = "#08080c";
const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

const NODE_COLORS = [
  "#7c9cff",
  "#5ce1e6",
  "#4ade80",
  "#fcd34d",
  "#fb7185",
  "#60a5fa",
  "#f0abfc",
  "#a78bfa",
];

const AnimatedLine = Animated.createAnimatedComponent(Line);

interface Message {
  role: "user" | "assistant";
  content: string;
}

type MapNode = {
  id: string;
  label: string;
  summary?: string;
  aiGenerated?: boolean;
  color?: string;
  positionX?: number;
  positionY?: number;
  positionZ?: number;
};

type GraphMode = "orbital" | "network";

type MapEdge = {
  sourceNodeId: string;
  targetNodeId: string;
};

type MapData = {
  id: string;
  title: string;
  nodes?: MapNode[];
  edges?: MapEdge[];
  isOwner?: boolean;
  owner?: Person | null;
  collaborators?: Collaborator[];
};

type Tab = "nodes" | "graph" | "chat" | "people";

function colorFor(node: MapNode, index: number) {
  return node.color || NODE_COLORS[index % NODE_COLORS.length];
}

function OrbitNode({
  node,
  index,
  total,
  rotation,
  radius,
  center,
  focused,
  related,
  dimmed,
  onSelect,
}: {
  node: MapNode;
  index: number;
  total: number;
  rotation: SharedValue<number>;
  radius: number;
  center: number;
  focused: boolean;
  related: boolean;
  dimmed: boolean;
  onSelect: () => void;
}) {
  const color = colorFor(node, index);

  const pos = useDerivedValue(() => {
    const angle = ((index / total) * 360 + rotation.value) % 360;
    const rad = (angle * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(rad),
      y: center + radius * Math.sin(rad),
      depth: (1 + Math.sin(rad)) / 2,
    };
  });

  const dotStyle = useAnimatedStyle(() => {
    const depth = pos.value.depth;
    const scale = focused ? 1.4 : 0.82 + 0.18 * depth;
    return {
      left: pos.value.x - 20,
      top: pos.value.y - 20,
      opacity: focused ? 1 : dimmed ? 0.28 : Math.max(0.4, 0.4 + 0.6 * depth),
      transform: [{ scale }],
      zIndex: focused ? 999 : Math.round(100 + 50 * pos.value.depth),
    };
  });

  const labelStyle = useAnimatedStyle(() => ({
    left: pos.value.x - 70,
    top: pos.value.y + 24,
    opacity: focused ? 1 : dimmed ? 0.35 : Math.max(0.5, pos.value.depth),
  }));

  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.orbitLabelWrap, labelStyle]}>
        <Text style={[styles.orbitLabel, focused && styles.orbitLabelFocused]} numberOfLines={1}>
          {node.label}
        </Text>
      </Animated.View>

      <Animated.View style={[styles.orbitDotWrap, dotStyle]}>
        <Pressable onPress={onSelect} hitSlop={12}>
          <View
            style={[
              styles.orbitGlow,
              { backgroundColor: `${color}33`, opacity: focused || related ? 1 : 0.5 },
            ]}
          />
          <View
            style={[
              styles.orbitDot,
              {
                backgroundColor: focused ? "#fff" : color,
                borderColor: focused ? "#fff" : `${color}${related ? "" : "66"}`,
                shadowColor: color,
                shadowOpacity: focused || related ? 0.9 : 0.3,
              },
            ]}
          />
        </Pressable>
      </Animated.View>
    </>
  );
}

function EdgeLine({
  aIdx,
  bIdx,
  rotation,
  radius,
  center,
  total,
}: {
  aIdx: number;
  bIdx: number;
  rotation: SharedValue<number>;
  radius: number;
  center: number;
  total: number;
}) {
  const props = useAnimatedProps(() => {
    const angA = (((aIdx / total) * 360 + rotation.value) % 360) * (Math.PI / 180);
    const angB = (((bIdx / total) * 360 + rotation.value) % 360) * (Math.PI / 180);
    return {
      x1: center + radius * Math.cos(angA),
      y1: center + radius * Math.sin(angA),
      x2: center + radius * Math.cos(angB),
      y2: center + radius * Math.sin(angB),
    };
  });

  return (
    <AnimatedLine
      animatedProps={props}
      stroke="url(#bond)"
      strokeWidth={1.4}
      strokeDasharray="3 5"
      opacity={0.7}
    />
  );
}

function EdgeLayer({
  activeEdges,
  rotation,
  radius,
  center,
  size,
  total,
}: {
  activeEdges: { key: string; aIdx: number; bIdx: number }[];
  rotation: SharedValue<number>;
  radius: number;
  center: number;
  size: number;
  total: number;
}) {
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <SvgGradient id="bond" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#7c9cff" stopOpacity="0.15" />
          <Stop offset="50%" stopColor="#5ce1e6" stopOpacity="0.9" />
          <Stop offset="100%" stopColor="#7c9cff" stopOpacity="0.15" />
        </SvgGradient>
      </Defs>
      {activeEdges.map((edge) => (
        <EdgeLine
          key={edge.key}
          aIdx={edge.aIdx}
          bIdx={edge.bIdx}
          rotation={rotation}
          radius={radius}
          center={center}
          total={total}
        />
      ))}
    </Svg>
  );
}

function NetworkGraph({
  nodes,
  edges,
  onSelect,
  selectedId,
}: {
  nodes: MapNode[];
  edges: MapEdge[];
  onSelect: (n: MapNode | null) => void;
  selectedId: string | null;
}) {
  const { width } = useWindowDimensions();
  const size = Math.min(width, 480);

  const layout = useMemo(() => {
    const total = nodes.length;
    const hasStored = nodes.some(
      (n) => typeof n.positionX === "number" && typeof n.positionY === "number",
    );

    const raw = nodes.map((n, i) => {
      if (hasStored && typeof n.positionX === "number" && typeof n.positionY === "number") {
        return { x: n.positionX, y: n.positionY };
      }
      const ang = (i / Math.max(total, 1)) * Math.PI * 2;
      const ring = 0.5 + ((i % 3) * 0.22);
      return { x: Math.cos(ang) * ring, y: Math.sin(ang) * ring };
    });

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    raw.forEach((p) => {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    });

    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const pad = 46;
    const usable = size - pad * 2;

    const positions = new Map<string, { x: number; y: number }>();
    nodes.forEach((n, i) => {
      const p = raw[i];
      positions.set(n.id, {
        x: pad + ((p.x - minX) / spanX) * usable,
        y: pad + ((p.y - minY) / spanY) * usable,
      });
    });
    return positions;
  }, [nodes, size]);

  const relatedOf = (id: string): Set<string> => {
    const ids = new Set<string>();
    edges.forEach((e) => {
      if (e.sourceNodeId === id) ids.add(e.targetNodeId);
      if (e.targetNodeId === id) ids.add(e.sourceNodeId);
    });
    return ids;
  };

  const relatedIds = selectedId ? relatedOf(selectedId) : new Set<string>();

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const pan = Gesture.Pan()
    .onStart(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    })
    .onUpdate((e) => {
      tx.value = savedTx.value + e.translationX;
      ty.value = savedTy.value + e.translationY;
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      savedScale.value = scale.value;
    })
    .onUpdate((e) => {
      const next = savedScale.value * e.scale;
      scale.value = Math.max(0.5, Math.min(3, next));
    });

  const composed = Gesture.Simultaneous(pan, pinch);

  const canvasStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: scale.value },
    ],
  }));

  return (
    <View style={[styles.graphArea, { height: size }]}>
      <GestureDetector gesture={composed}>
        <Animated.View style={[{ width: size, height: size }, canvasStyle]}>
          <Svg width={size} height={size}>
            <Defs>
              <SvgGradient id="netbond" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#7c9cff" stopOpacity="0.25" />
                <Stop offset="50%" stopColor="#5ce1e6" stopOpacity="0.7" />
                <Stop offset="100%" stopColor="#a78bfa" stopOpacity="0.25" />
              </SvgGradient>
            </Defs>

            <G>
              {edges.map((e, i) => {
                const a = layout.get(e.sourceNodeId);
                const b = layout.get(e.targetNodeId);
                if (!a || !b) return null;
                const active =
                  selectedId &&
                  (e.sourceNodeId === selectedId || e.targetNodeId === selectedId);
                return (
                  <Line
                    key={`${e.sourceNodeId}-${e.targetNodeId}-${i}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={active ? "url(#netbond)" : "rgba(124,156,255,0.16)"}
                    strokeWidth={active ? 1.6 : 0.8}
                  />
                );
              })}

              {nodes.map((n, i) => {
                const p = layout.get(n.id);
                if (!p) return null;
                const color = colorFor(n, i);
                const isFocus = selectedId === n.id;
                const isRelated = relatedIds.has(n.id);
                const dimmed = !!selectedId && !isFocus && !isRelated;
                return (
                  <Circle
                    key={n.id}
                    cx={p.x}
                    cy={p.y}
                    r={isFocus ? 9 : 6}
                    fill={isFocus ? "#ffffff" : color}
                    opacity={dimmed ? 0.3 : 1}
                    stroke={color}
                    strokeWidth={isFocus ? 3 : isRelated ? 1.5 : 0}
                    onPress={() => onSelect(isFocus ? null : n)}
                  />
                );
              })}
            </G>
          </Svg>

          {nodes.map((n, i) => {
            const p = layout.get(n.id);
            if (!p) return null;
            const isFocus = selectedId === n.id;
            const isRelated = relatedIds.has(n.id);
            const dimmed = !!selectedId && !isFocus && !isRelated;
            return (
              <Text
                key={`lbl-${n.id}`}
                numberOfLines={1}
                style={[
                  styles.netLabel,
                  {
                    left: p.x - 50,
                    top: p.y + 9,
                    opacity: dimmed ? 0.25 : isFocus ? 1 : 0.7,
                    color: isFocus ? "#f2f4ff" : "rgba(210,215,240,0.75)",
                  },
                ]}
              >
                {n.label}
              </Text>
            );
          })}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function RadialGraph({
  nodes,
  edges,
  onSelect,
  selectedId,
}: {
  nodes: MapNode[];
  edges: MapEdge[];
  onSelect: (n: MapNode | null) => void;
  selectedId: string | null;
}) {
  const { width } = useWindowDimensions();
  const size = width;
  const center = size / 2;
  const radius = Math.min(size, 420) * 0.34;

  const rotation = useSharedValue(0);
  const spinStart = useSharedValue(0);

  const startAuto = () => {
    rotation.value = withRepeat(
      withTiming(rotation.value + 360, { duration: 60000, easing: Easing.linear }),
      -1,
      false,
    );
  };

  useEffect(() => {
    startAuto();
    return () => cancelAnimation(rotation);
  }, []);

  const resumeAuto = () => {
    if (selectedId) return;
    startAuto();
  };

  const pan = Gesture.Pan()
    .onStart(() => {
      cancelAnimation(rotation);
      spinStart.value = rotation.value;
    })
    .onUpdate((e) => {
      rotation.value = spinStart.value + e.translationX * 0.4;
    })
    .onEnd(() => {
      runOnJS(resumeAuto)();
    });

  const relatedOf = (id: string): string[] => {
    const ids = new Set<string>();
    edges.forEach((e) => {
      if (e.sourceNodeId === id) ids.add(e.targetNodeId);
      if (e.targetNodeId === id) ids.add(e.sourceNodeId);
    });
    return [...ids];
  };

  const focus = selectedId;
  const relatedIds = focus ? relatedOf(focus) : [];

  const activeEdges = useMemo(() => {
    if (!focus) return [];
    const focusIdx = nodes.findIndex((n) => n.id === focus);
    if (focusIdx < 0) return [];
    return relatedIds
      .map((rid) => {
        const ri = nodes.findIndex((n) => n.id === rid);
        if (ri < 0) return null;
        return { key: `${focus}-${rid}`, aIdx: focusIdx, bIdx: ri };
      })
      .filter(Boolean) as { key: string; aIdx: number; bIdx: number }[];
  }, [focus, JSON.stringify(relatedIds), nodes]);

  const total = nodes.length;

  const handleSelect = (node: MapNode) => {
    if (selectedId === node.id) {
      onSelect(null);
      startAuto();
    } else {
      onSelect(node);
      cancelAnimation(rotation);
    }
  };

  const centerColor = focus ? nodes.find((n) => n.id === focus)?.color || VIOLET : VIOLET;

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.graphArea, { height: size }]}>
        <EdgeLayer
          activeEdges={activeEdges}
          rotation={rotation}
          radius={radius}
          center={center}
          size={size}
          total={total}
        />

        <View style={[styles.core, { left: center - 23, top: center - 23 }]}>
          <View style={[styles.coreGlow, { backgroundColor: `${centerColor}55`, shadowColor: centerColor }]} />
          <LinearGradient
            colors={["#ffffff", centerColor, "#1b2140"]}
            start={{ x: 0.35, y: 0.3 }}
            end={{ x: 1, y: 1 }}
            style={styles.coreBall}
          />
        </View>

        {nodes.map((node, i) => {
          const isFocus = selectedId === node.id;
          const isRelated = relatedIds.includes(node.id);
          const dimmed = !!selectedId && !isFocus && !isRelated;
          return (
            <OrbitNode
              key={node.id}
              node={node}
              index={i}
              total={total}
              rotation={rotation}
              radius={radius}
              center={center}
              focused={isFocus}
              related={isRelated}
              dimmed={dimmed}
              onSelect={() => handleSelect(node)}
            />
          );
        })}
      </View>
    </GestureDetector>
  );
}

function NodeSheet({
  node,
  index,
  related,
  onClose,
  onPickRelated,
  bottomInset,
}: {
  node: MapNode;
  index: number;
  related: MapNode[];
  onClose: () => void;
  onPickRelated: (n: MapNode) => void;
  bottomInset: number;
}) {
  const color = colorFor(node, index);

  return (
    <Animated.View
      entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))}
      style={[styles.sheet, { paddingBottom: bottomInset + 20 }]}
    >
      <View style={[styles.sheetAccent, { backgroundColor: color }]} />
      <LinearGradient
        colors={[`${color}14`, "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.sheetHead}>
        {node.aiGenerated ? (
          <View style={[styles.aiBadge, { borderColor: `${color}44`, backgroundColor: `${color}1f` }]}>
            <Sparkles size={11} color={color} strokeWidth={2} />
            <Text style={[styles.aiBadgeText, { color }]}>AI generated</Text>
          </View>
        ) : (
          <View />
        )}
        <Pressable onPress={onClose} hitSlop={10} style={styles.sheetClose}>
          <X size={16} color={FAINT} strokeWidth={2.2} />
        </Pressable>
      </View>

      <Text style={styles.sheetTitle}>{node.label}</Text>
      <Text style={styles.sheetSummary}>{node.summary || "No summary yet."}</Text>

      {related.length > 0 ? (
        <View style={styles.bonds}>
          <View style={styles.bondsHead}>
            <Link2 size={11} color={MUTED} strokeWidth={2} />
            <Text style={styles.bondsTitle}>BONDS · {related.length}</Text>
          </View>
          <View style={styles.bondsWrap}>
            {related.map((rel, ri) => {
              const rc = colorFor(rel, ri);
              return (
                <Pressable key={rel.id} onPress={() => onPickRelated(rel)} style={styles.bondChip}>
                  <View style={[styles.bondDot, { backgroundColor: rc }]} />
                  <Text style={styles.bondText} numberOfLines={1}>
                    {rel.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

function TypingDots() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, []);
  return (
    <View style={styles.typing}>
      {[0, 1, 2].map((i) => (
        <TypingDot key={i} phase={i} t={t} />
      ))}
    </View>
  );
}

function TypingDot({ phase, t }: { phase: number; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const shifted = (t.value + phase * 0.22) % 1;
    const wave = Math.sin(shifted * Math.PI);
    return { opacity: 0.35 + wave * 0.55, transform: [{ translateY: -wave * 3 }] };
  });
  return <Animated.View style={[styles.typingDot, style]} />;
}

function NodeCard({ node, index }: { node: MapNode; index: number }) {
  const accent = index % 2 ? CYAN : VIOLET;
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * 55).duration(500)}
      style={styles.nodeCard}
    >
      <LinearGradient
        colors={[`${accent}0f`, "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.nodeHead}>
        <View style={[styles.nodeDot, { backgroundColor: accent, shadowColor: accent }]} />
        <Text style={styles.nodeLabel} numberOfLines={2}>
          {node.label}
        </Text>
        {node.aiGenerated ? (
          <View style={[styles.aiBadge, { borderColor: `${accent}38`, backgroundColor: `${accent}1a` }]}>
            <Sparkles size={11} color={accent} strokeWidth={2} />
          </View>
        ) : null}
      </View>
      {node.summary ? <Text style={styles.nodeSummary}>{node.summary}</Text> : null}
    </Animated.View>
  );
}

function LoadingView() {
  const orbit = useSharedValue(0);
  const breathe = useSharedValue(0);
  useEffect(() => {
    orbit.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1, false);
    breathe.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, []);
  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.9 + breathe.value * 0.2 }],
    opacity: 0.7 + breathe.value * 0.3,
  }));
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${orbit.value * 360}deg` }] }));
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

export default function MapDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [map, setMap] = useState<MapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("nodes");
  const [graphMode, setGraphMode] = useState<GraphMode>("orbital");
  const [selectedNode, setSelectedNode] = useState<MapNode | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const sendScale = useSharedValue(1);

  const loadMap = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const d = await getMap(id);
      setMap(d?.map ?? null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't load this map.");
    } finally {
      setLoading(false);
    }
  };

  const refreshMap = async () => {
    try {
      const d = await getMap(id);
      setMap(d?.map ?? null);
    } catch {
    }
  };

  useEffect(() => {
    loadMap();
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setHistoryLoading(true);
      try {
        const list = await getThreads(id);
        const latest = list?.threads?.[0];

        if (latest) {
          if (cancelled) return;
          setThreadId(latest.id);
          const d = await getThreadMessages(latest.id);
          if (!cancelled) {
            setMessages(
              (d?.messages ?? []).map((m) => ({ role: m.role, content: m.content })),
            );
          }
        } else if (!cancelled) {
          setThreadId(null);
          setMessages([]);
        }
      } catch {
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const openThread = async (nextId: string) => {
    setDrawerOpen(false);
    if (nextId === threadId) return;
    setThreadId(nextId);
    setHistoryLoading(true);
    setMessages([]);
    try {
      const d = await getThreadMessages(nextId);
      setMessages((d?.messages ?? []).map((m) => ({ role: m.role, content: m.content })));
    } catch {
    } finally {
      setHistoryLoading(false);
    }
  };

  const startedThread = (newId: string) => {
    setDrawerOpen(false);
    setThreadId(newId);
    setMessages([]);
  };

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setChatLoading(true);

    let activeThread = threadId;
    if (!activeThread) {
      try {
        const created = await createThread(id);
        activeThread = created.thread.id;
        setThreadId(activeThread);
      } catch {
      }
    }

    let text = "";
    const nodeLabels = (map?.nodes ?? []).map((n) => n.label);
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    if (activeThread) {
      saveThreadMessage(activeThread, "user", trimmed).catch(() => {});
    }

    try {
      await streamChat({
        messages: [...messages, userMsg],
        mapTitle: map?.title ?? "",
        nodeLabels,
        onChunk: (chunk) => {
          text += chunk;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: "assistant", content: text };
            return updated;
          });
          scrollRef.current?.scrollToEnd({ animated: true });
        },
      });

      if (text.trim() && activeThread) {
        saveThreadMessage(activeThread, "assistant", text).catch(() => {});
      }
    } catch (e) {
      const detail =
        e instanceof Error && e.message ? e.message : "Try asking again.";
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: `That response didn't come through. ${detail}`,
        };
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  const sendAnim = useAnimatedStyle(() => ({ transform: [{ scale: sendScale.value }] }));
  const canSend = !!input.trim() && !chatLoading;

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <LoadingView />
      </>
    );
  }

  const nodes = map?.nodes ?? [];
  const edges = map?.edges ?? [];
  const collaborators = map?.collaborators ?? [];

  const relatedNodes = (() => {
    if (!selectedNode) return [];
    const ids = new Set<string>();
    edges.forEach((e) => {
      if (e.sourceNodeId === selectedNode.id) ids.add(e.targetNodeId);
      if (e.targetNodeId === selectedNode.id) ids.add(e.sourceNodeId);
    });
    return nodes.filter((n) => ids.has(n.id));
  })();

  const selectedIndex = selectedNode ? nodes.findIndex((n) => n.id === selectedNode.id) : -1;

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <AuthBackdrop tint="violet" />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <ArrowLeft size={20} color={FAINT} strokeWidth={2.2} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {map?.title ?? "Untitled map"}
        </Text>
        <Pressable onPress={() => router.push(`/(tabs)/study`)} hitSlop={10} style={styles.studyBtn}>
          <BookOpen size={16} color={VIOLET} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.tabBar}>
        {(["nodes", "graph", "chat", "people"] as const).map((t) => {
          const active = tab === t;
          const label =
            t === "nodes"
              ? "Concepts"
              : t === "graph"
                ? "Graph"
                : t === "chat"
                  ? "Tutor"
                  : "People";
          return (
            <Pressable
              key={t}
              onPress={() => {
                setTab(t);
                if (t !== "graph") setSelectedNode(null);
              }}
              style={styles.tabWrap}
            >
              <View style={[styles.tab, active && styles.tabActive]}>
                {active ? (
                  <LinearGradient
                    colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.06)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {loadError ? (
        <Animated.View entering={FadeIn.duration(300)} style={styles.errorBox}>
          <AlertCircle size={17} color="#fca5a5" strokeWidth={2} />
          <View style={styles.flex}>
            <Text style={styles.errorTitle}>Couldn&apos;t load this map</Text>
            <Text style={styles.errorBody}>{loadError}</Text>
          </View>
          <Pressable onPress={loadMap} hitSlop={8} style={styles.retry}>
            <RotateCw size={15} color="#fca5a5" strokeWidth={2} />
          </Pressable>
        </Animated.View>
      ) : null}

      {tab === "nodes" ? (
        <ScrollView
          contentContainerStyle={[styles.nodesScroll, { paddingBottom: insets.bottom + 32 }]}
          showsVerticalScrollIndicator={false}
        >
          {!loadError && nodes.map((node, i) => <NodeCard key={node.id} node={node} index={i} />)}

          {!loadError && nodes.length === 0 ? (
            <Animated.View entering={FadeIn.delay(120).duration(500)} style={styles.empty}>
              <View style={styles.emptyIcon}>
                <LinearGradient
                  colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
              </View>
              <Text style={styles.emptyTitle}>No concepts yet</Text>
              <Text style={styles.emptyBody}>
                Add nodes to this map on the web app, then they&apos;ll show up here to review.
              </Text>
            </Animated.View>
          ) : null}
        </ScrollView>
      ) : null}

      {tab === "graph" ? (
        <View style={styles.flex}>
          {nodes.length === 0 ? (
            <View style={styles.centered}>
              <View style={styles.emptyIcon}>
                <LinearGradient
                  colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
                <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
              </View>
              <Text style={styles.emptyTitle}>Nothing to map yet</Text>
              <Text style={styles.emptyBody}>Add concepts to see them orbit here.</Text>
            </View>
          ) : (
            <>
              <View style={styles.modeToggle}>
                {(["orbital", "network"] as const).map((m) => {
                  const active = graphMode === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => {
                        setGraphMode(m);
                        setSelectedNode(null);
                      }}
                      style={[styles.modeBtn, active && styles.modeBtnActive]}
                    >
                      <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                        {m === "orbital" ? "Orbital" : "Network"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.graphHint}>
                <Text style={styles.graphHintText}>
                  {graphMode === "orbital"
                    ? "Drag to spin · tap a node to focus its bonds"
                    : "Drag to pan · pinch to zoom · tap a node"}
                </Text>
              </View>

              {graphMode === "orbital" ? (
                <RadialGraph
                  nodes={nodes}
                  edges={edges}
                  selectedId={selectedNode?.id ?? null}
                  onSelect={setSelectedNode}
                />
              ) : (
                <NetworkGraph
                  nodes={nodes}
                  edges={edges}
                  selectedId={selectedNode?.id ?? null}
                  onSelect={setSelectedNode}
                />
              )}
            </>
          )}

          {selectedNode ? (
            <NodeSheet
              node={selectedNode}
              index={selectedIndex}
              related={relatedNodes}
              onClose={() => setSelectedNode(null)}
              onPickRelated={(n) => setSelectedNode(n)}
              bottomInset={insets.bottom}
            />
          ) : null}
        </View>
      ) : null}

      <ChatThreadsDrawer
        visible={drawerOpen}
        mapId={id}
        activeThreadId={threadId}
        onClose={() => setDrawerOpen(false)}
        onSelect={openThread}
        onCreated={startedThread}
      />

      {tab === "people" ? (
        <CollaboratorsPanel
          mapId={id}
          mapTitle={map?.title}
          owner={map?.owner}
          collaborators={collaborators}
          isOwner={!!map?.isOwner}
          onInvited={refreshMap}
          bottomInset={insets.bottom}
        />
      ) : null}

      {tab === "chat" ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={insets.top + 90}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.chatScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.chatToolbar}>
              <Pressable
                onPress={() => setDrawerOpen(true)}
                hitSlop={8}
                style={styles.threadsBtn}
              >
                <PanelLeft size={13} color={VIOLET} strokeWidth={2} />
                <Text style={styles.threadsBtnText}>Conversations</Text>
              </Pressable>
            </View>

            {messages.length === 0 && !historyLoading ? (
              <Animated.View entering={FadeIn.delay(80).duration(500)} style={styles.chatEmpty}>
                <View style={styles.emptyIcon}>
                  <LinearGradient
                    colors={["rgba(167,139,250,0.16)", "rgba(34,211,238,0.04)"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Sparkles size={22} color={VIOLET} strokeWidth={1.6} />
                </View>
                <Text style={styles.emptyTitle}>Ask your tutor</Text>
                <Text style={styles.emptyBody}>
                  Ask anything about {map?.title ?? "this map"} — its concepts, connections, or where to
                  go deeper.
                </Text>
              </Animated.View>
            ) : null}

            {messages.map((msg, i) => {
              const isUser = msg.role === "user";
              const isLast = i === messages.length - 1;
              const streaming = !isUser && isLast && chatLoading && !msg.content;
              return (
                <Animated.View
                  key={i}
                  entering={FadeInDown.duration(320).easing(Easing.out(Easing.cubic))}
                  style={[styles.bubbleRow, isUser ? styles.rowRight : styles.rowLeft]}
                >
                  {isUser ? (
                    <View style={styles.userBubble}>
                      <LinearGradient
                        colors={[VIOLET, CYAN]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                      <Text style={styles.userText}>{msg.content}</Text>
                    </View>
                  ) : (
                    <View style={styles.aiBubble}>
                      {streaming ? (
                        <TypingDots />
                      ) : (
                        <MarkdownText color="#f4f0ff" size={14}>
                          {msg.content}
                        </MarkdownText>
                      )}
                    </View>
                  )}
                </Animated.View>
              );
            })}
          </ScrollView>

          <View style={[styles.composer, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.inputWrap}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Ask about a concept..."
                placeholderTextColor="rgba(196,181,253,0.4)"
                multiline
                style={styles.input}
              />
            </View>
            <Pressable
              onPress={send}
              disabled={!canSend}
              onPressIn={() => {
                if (canSend) sendScale.value = withSpring(0.9, { damping: 18, stiffness: 400 });
              }}
              onPressOut={() => {
                sendScale.value = withSpring(1, { damping: 14, stiffness: 300 });
              }}
            >
              <Animated.View
                style={[styles.sendBtn, sendAnim, !canSend && styles.sendIdle]}
              >
                {canSend ? (
                  <LinearGradient
                    colors={[VIOLET, CYAN]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}
                <ArrowUp
                  size={19}
                  color={canSend ? "#0a0118" : "rgba(196,181,253,0.55)"}
                  strokeWidth={2.8}
                />
              </Animated.View>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },

  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 16 },
  iconBtn: { padding: 2 },
  title: { flex: 1, color: "#f4f0ff", fontSize: 18, fontWeight: "700", letterSpacing: -0.4 },
  studyBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.28)",
    backgroundColor: "rgba(167,139,250,0.1)",
  },

  tabBar: { flexDirection: "row", gap: 6, paddingHorizontal: 20, marginBottom: 18 },
  tabWrap: { flex: 1 },
  tab: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    overflow: "hidden",
  },
  tabActive: { borderColor: "rgba(167,139,250,0.4)" },
  tabText: { color: MUTED, fontSize: 12.5, fontWeight: "600" },
  tabTextActive: { color: "#f4f0ff" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  errorTitle: { color: "#fca5a5", fontSize: 13, fontWeight: "600" },
  errorBody: { color: "rgba(252,165,165,0.75)", fontSize: 12, lineHeight: 17, marginTop: 2 },
  retry: { padding: 4 },

  nodesScroll: { paddingHorizontal: 20 },
  nodeCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 15,
    marginBottom: 10,
    overflow: "hidden",
  },
  nodeHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  nodeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    shadowOpacity: 0.9,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
  nodeLabel: { flex: 1, color: "#fff", fontSize: 14.5, fontWeight: "600", lineHeight: 20 },
  nodeSummary: { color: MUTED, fontSize: 12.5, lineHeight: 19, marginTop: 8, paddingLeft: 17 },

  graphArea: { width: "100%", position: "relative" },
  graphHint: { alignItems: "center", paddingVertical: 6 },
  graphHintText: { color: FAINT, fontSize: 11.5 },

  core: { position: "absolute", width: 46, height: 46, alignItems: "center", justifyContent: "center" },
  coreGlow: {
    position: "absolute",
    width: 84,
    height: 84,
    borderRadius: 999,
    shadowOpacity: 0.7,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
  },
  coreBall: { width: 46, height: 46, borderRadius: 999 },

  orbitDotWrap: { position: "absolute", width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  orbitGlow: { position: "absolute", width: 60, height: 60, borderRadius: 999 },
  orbitDot: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  orbitLabelWrap: { position: "absolute", width: 140, alignItems: "center" },
  orbitLabel: {
    color: "rgba(210,215,240,0.7)",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowRadius: 8,
  },
  orbitLabelFocused: { color: "#f2f4ff", fontSize: 12 },

  netLabel: {
    position: "absolute",
    width: 100,
    textAlign: "center",
    fontSize: 10,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowRadius: 6,
  },

  modeToggle: {
    flexDirection: "row",
    alignSelf: "center",
    marginBottom: 4,
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    gap: 3,
  },
  modeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 9,
  },
  modeBtnActive: { backgroundColor: "rgba(167,139,250,0.18)" },
  modeBtnText: { color: MUTED, fontSize: 12, fontWeight: "600" },
  modeBtnTextActive: { color: "#f4f0ff" },

  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(12,11,20,0.97)",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(124,156,255,0.22)",
    paddingHorizontal: 20,
    paddingTop: 20,
    overflow: "hidden",
  },
  sheetAccent: { position: "absolute", top: 0, left: 0, right: 0, height: 2 },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    minHeight: 24,
  },
  sheetClose: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: BORDER,
  },
  aiBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  aiBadgeText: { fontSize: 10, fontWeight: "600" },
  sheetTitle: { color: "#f2f4ff", fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
  sheetSummary: { color: "rgba(210,215,240,0.72)", fontSize: 13.5, lineHeight: 21, marginTop: 10 },

  bonds: { marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(124,156,255,0.12)" },
  bondsHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  bondsTitle: { color: MUTED, fontSize: 10, fontWeight: "700", letterSpacing: 1.4 },
  bondsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bondChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: "rgba(124,156,255,0.14)",
    maxWidth: "100%",
  },
  bondDot: { width: 6, height: 6, borderRadius: 3 },
  bondText: { color: "rgba(210,215,240,0.85)", fontSize: 11.5, fontWeight: "500", flexShrink: 1 },

  genWrap: { width: 96, height: 96, alignItems: "center", justifyContent: "center" },
  genRing: { position: "absolute", width: 96, height: 96 },
  genSat: { position: "absolute", width: 8, height: 8, borderRadius: 999 },
  genCore: { width: 40, height: 40, borderRadius: 999, overflow: "hidden" },

  chatScroll: { paddingHorizontal: 20, paddingBottom: 20, gap: 10, flexGrow: 1 },
  chatToolbar: { alignItems: "flex-start", marginBottom: 2 },
  threadsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.28)",
    backgroundColor: "rgba(124,58,237,0.1)",
  },
  threadsBtnText: { color: VIOLET, fontSize: 11.5, fontWeight: "600" },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.2)",
    backgroundColor: "rgba(248,113,113,0.06)",
  },
  clearBtnText: { color: "rgba(248,113,113,0.75)", fontSize: 11.5, fontWeight: "600" },
  chatEmpty: { alignItems: "center", marginTop: 48, paddingHorizontal: 16 },
  bubbleRow: { width: "100%" },
  rowRight: { alignItems: "flex-end" },
  rowLeft: { alignItems: "flex-start" },
  userBubble: {
    maxWidth: "82%",
    borderRadius: 18,
    borderBottomRightRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    overflow: "hidden",
  },
  userText: { color: "#0a0118", fontSize: 14, lineHeight: 20, fontWeight: "500" },
  aiBubble: {
    maxWidth: "86%",
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },
  aiText: { color: "#f4f0ff", fontSize: 14, lineHeight: 21 },
  typing: { flexDirection: "row", gap: 5, paddingVertical: 4 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: VIOLET },

  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    backgroundColor: "rgba(8,8,12,0.9)",
  },
  inputWrap: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.16)",
  },
  input: {
    color: "#fff",
    fontSize: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
    maxHeight: 110,
    lineHeight: 20,
    outlineWidth: 0,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: VIOLET,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  sendIdle: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.22)",
    shadowOpacity: 0,
    elevation: 0,
  },

  empty: { alignItems: "center", marginTop: 48, paddingHorizontal: 20 },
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
  emptyTitle: { color: "#f4f0ff", fontSize: 16, fontWeight: "700", marginBottom: 6 },
  emptyBody: { color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 20, maxWidth: 280 },
});