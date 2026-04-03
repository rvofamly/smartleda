import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.get("/settings/:key", async (req, res): Promise<void> => {
  const { key } = req.params;
  const [setting] = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
  if (!setting) {
    res.status(404).json({ error: "Setting not found" });
    return;
  }
  res.json({ key: setting.key, value: setting.value });
});

router.put("/settings/:key", async (req, res): Promise<void> => {
  const { key } = req.params;
  const value = req.body?.value;
  if (typeof value !== "string" || value.trim() === "") {
    res.status(400).json({ error: "value is required" });
    return;
  }
  const [setting] = await db
    .insert(settingsTable)
    .values({ key, value })
    .onConflictDoUpdate({ target: settingsTable.key, set: { value } })
    .returning();
  res.json({ key: setting.key, value: setting.value });
});

router.post("/notes/stream", async (req, res): Promise<void> => {
  const content = req.body?.content;
  if (typeof content !== "string" || content.trim() === "") {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const [promptSetting] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "notes-prompt"));

  const systemPrompt = promptSetting?.value ??
    "Du er en erfaren praktiserende læge. Renskiv følgende konsultationsnotater til et klart og struktureret format med korrekt stavning og sætningsopbygning. Bevar alle medicinske fakta præcist som angivet. Output skal være professionelt, overskueligt og let læseligt. Skriv på dansk.";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: content },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  } catch (err) {
    req.log.error({ err }, "Error streaming notes");
    res.write(`data: ${JSON.stringify({ error: "Streaming failed" })}\n\n`);
  }

  res.end();
});

router.post("/dd/stream", async (req, res): Promise<void> => {
  const symptoms = req.body?.symptoms;
  if (typeof symptoms !== "string" || symptoms.trim() === "") {
    res.status(400).json({ error: "symptoms is required" });
    return;
  }

  const [promptSetting] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "dd-prompt"));

  const systemPrompt = promptSetting?.value ??
    "Du er en erfaren dansk klinisk læge med bred diagnostisk ekspertise. Du modtager en beskrivelse af patientens symptomer, anamnese og fund og skal generere en struktureret differentialdiagnose-liste.\n\nFor hvert bud:\n1. Diagnose – dansk navn (og latin/internationalt navn)\n2. Sandsynlighed – Høj / Middel / Lav\n3. Understøttende fund – symptomer/fund der taler FOR\n4. Imod – hvad der evt. taler imod\n5. Næste skridt – relevante undersøgelser, blodprøver, billeddiagnostik eller specialisthenvisning\n\nOrganisér fra mest til mindst sandsynlig. Skriv præcist og klinisk på dansk.";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: symptoms },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  } catch (err) {
    req.log.error({ err }, "Error streaming DD");
    res.write(`data: ${JSON.stringify({ error: "Streaming failed" })}\n\n`);
  }

  res.end();
});

const DD_JSON_FORMAT_INSTRUCTION = `

OUTPUTFORMAT – FØLG DETTE PRÆCIST:
Returner KUN et JSON-array. Ingen anden tekst, ingen forklaringer, ingen markdown-fencing.
Hvert element i arrayet har disse felter:
  "name"             – diagnose navn på dansk (inkl. evt. latinsk/internationalt navn i parentes)
  "category"         – én af: "Muskuloskeletal", "Kardiel", "Pulmonal", "Gastrointestinal", "Neurologisk", "Infektiøs", "Metabolisk", "Psykiatrisk", "Andet"
  "probability"      – præcis én af: "Most likely", "Likely", "Consider", "Rule out"
  "rationale"        – 1-2 sætninger overordnet klinisk begrundelse på dansk
  "for_diagnosen"    – array af 2-4 korte punkter (strings) der taler FOR diagnosen
  "imod_diagnosen"   – array af 1-3 korte punkter (strings) der taler IMOD diagnosen

Sortér fra mest til mindst sandsynlig. Max 6 diagnoser.

Eksempel:
[
  {
    "name": "Costochondritis (Tietzes syndrom)",
    "category": "Muskuloskeletal",
    "probability": "Most likely",
    "rationale": "Skarp lokaliseret smerte ved palpation over costae, forværres ved dyb indånding og lejeskift. Klinisk diagnose uden behov for yderligere udredning.",
    "for_diagnosen": ["Lokaliseret palperingsømhed over costae", "Forværring ved dyb indånding og lejeskift", "Ingen kardielle tegn", "Ung kvinde uden risikofaktorer"],
    "imod_diagnosen": ["Kan ikke helt udelukke pleurit ved inspiratorisk smerte"]
  }
]`;

