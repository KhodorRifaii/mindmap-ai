import { View, Text, StyleSheet } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import SettingsScreen from "@/components/settings/SettingsScreen";
import { PRIVACY_SECTIONS, LAST_UPDATED } from "@/lib/legalContent";

const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";

export default function PrivacyPolicyScreen() {
  return (
    <SettingsScreen title="Privacy Policy" subtitle={`Last updated ${LAST_UPDATED}`}>
      <View style={{ gap: 22 }}>
        {PRIVACY_SECTIONS.map((s, i) => (
          <Animated.View
            key={s.heading}
            entering={FadeInDown.delay(60 + i * 45).duration(420)}
          >
            <Text style={styles.heading}>{s.heading}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </Animated.View>
        ))}
      </View>

      <Text style={styles.footer}>
        For privacy requests, contact us from Help &amp; support.
      </Text>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  heading: { color: "#f0ebff", fontSize: 15, fontWeight: "700", marginBottom: 8 },
  body: { color: MUTED, fontSize: 13.5, lineHeight: 21 },
  footer: { color: FAINT, fontSize: 12, marginTop: 30, lineHeight: 18 },
});