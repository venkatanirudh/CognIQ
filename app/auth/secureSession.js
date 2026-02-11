// app/auth/secureSession.js
import * as SecureStore from "expo-secure-store";

const KEY = "supabase_session_v1";

export const saveSupabaseSession = async (session) => {
  if (!session) return;
  await SecureStore.setItemAsync(KEY, JSON.stringify(session));
};

export const getSupabaseSession = async () => {
  const raw = await SecureStore.getItemAsync(KEY);
  return raw ? JSON.parse(raw) : null;
};

export const clearSupabaseSession = async () => {
  await SecureStore.deleteItemAsync(KEY);
};