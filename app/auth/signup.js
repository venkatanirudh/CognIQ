// app/auth/signup.js
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { supabase } from "../../supabaseClient";

const COLORS = {
  brandBlue: "#1c4e80", // Brand Blue
  white: "#ffffff",
  lightSurface: "#f8f9fa",
  darkText: "#111827",
  interactiveBlue: "#3b82f6",
  blueHover: "#2563eb",
  destructiveRed: "#dc2626",
  successGreen: "#10b981",
  gray700: "#374151",
  gray500: "#6b7280",
  gray200: "#e5e7eb",
  gray100: "#f3f4f6",
};

export default function Signup() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = useMemo(() => {
    return (
      fullName.trim().length > 1 &&
      email.trim().includes("@") &&
      password.length >= 6 &&
      confirm === password &&
      !loading
    );
  }, [fullName, email, password, confirm, loading]);

  const onSignup = async () => {
    try {
      setError("");
      setLoading(true);

      const cleanEmail = email.trim().toLowerCase();

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });

      if (signUpError) throw signUpError;

      const needsEmailConfirm = !data?.session;

      if (needsEmailConfirm) {
        Alert.alert(
          "Check your email",
          "We sent you a confirmation link. Confirm your email, then sign in."
        );
      } else {
        Alert.alert("Account created", "You're signed in.");
      }

      router.replace("/auth/signin");
    } catch (e) {
      setError(e?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[COLORS.lightSurface, COLORS.white]}
      style={styles.bg}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.brand}>CognIQ</Text>
            <Text style={styles.tagline}>AI Medical Scribe</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Sign up to start your scribe</Text>

            {/* Full Name */}
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="person-outline"
                size={18}
                color={COLORS.gray700}
                style={styles.icon}
              />
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Dr. Jane Doe"
                placeholderTextColor={COLORS.gray500}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>

            {/* Email */}
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={COLORS.gray700}
                style={styles.icon}
              />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="doctor@hospital.com"
                placeholderTextColor={COLORS.gray500}
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            {/* Password */}
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={COLORS.gray700}
                style={styles.icon}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Create a password (min 6 chars)"
                placeholderTextColor={COLORS.gray500}
                style={styles.input}
                secureTextEntry={!showPw}
              />
              <TouchableOpacity
                onPress={() => setShowPw((s) => !s)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showPw ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={COLORS.gray700}
                />
              </TouchableOpacity>
            </View>

            {/* Confirm */}
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={COLORS.gray700}
                style={styles.icon}
              />
              <TextInput
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Re-enter password"
                placeholderTextColor={COLORS.gray500}
                style={styles.input}
                secureTextEntry={!showConfirm}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm((s) => !s)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showConfirm ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={COLORS.gray700}
                />
              </TouchableOpacity>
            </View>

            {!!error && <Text style={styles.errorText}>{error}</Text>}

            {/* Button */}
            <TouchableOpacity
              disabled={!canSubmit}
              style={[
                styles.primaryBtn,
                (!canSubmit || loading) && styles.primaryBtnDisabled,
              ]}
              onPress={onSignup}
            >
              <Text style={styles.primaryBtnText}>
                {loading ? "Creating..." : "Sign Up"}
              </Text>
            </TouchableOpacity>

            {/* Bottom link */}
            <View style={styles.bottomRow}>
              <Text style={styles.bottomText}>Already have an account?</Text>
              <TouchableOpacity onPress={() => router.push("/auth/signin")}>
                <Text style={styles.link}> Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* HIPAA pill */}
          <View style={styles.pill}>
            <View style={styles.dot} />
            <Text style={styles.pillText}>Secure & HIPAA Compliant</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.lightSurface },
  container: {
    padding: 20,
    paddingTop: 56,
    paddingBottom: 40,
    alignItems: "center",
    gap: 18,
  },
  header: { alignItems: "center", gap: 8, marginBottom: 6 },
  brand: { fontSize: 42, fontWeight: "800", color: COLORS.brandBlue },
  tagline: { fontSize: 16, color: COLORS.gray500 },

  card: {
    width: "100%",
    maxWidth: 520,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.darkText },
  subtitle: { marginTop: 6, marginBottom: 18, color: COLORS.gray500, fontSize: 15 },

  label: {
    color: COLORS.darkText,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 8,
    fontSize: 14,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, color: COLORS.darkText },
  eyeBtn: { padding: 6 },

  errorText: { color: COLORS.destructiveRed, marginTop: 10 },

  primaryBtn: {
    marginTop: 18,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.interactiveBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: { opacity: 0.45 },
  primaryBtnText: { color: COLORS.white, fontSize: 18, fontWeight: "800" },

  bottomRow: { flexDirection: "row", justifyContent: "center", marginTop: 14 },
  bottomText: { color: COLORS.gray500 },
  link: { color: COLORS.interactiveBlue, fontWeight: "800" },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.gray100,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  dot: { width: 10, height: 10, borderRadius: 10, backgroundColor: COLORS.successGreen },
  pillText: { color: COLORS.gray700, fontWeight: "700" },
});