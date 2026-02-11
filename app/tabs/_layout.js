import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* auth screens */}
      <Stack.Screen name="auth/signin" />
      <Stack.Screen name="auth/signup" />

      {/* main app */}
      <Stack.Screen name="home" />
    </Stack>
  );
}