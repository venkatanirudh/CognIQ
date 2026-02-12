// app/visit/record.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../../supabaseClient";

const COLORS = {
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

function formatTime(ms) {
  const total = Math.floor((ms || 0) / 1000);
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function RecordVisit() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  const recRef = useRef(null);

  // ✅ reliable timer (independent of expo-av status)
  const tickRef = useRef(null);
  const startAtRef = useRef(0);
  const pausedMsRef = useRef(0);

  const [ms, setMs] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // simple "moving bars"
  const waveTimerRef = useRef(null);
  const [waveSeed, setWaveSeed] = useState(0);

  // ------------------ ASSIGN PATIENT (for Quick Record) ------------------
  const [assignedPatientId, setAssignedPatientId] = useState(
    typeof params.patientId === "string" ? params.patientId : ""
  );
  const [assignedPatientName, setAssignedPatientName] = useState(
    typeof params.patientName === "string" ? params.patientName : ""
  );
  const [assignedDob, setAssignedDob] = useState(typeof params.dob === "string" ? params.dob : "");

  const [assignOpen, setAssignOpen] = useState(false);
  const [patients, setPatients] = useState([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientQuery, setPatientQuery] = useState("");

  // store pending job navigation while modal is open
  const [pendingNav, setPendingNav] = useState(null); // { jobId, backendUrl }

  const name = useMemo(() => {
    const n = (assignedPatientName || "").trim();
    // For quick record (unassigned), show something nicer than "Selected Patient"
    return n.length ? n : "Unassigned";
  }, [assignedPatientName]);

  const startTicker = () => {
    clearInterval(tickRef.current);
    tickRef.current = setInterval(() => {
      const elapsed = Date.now() - startAtRef.current;
      setMs(elapsed);
    }, 250);
  };

  const stopTicker = () => {
    clearInterval(tickRef.current);
    tickRef.current = null;
  };

  const startWave = () => {
    clearInterval(waveTimerRef.current);
    waveTimerRef.current = setInterval(() => setWaveSeed((s) => s + 1), 220);
  };

  const stopWave = () => {
    clearInterval(waveTimerRef.current);
    waveTimerRef.current = null;
  };

  const startRecording = async () => {
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Mic permission needed", "Please allow microphone access.");
      router.back();
      return;
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    });

    const r = new Audio.Recording();
    await r.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
    await r.startAsync();
    recRef.current = r;

    // ✅ start stopwatch
    pausedMsRef.current = 0;
    startAtRef.current = Date.now();
    setMs(0);
    setIsPaused(false);
    startTicker();
    startWave();
  };

  const pause = async () => {
    const r = recRef.current;
    if (!r) return;

    await r.pauseAsync();

    pausedMsRef.current = ms;
    setIsPaused(true);
    stopTicker();
    stopWave();
  };

  const resume = async () => {
    const r = recRef.current;
    if (!r) return;

    await r.startAsync(); // resumes
    startAtRef.current = Date.now() - pausedMsRef.current;
    setIsPaused(false);
    startTicker();
    startWave();
  };

  const stopAndUnload = async () => {
    const r = recRef.current;
    if (!r) return null;

    stopTicker();
    stopWave();

    try {
      await r.stopAndUnloadAsync();
    } catch {}

    const uri = r.getURI();
    recRef.current = null;
    return uri;
  };

  const onClose = () => {
    Alert.alert("Exit visit?", "This will discard the recording.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => {
          await stopAndUnload();
          router.back();
        },
      },
    ]);
  };

  // ------------------ Backend ------------------
  const BACKEND_URL = "http://10.0.0.190:8000"; // <-- change to your laptop IP

  const loadPatients = async () => {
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

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => (p.patient_name || "").toLowerCase().includes(q));
  }, [patients, patientQuery]);

  // keep your note page params consistent
  const goToNote = ({ jobId, backendUrl, patientId, patientName, dob }) => {
    router.replace({
      pathname: "/visit/note",
      params: {
        jobId: String(jobId || ""),
        backendUrl: String(backendUrl || ""),
        patientId: String(patientId || ""),
        patientName: String(patientName || ""),
        dob: String(dob || ""),
      },
    });
  };

  // ✅ Stop & Generate Note:
  // - stop recording
  // - send audio to backend, get job_id
  // - if unassigned -> open Assign modal first
  // - else go to note page
  const onStopGenerate = async () => {
    const uri = await stopAndUnload();
    if (!uri) return;

    try {
      const form = new FormData();
      form.append("audio", {
        uri,
        name: "visit.m4a",
        type: "audio/m4a",
      });

      const res = await fetch(`${BACKEND_URL}/api/transcriptions`, {
        method: "POST",
        body: form,
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.detail || "Failed to create transcription job");
      }

      const jobId = json?.job_id;
      if (!jobId) throw new Error("No job_id returned from backend");

      // ✅ If no patient assigned (Quick Record), ask to assign first
      if (!assignedPatientId) {
        // load list if empty
        if (!patients.length) await loadPatients();
        setPendingNav({ jobId, backendUrl: BACKEND_URL });
        setAssignOpen(true);
        return;
      }

      // ✅ Assigned already -> go straight to note
      goToNote({
        jobId,
        backendUrl: BACKEND_URL,
        patientId: assignedPatientId,
        patientName: assignedPatientName,
        dob: assignedDob,
      });
    } catch (e) {
      Alert.alert("Generate note failed", e?.message || "Please try again");
    }
  };

  useEffect(() => {
    startRecording().catch((e) => {
      Alert.alert("Recording error", e?.message || "Could not start recording");
      router.back();
    });

    return () => {
      stopTicker();
      stopWave();
      const r = recRef.current;
      if (r) r.stopAndUnloadAsync().catch(() => {});
      recRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bars = new Array(22).fill(0).map((_, i) => {
    const base = 6 + ((i * 7) % 18);
    const anim = isPaused ? 0 : ((waveSeed + i) % 6) * 2;
    return base + anim;
  });

  const onPickPatient = (p) => {
    setAssignedPatientId(String(p.id));
    setAssignedPatientName(p.patient_name || "");
    setAssignedDob(p.dob || "");
    setAssignOpen(false);

    if (pendingNav?.jobId) {
      goToNote({
        jobId: pendingNav.jobId,
        backendUrl: pendingNav.backendUrl,
        patientId: String(p.id),
        patientName: p.patient_name || "",
        dob: p.dob || "",
      });
      setPendingNav(null);
    }
  };

  const onCancelAssign = () => {
    setAssignOpen(false);
    setPendingNav(null);
    setPatientQuery("");
  };

  return (
    <SafeAreaView
      style={[styles.safe, { paddingTop: Math.max(insets.top, 10) }]}
      edges={["top", "left", "right"]}
    >
      <View style={styles.page}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={12}>
          <Ionicons name="close" size={20} color={COLORS.gray700} />
        </TouchableOpacity>

        <View style={styles.center}>
          <Text style={styles.topLabel}>Recording</Text>
          <Text style={styles.patientName}>{name}</Text>

          <View style={styles.micCircle}>
            <Ionicons name="mic" size={46} color={COLORS.white} />
          </View>

          <Text style={styles.timer}>{formatTime(ms)}</Text>

          <View style={styles.waveRow}>
            {bars.map((h, i) => (
              <View
                key={i}
                style={[styles.waveBar, { height: h }, isPaused && { opacity: 0.25 }]}
              />
            ))}
          </View>
        </View>

        <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={isPaused ? resume : pause} activeOpacity={0.9}>
            <Ionicons
              name={isPaused ? "play" : "pause"}
              size={18}
              color={COLORS.darkText}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.secondaryText}>{isPaused ? "Resume Recording" : "Pause Recording"}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryBtn} onPress={onStopGenerate} activeOpacity={0.9}>
            <Text style={styles.primaryText}>Stop &amp; Generate Note</Text>
          </TouchableOpacity>
        </View>

        {/* ------------------ Assign to Patient modal (Quick Record flow) ------------------ */}
        <Modal visible={assignOpen} animationType="fade" transparent>
          <View style={styles.assignOverlay}>
            <View style={styles.assignCard}>
              <Text style={styles.assignTitle}>Assign to Patient</Text>
              <Text style={styles.assignSub}>
                Please assign this note to a patient before continuing.
              </Text>

              <TouchableOpacity
                style={styles.assignPrimary}
                activeOpacity={0.9}
                onPress={async () => {
                  if (!patients.length) await loadPatients();
                }}
              >
                <Text style={styles.assignPrimaryText}>Select Patient</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.assignCancel} activeOpacity={0.9} onPress={onCancelAssign}>
                <Text style={styles.assignCancelText}>Cancel</Text>
              </TouchableOpacity>

              <View style={styles.assignSearchWrap}>
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={COLORS.gray500}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  value={patientQuery}
                  onChangeText={setPatientQuery}
                  placeholder="Search by name..."
                  placeholderTextColor={COLORS.gray500}
                  style={styles.assignSearchInput}
                />
              </View>

              {patientsLoading ? (
                <View style={{ paddingVertical: 16, alignItems: "center" }}>
                  <ActivityIndicator size="small" color={COLORS.successGreen} />
                </View>
              ) : (
                <FlatList
                  data={filteredPatients}
                  keyExtractor={(item) => String(item.id)}
                  style={{ maxHeight: 260 }}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.assignRow} activeOpacity={0.9} onPress={() => onPickPatient(item)}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.assignRowName}>{item.patient_name || "—"}</Text>
                        <Text style={styles.assignRowMeta}>
                          DOB: {item.dob ? String(item.dob) : "—"}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={COLORS.gray500} />
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={() => (
                    <View style={{ paddingVertical: 14, alignItems: "center" }}>
                      <Text style={{ color: COLORS.gray500, fontWeight: "700" }}>No patients found</Text>
                    </View>
                  )}
                />
              )}
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.lightSurface },
  page: { flex: 1, paddingHorizontal: 16 },

  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    alignItems: "center",
    justifyContent: "center",
  },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  topLabel: { fontSize: 14, fontWeight: "800", color: COLORS.gray500 },
  patientName: { marginTop: 6, fontSize: 22, fontWeight: "900", color: COLORS.darkText },

  micCircle: {
    marginTop: 26,
    width: 120,
    height: 120,
    borderRadius: 999,
    backgroundColor: COLORS.successGreen,
    alignItems: "center",
    justifyContent: "center",
  },

  timer: { marginTop: 18, fontSize: 44, fontWeight: "900", color: COLORS.darkText },

  waveRow: { marginTop: 18, flexDirection: "row", alignItems: "flex-end", gap: 4 },
  waveBar: { width: 4, borderRadius: 6, backgroundColor: COLORS.successGreen },

  bottom: { gap: 12 },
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
  secondaryText: { fontSize: 16, fontWeight: "900", color: COLORS.darkText },

  primaryBtn: {
    height: 60,
    borderRadius: 14,
    backgroundColor: COLORS.interactiveBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: COLORS.white, fontSize: 16, fontWeight: "900" },

  // ---------- Assign modal styles ----------
  assignOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  assignCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
  },
  assignTitle: { fontSize: 18, fontWeight: "900", color: COLORS.darkText },
  assignSub: { marginTop: 6, color: COLORS.gray500, fontWeight: "600", lineHeight: 18 },

  assignPrimary: {
    marginTop: 14,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.successGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  assignPrimaryText: { color: COLORS.white, fontWeight: "900" },

  assignCancel: {
    marginTop: 10,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.gray100,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.gray200,
  },
  assignCancelText: { color: COLORS.gray700, fontWeight: "900" },

  assignSearchWrap: {
    marginTop: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  assignSearchInput: { flex: 1, color: COLORS.darkText, fontSize: 15 },

  assignRow: {
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
  },
  assignRowName: { fontSize: 15, fontWeight: "900", color: COLORS.darkText },
  assignRowMeta: { marginTop: 4, color: COLORS.gray500, fontWeight: "600", fontSize: 12 },
});