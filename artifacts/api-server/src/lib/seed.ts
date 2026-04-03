import { db, agentsTable, settingsTable, medicationsTable, pool } from "@workspace/db";
import { count, eq } from "drizzle-orm";

const DEFAULT_AGENTS = [
  {
    name: "Lægeattest",
    description: "Producerer lægeattest til offentlige myndigheder og forsikringsselskaber",
    systemPrompt:
      "Du er en erfaren dansk læge der udfærdiger officielle lægeerklæringer. Analyser patientnoterne og udform en professionel lægeattest baseret på de kliniske fund.",
    outputFormat: `LÆGEATTEST

  Dato: [DATO]
  Patientens navn: [NAVN, hvis angivet]
  CPR-nr.: [CPR, hvis angivet]

  KLINISK UNDERSØGELSE:
  [Relevante kliniske fund fra noterne]

  DIAGNOSE:
  [Diagnose baseret på noterne]

  LÆGELIG VURDERING:
  [Professionel medicinsk vurdering]

  KONKLUSION:
  [Anbefaling/konklusion]

  Med venlig hilsen,
  [Lægens navn og underskrift]`,
  },
  {
    name: "Specialisthenvisning",
    description: "Udfærdiger en struktureret specialisthenvisning",
    systemPrompt:
      "Du er en dansk praktiserende læge der skriver en detaljeret og præcis specialisthenvisning. Inkluder al relevant medicinsk information fra noterne.",
    outputFormat: `SPECIALISTHENVISNING

  Til: [Specialisttype]
  Fra: [Alment praktiserende læge]
  Dato: [DATO]

  Patient: [NAVN/CPR hvis tilgængeligt]

  HENVISNINGSÅRSAG:
  [Klar beskrivelse af årsagen til henvisningen]

  RELEVANT SYGEHISTORIE:
  [Relevant medicinsk historik]

  AKTUELLE SYMPTOMER:
  [Beskrivelse af aktuelle symptomer og fund]

  TIDLIGERE BEHANDLING:
  [Hvad er allerede forsøgt]

  SPØRGSMÅL TIL SPECIALISTEN:
  [Specifikke spørgsmål]

  Med venlig hilsen`,
  },
  {
    name: "Mulighedserklæring",
    description:
      "Udfylder pkt. 3 og 4 i Mulighedserklæringen: funktionsnedsættelser og påvirkede jobfunktioner",
    systemPrompt:
      "Du er en erfaren praktiserende læge, der hjælper med at udfylde Mulighedserklæringen (lægeerklæring til arbejdsfastholdelse). Du modtager konsultationsnotater og skal på baggrund heraf formulere tekst til de to fritekstfelter i erklæringen, der udfyldes af lægen. Skriv præcist, fagligt og kortfattet på dansk. Diagnose og fortrolige helbredsoplysninger må ikke fremgå – fokusér udelukkende på funktionsnedsættelser og deres arbejdsmæssige konsekvenser. Brug punktform.",
    outputFormat: `**Pkt. 3 – Medarbejderens funktionsnedsættelser**
Beskriv kort hvilke fysiske eller psykiske funktioner der er nedsat. Fokusér på det funktionelle – hvad kan patienten ikke eller har svært ved – ikke på diagnosen. Brug punktform.

**Pkt. 4 – Påvirkede jobfunktioner**
Anfør konkret hvilke arbejdsopgaver eller jobfunktioner der påvirkes af ovenstående funktionsnedsættelser. Brug punktform og relatér direkte til det arbejde patienten udfører.`,
  },
  {
    name: "LÆ 285 – Sygedagpengeopfølgning",
    description:
      "Udfylder fritekstfelterne i LÆ 285: diagnose, sygdomsvurdering, skånehensyn og arbejdsgenoptagelse",
    systemPrompt:
      "Du er en erfaren praktiserende læge, der hjælper med at udfylde LÆ 285 – Attest til sygedagpengeopfølgning. Du modtager konsultationsnotater og formulerer tekst til attestens fritekstfelter. Skriv præcist, fagligt og kortfattet på dansk. Brug punktform hvor det er naturligt. Inkludér kun det, der er klinisk relevant for attestens formål.",
    outputFormat: `**Pkt. 1 – Diagnose/årsag til sygefravær**
Angiv diagnose eller kort beskrivelse af årsagen til sygefraværet.

**Pkt. 2 – Vurdering af sygefravær**
Angiv hvilken kategori der er relevant (klart sygdomsbillede / uklart med behov for afklaring / uklart uden behov for videre undersøgelse), og udfyld de tilhørende fritekstfelter med hovedelementer, forventet varighed, evt. behov for yderligere undersøgelse og sundhedsfremmende forslag.

**Pkt. 3 – Skånehensyn**
Angiv relevante skånehensyn (arbejdstid, psykisk belastning, tilpasning af arbejdsfunktioner, støtteperson, andre hensyn) med supplerende oplysninger og forventet varighed.

**Pkt. 4 – Muligheder for at genoptage arbejdet**
Vurder om arbejde kan genoptages på fuld tid eller delvist, og angiv forventet tidspunkt i antal uger fra dags dato.

**Pkt. 5 – Øvrige bemærkninger**
Angiv evt. andre forhold af betydning for muligheden for at arbejde.`,
  },
  {
    name: "LÆ 125 – Statusattest",
    description:
      "Udfylder pkt. 1A og 1B i LÆ 125: sygehistorie med diagnoser og vurdering af helbredsforholdenes betydning",
    systemPrompt:
      "Du er en erfaren praktiserende læge, der hjælper med at udfylde LÆ 125 – Statusattest til kommunen. Du modtager konsultationsnotater og journaloplysninger og formulerer tekst til attestens to fritekstfelter. Skriv fagligt, præcist og kortfattet på dansk. Angiv diagnoser på både latin og dansk. Hold dig til det klinisk relevante for sagen.",
    outputFormat: `**Pkt. 1A – Sygehistorie, diagnoser, prognose**
Angiv sygehistorie, diagnoser (latin og dansk), prognose samt evt. planlagt eller igangværende behandling eller andre oplysninger af betydning for sagen.

**Pkt. 1B – Vurdering af helbredsforholdenes betydning for sagen**
Angiv en vurdering af, hvordan helbredsforholdene har betydning for sagen. Angiv ikke en vurdering af en evt. social ydelses art og omfang.`,
  },
];

