import { Tabs } from "expo-router";
import {
  LayoutDashboard,
  Map,
  BookOpen,
  TrendingUp,
  History,
  Settings,
} from "lucide-react-native";

const TAB_COLOR   = "#7c3aed";
const INACT_COLOR = "#4b5563";
const BG          = "#0a0a0f";
const BORDER      = "#111118";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown:       false,
        tabBarActiveTintColor:   TAB_COLOR,
        tabBarInactiveTintColor: INACT_COLOR,
        tabBarStyle: {
          backgroundColor: BG,
          borderTopColor:  BORDER,
          borderTopWidth:  1,
          paddingBottom:   8,
          height:          60,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "500" },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Home",     tabBarIcon: ({ color }) => <LayoutDashboard size={22} color={color} /> }} />
      <Tabs.Screen name="maps"      options={{ title: "Maps",     tabBarIcon: ({ color }) => <Map             size={22} color={color} /> }} />
      <Tabs.Screen name="study"     options={{ title: "Study",    tabBarIcon: ({ color }) => <BookOpen        size={22} color={color} /> }} />
      <Tabs.Screen name="progress"  options={{ title: "Progress", tabBarIcon: ({ color }) => <TrendingUp      size={22} color={color} /> }} />
      <Tabs.Screen name="history"   options={{ title: "History",  tabBarIcon: ({ color }) => <History         size={22} color={color} /> }} />
      <Tabs.Screen name="settings"  options={{ title: "Settings", tabBarIcon: ({ color }) => <Settings        size={22} color={color} /> }} />
    </Tabs>
  );
}