import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";

export const PUSH_SUPPORTED = Platform.OS === "ios" || Platform.OS === "android";

const REMINDER_ID = "daily-study-reminder";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function ensurePermission(): Promise<boolean> {
  if (!Device.isDevice) return false;

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  return status === "granted";
}

async function ensureChannel(id: string, name: string) {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(id, {
    name,
    importance: Notifications.AndroidImportance.DEFAULT,
    lightColor: "#a78bfa",
  });
}

function projectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    undefined
  );
}

export async function registerForPushNotifications(): Promise<string | null> {
  if (!PUSH_SUPPORTED) return null;
  if (!Device.isDevice) return null;

  try {
    await ensureChannel("default", "Default");

    const granted = await ensurePermission();
    if (!granted) return null;

    const id = projectId();
    const token = await Notifications.getExpoPushTokenAsync(
      id ? { projectId: id } : undefined,
    );
    return token.data ?? null;
  } catch {
    return null;
  }
}

export async function scheduleDailyReminder(
  hour: number,
  minute: number,
  body: string,
): Promise<string | null> {
  const granted = await ensurePermission();
  if (!granted) return null;

  await ensureChannel("study-reminders", "Study reminders");
  await cancelDailyReminder();

  return Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: "Time to review 🎖️",
      body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === "android" ? "study-reminders" : undefined,
    },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  } catch {
  }
}

export async function getScheduledReminders() {
  return Notifications.getAllScheduledNotificationsAsync();
}