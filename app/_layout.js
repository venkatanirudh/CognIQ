// app/_layout.js
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* tabs */}
      <Stack.Screen name="tabs" options={{ headerShown: false }} />
      {/* auth */}
      <Stack.Screen name="auth" options={{ headerShown: false }} />
      {/* visit */}
      <Stack.Screen name="visit" options={{ headerShown: false }} />
    </Stack>
  );
}