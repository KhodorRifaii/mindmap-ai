import { useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { UserPlus, Crown, Users } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import InviteSheet from "@/components/maps/InviteSheet";

const CARD = "rgba(255,255,255,0.035)";
const BORDER = "rgba(255,255,255,0.08)";
const MUTED = "rgba(196,181,253,0.42)";
const FAINT = "rgba(196,181,253,0.26)";
const VIOLET = "#a78bfa";
const CYAN = "#22d3ee";

export type Person = {
  id: string;
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
};

export type Collaborator = {
  role: string;
  userId: string;
  user?: Person | null;
};

function initialsFor(p?: Person | null): string {
  const source = p?.name || p?.email || "?";
  return source
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Avatar({ person, size = 38 }: { person?: Person | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const url = person?.avatarUrl;
  const show = !!url && !failed;

  return (
    <LinearGradient
      colors={[VIOLET, CYAN]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ padding: 1.5, borderRadius: 999 }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: 999,
          backgroundColor: "#16161f",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {show ? (
          <Image
            source={{ uri: url! }}
            onError={() => setFailed(true)}
            style={{ width: size, height: size }}
            resizeMode="cover"
          />
        ) : (
          <Text style={{ color: "#fff", fontSize: size * 0.36, fontWeight: "700" }}>
            {initialsFor(person)}
          </Text>
        )}
      </View>
    </LinearGradient>
  );
}

function PersonRow({
  person,
  roleLabel,
  isOwner,
  index,
}: {
  person?: Person | null;
  roleLabel: string;
  isOwner?: boolean;
  index: number;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(60 + index * 55).duration(430)}
      style={styles.row}
    >
      <Avatar person={person} />

      <View style={styles.flex}>
        <Text style={styles.name} numberOfLines={1}>
          {person?.name || person?.email || "Unknown user"}
        </Text>
        {person?.email && person?.name ? (
          <Text style={styles.email} numberOfLines={1}>
            {person.email}
          </Text>
        ) : null}
      </View>

      <View style={[styles.roleChip, isOwner && styles.roleChipOwner]}>
        {isOwner ? <Crown size={11} color="#fbbf24" strokeWidth={2.2} /> : null}
        <Text style={[styles.roleText, isOwner && styles.roleTextOwner]}>{roleLabel}</Text>
      </View>
    </Animated.View>
  );
}

export default function CollaboratorsPanel({
  mapId,
  mapTitle,
  owner,
  collaborators,
  isOwner,
  onInvited,
  bottomInset,
}: {
  mapId: string;
  mapTitle?: string;
  owner?: Person | null;
  collaborators: Collaborator[];
  isOwner: boolean;
  onInvited: () => void;
  bottomInset: number;
}) {
  const [inviteOpen, setInviteOpen] = useState(false);

  const total = collaborators.length;

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomInset + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {isOwner ? (
          <Animated.View entering={FadeInDown.duration(450)}>
            <Pressable onPress={() => setInviteOpen(true)} style={styles.inviteBtn}>
              <LinearGradient
                colors={[VIOLET, CYAN]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <UserPlus size={16} color="#0a0118" strokeWidth={2.4} />
              <Text style={styles.inviteBtnText}>Invite a collaborator</Text>
            </Pressable>
          </Animated.View>
        ) : null}

        <Text style={styles.sectionLabel}>
          {total > 0 ? `PEOPLE · ${total + 1}` : "PEOPLE"}
        </Text>

        <View style={styles.group}>
          <PersonRow person={owner} roleLabel="Owner" isOwner index={0} />

          {collaborators.map((c, i) => (
            <PersonRow
              key={c.userId}
              person={c.user}
              roleLabel={c.role === "EDITOR" ? "Can edit" : "Can view"}
              index={i + 1}
            />
          ))}
        </View>

        {total === 0 ? (
          <Animated.View entering={FadeIn.delay(160).duration(450)} style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Users size={20} color={VIOLET} strokeWidth={1.7} />
            </View>
            <Text style={styles.emptyTitle}>Just you so far</Text>
            <Text style={styles.emptyBody}>
              {isOwner
                ? "Invite someone by email and they'll be able to open this map."
                : "Only the owner can invite people to this map."}
            </Text>
          </Animated.View>
        ) : null}
      </ScrollView>

      <InviteSheet
        visible={inviteOpen}
        mapId={mapId}
        mapTitle={mapTitle}
        onClose={() => {
          setInviteOpen(false);
          onInvited();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  inviteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 26,
  },
  inviteBtnText: { color: "#0a0118", fontSize: 14.5, fontWeight: "800" },

  sectionLabel: {
    color: FAINT,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 10,
    marginLeft: 4,
  },
  group: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  name: { color: "#fff", fontSize: 14, fontWeight: "600" },
  email: { color: MUTED, fontSize: 12, marginTop: 2 },

  roleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: BORDER,
  },
  roleChipOwner: {
    backgroundColor: "rgba(251,191,36,0.1)",
    borderColor: "rgba(251,191,36,0.25)",
  },
  roleText: { color: MUTED, fontSize: 11, fontWeight: "600" },
  roleTextOwner: { color: "#fbbf24" },

  empty: { alignItems: "center", marginTop: 34, paddingHorizontal: 20 },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    marginBottom: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "rgba(167,139,250,0.08)",
  },
  emptyTitle: { color: "#f4f0ff", fontSize: 15.5, fontWeight: "700", marginBottom: 6 },
  emptyBody: { color: MUTED, fontSize: 13, textAlign: "center", lineHeight: 20, maxWidth: 280 },
});