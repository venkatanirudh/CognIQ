// app/visit/note.js
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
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

function yearsFromDOB(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age;
}

function formatDOB(dob) {
  if (!dob) return "—";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "—";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

// Put transcript into all SOAP sections
function soapFromTranscript(transcript) {
  const t = (transcript || "").trim();
  const value = t || "—";
  return {
    subjective: value,
    objective: value,
    assessment: value,
    plan: value,
  };
}

export default function NoteScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  // initial from route params
  const initialPatientName =
    typeof params.patientName === "string" && params.patientName.trim()
      ? params.patientName
      : "Patient";
  const initialDob = typeof params.dob === "string" ? params.dob : "";
  const initialPatientId = typeof params.patientId === "string" ? params.patientId : "";

  const jobId = typeof params.jobId === "string" ? params.jobId : "";
  const backendUrl =
    typeof params.backendUrl === "string" && params.backendUrl.trim()
      ? params.backendUrl.trim()
      : "";

  // patient mapping (editable via Reassign)
  const [mappedPatientId, setMappedPatientId] = useState(initialPatientId);
  const [mappedPatientName, setMappedPatientName] = useState(initialPatientName);
  const [mappedDob, setMappedDob] = useState(initialDob);

  const age = useMemo(() => yearsFromDOB(mappedDob), [mappedDob]);
  const dobStr = useMemo(() => formatDOB(mappedDob), [mappedDob]);

  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const [soap, setSoap] = useState({
    subjective: "",
    objective: "",
    assessment: "",
    plan: "",
  });

  // Reassign modal state
  const [reassignOpen, setReassignOpen] = useState(false);
  const [patients, setPatients] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientQuery, setPatientQuery] = useState("");

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => (p.patient_name || "").toLowerCase().includes(q));
  }, [patients, patientQuery]);

  const openReassign = async () => {
    setReassignOpen(true);

    if (patients.length) return;

    try {
      setPatientsLoading(true);
      const { data, error } = await supabase
        .from("patients")
        .select("id, patient_name, dob")
        .order("patient_name", { ascending: true });

      if (error) throw error;
      setPatients(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert("Failed to load patients", e?.message || "Please try again");
    } finally {
      setPatientsLoading(false);
    }
  };

  const onPickPatient = (p) => {
    setMappedPatientId(String(p.id));
    setMappedPatientName(p.patient_name || "Patient");
    setMappedDob(p.dob || "");
    setReassignOpen(false);
  };

  // Poll backend for transcription job
  useEffect(() => {
    let cancelled = false;
    let timer = null;

    const poll = async () => {
      if (!jobId || !backendUrl) {
        setSoap(soapFromTranscript(""));
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${backendUrl}/api/transcriptions/${jobId}`);
        const job = await res.json();

        if (cancelled) return;

        if (!res.ok) throw new Error(job?.detail || "Failed to fetch transcription status");

        if (job.status === "done") {
          setSoap(soapFromTranscript(job.transcript || ""));
          setLoading(false);
          return;
        }

        if (job.status === "error") {
          setLoading(false);
          Alert.alert("Transcription failed", job.error || "Unknown error");
          return;
        }

        timer = setTimeout(poll, 900);
      } catch {
        timer = setTimeout(poll, 1200);
      }
    };

    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId, backendUrl]);

  const onToggleEdit = () => {
    if (!isEditing) {
      setIsEditing(true);
      return;
    }
    setIsEditing(false);
    Alert.alert("Saved", "Your note edits were saved locally.");
  };

  const onSend = () => {
    // Navigate to Send page (the UI you showed)
    router.push({
      pathname: "/visit/send",
      params: {
        patientId: mappedPatientId ? String(mappedPatientId) : "",
        patientName: mappedPatientName,
        subjective: soap.subjective,
        objective: soap.objective,
        assessment: soap.assessment,
        plan: soap.plan,
      },
    });
  };

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.safe, { paddingTop: Math.max(insets.top, 10) }]}
        edges={["top", "left", "right"]}
      >
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.successGreen} />
          <Text style={styles.loadingTitle}>Building your note...</Text>
          <Text style={styles.loadingSub}>Transcribing audio and generating SOAP</Text>

          <View style={styles.hipaaRow}>
            <View style={styles.hipaaDot} />
            <Text style={styles.hipaaText}>Secure &amp; HIPAA compliant</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safe, { paddingTop: Math.max(insets.top, 10) }]}
      edges={["top", "left", "right"]}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.page}>
          {/* Header */}
          <View style={styles.topRow}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
              <Ionicons name="arrow-back" size={22} color={COLORS.gray700} />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={styles.patientName}>{mappedPatientName}</Text>
              <Text style={styles.meta}>
                DOB: {dobStr} {age != null ? `•  Age ${age}` : ""}
              </Text>
            </View>

            <TouchableOpacity onPress={openReassign} style={styles.reassignBtn} hitSlop={12}>
              <Ionicons name="person-add-outline" size={18} color={COLORS.successGreen} />
              <Text style={styles.reassignText}>Reassign</Text>
            </TouchableOpacity>
          </View>

          {/* SOAP editor */}
          <ScrollView contentContainerStyle={{ paddingBottom: 170 }} showsVerticalScrollIndicator={false}>
            <SoapEditor
              title="Subjective"
              value={soap.subjective}
              editable={isEditing}
              onChangeText={(t) => setSoap((s) => ({ ...s, subjective: t }))}
            />
            <SoapEditor
              title="Objective"
              value={soap.objective}
              editable={isEditing}
              onChangeText={(t) => setSoap((s) => ({ ...s, objective: t }))}
            />
            <SoapEditor
              title="Assessment"
              value={soap.assessment}
              editable={isEditing}
              onChangeText={(t) => setSoap((s) => ({ ...s, assessment: t }))}
            />
            <SoapEditor
              title="Plan"
              value={soap.plan}
              editable={isEditing}
              onChangeText={(t) => setSoap((s) => ({ ...s, plan: t }))}
            />
          </ScrollView>

          {/* Bottom buttons ✅ FIXED NESTING */}
          <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
            <TouchableOpacity style={styles.primaryBtn} onPress={onSend} activeOpacity={0.9}>
              <Ionicons
                name="paper-plane-outline"
                size={18}
                color={COLORS.white}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.primaryText}>Send to Chrome Extension</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={onToggleEdit} activeOpacity={0.9}>
              <Ionicons
                name={isEditing ? "save-outline" : "create-outline"}
                size={18}
                color={COLORS.darkText}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.secondaryText}>{isEditing ? "Save Note" : "Edit Note"}</Text>
            </TouchableOpacity>
          </View>

          {/* Reassign Modal */}
          <Modal visible={reassignOpen} animationType="slide" onRequestClose={() => setReassignOpen(false)}>
            <SafeAreaView style={styles.modalSafe}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setReassignOpen(false)} style={styles.modalCloseBtn} hitSlop={12}>
                  <Ionicons name="close" size={22} color={COLORS.gray700} />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Select Patient</Text>
                <View style={{ width: 40 }} />
              </View>

              <View style={styles.modalSearchWrap}>
                <Ionicons name="search-outline" size={18} color={COLORS.gray500} style={{ marginRight: 8 }} />
                <TextInput
                  value={patientQuery}
                  onChangeText={setPatientQuery}
                  placeholder="Search by name..."
                  placeholderTextColor={COLORS.gray500}
                  style={styles.modalSearchInput}
                />
              </View>

              {patientsLoading ? (
                <View style={{ paddingTop: 24, alignItems: "center" }}>
                  <ActivityIndicator size="large" color={COLORS.successGreen} />
                  <Text style={{ marginTop: 10, color: COLORS.gray500, fontWeight: "700" }}>
                    Loading patients...
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={filteredPatients}
                  keyExtractor={(item) => String(item.id)}
                  contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
                  renderItem={({ item }) => {
                    const selected = String(item.id) === String(mappedPatientId);
                    return (
                      <TouchableOpacity
                        style={[styles.patientRow, selected && styles.patientRowSelected]}
                        onPress={() => onPickPatient(item)}
                        activeOpacity={0.9}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.patientRowName}>{item.patient_name || "—"}</Text>
                          <Text style={styles.patientRowMeta}>DOB: {formatDOB(item.dob)}</Text>
                        </View>
                        {selected ? (
                          <Ionicons name="checkmark-circle" size={22} color={COLORS.successGreen} />
                        ) : (
                          <Ionicons name="chevron-forward" size={18} color={COLORS.gray500} />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                  ListEmptyComponent={() => (
                    <View style={{ paddingTop: 28, alignItems: "center" }}>
                      <Text style={{ color: COLORS.gray500, fontWeight: "800" }}>No patients found</Text>
                    </View>
                  )}
                />
              )}
            </SafeAreaView>
          </Modal>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SoapEditor({ title, value, editable, onChangeText }) {
  return (
    <View style={styles.soapCard}>
      <View style={styles.soapHeader}>
        <Text style={styles.soapTitle}>{title}</Text>
        <View style={[styles.badge, editable ? styles.badgeEdit : styles.badgeRead]}>
          <Text style={[styles.badgeText, editable ? styles.badgeTextEdit : styles.badgeTextRead]}>
            {editable ? "EDIT" : "READ"}
          </Text>
        </View>
      </View>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        multiline
        textAlignVertical="top"
        placeholder="—"
        placeholderTextColor={COLORS.gray500}
        style={[styles.soapInput, !editable && styles.soapInputDisabled]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.lightSurface },

  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 22,
    gap: 10,
  },
  loadingTitle: { marginTop: 8, fontSize: 22, fontWeight: "900", color: COLORS.darkText },
  loadingSub: { textAlign: "center", color: COLORS.gray500, fontSize: 14, lineHeight: 20 },
  hipaaRow: { marginTop: 16, flexDirection: "row", alignItems: "center", gap: 10 },
  hipaaDot: { width: 10, height: 10, borderRadius: 10, backgroundColor: COLORS.successGreen },
  hipaaText: { color: COLORS.gray500, fontWeight: "700" },

  page: { flex: 1, paddingHorizontal: 16 },

  topRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },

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

  patientName: { fontSize: 18, fontWeight: "900", color: COLORS.darkText },
  meta: { marginTop: 4, color: COLORS.gray500, fontSize: 12, fontWeight: "600" },

  reassignBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 8 },
  reassignText: { color: COLORS.successGreen, fontWeight: "800", fontSize: 12 },

  soapCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  soapHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  soapTitle: { fontSize: 16, fontWeight: "900", color: COLORS.darkText },

  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  badgeEdit: { backgroundColor: "#ECFDF5", borderColor: "#A7F3D0" },
  badgeRead: { backgroundColor: COLORS.gray100, borderColor: COLORS.gray200 },
  badgeText: { fontSize: 11, fontWeight: "900" },
  badgeTextEdit: { color: COLORS.successGreen },
  badgeTextRead: { color: COLORS.gray700 },

  soapInput: {
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    backgroundColor: COLORS.white,
    padding: 12,
    fontSize: 14,
    color: COLORS.darkText,
    lineHeight: 20,
  },
  soapInputDisabled: { backgroundColor: COLORS.gray100, color: COLORS.gray700 },

  bottom: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 0,
    gap: 12,
    backgroundColor: COLORS.lightSurface,
    paddingTop: 10,
  },

  primaryBtn: {
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.successGreen,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  primaryText: { color: COLORS.white, fontSize: 15, fontWeight: "900" },

  secondaryBtn: {
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  secondaryText: { color: COLORS.darkText, fontSize: 15, fontWeight: "900" },

  // Modal
  modalSafe: { flex: 1, backgroundColor: COLORS.lightSurface },
  modalHeader: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
    backgroundColor: COLORS.white,
  },
  modalCloseBtn: { width: 40, height: 40, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  modalTitle: { fontSize: 16, fontWeight: "900", color: COLORS.darkText },

  modalSearchWrap: {
    margin: 16,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  modalSearchInput: { flex: 1, color: COLORS.darkText, fontSize: 15 },

  patientRow: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  patientRowSelected: { borderColor: "#A7F3D0" },
  patientRowName: { fontSize: 16, fontWeight: "900", color: COLORS.darkText },
  patientRowMeta: { marginTop: 4, color: COLORS.gray500, fontSize: 12, fontWeight: "600" },
});