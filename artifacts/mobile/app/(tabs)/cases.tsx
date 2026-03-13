import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  useGetCaseNotes,
  useCreateCaseNote,
  useUpdateCaseNote,
  useDeleteCaseNote,
} from "@workspace/api-client-react";
import { Colors } from "@/constants/colors";

const SUBJECTS = ["Contracts", "Torts", "Constitutional Law", "Criminal Law", "Property", "Civil Procedure", "Evidence", "Admin Law", "Other"];

const SUBJECT_COLORS: Record<string, string> = {
  "Contracts": Colors.subjects.contracts,
  "Torts": Colors.subjects.torts,
  "Constitutional Law": Colors.subjects.constitutional,
  "Criminal Law": Colors.subjects.criminal,
  "Property": Colors.subjects.property,
  "Civil Procedure": Colors.subjects.civil,
  "Evidence": Colors.subjects.evidence,
  "Admin Law": Colors.subjects.admin,
  "Other": Colors.subjects.other,
};

const EMPTY_FORM = {
  caseName: "",
  citation: "",
  subject: SUBJECTS[0],
  facts: "",
  issue: "",
  holding: "",
  reasoning: "",
  significance: "",
  tags: "",
};

function CaseCard({ caseNote, onPress }: { caseNote: any; onPress: () => void }) {
  const color = SUBJECT_COLORS[caseNote.subject] || Colors.subjects.other;
  return (
    <TouchableOpacity style={styles.caseCard} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.caseCardTop}>
        <View style={[styles.subjectBadge, { backgroundColor: color + "22" }]}>
          <Text style={[styles.subjectBadgeText, { color }]}>{caseNote.subject}</Text>
        </View>
        <Feather name="chevron-right" size={16} color={Colors.textMuted} />
      </View>
      <Text style={styles.caseName}>{caseNote.caseName}</Text>
      <Text style={styles.caseCitation}>{caseNote.citation}</Text>
      {caseNote.holding ? (
        <Text style={styles.caseHoldingPreview} numberOfLines={2}>
          {caseNote.holding}
        </Text>
      ) : null}
      {caseNote.tags ? (
        <View style={styles.tagRow}>
          {caseNote.tags.split(",").filter(Boolean).slice(0, 3).map((tag: string, i: number) => (
            <View key={i} style={styles.tag}>
              <Text style={styles.tagText}>{tag.trim()}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

function CaseDetailView({ caseNote, onEdit, onClose, onDelete }: { caseNote: any; onEdit: () => void; onClose: () => void; onDelete: () => void }) {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const color = SUBJECT_COLORS[caseNote.subject] || Colors.subjects.other;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose}>
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={onDelete} style={{ marginRight: 16 }}>
          <Feather name="trash-2" size={18} color={Colors.error} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onEdit}>
          <Feather name="edit-2" size={20} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.subjectBadge, { backgroundColor: color + "22", alignSelf: "flex-start" }]}>
          <Text style={[styles.subjectBadgeText, { color }]}>{caseNote.subject}</Text>
        </View>
        <Text style={styles.detailCaseName}>{caseNote.caseName}</Text>
        <Text style={styles.detailCitation}>{caseNote.citation}</Text>

        {[
          { label: "Facts", value: caseNote.facts },
          { label: "Issue", value: caseNote.issue },
          { label: "Holding", value: caseNote.holding },
          { label: "Reasoning", value: caseNote.reasoning },
          { label: "Significance", value: caseNote.significance },
        ].map(({ label, value }) => value ? (
          <View key={label} style={styles.detailSection}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text style={styles.detailText}>{value}</Text>
          </View>
        ) : null)}

        {caseNote.tags ? (
          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Tags</Text>
            <View style={styles.tagRow}>
              {caseNote.tags.split(",").filter(Boolean).map((tag: string, i: number) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{tag.trim()}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function CaseForm({ initial, onSubmit, onCancel, title }: { initial: any; onSubmit: (data: any) => void; onCancel: () => void; title: string }) {
  const [form, setForm] = useState(initial);

  const set = (key: string) => (val: string) => setForm((f: any) => ({ ...f, [key]: val }));

  return (
    <View style={styles.formContainer}>
      <View style={styles.formHeader}>
        <TouchableOpacity onPress={onCancel}>
          <Feather name="x" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.formTitle}>{title}</Text>
        <TouchableOpacity onPress={() => onSubmit(form)} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.formContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.inputLabel}>Case Name *</Text>
        <TextInput style={styles.input} value={form.caseName} onChangeText={set("caseName")} placeholder="e.g. Palsgraf v. Long Island Railroad" placeholderTextColor={Colors.textMuted} />

        <Text style={styles.inputLabel}>Citation</Text>
        <TextInput style={styles.input} value={form.citation} onChangeText={set("citation")} placeholder="e.g. 162 N.E. 99 (N.Y. 1928)" placeholderTextColor={Colors.textMuted} />

        <Text style={styles.inputLabel}>Subject</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {SUBJECTS.map((s) => (
            <TouchableOpacity key={s} style={[styles.chip, form.subject === s && styles.chipSelected]} onPress={() => set("subject")(s)}>
              <Text style={[styles.chipText, form.subject === s && styles.chipTextSelected]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {[
          { key: "facts", label: "Facts" },
          { key: "issue", label: "Issue" },
          { key: "holding", label: "Holding" },
          { key: "reasoning", label: "Reasoning" },
          { key: "significance", label: "Significance / Rule" },
        ].map(({ key, label }) => (
          <View key={key}>
            <Text style={styles.inputLabel}>{label}</Text>
            <TextInput
              style={[styles.input, styles.inputTall]}
              value={form[key]}
              onChangeText={set(key)}
              placeholder={`Enter ${label.toLowerCase()}...`}
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlignVertical="top"
            />
          </View>
        ))}

        <Text style={styles.inputLabel}>Tags (comma-separated)</Text>
        <TextInput style={styles.input} value={form.tags} onChangeText={set("tags")} placeholder="e.g. proximate cause, negligence" placeholderTextColor={Colors.textMuted} />
      </ScrollView>
    </View>
  );
}

export default function CasesScreen() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const { data: casesRaw, refetch } = useGetCaseNotes();
  const cases: any[] = Array.isArray(casesRaw) ? casesRaw : [];
  const createCase = useCreateCaseNote();
  const updateCase = useUpdateCaseNote();
  const deleteCase = useDeleteCaseNote();

  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editingCase, setEditingCase] = useState<any>(null);
  const [search, setSearch] = useState("");

  const filtered = (cases as any[]).filter((c) =>
    !search || c.caseName.toLowerCase().includes(search.toLowerCase()) || c.subject.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (data: any) => {
    if (!data.caseName.trim()) return;
    try {
      await createCase.mutateAsync({ data });
      setShowCreate(false);
      refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to save case brief. Please try again.");
    }
  };

  const handleUpdate = async (data: any) => {
    if (!editingCase || !data.caseName.trim()) return;
    try {
      await updateCase.mutateAsync({ caseId: editingCase.id, data });
      setEditingCase(null);
      setSelectedCase(null);
      refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to update case brief. Please try again.");
    }
  };

  const handleDelete = (caseNote: any) => {
    Alert.alert("Delete Case", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            await deleteCase.mutateAsync({ caseId: caseNote.id });
            setSelectedCase(null);
            refetch();
          } catch {}
        }
      }
    ]);
  };

  if (editingCase) {
    return (
      <Modal visible animationType="slide" statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
          <CaseForm
            initial={editingCase}
            onSubmit={handleUpdate}
            onCancel={() => setEditingCase(null)}
            title="Edit Case"
          />
        </View>
      </Modal>
    );
  }

  if (showCreate) {
    return (
      <Modal visible animationType="slide" statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: Colors.background, paddingTop: insets.top }}>
          <CaseForm
            initial={EMPTY_FORM}
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
            title="New Case Brief"
          />
        </View>
      </Modal>
    );
  }

  if (selectedCase) {
    return (
      <CaseDetailView
        caseNote={selectedCase}
        onEdit={() => setEditingCase(selectedCase)}
        onClose={() => setSelectedCase(null)}
        onDelete={() => handleDelete(selectedCase)}
      />
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Case Briefs</Text>
          <Text style={styles.subtitle}>{cases.length} cases</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreate(true)}>
          <Feather name="plus" size={20} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchBar}>
        <Feather name="search" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search cases..."
          placeholderTextColor={Colors.textMuted}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Feather name="x" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.caseList} showsVerticalScrollIndicator={false}>
        {filtered.map((c: any) => (
          <CaseCard key={c.id} caseNote={c} onPress={() => setSelectedCase(c)} />
        ))}
        {filtered.length === 0 && (
          <View style={styles.emptyState}>
            <Feather name="file-text" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>{search ? "No results" : "No Cases Yet"}</Text>
            <Text style={styles.emptyText}>
              {search ? "Try a different search term" : "Create your first case brief to organize your legal studies."}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_400Regular", marginTop: 2 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.accent + "22",
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.backgroundCard,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  searchInput: { flex: 1, color: Colors.text, fontFamily: "Inter_400Regular", fontSize: 15 },
  caseList: { paddingHorizontal: 20, paddingBottom: 120, gap: 12 },
  caseCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  caseCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  subjectBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  subjectBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  caseName: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  caseCitation: { fontSize: 13, color: Colors.textMuted, fontFamily: "Inter_400Regular" },
  caseHoldingPreview: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: 4 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  tag: { backgroundColor: Colors.surface, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11, color: Colors.textSecondary, fontFamily: "Inter_500Medium" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20, paddingHorizontal: 20 },
  // Detail
  detailContent: { paddingHorizontal: 20, paddingBottom: 120, gap: 8 },
  detailCaseName: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text, marginTop: 8 },
  detailCitation: { fontSize: 14, color: Colors.textMuted, fontFamily: "Inter_400Regular", marginBottom: 8 },
  detailSection: { backgroundColor: Colors.backgroundCard, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: Colors.border, gap: 6, marginBottom: 4 },
  detailLabel: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.accent, letterSpacing: 0.8, textTransform: "uppercase" },
  detailText: { fontSize: 15, color: Colors.text, fontFamily: "Inter_400Regular", lineHeight: 22 },
  // Form
  formContainer: { flex: 1, backgroundColor: Colors.background },
  formHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  formTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.text },
  saveBtn: { backgroundColor: Colors.accent, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 7 },
  saveBtnText: { color: Colors.textInverse, fontFamily: "Inter_700Bold", fontSize: 14 },
  formContent: { padding: 20, gap: 8, paddingBottom: 60 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  input: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.text,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    padding: 12,
  },
  inputTall: { height: 90, textAlignVertical: "top" },
  chipScroll: { marginVertical: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.backgroundCard,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: { backgroundColor: Colors.accent + "33", borderColor: Colors.accent },
  chipText: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_500Medium" },
  chipTextSelected: { color: Colors.accent, fontFamily: "Inter_600SemiBold" },
});
