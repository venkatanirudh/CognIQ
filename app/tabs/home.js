// app/tabs/home.js
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  SectionList,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { clearSupabaseSession } from "../auth/secureSession";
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

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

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

// Accepts: "YYYY-MM-DD" only (best for DB)
function isValidDobYYYYMMDD(s) {
  if (!s) return true; // optional
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s);
  return !Number.isNaN(d.getTime());
}

function getLetter(name) {
  const s = (name || "").trim();
  if (!s) return "#";
  const ch = s[0].toUpperCase();
  return ch >= "A" && ch <= "Z" ? ch : "#";
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);

  const [azTop, setAzTop] = useState(120);
  const [activeTab, setActiveTab] = useState("today"); // today | all
  const [query, setQuery] = useState("");

  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(false);

  const [todayIds, setTodayIds] = useState(() => new Set());
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  const [activeLetter, setActiveLetter] = useState("A");

  // ---- Add Patient modal state ----
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addDob, setAddDob] = useState(""); // YYYY-MM-DD
  const [adding, setAdding] = useState(false);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSelectedPatientId(null);
  };

  const onLogout = async () => {
    try {
      await supabase.auth.signOut();
      await clearSupabaseSession();
      router.replace("/auth/signin");
    } catch (e) {
      Alert.alert("Logout failed", e?.message || "Please try again");
    }
  };

  const loadPatients = useCallback(async () => {
    try {
      setLoadingPatients(true);
      const { data, error } = await supabase
        .from("patients")
        .select("id, patient_name, dob")
        .order("patient_name", { ascending: true });

      if (error) throw error;
      setPatients(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert("Patients load failed", e?.message || "Could not load patients");
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const filteredPatients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => (p.patient_name || "").toLowerCase().includes(q));
  }, [patients, query]);

  // sections for ALL patients
  const allSections = useMemo(() => {
    const map = new Map();
    for (const p of filteredPatients) {
      const letter = getLetter(p.patient_name);
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter).push(p);
    }

    const sections = [];
    for (const L of LETTERS) {
      const arr = map.get(L);
      if (arr?.length) sections.push({ title: L, data: arr });
    }
    const hash = map.get("#");
    if (hash?.length) sections.push({ title: "#", data: hash });

    return sections;
  }, [filteredPatients]);

  // sections for TODAY patients
  const todaySections = useMemo(() => {
    const todayList = patients.filter((p) => todayIds.has(p.id));
    const q = query.trim().toLowerCase();
    const todayFiltered = q
      ? todayList.filter((p) => (p.patient_name || "").toLowerCase().includes(q))
      : todayList;

    const map = new Map();
    for (const p of todayFiltered) {
      const letter = getLetter(p.patient_name);
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter).push(p);
    }

    const sections = [];
    for (const L of LETTERS) {
      const arr = map.get(L);
      if (arr?.length) sections.push({ title: L, data: arr });
    }
    const hash = map.get("#");
    if (hash?.length) sections.push({ title: "#", data: hash });

    return sections;
  }, [patients, todayIds, query]);

  const sections = activeTab === "all" ? allSections : todaySections;

  const addToToday = useCallback((patientId) => {
    setTodayIds((prev) => {
      const next = new Set(prev);
      next.add(patientId);
      return next;
    });
  }, []);

  const removeFromToday = useCallback((patientId) => {
    setTodayIds((prev) => {
      const next = new Set(prev);
      next.delete(patientId);
      return next;
    });
    setSelectedPatientId((cur) => (cur === patientId ? null : cur));
  }, []);

  const sectionIndexMap = useMemo(() => {
    const map = new Map();
    sections.forEach((s, idx) => map.set(s.title, idx));
    return map;
  }, [sections]);

  const scrollToLetter = (letter) => {
    const sectionIdx = sectionIndexMap.get(letter);
    if (sectionIdx == null) return;
    try {
      listRef.current?.scrollToLocation({
        sectionIndex: sectionIdx,
        itemIndex: 0,
        animated: true,
        viewPosition: 0,
      });
      setActiveLetter(letter);
    } catch {}
  };

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 30 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    const first = viewableItems?.find((v) => v?.section?.title);
    const t = first?.section?.title;
    if (t && t !== activeLetter) setActiveLetter(t);
  }).current;

  const onQuickRecord = () => {
    router.push({ pathname: "/visit/record", params: { patientName: "" } });
  };

  const onStartVisit = () => {
    if (!selectedPatientId) return;
    const p = patients.find((x) => x.id === selectedPatientId);

    router.push({
      pathname: "/visit/record",
      params: {
        patientId: String(selectedPatientId),
        patientName: p?.patient_name || "Selected Patient",
        dob: p?.dob || "",
      },
    });
  };

  // ---- Add Patient flow ----
  const openAddPatient = () => {
    // prefill name from search term
    const q = query.trim();
    setAddName(q);
    setAddDob("");
    setAddOpen(true);
  };

  const saveNewPatient = async () => {
    const name = addName.trim();
    const dob = addDob.trim();

    if (!name) {
      Alert.alert("Missing name", "Please enter patient name.");
      return;
    }
    if (!isValidDobYYYYMMDD(dob)) {
      Alert.alert("DOB format", "Use YYYY-MM-DD (example: 1998-04-23)");
      return;
    }

    try {
      setAdding(true);

      const payload = {
        patient_name: name,
        // if empty, store null (cleaner)
        dob: dob ? dob : null,
      };

      const { data, error } = await supabase.from("patients").insert(payload).select("id, patient_name, dob").single();
      if (error) throw error;

      // Update UI instantly
      setPatients((prev) => {
        const next = [data, ...prev];
        // keep sorted by name so A-Z index stays correct
        next.sort((a, b) => String(a.patient_name || "").localeCompare(String(b.patient_name || "")));
        return next;
      });

      setAddOpen(false);
      // optionally clear query so user sees it in list
      setQuery(name);

      Alert.alert("Added", "Patient added successfully.");
    } catch (e) {
      Alert.alert("Add failed", e?.message || "Could not add patient");
    } finally {
      setAdding(false);
    }
  };

  const showAddCTA =
    activeTab === "all" &&
    !loadingPatients &&
    query.trim().length > 0 &&
    filteredPatients.length === 0;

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

          <TouchableOpacity
            onPress={onLogout}
            style={styles.logoutBtn}
            hitSlop={12}
            onLayout={(e) => setAzTop(e.nativeEvent.layout.y)}
          >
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
            onPress={() => switchTab("today")}
            style={[styles.segBtn, activeTab === "today" && styles.segBtnActive]}
            activeOpacity={0.9}
          >
            <Text style={[styles.segText, activeTab === "today" && styles.segTextActive]}>
              Today&apos;s Patients
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => switchTab("all")}
            style={[styles.segBtn, activeTab === "all" && styles.segBtnActive]}
            activeOpacity={0.9}
          >
            <Text style={[styles.segText, activeTab === "all" && styles.segTextActive]}>
              All Patients
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.gray500} style={{ marginRight: 8 }} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name..."
            placeholderTextColor={COLORS.gray500}
            style={styles.searchInput}
          />
        </View>

        {/* List */}
        <View style={styles.listArea}>
          <SectionList
            ref={listRef}
            sections={sections}
            keyExtractor={(item) => String(item.id)}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={{
              paddingBottom: activeTab === "today" && selectedPatientId ? 110 : 24,
            }}
            renderSectionHeader={({ section }) => (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeaderText}>{section.title}</Text>
              </View>
            )}
            renderItem={({ item }) => {
              const age = yearsFromDOB(item.dob);
              const dobStr = formatDOB(item.dob);
              const inToday = todayIds.has(item.id);
              const isSelected = selectedPatientId === item.id;

              const cardUI = (
                <View style={[styles.card, activeTab === "today" && isSelected && styles.cardSelected]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardName}>{item.patient_name || "—"}</Text>
                    <View style={styles.metaRow}>
                      <Text style={styles.metaText}>DOB: {dobStr}</Text>
                      <Text style={styles.metaDot}>•</Text>
                      <Text style={styles.metaText}>Age {age ?? "—"}</Text>
                    </View>
                  </View>

                  {activeTab === "all" ? (
                    <TouchableOpacity onPress={() => addToToday(item.id)} style={styles.plusBtn} hitSlop={10}>
                      <Ionicons name={inToday ? "checkmark" : "add"} size={22} color={COLORS.successGreen} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={() => removeFromToday(item.id)} style={styles.plusBtn} hitSlop={10}>
                      <Ionicons name="remove" size={22} color={COLORS.destructiveRed} />
                    </TouchableOpacity>
                  )}
                </View>
              );

              if (activeTab !== "today") return cardUI;

              return (
                <TouchableOpacity activeOpacity={0.9} onPress={() => setSelectedPatientId(item.id)}>
                  {cardUI}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={() => (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>
                  {loadingPatients
                    ? "Loading patients..."
                    : activeTab === "today"
                    ? "No patients scheduled for today"
                    : query.trim()
                    ? "No patients found"
                    : "Search to find a patient"}
                </Text>

                {showAddCTA ? (
                  <>
                    <Text style={styles.emptySub}>No match for “{query.trim()}”. Add as a new patient?</Text>
                    <TouchableOpacity style={styles.addCtaBtn} onPress={openAddPatient} activeOpacity={0.9}>
                      <Ionicons name="person-add-outline" size={18} color={COLORS.white} style={{ marginRight: 8 }} />
                      <Text style={styles.addCtaText}>Add Patient</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  !loadingPatients && (
                    <Text style={styles.emptySub}>
                      {activeTab === "today" ? 'Add patients from "All Patients" tab' : "Try a different search"}
                    </Text>
                  )
                )}
              </View>
            )}
            viewabilityConfig={viewabilityConfig}
            onViewableItemsChanged={onViewableItemsChanged}
          />
        </View>

        {/* Start Visit button */}
        {activeTab === "today" && !!selectedPatientId && (
          <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <TouchableOpacity style={styles.startVisitBtn} activeOpacity={0.9} onPress={onStartVisit}>
              <Text style={styles.startVisitText}>Start Visit</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* A–Z index only in All Patients */}
        {activeTab === "all" && (
          <View style={[styles.azIndexOverlay, { top: azTop, bottom: 12 }]} pointerEvents="box-none">
            {LETTERS.map((L) => {
              const enabled = sectionIndexMap.has(L);
              const isActive = activeLetter === L;
              return (
                <TouchableOpacity
                  key={L}
                  onPress={() => enabled && scrollToLetter(L)}
                  disabled={!enabled}
                  style={styles.azHit}
                  hitSlop={6}
                >
                  <Text style={[styles.azText, !enabled && { opacity: 0.25 }, isActive && styles.azTextActive]}>
                    {L}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Add Patient Modal */}
        <Modal visible={addOpen} animationType="slide" onRequestClose={() => setAddOpen(false)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.lightSurface }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setAddOpen(false)} style={styles.modalCloseBtn} hitSlop={12}>
                  <Ionicons name="close" size={22} color={COLORS.gray700} />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Add Patient</Text>
                <View style={{ width: 40 }} />
              </View>

              <View style={{ padding: 16, gap: 12 }}>
                <Text style={styles.modalLabel}>Patient Name</Text>
                <View style={styles.modalInputWrap}>
                  <Ionicons name="person-outline" size={18} color={COLORS.gray500} style={{ marginRight: 8 }} />
                  <TextInput
                    value={addName}
                    onChangeText={setAddName}
                    placeholder="Jane Doe"
                    placeholderTextColor={COLORS.gray500}
                    style={styles.modalInput}
                    autoCapitalize="words"
                  />
                </View>

                <Text style={styles.modalLabel}>DOB (optional)</Text>
                <View style={styles.modalInputWrap}>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.gray500} style={{ marginRight: 8 }} />
                  <TextInput
                    value={addDob}
                    onChangeText={setAddDob}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.gray500}
                    style={styles.modalInput}
                    autoCapitalize="none"
                  />
                </View>

                <Text style={{ color: COLORS.gray500, fontSize: 12, fontWeight: "600" }}>
                  Tip: Use YYYY-MM-DD (example: 1998-04-23)
                </Text>

                <TouchableOpacity
                  style={[styles.modalSaveBtn, adding && { opacity: 0.6 }]}
                  onPress={saveNewPatient}
                  disabled={adding}
                  activeOpacity={0.9}
                >
                  {adding ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <>
                      <Ionicons name="checkmark" size={18} color={COLORS.white} style={{ marginRight: 8 }} />
                      <Text style={styles.modalSaveText}>Save Patient</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.white },
  page: { flex: 1, backgroundColor: COLORS.white, paddingHorizontal: 16 },

  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 6,
    marginBottom: 10,
  },
  brand: { fontSize: 22, fontWeight: "800", color: COLORS.darkText },
  sub: { marginTop: 4, color: COLORS.gray500, fontSize: 13 },
  logoutBtn: { padding: 8, marginRight: 2 },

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
  segBtn: { flex: 1, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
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

  listArea: { flex: 1, marginTop: 12, paddingRight: 26 },

  sectionHeader: {
    backgroundColor: COLORS.gray100,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  sectionHeaderText: { color: COLORS.gray700, fontWeight: "800" },

  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  cardSelected: { borderColor: COLORS.interactiveBlue, borderWidth: 2 },
  cardName: { fontSize: 18, fontWeight: "800", color: COLORS.darkText },
  metaRow: { marginTop: 8, flexDirection: "row", alignItems: "center" },
  metaText: { color: COLORS.gray500, fontWeight: "600" },
  metaDot: { marginHorizontal: 10, color: COLORS.gray500 },

  plusBtn: { width: 44, height: 44, borderRadius: 999, alignItems: "center", justifyContent: "center" },

  empty: { marginTop: 60, alignItems: "center", paddingHorizontal: 18 },
  emptyTitle: { color: COLORS.gray500, fontSize: 16, fontWeight: "800", textAlign: "center" },
  emptySub: { marginTop: 6, color: COLORS.gray500, fontSize: 12, textAlign: "center" },

  addCtaBtn: {
    marginTop: 14,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: COLORS.successGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  addCtaText: { color: COLORS.white, fontWeight: "900" },

  bottomBar: { position: "absolute", left: 16, right: 16, bottom: 0 },
  startVisitBtn: {
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.interactiveBlue,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  startVisitText: { color: COLORS.white, fontSize: 18, fontWeight: "900" },

  azIndexOverlay: {
    position: "absolute",
    right: 0,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  azHit: { paddingHorizontal: 10 },
  azText: { fontSize: 12, fontWeight: "800", color: COLORS.successGreen, opacity: 0.9 },
  azTextActive: { opacity: 1, textDecorationLine: "underline" },

  // Modal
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

  modalLabel: { color: COLORS.gray700, fontWeight: "800" },
  modalInputWrap: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray200,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  modalInput: { flex: 1, color: COLORS.darkText, fontSize: 15 },

  modalSaveBtn: {
    marginTop: 10,
    height: 56,
    borderRadius: 14,
    backgroundColor: COLORS.interactiveBlue,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  modalSaveText: { color: COLORS.white, fontSize: 15, fontWeight: "900" },
});