// app/_layout.js
import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { supabase } from "../supabaseClient";
import { saveSupabaseSession } from "./auth/secureSession";

export default function RootLayout() {
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("Auth event:", event, "hasSession:", !!session);

      // ✅ Only save when we actually have a session
      if (session?.access_token && session?.refresh_token) {
        await saveSupabaseSession(session);
      }

      // ❌ Do NOT clear SecureStore here.
      // Supabase can emit SIGNED_OUT on cold start / dev reload / missing persisted session.
      // Clearing here breaks Face ID forever.
    });

    return () => sub?.subscription?.unsubscribe?.();
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="tabs" options={{ headerShown: false }} />
      <Stack.Screen name="auth" options={{ headerShown: false }} />
      <Stack.Screen name="visit" options={{ headerShown: false }} />
    </Stack>
  );
}