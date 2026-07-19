import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { Database, Download, Trash, Shield } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import SettingsScreen from "@/components/settings/SettingsScreen";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const RED = "#f87171";

const POINTS = [
  {
    Icon: Database,
    title: "What we store",
    body: "Your maps, the documents you upload, the nodes and connections we extract, and your quiz history. Documents are stored so you can re-generate a map without re-uploading.",
  },
  {
    Icon: Shield,
    title: "How it's protected",
    body: "Everything is scoped to your account. Maps are private unless you publish them, and only people you invite can open a shared map.",
  },
  {
    Icon: Download,
    title: "Getting it back",
    body: "You can export everything you've created as a single JSON file at any time, from Settings on the web app.",
  },
  {
    Icon: Trash,
    title: "Deleting it",
    body: "Deleting a map removes its nodes, connections, flashcards and quiz history. Deleting your account removes all of it permanently.",
  },
];

export default function PrivacyDataScreen() {
  const [busy, setBusy] = useState(false);

  const confirmDelete = () => {
    Alert.alert(
      "Delete your account?",
      "This permanently removes your account, every map, and all your quiz history. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue on web",
          style: "destructive",
          onPress: () => {
            setBusy(true);
            setTimeout(() => setBusy(false), 600);
          },
        },
      ],
    );
  };

  return (
    <SettingsScreen
      title="Privacy & data"
      subtitle="How we handle the things you upload"
    >
      <View style={{ gap: 10 }}>
        {POINTS.map(({ Icon, title, body }, i) => (
          <Animated.View
            key={title}
            entering={FadeInDown.delay(80 + i * 70).duration(450)}
            style={styles.card}
          >
            <View style={styles.iconWrap}>
              <Icon size={16} color={VIOLET} strokeWidth={2} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>{title}</Text>
              <Text style={styles.cardBody}>{body}</Text>
            </View>
          </Animated.View>
        ))}
      </View>

      <Animated.View entering={FadeInDown.delay(420).duration(450)} style={styles.dangerBox}>
        <Text style={styles.dangerTitle}>Delete account</Text>
        <Text style={styles.dangerBody}>
          Account deletion is handled on the web app so we can confirm it properly.
        </Text>
        <Pressable onPress={confirmDelete} disabled={busy} style={styles.dangerBtn}>
          {busy ? (
            <ActivityIndicator color={RED} size="small" />
          ) : (
            <Text style={styles.dangerBtnText}>Delete my account</Text>
          )}
        </Pressable>
      </Animated.View>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    flexDirection: "row",
    gap: 13,
    backgroundColor: CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 15,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(167,139,250,0.1)",
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.2)",
  },
  cardTitle: { color: "#f0ebff", fontSize: 14, fontWeight: "700", marginBottom: 5 },
  cardBody: { color: MUTED, fontSize: 12.5, lineHeight: 19 },

  dangerBox: {
    marginTop: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.06)",
    padding: 16,
  },
  dangerTitle: { color: RED, fontSize: 14, fontWeight: "700", marginBottom: 5 },
  dangerBody: { color: "rgba(252,165,165,0.6)", fontSize: 12.5, lineHeight: 18, marginBottom: 14 },
  dangerBtn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.3)",
    borderRadius: 11,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  dangerBtnText: { color: RED, fontSize: 13, fontWeight: "600" },
});