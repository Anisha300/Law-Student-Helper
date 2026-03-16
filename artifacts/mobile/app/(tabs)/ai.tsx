import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";

const QUICK_CONCEPTS = [
  "Promissory Estoppel",
  "Proximate Cause",
  "Mens Rea",
  "Due Process",
  "Res Judicata",
  "Adverse Possession",
  "Hearsay",
  "Strict Liability",
  "Consideration",
  "Tortious Interference",
];

interface ExplainSession {
  concept: string;
  context: string;
  response: string;
  timestamp: Date;
}

export default function AIScreen() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const [concept, setConcept] = useState("");
  const [context, setContext] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [currentResponse, setCurrentResponse] = useState("");
  const [history, setHistory] = useState<ExplainSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ExplainSession | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const abortRef = useRef<AbortController | null>(null);

  const getApiBase = () => {
    const domain = process.env.EXPO_PUBLIC_DOMAIN;
    if (domain) return `https://${domain}`;
    if (typeof window !== "undefined" && window.location?.hostname) {
      const host = window.location.hostname.replace(/\.expo\./, ".");
      return `${window.location.protocol}//${host}`;
    }
    return "";
  };

  const handleExplain = async (conceptToUse?: string) => {
    const q = conceptToUse || concept.trim();
    if (!q || streaming) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStreaming(true);
    setCurrentResponse("");
    setSelectedSession(null);

    const baseUrl = getApiBase();
    let fullResponse = "";
    abortRef.current = new AbortController();

    try {
      if (isWeb) {
        // Web: use SSE streaming
        const res = await fetch(`${baseUrl}/api/ai/explain`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ concept: q, context: context.trim() || undefined }),
          signal: abortRef.current.signal,
        });

        if (!res.ok || !res.body) throw new Error("Failed to get response");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const parsed = JSON.parse(line.slice(6));
              if (parsed.content) {
                fullResponse += parsed.content;
                setCurrentResponse(fullResponse);
                scrollRef.current?.scrollToEnd({ animated: false });
              }
            } catch {}
          }
        }
      } else {
        // Native (Android/iOS): use simple JSON endpoint
        const res = await fetch(`${baseUrl}/api/ai/explain/simple`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ concept: q, context: context.trim() || undefined }),
          signal: abortRef.current.signal,
        });

        if (!res.ok) throw new Error("Failed to get response");
        const json = await res.json();
        fullResponse = json.content ?? "";
        setCurrentResponse(fullResponse);
      }

      const session: ExplainSession = {
        concept: q,
        context: context.trim(),
        response: fullResponse,
        timestamp: new Date(),
      };
      setHistory((h) => [session, ...h]);
      setSelectedSession(session);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setCurrentResponse("Sorry, something went wrong. Please try again.");
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const displaySession = selectedSession || (currentResponse ? { concept: concept.trim(), response: currentResponse } : null);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* Header */}
      <View style={styles.header}>
        <LinearGradient
          colors={["#9b59b6", "#7d3c98"]}
          style={styles.headerIconBg}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <MaterialCommunityIcons name="brain" size={22} color={Colors.white} />
        </LinearGradient>
        <View>
          <Text style={styles.title}>AI Legal Tutor</Text>
          <Text style={styles.subtitle}>Powered by GPT-5.2</Text>
        </View>
      </View>

      {displaySession ? (
        // Response View
        <View style={styles.responseContainer}>
          <View style={styles.responseHeader}>
            <TouchableOpacity onPress={() => { setSelectedSession(null); setCurrentResponse(""); setConcept(""); setContext(""); }}>
              <Feather name="arrow-left" size={20} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.responseConceptTitle}>{displaySession.concept}</Text>
            {streaming && <ActivityIndicator color={Colors.accent} size="small" />}
          </View>
          <ScrollView ref={scrollRef} contentContainerStyle={styles.responseContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.responseText}>{displaySession.response}</Text>
            {streaming && <Text style={styles.cursorBlink}>▌</Text>}
            <View style={{ height: bottomPad + 80 }} />
          </ScrollView>
          {streaming && (
            <TouchableOpacity
              style={[styles.stopBtn, { bottom: bottomPad + 90 }]}
              onPress={() => abortRef.current?.abort()}
            >
              <Feather name="square" size={16} color={Colors.error} />
              <Text style={styles.stopBtnText}>Stop</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.mainContent, { paddingBottom: bottomPad + 80 }]} showsVerticalScrollIndicator={false}>
          {/* Input Area */}
          <View style={styles.inputCard}>
            <Text style={styles.inputLabel}>Legal Concept</Text>
            <TextInput
              style={styles.input}
              value={concept}
              onChangeText={setConcept}
              placeholder="e.g. Promissory Estoppel, Mens Rea..."
              placeholderTextColor={Colors.textMuted}
            />
            <Text style={styles.inputLabel}>Context (optional)</Text>
            <TextInput
              style={[styles.input, styles.contextInput]}
              value={context}
              onChangeText={setContext}
              placeholder="Any specific context or course area..."
              placeholderTextColor={Colors.textMuted}
              multiline
            />
            <TouchableOpacity
              style={[styles.explainBtn, (!concept.trim() || streaming) && styles.explainBtnDisabled]}
              onPress={() => handleExplain()}
              disabled={!concept.trim() || streaming}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#9b59b6", "#7d3c98"]}
                style={styles.explainBtnGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {streaming ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="brain" size={18} color={Colors.white} />
                    <Text style={styles.explainBtnText}>Explain This Concept</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Quick Concepts */}
          <Text style={styles.sectionTitle}>Quick Explain</Text>
          <View style={styles.quickGrid}>
            {QUICK_CONCEPTS.map((q) => (
              <TouchableOpacity
                key={q}
                style={styles.quickChip}
                onPress={() => { setConcept(q); handleExplain(q); }}
                activeOpacity={0.7}
              >
                <Text style={styles.quickChipText}>{q}</Text>
                <Feather name="zap" size={12} color="#9b59b6" />
              </TouchableOpacity>
            ))}
          </View>

          {/* History */}
          {history.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Recent Explanations</Text>
              {history.slice(0, 5).map((session, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.historyItem}
                  onPress={() => setSelectedSession(session)}
                  activeOpacity={0.75}
                >
                  <View style={styles.historyIcon}>
                    <MaterialCommunityIcons name="brain" size={16} color="#9b59b6" />
                  </View>
                  <View style={styles.historyContent}>
                    <Text style={styles.historyConceptName}>{session.concept}</Text>
                    <Text style={styles.historyPreview} numberOfLines={1}>{session.response}</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              ))}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textMuted, fontFamily: "Inter_400Regular" },
  mainContent: { paddingHorizontal: 20 },
  inputCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
    marginBottom: 24,
  },
  inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.text,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    padding: 12,
  },
  contextInput: { height: 72, textAlignVertical: "top" },
  explainBtn: { borderRadius: 12, overflow: "hidden", marginTop: 4 },
  explainBtnDisabled: { opacity: 0.5 },
  explainBtnGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  explainBtnText: { color: Colors.white, fontFamily: "Inter_700Bold", fontSize: 15 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text, marginBottom: 12 },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 24 },
  quickChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickChipText: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_500Medium" },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.backgroundCard,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  historyIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#9b59b622",
    alignItems: "center",
    justifyContent: "center",
  },
  historyContent: { flex: 1 },
  historyConceptName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.text },
  historyPreview: { fontSize: 12, color: Colors.textMuted, fontFamily: "Inter_400Regular", marginTop: 2 },
  // Response
  responseContainer: { flex: 1 },
  responseHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: 12,
  },
  responseConceptTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.text },
  responseContent: { padding: 20 },
  responseText: {
    fontSize: 16,
    color: Colors.text,
    fontFamily: "Inter_400Regular",
    lineHeight: 26,
  },
  cursorBlink: { color: Colors.accent, fontSize: 18 },
  stopBtn: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.backgroundCard,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.error + "44",
  },
  stopBtnText: { color: Colors.error, fontFamily: "Inter_600SemiBold", fontSize: 13 },
});
