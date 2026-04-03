import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { agentsTable } from "./agents";

export const processingsTable = pgTable("processings", {
  id: serial("id").primaryKey(),
  agentId: integer("agent_id").notNull().references(() => agentsTable.id, { onDelete: "cascade" }),
  agentName: text("agent_name").notNull(),
  inputNotes: text("input_notes").notNull(),
  outputText: text("output_text").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProcessingSchema = createInsertSchema(processingsTable).omit({ id: true, createdAt: true });
export type InsertProcessing = z.infer<typeof insertProcessingSchema>;
export type Processing = typeof processingsTable.$inferSelect;
