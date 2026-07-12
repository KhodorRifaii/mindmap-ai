import { create } from "zustand";

interface UiState {
  sidebarOpen:    boolean;
  theme:          "light" | "dark" | "system";
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar:  () => void;
  setTheme:       (theme: "light" | "dark" | "system") => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen:    true,
  theme:          "system",
  setSidebarOpen: (open)  => set({ sidebarOpen: open }),
  toggleSidebar:  ()      => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setTheme:       (theme) => set({ theme }),
}));