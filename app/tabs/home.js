import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { supabase } from "../../supabaseClient";

const COLORS = {
  brandBlue: "#1c4e80",
  white: "#ffffff",
  lightSurface: "#f8f9fa",
  darkText: "#111827",
  interactiveBlue: "#3b82f6",
  gray700: "#374151",
  gray500: "#6b7280",
  gray200: "#e5e7eb",
  gray100: "#f3f4f6",
};

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [active, setActive] = useState("today"); // today | all
  const [q, setQ] = useState("");

  // ✅ KEEP ONLY THIS ONE
  const onLogout = async () => {
    try {
      await supabase.auth.signOut(); // logs out user
      router.replace("/auth/signin"); // goes to signin page
    } catch (e) {
      Alert.alert("Logout failed", e?.message || "Please try again");
    }
  };

  const onQuickRecord = () => {
    console.log("Quick Record");
  };

  const emptyTitle = useMemo(
    () => (active === "today" ? "No patients scheduled for today" : "No patients found"),
    [active]
  );

  const emptySubtitle = useMemo(
    () =>
      active === "today"
        ? 'Add patients from "All Patients" tab'
        : "Try a different search",
    [active]
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View
        style={[
          styles.page,
          {
            paddingTop: Math.max(insets.top, 10),
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brand}>CognIQ</Text>
            <Text style={styles.sub}>Select patient to begin</Text>
          </View>

          {/* ✅ Exit button logs out */}
          <TouchableOpacity onPress={onLogout} style={styles.logoutBtn} hitSlop={12}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.gray700} />
          </TouchableOpacity>
        </View>

        {/* Quick Record */}
        <TouchableOpacity style={styles.quickBtn} activeOpacity={0.9} onPress={onQuickRecord}>
          <View style={styles.micCircle}>
            <Ionicons name="mic-outline" size={22} color={COLORS.white} />
          </View>
          <Text style={styles.quickText}>Quick Record</Text>
        </TouchableOpacity>

        <Text style={styles.quickHint}>Start recording and assign patient later</Text>

        {/* or select patient */}
        <View style={styles.orRow}>
          <View style={styles.line} />
          <Text style={styles.orText}>or select patient</Text>
          <View style={styles.line} />
        </View>

        {/* Segment */}
        <View style={styles.segment}>
          <TouchableOpacity
            onPress={() => setActive("today")}
            style={[styles.segBtn, active === "today" && styles.segBtnActive]}
            activeOpacity={0.9}
          >
            <Text style={[styles.segText, active === "today" && styles.segTextActive]}>
              Today&apos;s Patients
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActive("all")}
            style={[styles.segBtn, active === "all" && styles.segBtnActive]}
            activeOpacity={0.9}
          >
            <Text style={[styles.segText, active === "all" && styles.segTextActive]}>
              All Patients
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Ionicons
            name="search-outline"
            size={18}
            color={COLORS.gray500}
            style={{ marginRight: 8 }}
          />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search by name..."
            placeholderTextColor={COLORS.gray500}
            style={styles.searchInput}
          />
        </View>

        {/* Empty state */}
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptySub}>{emptySubtitle}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.white },

  page: {
    flex: 1,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 6,
    marginBottom: 10,
  },

  brand: { fontSize: 22, fontWeight: "800", color: COLORS.darkText },
  sub: { marginTop: 4, color: COLORS.gray500, fontSize: 13 },

  logoutBtn: {
    padding: 8,
    marginRight: 2,
  },

  quickBtn: {
    marginTop: 16,
    height: 70,
    borderRadius: 14,
    backgroundColor: COLORS.interactiveBlue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },

  micCircle: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },

  quickText: { color: COLORS.white, fontSize: 18, fontWeight: "800" },
  quickHint: { marginTop: 10, textAlign: "center", color: COLORS.gray500, fontSize: 12 },

  orRow: { marginTop: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: COLORS.gray200 },
  orText: { color: COLORS.gray500, fontSize: 12 },

  segment: {
    marginTop: 14,
    flexDirection: "row",
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    padding: 4,
    gap: 6,
  },
  segBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  segBtnActive: { backgroundColor: COLORS.white },
  segText: { color: COLORS.gray500, fontWeight: "700" },
  segTextActive: { color: COLORS.darkText },

  searchWrap: {
    marginTop: 12,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, color: COLORS.darkText, fontSize: 15 },

  empty: { marginTop: 56, alignItems: "center" },
  emptyTitle: { color: COLORS.gray500, fontSize: 16, fontWeight: "700" },
  emptySub: { marginTop: 6, color: COLORS.gray500, fontSize: 12 },
});