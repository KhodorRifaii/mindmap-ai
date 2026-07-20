import { Text, View, StyleSheet } from "react-native";

type Segment = { text: string; bold: boolean; italic: boolean; code: boolean };

type Block =
  | { kind: "para"; segments: Segment[] }
  | { kind: "bullet"; segments: Segment[]; marker: string }
  | { kind: "heading"; segments: Segment[]; level: number };

function parseInline(raw: string): Segment[] {
  const segments: Segment[] = [];
  const pattern = /(\*\*\*.+?\*\*\*|\*\*.+?\*\*|__.+?__|\*[^*]+?\*|_[^_]+?_|`[^`]+?`)/g;

  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(raw)) !== null) {
    if (match.index > last) {
      segments.push({
        text: raw.slice(last, match.index),
        bold: false,
        italic: false,
        code: false,
      });
    }

    const token = match[0];

    if (token.startsWith("***") && token.endsWith("***")) {
      segments.push({ text: token.slice(3, -3), bold: true, italic: true, code: false });
    } else if (token.startsWith("**") && token.endsWith("**")) {
      segments.push({ text: token.slice(2, -2), bold: true, italic: false, code: false });
    } else if (token.startsWith("__") && token.endsWith("__")) {
      segments.push({ text: token.slice(2, -2), bold: true, italic: false, code: false });
    } else if (token.startsWith("`") && token.endsWith("`")) {
      segments.push({ text: token.slice(1, -1), bold: false, italic: false, code: true });
    } else {
      segments.push({ text: token.slice(1, -1), bold: false, italic: true, code: false });
    }

    last = match.index + token.length;
  }

  if (last < raw.length) {
    segments.push({ text: raw.slice(last), bold: false, italic: false, code: false });
  }

  if (segments.length === 0) {
    segments.push({ text: raw, bold: false, italic: false, code: false });
  }

  return segments;
}

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let buffer: string[] = [];

  const flush = () => {
    if (buffer.length === 0) return;
    const joined = buffer.join(" ").trim();
    if (joined) blocks.push({ kind: "para", segments: parseInline(joined) });
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      flush();
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flush();
      blocks.push({
        kind: "heading",
        level: heading[1].length,
        segments: parseInline(heading[2]),
      });
      continue;
    }

    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(trimmed);
    if (numbered) {
      flush();
      blocks.push({
        kind: "bullet",
        marker: `${numbered[1]}.`,
        segments: parseInline(numbered[2]),
      });
      continue;
    }

    const bulleted = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bulleted) {
      flush();
      blocks.push({
        kind: "bullet",
        marker: "•",
        segments: parseInline(bulleted[1]),
      });
      continue;
    }

    buffer.push(trimmed);
  }

  flush();
  return blocks;
}

function Segments({ segments, color }: { segments: Segment[]; color: string }) {
  return (
    <>
      {segments.map((seg, i) => (
        <Text
          key={i}
          style={[
            seg.bold && styles.bold,
            seg.italic && styles.italic,
            seg.code && styles.code,
            { color },
          ]}
        >
          {seg.text}
        </Text>
      ))}
    </>
  );
}

export default function MarkdownText({
  children,
  color = "#f4f0ff",
  size = 14,
}: {
  children: string;
  color?: string;
  size?: number;
}) {
  const blocks = parseBlocks(children ?? "");

  if (blocks.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {blocks.map((block, i) => {
        if (block.kind === "heading") {
          return (
            <Text
              key={i}
              style={[
                styles.line,
                styles.heading,
                { color, fontSize: size + (block.level === 1 ? 3 : 1) },
              ]}
            >
              <Segments segments={block.segments} color={color} />
            </Text>
          );
        }

        if (block.kind === "bullet") {
          return (
            <View key={i} style={styles.bulletRow}>
              <Text style={[styles.marker, { color, fontSize: size }]}>
                {block.marker}
              </Text>
              <Text style={[styles.line, styles.flex, { color, fontSize: size }]}>
                <Segments segments={block.segments} color={color} />
              </Text>
            </View>
          );
        }

        return (
          <Text key={i} style={[styles.line, { color, fontSize: size }]}>
            <Segments segments={block.segments} color={color} />
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  flex: { flex: 1 },
  line: { lineHeight: 21 },
  heading: { fontWeight: "700" },
  bold: { fontWeight: "700" },
  italic: { fontStyle: "italic" },
  code: {
    fontFamily: "monospace",
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  bulletRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  marker: { lineHeight: 21, minWidth: 18, fontWeight: "600" },
});