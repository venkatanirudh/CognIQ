// app/auth/signin.js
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
  brandBlue: "#1c4e80",
  white: "#ffffff",
  lightSurface: "#f8f9fa",
  darkText: "#111827",
  interactiveBlue: "#3b82f6",
  destructiveRed: "#dc2626",
  successGreen: "#10b981",
  gray700: "#374151",
  gray500: "#6b7280",
  gray200: "#e5e7eb",
  gray100: "#f3f4f6",
};

export default function SignIn() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = useMemo(() => {
    return email.trim().includes("@") && password.length >= 6 && !loading;
  }, [email, password, loading]);

  const onSignIn = async () => {
    try {
      setError("");
      setLoading(true);

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) throw signInError;

      if (!data?.session) {
        Alert.alert(
          "Sign-in issue",
          "No session returned. If email confirmation is enabled, confirm your email first."
        );
        return;
      }

      router.replace("/tabs/home");
    } catch (e) {
      setError(e?.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[COLORS.lightSurface, COLORS.white]} style={styles.bg}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.brand}>CognIQ</Text>
            <Text style={styles.tagline}>AI Medical Scribe</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to continue to your scribe</Text>

            {/* Email */}
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color={COLORS.gray500} style={styles.icon} />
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
            <Text style={[styles.label, { marginTop: 18 }]}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={COLORS.gray500}
                style={styles.icon}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.gray500}
                style={styles.input}
                secureTextEntry={!showPw}
              />
              <TouchableOpacity onPress={() => setShowPw((s) => !s)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPw ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={COLORS.gray500}
                />
              </TouchableOpacity>
            </View>

            {/* Forgot password */}
            <TouchableOpacity
              onPress={() => Alert.alert("Forgot password", "We’ll wire this next.")}
              style={styles.forgotWrap}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {!!error && <Text style={styles.errorText}>{error}</Text>}

            {/* Button */}
            <TouchableOpacity
              disabled={!canSubmit}
              style={[styles.primaryBtn, (!canSubmit || loading) && styles.primaryBtnDisabled]}
              onPress={onSignIn}
              activeOpacity={0.9}
            >
              <Text style={styles.primaryBtnText}>{loading ? "Signing in..." : "Sign In"}</Text>
            </TouchableOpacity>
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
  bg: { flex: 1 },

  container: {
    paddingHorizontal: 20,
    paddingTop: 64,
    paddingBottom: 40,
    alignItems: "center",
  },

  header: {
    alignItems: "center",
    marginBottom: 28,
  },
  brand: { fontSize: 44, fontWeight: "900", color: COLORS.brandBlue },
  tagline: { marginTop: 8, fontSize: 16, color: COLORS.gray500 },

  card: {
    width: "100%",
    maxWidth: 520,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    shadowColor: "#000",
    shadowOpacity: 0.10,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 5,
  },

  title: { fontSize: 30, fontWeight: "900", color: COLORS.darkText },
  subtitle: { marginTop: 8, marginBottom: 22, color: COLORS.gray500, fontSize: 15 },

  label: { color: COLORS.gray700, fontWeight: "700", marginBottom: 10, fontSize: 14 },

  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: 14,
    height: 54,
    paddingHorizontal: 14,
    backgroundColor: COLORS.white,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, fontSize: 16, color: COLORS.darkText },
  eyeBtn: { padding: 6 },

  forgotWrap: {
    marginTop: 12,
    alignSelf: "flex-end",
  },
  forgotText: {
    color: COLORS.interactiveBlue,
    fontWeight: "700",
  },

  errorText: { color: COLORS.destructiveRed, marginTop: 10 },

  primaryBtn: {
    marginTop: 18,
    height: 58,
    borderRadius: 16,
    backgroundColor: COLORS.interactiveBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: { opacity: 0.45 },
  primaryBtnText: { color: COLORS.white, fontSize: 18, fontWeight: "900" },

  pill: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: COLORS.gray100,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  dot: { width: 10, height: 10, borderRadius: 10, backgroundColor: COLORS.successGreen },
  pillText: { color: COLORS.gray700, fontWeight: "800" },
});