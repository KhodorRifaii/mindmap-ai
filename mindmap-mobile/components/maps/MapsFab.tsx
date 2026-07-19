import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Plus } from "lucide-react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import UploadSheet from "@/components/maps/UploadSheet";

const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

export function MapsFab({ onCreated }: { onCreated: (id: string) => void }) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Animated.View
        entering={FadeIn.delay(300).duration(400)}
        style={[styles.fabWrap, { bottom: insets.bottom + 24 }]}
      >
        <Pressable onPress={() => setOpen(true)} style={styles.fab}>
          <LinearGradient
            colors={[VIOLET, CYAN]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Plus size={20} color="#0a0118" strokeWidth={2.8} />
          <Text style={styles.fabText}>New map</Text>
        </Pressable>
      </Animated.View>

      <UploadSheet
        visible={open}
        onClose={() => setOpen(false)}
        onCreated={(id) => {
          setOpen(false);
          onCreated(id);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fabWrap: { position: "absolute", right: 20 },
  fab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 50,
    paddingHorizontal: 20,
    borderRadius: 25,
    overflow: "hidden",
    shadowColor: VIOLET,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabText: { color: "#0a0118", fontSize: 14.5, fontWeight: "800" },
});