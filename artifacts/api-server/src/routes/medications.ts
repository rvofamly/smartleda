import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, medicationsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/medications", async (req, res): Promise<void> => {
  const meds = await db.select().from(medicationsTable).orderBy(medicationsTable.name);
  res.json(meds);
});

router.post("/medications", async (req, res): Promise<void> => {
  const { name, dosePerKgMg, frequencyPerDay, maxDoseMg, notes } = req.body ?? {};
  if (!name || dosePerKgMg == null || frequencyPerDay == null || maxDoseMg == null) {
    res.status(400).json({ error: "name, dosePerKgMg, frequencyPerDay og maxDoseMg er påkrævet" });
    return;
  }
  const [med] = await db
    .insert(medicationsTable)
    .values({
      name: String(name).trim(),
      dosePerKgMg: Number(dosePerKgMg),
      frequencyPerDay: Number(frequencyPerDay),
      maxDoseMg: Number(maxDoseMg),
      notes: notes ? String(notes).trim() : null,
    })
    .returning();
  res.status(201).json(med);
});

router.patch("/medications/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Ugyldigt id" }); return; }
  const { name, dosePerKgMg, frequencyPerDay, maxDoseMg, notes } = req.body ?? {};
  const updates: Record<string, unknown> = {};
  if (name != null) updates.name = String(name).trim();
  if (dosePerKgMg != null) updates.dosePerKgMg = Number(dosePerKgMg);
  if (frequencyPerDay != null) updates.frequencyPerDay = Number(frequencyPerDay);
  if (maxDoseMg != null) updates.maxDoseMg = Number(maxDoseMg);
  if (notes !== undefined) updates.notes = notes ? String(notes).trim() : null;
  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "Ingen felter at opdatere" }); return; }
  const [med] = await db.update(medicationsTable).set(updates).where(eq(medicationsTable.id, id)).returning();
  if (!med) { res.status(404).json({ error: "Lægemiddel ikke fundet" }); return; }
  res.json(med);
});

router.delete("/medications/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Ugyldigt id" }); return; }
  const [med] = await db.delete(medicationsTable).where(eq(medicationsTable.id, id)).returning();
  if (!med) { res.status(404).json({ error: "Lægemiddel ikke fundet" }); return; }
  res.sendStatus(204);
});

export default router;
