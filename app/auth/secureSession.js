// app/auth/secureSession.js
import * as SecureStore from "expo-secure-store";

const KEY = "supabase_session_v2";

export const saveSupabaseSession = async (session) => {
  try {
    if (!session?.access_token || !session?.refresh_token) return;

    const payload = {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at ?? null,
      token_type: session.token_type ?? "bearer",
    };

    const raw = JSON.stringify(payload);
    await SecureStore.setItemAsync(KEY, raw);
    console.log("saveSupabaseSession: saved raw length:", raw.length);
  } catch (e) {
    console.log("SecureStore saveSupabaseSession error:", e?.message || e);
  }
};

export const getSupabaseSession = async () => {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    console.log("getSupabaseSession raw length:", raw?.length || 0);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.log("SecureStore getSupabaseSession error:", e?.message || e);
    return null;
  }
};

export const clearSupabaseSession = async () => {
  try {
    console.log("clearSupabaseSession: clearing now...");
    console.log(new Error("clearSupabaseSession stack").stack); // ✅ ALWAYS prints stack
    await SecureStore.deleteItemAsync(KEY);
    console.log("clearSupabaseSession: cleared");
  } catch (e) {
    console.log("SecureStore clearSupabaseSession error:", e?.message || e);
  }
};