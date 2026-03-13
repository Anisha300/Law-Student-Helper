import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, caseNotesTable } from "@workspace/db";
import { CreateCaseNoteBody } from "@workspace/api-zod";

const router: IRouter = Router();

// GET /cases
router.get("/", async (_req, res) => {
  try {
    const cases = await db.select().from(caseNotesTable).orderBy(caseNotesTable.updatedAt);
    res.json(cases.reverse());
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch cases" });
  }
});

// POST /cases
router.post("/", async (req, res) => {
  try {
    const body = CreateCaseNoteBody.parse(req.body);
    const [caseNote] = await db.insert(caseNotesTable).values(body).returning();
    res.status(201).json(caseNote);
  } catch (error) {
    res.status(400).json({ error: "Invalid request body" });
  }
});

// GET /cases/:caseId
router.get("/:caseId", async (req, res) => {
  try {
    const caseId = parseInt(req.params.caseId);
    const [caseNote] = await db
      .select()
      .from(caseNotesTable)
      .where(eq(caseNotesTable.id, caseId));
    if (!caseNote) return res.status(404).json({ error: "Case not found" });
    res.json(caseNote);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch case" });
  }
});

// PUT /cases/:caseId
router.put("/:caseId", async (req, res) => {
  try {
    const caseId = parseInt(req.params.caseId);
    const body = CreateCaseNoteBody.parse(req.body);
    const [caseNote] = await db
      .update(caseNotesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(caseNotesTable.id, caseId))
      .returning();
    if (!caseNote) return res.status(404).json({ error: "Case not found" });
    res.json(caseNote);
  } catch (error) {
    res.status(400).json({ error: "Invalid request" });
  }
});

// DELETE /cases/:caseId
router.delete("/:caseId", async (req, res) => {
  try {
    const caseId = parseInt(req.params.caseId);
    await db.delete(caseNotesTable).where(eq(caseNotesTable.id, caseId));
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete case" });
  }
});

export default router;
