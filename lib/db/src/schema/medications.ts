import { pgTable, text, serial, timestamp, real, integer } from "drizzle-orm/pg-core";

export const medicationsTable = pgTable("medications", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  dosePerKgMg: real("dose_per_kg_mg").notNull(),
  frequencyPerDay: integer("frequency_per_day").notNull(),
  maxDoseMg: real("max_dose_mg").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Medication = typeof medicationsTable.$inferSelect;
