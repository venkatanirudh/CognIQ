// auth/biometricAuth.js
import * as LocalAuthentication from "expo-local-authentication";
import { supabase } from "../../supabaseClient";
import { getSupabaseSession } from "./secureSession";

export async function biometricSignInWithSupabase() {
  const session = await getSupabaseSession();
  if (!session?.refresh_token || !session?.access_token) {
    return { ok: false, reason: "no_saved_session" };
  }

  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (!hasHardware || !enrolled) return { ok: false, reason: "biometric_unavailable" };

  const auth = await LocalAuthentication.authenticateAsync({
    promptMessage: "Sign in with Face ID",
    fallbackLabel: "Use Passcode",
    cancelLabel: "Cancel",
    disableDeviceFallback: false,
  });

  if (!auth.success) return { ok: false, reason: "biometric_failed" };

  // Restore Supabase session
  const { data, error } = await supabase.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });

  if (error) return { ok: false, reason: "set_session_failed", error };

  return { ok: true, session: data.session };
}