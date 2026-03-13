import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, flashcardDecksTable, flashcardsTable } from "@workspace/db";
import {
  CreateFlashcardDeckBody,
  CreateFlashcardBody,
  ReviewFlashcardBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

// GET /flashcards
router.get("/", async (_req, res) => {
  try {
    const decks = await db.select().from(flashcardDecksTable);
    const decksWithCounts = await Promise.all(
      decks.map(async (deck) => {
        const cards = await db
          .select()
          .from(flashcardsTable)
          .where(eq(flashcardsTable.deckId, deck.id));
        return {
          ...deck,
          cardCount: cards.length,
          masteredCount: cards.filter((c) => c.mastered).length,
        };
      })
    );
    res.json(decksWithCounts);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch decks" });
  }
});

// POST /flashcards
router.post("/", async (req, res) => {
  try {
    const body = CreateFlashcardDeckBody.parse(req.body);
    const [deck] = await db
      .insert(flashcardDecksTable)
      .values(body)
      .returning();
    res.status(201).json({ ...deck, cardCount: 0, masteredCount: 0 });
  } catch (error) {
    res.status(400).json({ error: "Invalid request body" });
  }
});

// GET /flashcards/:deckId
router.get("/:deckId", async (req, res) => {
  try {
    const deckId = parseInt(req.params.deckId);
    const [deck] = await db
      .select()
      .from(flashcardDecksTable)
      .where(eq(flashcardDecksTable.id, deckId));
    if (!deck) return res.status(404).json({ error: "Deck not found" });
    const cards = await db
      .select()
      .from(flashcardsTable)
      .where(eq(flashcardsTable.deckId, deckId));
    res.json({ ...deck, cards });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch deck" });
  }
});

// PUT /flashcards/:deckId
router.put("/:deckId", async (req, res) => {
  try {
    const deckId = parseInt(req.params.deckId);
    const body = CreateFlashcardDeckBody.parse(req.body);
    const [deck] = await db
      .update(flashcardDecksTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(flashcardDecksTable.id, deckId))
      .returning();
    if (!deck) return res.status(404).json({ error: "Deck not found" });
    const cards = await db
      .select()
      .from(flashcardsTable)
      .where(eq(flashcardsTable.deckId, deckId));
    res.json({
      ...deck,
      cardCount: cards.length,
      masteredCount: cards.filter((c) => c.mastered).length,
    });
  } catch (error) {
    res.status(400).json({ error: "Invalid request" });
  }
});

// DELETE /flashcards/:deckId
router.delete("/:deckId", async (req, res) => {
  try {
    const deckId = parseInt(req.params.deckId);
    await db
      .delete(flashcardDecksTable)
      .where(eq(flashcardDecksTable.id, deckId));
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete deck" });
  }
});

// POST /flashcards/:deckId/cards
router.post("/:deckId/cards", async (req, res) => {
  try {
    const deckId = parseInt(req.params.deckId);
    const body = CreateFlashcardBody.parse(req.body);
    const [card] = await db
      .insert(flashcardsTable)
      .values({ ...body, deckId })
      .returning();
    await db
      .update(flashcardDecksTable)
      .set({ updatedAt: new Date() })
      .where(eq(flashcardDecksTable.id, deckId));
    res.status(201).json(card);
  } catch (error) {
    res.status(400).json({ error: "Invalid request body" });
  }
});

// PUT /flashcards/:deckId/cards/:cardId
router.put("/:deckId/cards/:cardId", async (req, res) => {
  try {
    const cardId = parseInt(req.params.cardId);
    const body = CreateFlashcardBody.parse(req.body);
    const [card] = await db
      .update(flashcardsTable)
      .set(body)
      .where(eq(flashcardsTable.id, cardId))
      .returning();
    if (!card) return res.status(404).json({ error: "Card not found" });
    res.json(card);
  } catch (error) {
    res.status(400).json({ error: "Invalid request" });
  }
});

// DELETE /flashcards/:deckId/cards/:cardId
router.delete("/:deckId/cards/:cardId", async (req, res) => {
  try {
    const cardId = parseInt(req.params.cardId);
    await db.delete(flashcardsTable).where(eq(flashcardsTable.id, cardId));
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete card" });
  }
});

// POST /flashcards/:deckId/cards/:cardId/review
router.post("/:deckId/cards/:cardId/review", async (req, res) => {
  try {
    const cardId = parseInt(req.params.cardId);
    const body = ReviewFlashcardBody.parse(req.body);
    const [existingCard] = await db
      .select()
      .from(flashcardsTable)
      .where(eq(flashcardsTable.id, cardId));
    if (!existingCard) return res.status(404).json({ error: "Card not found" });

    const newReviewCount = existingCard.reviewCount + 1;
    const newCorrectCount = existingCard.correctCount + (body.correct ? 1 : 0);
    const mastered = body.correct
      ? newCorrectCount >= 3 && newCorrectCount / newReviewCount >= 0.8
      : false;

    const [card] = await db
      .update(flashcardsTable)
      .set({
        reviewCount: newReviewCount,
        correctCount: newCorrectCount,
        mastered,
      })
      .where(eq(flashcardsTable.id, cardId))
      .returning();
    res.json(card);
  } catch (error) {
    res.status(400).json({ error: "Invalid request" });
  }
});

export default router;
