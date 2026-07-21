import { useState } from "react";
import {
  View, Text, TextInput, Pressable, ScrollView, Alert, Image,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, router } from "expo-router";
import { ChevronLeft, Check, Camera } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { pickAvatar, uploadAvatar, saveAvatarUrl } from "@/lib/avatar";

const BG = "#08080c";
const CARD = "#111118";
const BORDER = "#1c1c28";
const MUTED = "#6b7280";
const VIOLET = "#7c3aed";
const CYAN = "#22d3ee";

export default function ProfileScreen() {
  const { user, setUser } = useAuthStore();
  const initialName = user?.user_metadata?.full_name ?? "";
  const email = user?.email ?? "";

  const [name, setName] = useState(initialName);
  const [focused, setFocused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.user_metadata?.avatar_url ?? null,
  );
  const [uploading, setUploading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const initials = (name || email || "U")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const dirty = name.trim() !== initialName.trim() && name.trim().length > 0;

  const changePhoto = async () => {
    if (uploading || !user?.id) return;

    try {
      const image = await pickAvatar();
      if (!image) return;

      setUploading(true);
      setImageFailed(false);

      const publicUrl = await uploadAvatar(user.id, image);
      const updated = await saveAvatarUrl(publicUrl);

      setAvatarUrl(publicUrl);
      if (updated) setUser(updated);
    } catch (e) {
      Alert.alert(
        "Couldn't update photo",
        e instanceof Error ? e.message : "Something went wrong. Try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!dirty) return;
    setSaving(true);
    const { data, error } = await supabase.auth.updateUser({
      data: { full_name: name.trim() },
    });
    setSaving(false);

    if (error) {
      Alert.alert("Couldn't save", error.message);
      return;
    }
    if (data.user) setUser(data.user);
    Alert.alert("Saved", "Your profile has been updated.");
    router.back();
  };

  const showImage = !!avatarUrl && !imageFailed;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Profile",
          headerStyle: { backgroundColor: BG },
          headerTintColor: "#fff",
          headerShadowVisible: false,
          headerLeft: () => (
            <Pressable onPress={() => router.back()} hitSlop={10} style={{ marginRight: 8 }}>
              <ChevronLeft size={24} color="#fff" />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: BG }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 28 }}>
          <View style={{ alignItems: "center", marginBottom: 32 }}>
            <Pressable onPress={changePhoto} disabled={uploading}>
              <LinearGradient
                colors={[VIOLET, CYAN]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ padding: 2.5, borderRadius: 44 }}
              >
                <View style={{
                  width: 84, height: 84, borderRadius: 42, backgroundColor: "#16161f",
                  alignItems: "center", justifyContent: "center", overflow: "hidden",
                }}>
                  {showImage ? (
                    <Image
                      source={{ uri: avatarUrl! }}
                      onError={() => setImageFailed(true)}
                      style={{ width: 84, height: 84 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={{ color: "#fff", fontSize: 30, fontWeight: "700", letterSpacing: 0.5 }}>
                      {initials}
                    </Text>
                  )}

                  {uploading ? (
                    <View style={{
                      position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
                      backgroundColor: "rgba(8,8,12,0.62)",
                      alignItems: "center", justifyContent: "center",
                    }}>
                      <ActivityIndicator color="#fff" />
                    </View>
                  ) : null}
                </View>
              </LinearGradient>

              <View style={{
                position: "absolute", right: -2, bottom: -2,
                width: 30, height: 30, borderRadius: 15,
                backgroundColor: "#16161f",
                borderWidth: 2, borderColor: BG,
                alignItems: "center", justifyContent: "center",
              }}>
                <Camera size={14} color={CYAN} strokeWidth={2.2} />
              </View>
            </Pressable>

            <Pressable onPress={changePhoto} disabled={uploading} hitSlop={8}>
              <Text style={{
                color: uploading ? MUTED : "#a78bfa",
                fontSize: 13, fontWeight: "600", marginTop: 14,
              }}>
                {uploading ? "Uploading…" : showImage ? "Change photo" : "Add a photo"}
              </Text>
            </Pressable>
          </View>

          <Text style={{ color: MUTED, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 10, marginLeft: 4 }}>
            DISPLAY NAME
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Your name"
            placeholderTextColor="#4b5563"
            autoCapitalize="words"
            style={{
              backgroundColor: CARD, borderRadius: 14, borderWidth: 1,
              borderColor: focused ? VIOLET : BORDER,
              paddingHorizontal: 16, paddingVertical: 14,
              color: "#fff", fontSize: 15, marginBottom: 24, outlineWidth: 0,
            }}
          />

          <Text style={{ color: MUTED, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 10, marginLeft: 4 }}>
            EMAIL
          </Text>
          <View style={{
            backgroundColor: "#0e0e15", borderRadius: 14, borderWidth: 1, borderColor: BORDER,
            paddingHorizontal: 16, paddingVertical: 14, marginBottom: 8,
          }}>
            <Text style={{ color: MUTED, fontSize: 15 }}>{email}</Text>
          </View>
          <Text style={{ color: "#3f3f50", fontSize: 12, marginLeft: 4, marginBottom: 32 }}>
            Your email is used to sign in and can&apos;t be changed here.
          </Text>

          <Pressable onPress={save} disabled={!dirty || saving} style={{ opacity: dirty && !saving ? 1 : 0.5 }}>
            <LinearGradient
              colors={[VIOLET, CYAN]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={{ borderRadius: 14, padding: 16, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 }}
            >
              {saving
                ? <ActivityIndicator color="#0a0118" size="small" />
                : <Check size={18} color="#0a0118" />}
              <Text style={{ color: "#0a0118", fontSize: 15, fontWeight: "700" }}>
                {saving ? "Saving…" : "Save changes"}
              </Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}