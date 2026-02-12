// app/visit/send.js
import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

// ✅ OPTIONAL: expo-clipboard (won't crash if not installed)
let Clipboard = null;
try {
  // eslint-disable-next-line global-require
  Clipboard = require("expo-clipboard");
} catch (e) {
  Clipboard = null;
}

const COLORS = {
  white: "#ffffff",
  lightSurface: "#f8f9fa",
  darkText: "#111827",
  gray700: "#374151",
  gray500: "#6b7280",
  gray200: "#e5e7eb",
  gray100: "#f3f4f6",
  successGreen: "#10b981",
  mintBg: "#ECFDF5",
  mintBorder: "#A7F3D0",
  tealBtn: "#0ea5a4", // nice “CognIQ teal” look
};

function buildNoteText({ subjective, objective, assessment, plan }) {
  // simple formatted note for clipboard/extension
  const s = subjective || "";
  const o = objective || "";
  const a = assessment || "";
  const p = plan || "";
  return `SUBJECTIVE:\n${s}\n\nOBJECTIVE:\n${o}\n\nASSESSMENT:\n${a}\n\nPLAN:\n${p}\n`;
}

export default function SendScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  const patientName =
    typeof params.patientName === "string" && params.patientName.trim()
      ? params.patientName.trim()
      : "Patient";

  const noteText = useMemo(
    () =>
      buildNoteText({
        subjective: typeof params.subjective === "string" ? params.subjective : "",
        objective: typeof params.objective === "string" ? params.objective : "",
        assessment: typeof params.assessment === "string" ? params.assessment : "",
        plan: typeof params.plan === "string" ? params.plan : "",
      }),
    [params.subjective, params.objective, params.assessment, params.plan]
  );

  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [signed, setSigned] = useState(false);

  const anyDone = copied || sent || signed;

  const onCopy = async () => {
    // No alerts. Just mark as done + (if available) copy.
    try {
      if (Clipboard?.setStringAsync) {
        await Clipboard.setStringAsync(noteText);
      }
    } catch {}
    setCopied(true);
  };

  const onSend = async () => {
    // Placeholder: later call your chrome extension endpoint.
    setSent(true);
  };

  const onMarkSigned = async () => {
    // Placeholder: later update visit status in DB.
    setSigned(true);
  };

  const onCompleteVisit = () => {
    // Decide your flow: go home, or show confirmation page, etc.
    router.replace("/tabs/home");
  };

  return (
    <SafeAreaView style={[styles.safe, { paddingTop: Math.max(insets.top, 10) }]} edges={["top", "left", "right"]}>
      <View style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="arrow-back" size={22} color={COLORS.gray700} />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Send to Chrome Extension</Text>
            <Text style={styles.subTitle}>{patientName}</Text>
          </View>
        </View>

        <View style={styles.cards}>
          <ActionCard
            iconName="copy-outline"
            title={copied ? "Copied" : "Copy to Clipboard"}
            subtitle={copied ? "Paste into your EHR" : "Paste into your EHR"}
            done={copied}
            onPress={onCopy}
          />

          <ActionCard
            iconName={sent ? "checkmark" : "logo-chrome"}
            title={sent ? "Sent" : "Send to Chrome Extension"}
            subtitle={sent ? "Note sent to desktop" : "Auto-fill on desktop EHR"}
            done={sent}
            onPress={onSend}
          />

          <ActionCard
            iconName={signed ? "checkmark-circle" : "checkmark-circle-outline"}
            title={signed ? "Marked as Signed" : "Mark as Signed"}
            subtitle="Complete this visit"
            done={signed}
            onPress={onMarkSigned}
          />

          {anyDone && (
            <View style={styles.infoCard}>
              <View style={styles.infoDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Note ready for EHR</Text>
                <Text style={styles.infoSub}>Your documentation has been prepared successfully</Text>
              </View>
            </View>
          )}
        </View>

        {/* Bottom button */}
        <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <TouchableOpacity
            style={[styles.completeBtn, !signed && { opacity: 0.5 }]}
            disabled={!signed}
            activeOpacity={0.9}
            onPress={onCompleteVisit}
          >
            <Text style={styles.completeText}>Complete Visit</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

function ActionCard({ iconName, title, subtitle, done, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={[styles.card, done && styles.cardDone]}
    >
      <View style={[styles.iconCircle, done && styles.iconCircleDone]}>
        <Ionicons name={done ? "checkmark" : iconName} size={20} color={done ? COLORS.successGreen : COLORS.gray700} />
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[styles.cardTitle, done && { color: COLORS.darkText }]}>{title}</Text>
        <Text style={styles.cardSub}>{subtitle}</Text>
      </View>

      {/* right chevron only when not done */}
      {!done && <Ionicons name="chevron-forward" size={18} color={COLORS.gray500} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.lightSurface },
  page: { flex: 1, paddingHorizontal: 16 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.darkText },
  subTitle: { marginTop: 4, fontSize: 13, fontWeight: "700", color: COLORS.gray500 },

  cards: { gap: 14, paddingTop: 8 },

  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardDone: {
    backgroundColor: COLORS.mintBg,
    borderColor: COLORS.mintBorder,
  },

  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: COLORS.gray100,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleDone: {
    backgroundColor: "#D1FAE5",
  },

  cardTitle: { fontSize: 16, fontWeight: "900", color: COLORS.darkText },
  cardSub: { marginTop: 4, fontSize: 13, fontWeight: "700", color: COLORS.gray500 },

  infoCard: {
    marginTop: 2,
    backgroundColor: COLORS.mintBg,
    borderWidth: 1,
    borderColor: COLORS.mintBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoDot: {
    width: 10,
    height: 10,
    borderRadius: 10,
    backgroundColor: COLORS.successGreen,
  },
  infoTitle: { fontSize: 14, fontWeight: "900", color: COLORS.darkText },
  infoSub: { marginTop: 4, fontSize: 13, fontWeight: "700", color: COLORS.gray500 },

  bottom: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 0,
    backgroundColor: COLORS.lightSurface,
    paddingTop: 12,
  },

  completeBtn: {
    height: 58,
    borderRadius: 16,
    backgroundColor: COLORS.tealBtn,
    alignItems: "center",
    justifyContent: "center",
  },
  completeText: { color: COLORS.white, fontSize: 16, fontWeight: "900" },
});