import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { SymbolView } from "expo-symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useGetFlashcards, useGetCaseNotes } from "@workspace/api-client-react";
import { Colors } from "@/constants/colors";

function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={[styles.statIconBg, { backgroundColor: color + "22" }]}>
        <Feather name={icon as any} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({ icon, label, onPress, color }: { icon: string; label: string; onPress: () => void; color: string }) {
  return (
    <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
      <LinearGradient
        colors={[color + "33", color + "11"]}
        style={styles.quickActionGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Feather name={icon as any} size={22} color={color} />
      </LinearGradient>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const { data: decksRaw } = useGetFlashcards();
  const { data: casesRaw } = useGetCaseNotes();
  const decks: any[] = Array.isArray(decksRaw) ? decksRaw : [];
  const cases: any[] = Array.isArray(casesRaw) ? casesRaw : [];

  const totalCards = decks.reduce((sum: number, d: any) => sum + (d.cardCount || 0), 0);
  const masteredCards = decks.reduce((sum: number, d: any) => sum + (d.masteredCount || 0), 0);
  const masteryPct = totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 80 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <LinearGradient
        colors={[Colors.primary + "aa", Colors.background]}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.appName}>Counselor</Text>
        </View>
        <View style={styles.badgeContainer}>
          <Text style={styles.badge}>JD</Text>
        </View>
      </View>

      {/* Mastery Progress */}
      <View style={styles.progressCard}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressTitle}>Overall Mastery</Text>
          <Text style={styles.progressPct}>{masteryPct}%</Text>
        </View>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${masteryPct}%` }]} />
        </View>
        <Text style={styles.progressSub}>
          {masteredCards} of {totalCards} cards mastered
        </Text>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <StatCard label="Decks" value={decks.length} icon="layers" color={Colors.accent} />
        <StatCard label="Cases" value={cases.length} icon="file-text" color="#3a7bd5" />
        <StatCard label="Cards" value={totalCards} icon="credit-card" color="#27ae60" />
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickActions}>
        <QuickAction
          icon="layers"
          label="Study Flashcards"
          onPress={() => router.push("/(tabs)/flashcards")}
          color={Colors.accent}
        />
        <QuickAction
          icon="file-text"
          label="Case Notes"
          onPress={() => router.push("/(tabs)/cases")}
          color="#3a7bd5"
        />
        <QuickAction
          icon="cpu"
          label="AI Tutor"
          onPress={() => router.push("/(tabs)/ai")}
          color="#9b59b6"
        />
        <QuickAction
          icon="clock"
          label="Study Timer"
          onPress={() => router.push("/(tabs)/timer")}
          color="#27ae60"
        />
      </View>

      {/* Recent Decks */}
      {decks.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Decks</Text>
          {decks.slice(0, 3).map((deck: any) => (
            <TouchableOpacity
              key={deck.id}
              style={styles.deckRow}
              onPress={() => router.push(`/(tabs)/flashcards`)}
              activeOpacity={0.7}
            >
              <View style={[styles.deckDot, { backgroundColor: deck.color || Colors.accent }]} />
              <View style={styles.deckInfo}>
                <Text style={styles.deckName}>{deck.title}</Text>
                <Text style={styles.deckMeta}>{deck.subject} · {deck.cardCount} cards</Text>
              </View>
              <View style={styles.deckMastery}>
                <Text style={styles.deckMasteryText}>
                  {deck.cardCount > 0 ? Math.round((deck.masteredCount / deck.cardCount) * 100) : 0}%
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </>
      )}

      {/* Empty state */}
      {decks.length === 0 && cases.length === 0 && (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="school-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Start Studying</Text>
          <Text style={styles.emptyText}>
            Create flashcard decks, add case notes, or ask the AI tutor to explain legal concepts.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
  },
  headerGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  greeting: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
  },
  appName: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginTop: 2,
  },
  badgeContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    color: Colors.textInverse,
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  progressCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  progressPct: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.accent,
  },
  progressBar: {
    height: 8,
    backgroundColor: Colors.surface,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    backgroundColor: Colors.accent,
    borderRadius: 4,
  },
  progressSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.backgroundCard,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  statIconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
    marginBottom: 12,
  },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24,
  },
  quickAction: {
    width: "47%",
    backgroundColor: Colors.backgroundCard,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  quickActionGradient: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  deckRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.backgroundCard,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  deckDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  deckInfo: {
    flex: 1,
  },
  deckName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.text,
  },
  deckMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  deckMastery: {
    backgroundColor: Colors.accent + "22",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  deckMasteryText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    color: Colors.accent,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.text,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 20,
  },
});
