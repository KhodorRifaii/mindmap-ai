import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "mm.onboarding.completed.v1";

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
      set({ hasSeen: v === "true", isHydrated: true });
    } catch {
      set({ hasSeen: false, isHydrated: true });
    }
  },

  complete: async () => {
    set({ hasSeen: true });
    try {
      await AsyncStorage.setItem(KEY, "true");
    } catch {
    }
  },

  reset: async () => {
    set({ hasSeen: false });
    await AsyncStorage.removeItem(KEY);
  },
}));