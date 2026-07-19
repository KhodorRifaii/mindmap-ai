import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Linking } from "react-native";
import { Mail, MessageSquare, ExternalLink, LifeBuoy } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import SettingsScreen from "@/components/settings/SettingsScreen";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";

const SUPPORT_EMAIL = "support@mindmapai.app";

const FAQS = [
  {
    q: "What file types can I upload?",
    a: "PDF, Word (.docx), Markdown and plain text, up to 8 MB. Older .doc files aren't supported — save them as .docx first.",
  },
  {
    q: "Why did my PDF fail to generate a map?",
    a: "Scanned or image-only PDFs have no selectable text, so there's nothing to extract. Try a text-based PDF, or one where you can highlight the words.",
  },
  {
    q: "Can I build a map from a YouTube video?",
    a: "Yes. Switch to the YouTube tab when creating a map and paste the link. The video needs captions available — most do, but some private or age-restricted ones don't.",
  },
  {
    q: "How do quizzes get generated?",
    a: "Flashcards are created from the concepts in your map. If a map has no flashcards yet, we generate a set the first time you start a quiz.",
  },
  {
    q: "Who can see my maps?",
    a: "Only you, unless you publish a map or invite a collaborator by email. Published maps can be viewed and forked by anyone.",
  },
  {
    q: "How do I delete a map?",
    a: "On the Maps screen, tap the trash icon on a card, or press and hold the card. You'll be asked to confirm.",
  },
];

function FaqItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <Animated.View entering={FadeInDown.delay(120 + index * 55).duration(430)}>
      <Pressable onPress={() => setOpen((v) => !v)} style={styles.faq}>
        <View style={styles.faqHead}>
          <Text style={styles.faqQ}>{q}</Text>
          <Text style={styles.faqToggle}>{open ? "−" : "+"}</Text>
        </View>
        {open ? <Text style={styles.faqA}>{a}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

export default function HelpScreen() {
  const emailUs = () => {
    Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("MindMap AI support")}`,
    ).catch(() => {});
  };

  return (
    <SettingsScreen title="Help & support" subtitle="Answers to common questions">
      <Animated.View entering={FadeInDown.duration(450)}>
        <Pressable onPress={emailUs} style={styles.contactCard}>
          <View style={styles.iconWrap}>
            <Mail size={16} color={VIOLET} strokeWidth={2} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.contactTitle}>Email support</Text>
            <Text style={styles.contactBody}>{SUPPORT_EMAIL}</Text>
          </View>
          <ExternalLink size={15} color={FAINT} strokeWidth={2} />
        </Pressable>
      </Animated.View>

      <Text style={styles.sectionLabel}>FREQUENTLY ASKED</Text>

      <View style={{ gap: 9 }}>
        {FAQS.map((f, i) => (
          <FaqItem key={f.q} q={f.q} a={f.a} index={i} />
        ))}
      </View>

      <Animated.View entering={FadeInDown.delay(520).duration(430)} style={styles.tipBox}>
        <LifeBuoy size={15} color={VIOLET} strokeWidth={2} />
        <Text style={styles.tipText}>
          Still stuck? Email us with the map name and what you were doing, and we&apos;ll take a look.
        </Text>
      </Animated.View>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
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
  contactTitle: { color: "#f0ebff", fontSize: 14, fontWeight: "700" },
  contactBody: { color: MUTED, fontSize: 12.5, marginTop: 3 },

  sectionLabel: {
    color: MUTED,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 26,
    marginBottom: 12,
  },

  faq: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 15,
  },
  faqHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  faqQ: { color: "#f0ebff", fontSize: 13.5, fontWeight: "600", flex: 1, lineHeight: 19 },
  faqToggle: { color: VIOLET, fontSize: 17, lineHeight: 19, fontWeight: "600" },
  faqA: { color: MUTED, fontSize: 12.5, lineHeight: 19, marginTop: 10 },

  tipBox: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    marginTop: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.18)",
    backgroundColor: "rgba(124,58,237,0.07)",
    padding: 14,
  },
  tipText: { color: MUTED, fontSize: 12.5, lineHeight: 19, flex: 1 },
});