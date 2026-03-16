import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Animated,
  Platform,
  PanResponder,
  Alert,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import {
  useGetFlashcards,
  useGetFlashcardDeck,
  useCreateFlashcardDeck,
  useDeleteFlashcardDeck,
  useCreateFlashcard,
  useDeleteFlashcard,
  useReviewFlashcard,
} from "@workspace/api-client-react";
import { Colors } from "@/constants/colors";

const SUBJECTS = ["Contracts", "Torts", "Constitutional Law", "Criminal Law", "Property", "Civil Procedure", "Evidence", "Admin Law", "Other"];

function DeckCard({ deck, onPress, onDelete }: { deck: any; onPress: () => void; onDelete: () => void }) {
  const pct = deck.cardCount > 0 ? Math.round((deck.masteredCount / deck.cardCount) * 100) : 0;
  return (
    <TouchableOpacity style={styles.deckCard} onPress={onPress} activeOpacity={0.75} onLongPress={onDelete}>
      <View style={[styles.deckColorBar, { backgroundColor: deck.color }]} />
      <View style={styles.deckContent}>
        <View style={styles.deckCardHeader}>
          <Text style={styles.deckTitle}>{deck.title}</Text>
          <TouchableOpacity onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Feather name="trash-2" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
        <Text style={styles.deckSubject}>{deck.subject}</Text>
        <View style={styles.deckStats}>
          <Text style={styles.deckCardCount}>{deck.cardCount} cards</Text>
          <View style={styles.deckProgressRow}>
            <View style={styles.deckProgressBar}>
              <View style={[styles.deckProgressFill, { width: `${pct}%`, backgroundColor: deck.color }]} />
            </View>
            <Text style={[styles.deckPct, { color: deck.color }]}>{pct}%</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function FlashcardStudyView({ deck, onClose }: { deck: any; onClose: () => void }) {
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;
  const reviewFlashcard = useReviewFlashcard();
  const insets = useSafeAreaInsets();

  const cards = deck.cards || [];
  const current = cards[cardIndex];

  const flip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(flipAnim, {
      toValue: flipped ? 0 : 1,
      useNativeDriver: true,
    }).start(() => setFlipped((f) => !f));
  };

  // Cross-platform flip: use opacity so Android doesn't show ghosting
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });
  const rotateY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });
  const frontStyle = {
    transform: [{ rotateY }],
    opacity: frontOpacity,
  };
  const backStyle = {
    transform: [
      {
        rotateY: flipAnim.interpolate({
          inputRange: [0, 1],
          outputRange: ["180deg", "360deg"],
        }),
      },
    ],
    opacity: backOpacity,
  };

  const handleAnswer = async (correct: boolean) => {
    if (!current) return;
    Haptics.impactAsync(correct ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
    try {
      await reviewFlashcard.mutateAsync({ deckId: deck.id, cardId: current.id, data: { correct } });
    } catch {}
    if (cardIndex + 1 >= cards.length) {
      setCompleted(true);
    } else {
      setCardIndex(cardIndex + 1);
      setFlipped(false);
      flipAnim.setValue(0);
    }
  };

  if (cards.length === 0) {
    return (
      <View style={[styles.studyContainer, { paddingTop: insets.top + 16 }]}>
        <View style={styles.studyHeader}>
          <TouchableOpacity onPress={onClose}><Feather name="x" size={24} color={Colors.text} /></TouchableOpacity>
          <Text style={styles.studyTitle}>{deck.title}</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.studyEmpty}>
          <MaterialCommunityIcons name="cards-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.studyEmptyText}>No cards in this deck yet</Text>
        </View>
      </View>
    );
  }

  if (completed) {
    return (
      <View style={[styles.studyContainer, { paddingTop: insets.top + 16 }]}>
        <View style={styles.studyHeader}>
          <TouchableOpacity onPress={onClose}><Feather name="x" size={24} color={Colors.text} /></TouchableOpacity>
          <Text style={styles.studyTitle}>Complete!</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.completedView}>
          <MaterialCommunityIcons name="trophy-outline" size={64} color={Colors.accent} />
          <Text style={styles.completedTitle}>Deck Finished</Text>
          <Text style={styles.completedSub}>You've gone through all {cards.length} cards.</Text>
          <TouchableOpacity style={styles.restartBtn} onPress={() => { setCardIndex(0); setCompleted(false); setFlipped(false); flipAnim.setValue(0); }}>
            <Text style={styles.restartBtnText}>Study Again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.studyContainer, { paddingTop: insets.top + 16 }]}>
      <View style={styles.studyHeader}>
        <TouchableOpacity onPress={onClose}><Feather name="x" size={24} color={Colors.text} /></TouchableOpacity>
        <Text style={styles.studyTitle}>{deck.title}</Text>
        <Text style={styles.studyProgress}>{cardIndex + 1}/{cards.length}</Text>
      </View>

      <View style={styles.progressBarStudy}>
        <View style={[styles.progressFillStudy, { width: `${((cardIndex + 1) / cards.length) * 100}%`, backgroundColor: deck.color }]} />
      </View>

      <View style={styles.cardContainer}>
        <TouchableOpacity onPress={flip} activeOpacity={0.95} style={styles.cardTouchable}>
          <Animated.View style={[styles.flashcard, styles.flashcardFront, frontStyle]}>
            <LinearGradient colors={[Colors.backgroundCard, Colors.surface]} style={styles.cardGrad}>
              <Text style={styles.cardSideLabel}>TERM</Text>
              <Text style={styles.cardText}>{current?.front}</Text>
              <Text style={styles.tapHint}>Tap to reveal</Text>
            </LinearGradient>
          </Animated.View>
          <Animated.View style={[styles.flashcard, styles.flashcardBack, backStyle]}>
            <LinearGradient colors={[Colors.primary, Colors.primaryLight]} style={styles.cardGrad}>
              <Text style={[styles.cardSideLabel, { color: Colors.accentLight }]}>DEFINITION</Text>
              <Text style={[styles.cardText, { color: Colors.text }]}>{current?.back}</Text>
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>
      </View>

      {flipped && (
        <View style={styles.answerButtons}>
          <TouchableOpacity style={[styles.answerBtn, styles.incorrectBtn]} onPress={() => handleAnswer(false)}>
            <Feather name="x" size={22} color={Colors.error} />
            <Text style={[styles.answerBtnText, { color: Colors.error }]}>Again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.answerBtn, styles.correctBtn]} onPress={() => handleAnswer(true)}>
            <Feather name="check" size={22} color={Colors.success} />
            <Text style={[styles.answerBtnText, { color: Colors.success }]}>Got it</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function FlashcardsScreen() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const { data: decksRaw, refetch } = useGetFlashcards();
  const decks: any[] = Array.isArray(decksRaw) ? decksRaw : [];
  const createDeck = useCreateFlashcardDeck();
  const deleteDeck = useDeleteFlashcardDeck();
  const createCard = useCreateFlashcard();

  const [showCreate, setShowCreate] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(null);
  const [showAddCard, setShowAddCard] = useState(false);
  const [studyingDeckId, setStudyingDeckId] = useState<number | null>(null);

  const [newDeckTitle, setNewDeckTitle] = useState("");
  const [newDeckSubject, setNewDeckSubject] = useState(SUBJECTS[0]);
  const [newDeckColor, setNewDeckColor] = useState(Colors.deckColors[0]);
  const [newCardFront, setNewCardFront] = useState("");
  const [newCardBack, setNewCardBack] = useState("");

  const { data: selectedDeck, refetch: refetchDeck } = useGetFlashcardDeck(
    selectedDeckId ?? 0,
    { query: { enabled: !!selectedDeckId } }
  );

  const studyDeck = selectedDeckId && studyingDeckId === selectedDeckId ? selectedDeck : null;

  const handleCreateDeck = async () => {
    if (!newDeckTitle.trim()) return;
    try {
      await createDeck.mutateAsync({ data: { title: newDeckTitle.trim(), subject: newDeckSubject, color: newDeckColor } });
      setNewDeckTitle("");
      setShowCreate(false);
      refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to create deck. Please try again.");
    }
  };

  const handleDeleteDeck = (deckId: number) => {
    Alert.alert("Delete Deck", "Are you sure you want to delete this deck and all its cards?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          try {
            await deleteDeck.mutateAsync({ deckId });
            refetch();
            if (selectedDeckId === deckId) setSelectedDeckId(null);
          } catch {}
        }
      }
    ]);
  };

  const handleAddCard = async () => {
    if (!newCardFront.trim() || !newCardBack.trim() || !selectedDeckId) return;
    try {
      await createCard.mutateAsync({ deckId: selectedDeckId, data: { front: newCardFront.trim(), back: newCardBack.trim() } });
      setNewCardFront("");
      setNewCardBack("");
      setShowAddCard(false);
      refetchDeck();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to add card. Please try again.");
    }
  };

  if (studyingDeckId && selectedDeck && studyingDeckId === selectedDeckId) {
    return (
      <Modal visible animationType="slide" statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          <FlashcardStudyView deck={selectedDeck} onClose={() => { setStudyingDeckId(null); refetchDeck(); refetch(); }} />
        </View>
      </Modal>
    );
  }

  if (selectedDeckId && selectedDeck) {
    const deckCards = (selectedDeck as any).cards || [];
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedDeckId(null)}>
            <Feather name="arrow-left" size={22} color={Colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTitle}>
            <Text style={styles.title}>{(selectedDeck as any).title}</Text>
            <Text style={styles.subtitle}>{(selectedDeck as any).subject}</Text>
          </View>
          <TouchableOpacity
            style={styles.studyBtn}
            onPress={() => setStudyingDeckId(selectedDeckId)}
          >
            <Text style={styles.studyBtnText}>Study</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.cardList} showsVerticalScrollIndicator={false}>
          {deckCards.map((card: any) => (
            <View key={card.id} style={[styles.cardItem, card.mastered && styles.cardItemMastered]}>
              <View style={styles.cardItemContent}>
                <Text style={styles.cardItemFront}>{card.front}</Text>
                <Text style={styles.cardItemBack}>{card.back}</Text>
              </View>
              {card.mastered && (
                <View style={styles.masteredBadge}>
                  <Feather name="check-circle" size={16} color={Colors.success} />
                </View>
              )}
            </View>
          ))}
          {deckCards.length === 0 && (
            <View style={styles.emptyCards}>
              <MaterialCommunityIcons name="cards-outline" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No cards yet. Add your first card below.</Text>
            </View>
          )}
        </ScrollView>

        <TouchableOpacity
          style={[styles.fab, { bottom: isWeb ? 34 + 16 : insets.bottom + 80 + 16 }]}
          onPress={() => setShowAddCard(true)}
        >
          <Feather name="plus" size={24} color={Colors.textInverse} />
        </TouchableOpacity>

        <Modal visible={showAddCard} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>Add Card</Text>
              <Text style={styles.inputLabel}>Front (Term)</Text>
              <TextInput
                style={styles.input}
                value={newCardFront}
                onChangeText={setNewCardFront}
                placeholder="Enter legal term..."
                placeholderTextColor={Colors.textMuted}
                multiline
              />
              <Text style={styles.inputLabel}>Back (Definition)</Text>
              <TextInput
                style={[styles.input, styles.inputTall]}
                value={newCardBack}
                onChangeText={setNewCardBack}
                placeholder="Enter definition..."
                placeholderTextColor={Colors.textMuted}
                multiline
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddCard(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmBtn} onPress={handleAddCard}>
                  <Text style={styles.confirmBtnText}>Add Card</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Flashcards</Text>
          <Text style={styles.subtitle}>{decks.length} decks</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreate(true)}>
          <Feather name="plus" size={20} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.deckList} showsVerticalScrollIndicator={false}>
        {(decks as any[]).map((deck) => (
          <DeckCard
            key={deck.id}
            deck={deck}
            onPress={() => setSelectedDeckId(deck.id)}
            onDelete={() => handleDeleteDeck(deck.id)}
          />
        ))}
        {decks.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="cards-outline" size={52} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Decks Yet</Text>
            <Text style={styles.emptyText}>Create your first flashcard deck to start studying.</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={showCreate} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>New Deck</Text>
            <Text style={styles.inputLabel}>Title</Text>
            <TextInput
              style={styles.input}
              value={newDeckTitle}
              onChangeText={setNewDeckTitle}
              placeholder="e.g. Contracts Midterm"
              placeholderTextColor={Colors.textMuted}
            />
            <Text style={styles.inputLabel}>Subject</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {SUBJECTS.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.chip, newDeckSubject === s && styles.chipSelected]}
                  onPress={() => setNewDeckSubject(s)}
                >
                  <Text style={[styles.chipText, newDeckSubject === s && styles.chipTextSelected]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.inputLabel}>Color</Text>
            <View style={styles.colorRow}>
              {Colors.deckColors.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorDot, { backgroundColor: c }, newDeckColor === c && styles.colorDotSelected]}
                  onPress={() => setNewDeckColor(c)}
                />
              ))}
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCreate(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleCreateDeck}>
                <Text style={styles.confirmBtnText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 16,
  },
  headerTitle: { flex: 1, paddingHorizontal: 12 },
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
  studyBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  studyBtnText: { color: Colors.textInverse, fontFamily: "Inter_700Bold", fontSize: 14 },
  deckList: { paddingHorizontal: 20, paddingBottom: 120, gap: 12 },
  deckCard: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    overflow: "hidden",
  },
  deckColorBar: { width: 5 },
  deckContent: { flex: 1, padding: 14 },
  deckCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  deckTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text, flex: 1 },
  deckSubject: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_400Regular", marginTop: 3, marginBottom: 10 },
  deckStats: { gap: 6 },
  deckCardCount: { fontSize: 13, color: Colors.textMuted, fontFamily: "Inter_400Regular" },
  deckProgressRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  deckProgressBar: { flex: 1, height: 5, backgroundColor: Colors.surface, borderRadius: 3, overflow: "hidden" },
  deckProgressFill: { height: "100%", borderRadius: 3 },
  deckPct: { fontSize: 12, fontFamily: "Inter_700Bold", minWidth: 32, textAlign: "right" },
  cardList: { paddingHorizontal: 20, paddingBottom: 140, gap: 10 },
  cardItem: {
    backgroundColor: Colors.backgroundCard,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
  },
  cardItemMastered: { borderColor: Colors.success + "44" },
  cardItemContent: { flex: 1 },
  cardItemFront: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: Colors.text, marginBottom: 4 },
  cardItemBack: { fontSize: 13, color: Colors.textSecondary, fontFamily: "Inter_400Regular", lineHeight: 18 },
  masteredBadge: { marginLeft: 10 },
  emptyCards: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20, paddingHorizontal: 20 },
  fab: {
    position: "absolute",
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: Colors.backgroundSecondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: Colors.text, marginBottom: 4 },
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
  inputTall: { height: 100, textAlignVertical: "top" },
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
  colorRow: { flexDirection: "row", gap: 10 },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "transparent",
  },
  colorDotSelected: { borderColor: Colors.white, transform: [{ scale: 1.2 }] },
  modalButtons: { flexDirection: "row", gap: 12, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  cancelBtnText: { color: Colors.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 15 },
  confirmBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: Colors.accent, alignItems: "center" },
  confirmBtnText: { color: Colors.textInverse, fontFamily: "Inter_700Bold", fontSize: 15 },
  // Study Mode
  studyContainer: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: 20 },
  studyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 16,
  },
  studyTitle: { fontSize: 17, fontFamily: "Inter_700Bold", color: Colors.text },
  studyProgress: { fontSize: 15, color: Colors.textSecondary, fontFamily: "Inter_500Medium" },
  progressBarStudy: { height: 4, backgroundColor: Colors.surface, borderRadius: 2, marginBottom: 24, overflow: "hidden" },
  progressFillStudy: { height: "100%", borderRadius: 2 },
  cardContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  cardTouchable: { width: "100%", aspectRatio: 0.75 },
  flashcard: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 20,
    overflow: "hidden",
  },
  flashcardFront: {},
  flashcardBack: {},
  cardGrad: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  cardSideLabel: { fontSize: 12, fontFamily: "Inter_700Bold", color: Colors.textMuted, letterSpacing: 1.5, marginBottom: 20 },
  cardText: { fontSize: 22, fontFamily: "Inter_600SemiBold", color: Colors.text, textAlign: "center", lineHeight: 32 },
  tapHint: { position: "absolute", bottom: 24, fontSize: 13, color: Colors.textMuted, fontFamily: "Inter_400Regular" },
  answerButtons: { flexDirection: "row", gap: 16, paddingVertical: 24 },
  answerBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  incorrectBtn: { borderColor: Colors.error + "66", backgroundColor: Colors.error + "11" },
  correctBtn: { borderColor: Colors.success + "66", backgroundColor: Colors.success + "11" },
  answerBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  studyEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  studyEmptyText: { fontSize: 16, color: Colors.textSecondary, fontFamily: "Inter_400Regular" },
  completedView: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  completedTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: Colors.text },
  completedSub: { fontSize: 16, color: Colors.textSecondary, fontFamily: "Inter_400Regular" },
  restartBtn: {
    marginTop: 20,
    backgroundColor: Colors.accent,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
  },
  restartBtnText: { color: Colors.textInverse, fontFamily: "Inter_700Bold", fontSize: 16 },
  doneBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  doneBtnText: { color: Colors.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 16 },
});