const DD_FOLLOWUP_INSTRUCTION = `Du er en erfaren dansk klinisk læge. Baseret på patientbeskrivelsen og de foreslåede differentialdiagnoser skal du identificere 2-4 kortfattede opklarende spørgsmål som DU SOM LÆGE kan besvare ud fra din egen kliniske vurdering, journaloplysninger eller en hurtig ekstra undersøgelse – IKKE spørgsmål der kræver en ny patientsamtale.

Eksempler på gode spørgsmål:
- "Er der EKG-forandringer forenelige med perikarditis?"
- "Er D-dimer forhøjet?"
- "Er der rejseanamnese til tropiske områder?"
- "Er der familiehistorie med autoimmun sygdom?"
- "Er der tidligere lignende episoder i journalen?"

Returner KUN et JSON-array af strings. Ingen anden tekst.
Eksempel: ["Er der palpationsømhed specifikt over costochondrale overgange?", "Er der feber eller forhøjet CRP?"]`;

router.post("/dd/structured", async (req, res): Promise<void> => {
  const symptoms = req.body?.symptoms;
  if (typeof symptoms !== "string" || symptoms.trim() === "") {
    res.status(400).json({ error: "symptoms is required" });
    return;
  }

  const [promptSetting] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "dd-prompt"));

  const basePrompt = promptSetting?.value ??
    "Du er en erfaren dansk klinisk læge med bred diagnostisk ekspertise. Du modtager en beskrivelse af patientens symptomer, anamnese og fund og skal generere en struktureret differentialdiagnose-liste. Organisér fra mest til mindst sandsynlig. Skriv præcist og klinisk på dansk.";

  const systemPrompt = basePrompt + DD_JSON_FORMAT_INSTRUCTION;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: symptoms },
      ],
      stream: false,
    });

    const raw = completion.choices[0]?.message?.content ?? "[]";
    let diagnoses: unknown[];
    try {
      const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      diagnoses = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.diagnoses) ? parsed.diagnoses : []);
    } catch {
      req.log.error({ raw }, "Failed to parse DD structured response as JSON");
      res.status(502).json({ error: "AI returnerede ugyldigt format. Prøv igen." });
      return;
    }

    res.json({ diagnoses });
  } catch (err) {
    req.log.error({ err }, "Error generating structured DD");
    res.status(500).json({ error: "Struktureret DD kunne ikke genereres." });
  }
});

router.post("/dd/follow-up", async (req, res): Promise<void> => {
  const symptoms = req.body?.symptoms;
  const diagnoses = req.body?.diagnoses;
  if (typeof symptoms !== "string" || !symptoms.trim()) {
    res.status(400).json({ error: "symptoms is required" });
    return;
  }

  const diagnosesText = Array.isArray(diagnoses)
    ? diagnoses.map((d: { name?: string }) => d.name).filter(Boolean).join(", ")
    : "";

  const userContent = `Patientbeskrivelse:\n${symptoms}\n\nForeslåede diagnoser: ${diagnosesText}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 512,
      messages: [
        { role: "system", content: DD_FOLLOWUP_INSTRUCTION },
        { role: "user", content: userContent },
      ],
      stream: false,
    });

    const raw = completion.choices[0]?.message?.content ?? "[]";
    let questions: string[] = [];
    try {
      const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      questions = Array.isArray(parsed) ? parsed.filter((q: unknown) => typeof q === "string") : [];
    } catch {
      questions = [];
    }

    res.json({ follow_up_questions: questions });
  } catch (err) {
    req.log.error({ err }, "Error generating DD follow-up questions");
    res.status(500).json({ error: "Opfølgningsspørgsmål kunne ikke genereres." });
  }
});

export default router;
