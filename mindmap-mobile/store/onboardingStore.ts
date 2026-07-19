import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "mm.onboarding.lastSeen.v2";

function today(): string {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

interface OnboardingState {
  hasSeen: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  complete: () => Promise<void>;
  reset: () => Promise<void>;
}

export const useOnboardingStore = create<OnboardingState>((set) => ({
  hasSeen: false,
  isHydrated: false,

  hydrate: async () => {
    try {
      const v = await AsyncStorage.getItem(KEY);
      set({ hasSeen: v === today(), isHydrated: true });
    } catch {
      set({ hasSeen: false, isHydrated: true });
    }
  },

  complete: async () => {
    set({ hasSeen: true });
    try {
      await AsyncStorage.setItem(KEY, today());
    } catch {
    }
  },

  reset: async () => {
    set({ hasSeen: false });
    await AsyncStorage.removeItem(KEY);
  },
}));