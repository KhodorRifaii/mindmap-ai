import * as ImagePicker from "expo-image-picker";
import { decode } from "base64-arraybuffer";
import { supabase } from "@/lib/supabase";

const BUCKET = "avatars";
const MAX_BYTES = 5 * 1024 * 1024;

export type PickedImage = {
  uri: string;
  base64: string;
  mimeType: string;
  extension: string;
};

function extensionFor(mimeType: string, uri: string): string {
  if (mimeType.includes("png")) return "png";
  if (mimeType.includes("webp")) return "webp";
  if (mimeType.includes("heic")) return "heic";
  if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return "jpg";

  const fromUri = uri.split("?")[0].split(".").pop()?.toLowerCase();
  if (fromUri && fromUri.length <= 4) return fromUri;

  return "jpg";
}

export async function pickAvatar(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      "We need permission to open your photos. You can enable it in your device settings.",
    );
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
    base64: true,
  });

  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];

  if (!asset.base64) {
    throw new Error("Couldn't read that image. Try a different one.");
  }

  if (typeof asset.fileSize === "number" && asset.fileSize > MAX_BYTES) {
    throw new Error("That image is larger than 5 MB. Try a smaller one.");
  }

  const mimeType = asset.mimeType ?? "image/jpeg";

  return {
    uri: asset.uri,
    base64: asset.base64,
    mimeType,
    extension: extensionFor(mimeType, asset.uri),
  };
}

export async function uploadAvatar(
  userId: string,
  image: PickedImage,
): Promise<string> {
  const path = `${userId}/avatar.${image.extension}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, decode(image.base64), {
      contentType: image.mimeType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "Couldn't upload that image.");
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function saveAvatarUrl(publicUrl: string) {
  const { data, error } = await supabase.auth.updateUser({
    data: { avatar_url: publicUrl },
  });

  if (error) {
    throw new Error(error.message || "Couldn't save your profile photo.");
  }

  return data.user;
}