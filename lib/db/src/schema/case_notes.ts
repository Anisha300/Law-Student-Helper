import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const caseNotesTable = pgTable("case_notes", {
  id: serial("id").primaryKey(),
  caseName: text("case_name").notNull(),
  citation: text("citation").notNull(),
  subject: text("subject").notNull(),
  facts: text("facts").notNull(),
  issue: text("issue").notNull(),
  holding: text("holding").notNull(),
  reasoning: text("reasoning").notNull(),
  significance: text("significance").notNull(),
  tags: text("tags").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCaseNoteSchema = createInsertSchema(caseNotesTable).omit({ id: true, createdAt: true, updatedAt: true });

export type CaseNote = typeof caseNotesTable.$inferSelect;
export type InsertCaseNote = z.infer<typeof insertCaseNoteSchema>;
