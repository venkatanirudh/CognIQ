// app/auth/secureSession.js
import * as SecureStore from "expo-secure-store";

const KEY = "supabase_session_v2"; // bump key so you don't read old bad data

export const saveSupabaseSession = async (session) => {
  try {
    if (!session?.access_token || !session?.refresh_token) return;

    // Store only what Face ID restore needs (small + reliable)
    const payload = {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at ?? null,
      token_type: session.token_type ?? "bearer",
    };

    await SecureStore.setItemAsync(KEY, JSON.stringify(payload));
  } catch (e) {
    console.log("SecureStore saveSupabaseSession error:", e?.message || e);
  }
};

export const getSupabaseSession = async () => {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.log("SecureStore getSupabaseSession error:", e?.message || e);
    return null;
  }
};

export const clearSupabaseSession = async () => {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch (e) {
    console.log("SecureStore clearSupabaseSession error:", e?.message || e);
  }
};