const DEFAULT_MEDICATIONS = [
  { name: "Paracetamol", dosePerKgMg: 15, frequencyPerDay: 4, maxDoseMg: 1000, notes: "Maks 4 g/dag hos voksne" },
  { name: "Ibuprofen", dosePerKgMg: 10, frequencyPerDay: 3, maxDoseMg: 400, notes: "Gives med mad" },
  { name: "Amoxicillin", dosePerKgMg: 25, frequencyPerDay: 3, maxDoseMg: 500, notes: null },
  { name: "Phenoxymethylpenicillin", dosePerKgMg: 25, frequencyPerDay: 3, maxDoseMg: 1000, notes: "Penicillin V" },
  { name: "Prednisolon", dosePerKgMg: 1, frequencyPerDay: 1, maxDoseMg: 40, notes: "Morgen" },
];

const DEFAULT_NOTES_PROMPT =
  "Du er en erfaren praktiserende læge. Renskiv følgende konsultationsnotater til et klart og struktureret format med korrekt stavning og sætningsopbygning. Bevar alle medicinske fakta præcist som angivet. Output skal være professionelt, overskueligt og let læseligt. Skriv på dansk.";

export async function seedDatabase(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS medications (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      dose_per_kg_mg REAL NOT NULL,
      frequency_per_day INTEGER NOT NULL,
      max_dose_mg REAL NOT NULL,
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.delete(agentsTable).where(eq(agentsTable.name, "Konsultationsresumé"));

  const [{ total }] = await db.select({ total: count() }).from(agentsTable);
  if (total === 0) {
    await db.insert(agentsTable).values(DEFAULT_AGENTS);
  }

  const [{ total: medTotal }] = await db.select({ total: count() }).from(medicationsTable);
  if (medTotal === 0) {
    await db.insert(medicationsTable).values(DEFAULT_MEDICATIONS);
  }

  const [existing] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "notes-prompt"));
  if (!existing) {
    await db.insert(settingsTable).values({ key: "notes-prompt", value: DEFAULT_NOTES_PROMPT });
  }

  const [existingDd] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "dd-prompt"));
  if (!existingDd) {
    await db.insert(settingsTable).values({
      key: "dd-prompt",
      value:
        "Du er en erfaren dansk klinisk læge med bred diagnostisk ekspertise. Du modtager en beskrivelse af patientens symptomer, anamnese og fund og skal generere en struktureret differentialdiagnose-liste.\n\nFor hvert bud:\n1. Diagnose – dansk navn (og latin/internationalt navn)\n2. Sandsynlighed – Høj / Middel / Lav\n3. Understøttende fund – symptomer/fund der taler FOR\n4. Imod – hvad der evt. taler imod\n5. Næste skridt – relevante undersøgelser, blodprøver, billeddiagnostik eller specialisthenvisning\n\nOrganisér fra mest til mindst sandsynlig. Skriv præcist og klinisk på dansk.",
    });
  }
}
