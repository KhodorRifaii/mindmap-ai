import { useEffect } from "react";
import { Slot, Redirect, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { registerForPushNotifications } from "@/lib/notifications";

function RootNavigator() {
  const { user, loading } = useAuthStore();
  const segments = useSegments();

  const inAuthGroup = segments[0] === "(auth)";
  const onCallback = segments[0] === "auth" && segments[1] === "callback";

  // While auth state is resolving, or on the OAuth callback screen,
  // render the current route and let it settle — no redirect.
  if (loading || onCallback) {
    return <Slot />;
  }

  if (!user && !inAuthGroup) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user && inAuthGroup) {
    return <Redirect href="/(tabs)/dashboard" />;
  }

  return <Slot />;
}

export default function RootLayout() {
  const { setUser, setSession, setLoading } = useAuthStore();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    registerForPushNotifications();

    return () => subscription.unsubscribe();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <RootNavigator />
    </GestureHandlerRootView>
  );
}