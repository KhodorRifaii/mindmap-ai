import { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FileText, Upload, X, AlertCircle, Check, Link2 } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import {
  generateMapFromFile,
  generateMapFromYoutube,
  isYoutubeUrl,
  validateFile,
  type PickedFile,
  type GenerationStage,
} from "@/lib/mapGeneration";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

const STAGE_LABEL: Record<GenerationStage, string> = {
  creating: "Creating your map",
  uploading: "Uploading document",
  extracting: "Reading the text",
  generating: "Extracting concepts with AI",
  done: "Done",
};

function humanSize(bytes?: number | null) {
  if (typeof bytes !== "number") return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadSheet({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (mapId: string) => void;
}) {
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<"file" | "youtube">("file");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [file, setFile] = useState<PickedFile | null>(null);
  const [title, setTitle] = useState("");
  const [titleEdited, setTitleEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<GenerationStage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setMode("file");
    setYoutubeUrl("");
    setFile(null);
    setTitle("");
    setTitleEdited(false);
    setBusy(false);
    setStage(null);
    setError(null);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const pick = async () => {
    setError(null);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "text/plain",
          "text/markdown",
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (res.canceled || !res.assets?.length) return;

      const picked: PickedFile = {
        uri: res.assets[0].uri,
        name: res.assets[0].name,
        mimeType: res.assets[0].mimeType,
        size: res.assets[0].size,
      };

      const invalid = validateFile(picked);
      if (invalid) {
        setError(invalid);
        return;
      }

      setFile(picked);
      if (!titleEdited) {
        setTitle(picked.name.replace(/\.[^.]+$/, ""));
      }
    } catch {
      setError("Couldn't open the file picker. Try again.");
    }
  };

  const canSubmit =
    mode === "file" ? !!file : isYoutubeUrl(youtubeUrl);

  const submit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { mapId } =
        mode === "file"
          ? await generateMapFromFile(file!, title, setStage)
          : await generateMapFromYoutube(youtubeUrl, title, setStage);
      reset();
      onCreated(mapId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't generate the map.");
      setStage(null);
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={close}
statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.grabber} />

            <View style={styles.headRow}>
              <Text style={styles.h2}>New map from a document</Text>
              <Pressable onPress={close} hitSlop={10} disabled={busy}>
                <X size={18} color={busy ? FAINT : MUTED} strokeWidth={2} />
              </Pressable>
            </View>

            <Text style={styles.sub}>
              Upload a PDF, Word, Markdown, or text file and we&apos;ll turn it
              into a knowledge graph.
            </Text>

            {busy ? (
              <Animated.View entering={FadeIn.duration(240)} style={styles.progress}>
                <ActivityIndicator color={VIOLET} />
                <Text style={styles.progressText}>
                  {stage ? STAGE_LABEL[stage] : "Working"}
                </Text>
                <Text style={styles.progressHint}>
                  This can take up to a minute for long documents.
                </Text>
              </Animated.View>
            ) : (
              <>
                <View style={styles.tabRow}>
                  <Pressable
                    onPress={() => { setMode("file"); setError(null); }}
                    style={[styles.tab, mode === "file" && styles.tabActive]}
                  >
                    <Upload size={14} color={mode === "file" ? "#c4b5fd" : FAINT} strokeWidth={2} />
                    <Text style={[styles.tabText, mode === "file" && styles.tabTextActive]}>File</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => { setMode("youtube"); setError(null); }}
                    style={[styles.tab, mode === "youtube" && styles.tabActive]}
                  >
                    <Link2 size={14} color={mode === "youtube" ? "#c4b5fd" : FAINT} strokeWidth={2} />
                    <Text style={[styles.tabText, mode === "youtube" && styles.tabTextActive]}>YouTube</Text>
                  </Pressable>
                </View>

                {mode === "file" ? (
                <Pressable onPress={pick} style={styles.dropzone}>
                  {file ? (
                    <View style={styles.fileRow}>
                      <View style={styles.fileIcon}>
                        <FileText size={18} color={CYAN} strokeWidth={2} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.fileName} numberOfLines={1}>
                          {file.name}
                        </Text>
                        <Text style={styles.fileMeta}>
                          {humanSize(file.size)} · tap to change
                        </Text>
                      </View>
                      <Check size={16} color="#4ade80" strokeWidth={2.4} />
                    </View>
                  ) : (
                    <View style={styles.dropInner}>
                      <View style={styles.dropIcon}>
                        <Upload size={20} color={VIOLET} strokeWidth={1.8} />
                      </View>
                      <Text style={styles.dropTitle}>Choose a file</Text>
                      <Text style={styles.dropHint}>
                        PDF, DOCX, MD or TXT · up to 8 MB
                      </Text>
                    </View>
                  )}
                </Pressable>
                ) : (
                  <View style={styles.ytBox}>
                    <Text style={styles.label}>YouTube link</Text>
                    <TextInput
                      value={youtubeUrl}
                      onChangeText={(t) => {
                        setYoutubeUrl(t);
                        if (!titleEdited && isYoutubeUrl(t)) setTitle("YouTube video");
                      }}
                      placeholder="https://youtube.com/watch?v=..."
                      placeholderTextColor="rgba(196,181,253,0.25)"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      style={styles.input}
                    />
                    <Text style={styles.ytHint}>
                      The video needs captions available.
                    </Text>
                  </View>
                )}

                {(mode === "file" ? !!file : isYoutubeUrl(youtubeUrl)) ? (
                  <Animated.View entering={FadeInDown.duration(300)}>
                    <Text style={styles.label}>Map title</Text>
                    <TextInput
                      value={title}
                      onChangeText={(t) => {
                        setTitleEdited(true);
                        setTitle(t);
                      }}
                      placeholder="Untitled map"
                      placeholderTextColor="rgba(196,181,253,0.25)"
                      style={styles.input}
                      maxLength={100}
                    />
                  </Animated.View>
                ) : null}
              </>
            )}

            {error ? (
              <Animated.View entering={FadeIn.duration(240)} style={styles.errorBox}>
                <AlertCircle size={15} color="#fca5a5" strokeWidth={2} />
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={!canSubmit || busy}
              style={[styles.cta, (!canSubmit || busy) && styles.ctaDisabled]}
            >
              <LinearGradient
                colors={[VIOLET, CYAN]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.ctaText}>
                {busy ? "Generating…" : "Generate map"}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(4,3,8,0.72)", justifyContent: "flex-end" },
  sheetWrap: { width: "100%" },
  sheet: {
    backgroundColor: "#0d0b16",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(139,92,246,0.2)",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: "rgba(196,181,253,0.2)",
    alignSelf: "center",
    marginBottom: 16,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  h2: { color: "#f4f0ff", fontSize: 18, fontWeight: "800", letterSpacing: -0.4 },
  sub: { color: MUTED, fontSize: 13, lineHeight: 19, marginBottom: 18 },

  tabRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
    paddingVertical: 10, borderRadius: 12, borderWidth: 1,
    borderColor: BORDER, backgroundColor: "rgba(255,255,255,0.02)",
  },
  tabActive: { borderColor: "rgba(167,139,250,0.5)", backgroundColor: "rgba(124,58,237,0.14)" },
  tabText: { color: "rgba(196,181,253,0.45)", fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#ddd6fe" },
  ytBox: { marginBottom: 14 },
  ytHint: { color: FAINT, fontSize: 11.5, marginTop: 8, lineHeight: 17 },
  dropzone: {
    borderWidth: 1,
    borderColor: "rgba(139,92,246,0.28)",
    borderStyle: "dashed",
    borderRadius: 16,
    backgroundColor: CARD,
    padding: 18,
    marginBottom: 14,
  },
  dropInner: { alignItems: "center", paddingVertical: 10 },
  dropIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(167,139,250,0.12)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.22)",
    marginBottom: 12,
  },
  dropTitle: { color: "#f0ebff", fontSize: 14.5, fontWeight: "700" },
  dropHint: { color: FAINT, fontSize: 12, marginTop: 5 },

  fileRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(34,211,238,0.1)",
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.22)",
  },
  fileName: { color: "#f0ebff", fontSize: 14, fontWeight: "600" },
  fileMeta: { color: FAINT, fontSize: 11.5, marginTop: 3 },

  label: {
    color: "rgba(196,181,253,0.6)",
    fontSize: 12.5,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: "#fff",
    fontSize: 14.5,
    marginBottom: 4,
    outlineWidth: 0,
  },

  progress: { alignItems: "center", paddingVertical: 30, gap: 12 },
  progressText: { color: "#f0ebff", fontSize: 14.5, fontWeight: "600" },
  progressHint: { color: FAINT, fontSize: 12, textAlign: "center" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.07)",
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  errorText: { color: "rgba(252,165,165,0.9)", fontSize: 12.5, flex: 1, lineHeight: 18 },

  cta: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginTop: 18,
  },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: "#0a0118", fontSize: 15, fontWeight: "800" },
});