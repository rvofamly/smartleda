import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle, Pencil, Trash2, Plus, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = "/api";

async function customFetch(url: string, opts: RequestInit = {}) {
  const res = await fetch(url, { credentials: "include", ...opts });
  if (!res.ok) {
    const msg = await res.text().catch(() => "Fejl");
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return res;
}

interface Medication {
  id: number;
  name: string;
  dosePerKgMg: number;
  frequencyPerDay: number;
  maxDoseMg: number;
  notes: string | null;
}

type TrafficColor = "green" | "yellow" | "red";

interface RenalRule {
  minEgfr: number;
  label: string;
  color: TrafficColor;
  desc: string;
}

const RENAL_DRUGS: Record<string, RenalRule[]> = {
  Metformin: [
    {
      minEgfr: 60,
      label: "Normal dosis",
      color: "green",
      desc: "Ingen justering nødvendig.",
    },
    {
      minEgfr: 45,
      label: "Brug med forsigtighed",
      color: "yellow",
      desc: "Monitorér nyrefunktion hvert 3.–6. måned.",
    },
    {
      minEgfr: 30,
      label: "Reducér dosis",
      color: "yellow",
      desc: "Halvér dosis. Monitorér nyrefunktion og serum-lactat nøje.",
    },
    {
      minEgfr: 0,
      label: "Kontraindiceret",
      color: "red",
      desc: "Seponér Metformin. Øget risiko for lactatacidose.",
    },
  ],
  Ibuprofen: [
    {
      minEgfr: 60,
      label: "Normal dosis",
      color: "green",
      desc: "Ingen justering nødvendig.",
    },
    {
      minEgfr: 30,
      label: "Brug med stor forsigtighed",
      color: "yellow",
      desc: "Kortvarig brug, lav dosis. Monitorér nyrefunktion og væskebalance.",
    },
    {
      minEgfr: 0,
      label: "Kontraindiceret",
      color: "red",
      desc: "Undgå NSAID. Øget risiko for akut nyreskade og hyperkalæmi.",
    },
  ],
  Ciprofloxacin: [
    {
      minEgfr: 50,
      label: "Normal dosis",
      color: "green",
      desc: "Normal dosis: 500–750 mg × 2 dagligt.",
    },
    {
      minEgfr: 30,
      label: "Reducér dosis",
      color: "yellow",
      desc: "500 mg × 2 dagligt. Monitorér nyrefunktion.",
    },
    {
      minEgfr: 0,
      label: "Reducér kraftigt",
      color: "red",
      desc: "250–500 mg × 1 dagligt. Dialysepatienter: 250–500 mg efter dialyse.",
    },
  ],
  Digoxin: [
    {
      minEgfr: 50,
      label: "Normal dosis",
      color: "green",
      desc: "0,125–0,25 mg × 1. Monitorér serum-digoxin regelmæssigt.",
    },
    {
      minEgfr: 30,
      label: "Reducér dosis",
      color: "yellow",
      desc: "0,0625–0,125 mg × 1. Monitorér serum-digoxin nøje.",
    },
    {
      minEgfr: 0,
      label: "Undgå / ekstrem forsigtighed",
      color: "red",
      desc: "Undgå hvis muligt. Evt. 0,0625 mg × 1 med tæt serum-digoxin monitorering.",
    },
  ],
};

function getRenalRule(drug: string, egfr: number): RenalRule | null {
  const rules = RENAL_DRUGS[drug];
  if (!rules) return null;
  return [...rules].sort((a, b) => b.minEgfr - a.minEgfr).find((r) => egfr >= r.minEgfr) ?? rules[rules.length - 1];
}

function TrafficLight({ color }: { color: TrafficColor }) {
  const styles: Record<TrafficColor, string> = {
    green: "bg-green-500",
    yellow: "bg-yellow-400",
    red: "bg-red-500",
  };
  return (
    <span
      className={`inline-block w-3 h-3 rounded-full ${styles[color]} ring-2 ring-white shadow`}
    />
  );
}

function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: "Undervægt", color: "text-blue-600" };
  if (bmi < 25) return { label: "Normalvægt", color: "text-green-600" };
  if (bmi < 30) return { label: "Overvægt", color: "text-yellow-600" };
  if (bmi < 35) return { label: "Fedme grad 1", color: "text-orange-600" };
  if (bmi < 40) return { label: "Fedme grad 2", color: "text-red-500" };
  return { label: "Svær fedme (grad 3)", color: "text-red-700" };
}

function MedicationForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Partial<Medication>;
  onSave: (data: Omit<Medication, "id">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [dosePerKgMg, setDosePerKgMg] = useState(String(initial?.dosePerKgMg ?? ""));
  const [frequencyPerDay, setFrequencyPerDay] = useState(String(initial?.frequencyPerDay ?? ""));
  const [maxDoseMg, setMaxDoseMg] = useState(String(initial?.maxDoseMg ?? ""));
  const [notes, setNotes] = useState(initial?.notes ?? "");

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 space-y-1">
          <Label className="text-xs">Lægemiddelnavn</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="f.eks. Paracetamol" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Dosis (mg/kg)</Label>
          <Input
            type="number"
            value={dosePerKgMg}
            onChange={(e) => setDosePerKgMg(e.target.value)}
            placeholder="f.eks. 15"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Frekvens (× dagligt)</Label>
          <Input
            type="number"
            value={frequencyPerDay}
            onChange={(e) => setFrequencyPerDay(e.target.value)}
            placeholder="f.eks. 4"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Maks. enkeltdosis (mg)</Label>
          <Input
            type="number"
            value={maxDoseMg}
            onChange={(e) => setMaxDoseMg(e.target.value)}
            placeholder="f.eks. 1000"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Bemærkning (valgfrit)</Label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="f.eks. Gives med mad" />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          onClick={() => {
            if (!name || !dosePerKgMg || !frequencyPerDay || !maxDoseMg) return;
            onSave({
              name,
              dosePerKgMg: Number(dosePerKgMg),
              frequencyPerDay: Number(frequencyPerDay),
              maxDoseMg: Number(maxDoseMg),
              notes: notes || null,
            });
          }}
        >
          Gem
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Annuller
        </Button>
      </div>
    </div>
  );
}

export default function Dosisberegner() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: medications = [] } = useQuery<Medication[]>({
    queryKey: ["medications"],
    queryFn: async () => {
      const res = await customFetch(`${API_BASE}/medications`);
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async (data: Omit<Medication, "id">) => {
      const res = await customFetch(`${API_BASE}/medications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      toast({ title: "Lægemiddel tilføjet" });
      setShowAddForm(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Medication) => {
      const res = await customFetch(`${API_BASE}/medications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      toast({ title: "Lægemiddel opdateret" });
      setEditingId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await customFetch(`${API_BASE}/medications/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medications"] });
      toast({ title: "Lægemiddel slettet" });
    },
  });

  const [editingId, setEditingId] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [mgmtOpen, setMgmtOpen] = useState(false);

  const [weight, setWeight] = useState("");
  const [selectedMedId, setSelectedMedId] = useState<string>("");

  const [egfr, setEgfr] = useState("");
  const [selectedRenalDrug, setSelectedRenalDrug] = useState<string>("");

  const [bmiHeight, setBmiHeight] = useState("");
  const [bmiWeight, setBmiWeight] = useState("");

  const selectedMed = medications.find((m) => String(m.id) === selectedMedId);
  const weightNum = parseFloat(weight);
  const childResult =
    selectedMed && !isNaN(weightNum) && weightNum > 0
      ? {
          raw: Math.round(weightNum * selectedMed.dosePerKgMg),
          capped: Math.min(
            Math.round(weightNum * selectedMed.dosePerKgMg),
            selectedMed.maxDoseMg
          ),
          exceeded: Math.round(weightNum * selectedMed.dosePerKgMg) > selectedMed.maxDoseMg,
        }
      : null;

  const egfrNum = parseFloat(egfr);
  const renalResult =
    selectedRenalDrug && !isNaN(egfrNum) && egfrNum >= 0
      ? getRenalRule(selectedRenalDrug, egfrNum)
      : null;

  const bmiH = parseFloat(bmiHeight);
  const bmiW = parseFloat(bmiWeight);
  const bmiValue =
    !isNaN(bmiH) && !isNaN(bmiW) && bmiH > 0 && bmiW > 0
      ? bmiW / Math.pow(bmiH / 100, 2)
      : null;
  const bmiCat = bmiValue !== null ? bmiCategory(bmiValue) : null;
  const idealMin = !isNaN(bmiH) && bmiH > 0 ? Math.round(18.5 * Math.pow(bmiH / 100, 2)) : null;
  const idealMax = !isNaN(bmiH) && bmiH > 0 ? Math.round(24.9 * Math.pow(bmiH / 100, 2)) : null;

  return (
    <div className="p-8 lg:p-12">
      <h1 className="text-2xl font-semibold text-foreground mb-1">Dosisberegner</h1>
      <p className="text-muted-foreground text-sm mb-6">
        Hurtige kliniske beregninger til daglig brug
      </p>

      <Tabs defaultValue="boernedosering">
        <TabsList className="mb-6 w-full justify-start">
          <TabsTrigger value="boernedosering">Børnedosering</TabsTrigger>
          <TabsTrigger value="nyrejustering">Nyrejustering</TabsTrigger>
          <TabsTrigger value="bmi">BMI</TabsTrigger>
        </TabsList>

        <TabsContent value="boernedosering">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium">Vægtbaseret børnedosering</h2>
              <Dialog open={mgmtOpen} onOpenChange={setMgmtOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Pencil className="w-3.5 h-3.5" />
                    Administrer lægemidler
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl">
                  <DialogHeader>
                    <DialogTitle>Lægemiddeldatabase</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3 mt-2">
                    <div className="border rounded-lg divide-y divide-border text-sm">
                      {medications.length === 0 && (
                        <p className="text-muted-foreground px-4 py-3">Ingen lægemidler endnu.</p>
                      )}
                      {medications.map((med) => (
                        <div key={med.id} className="px-4 py-3">
                          {editingId === med.id ? (
                            <MedicationForm
                              initial={med}
                              onSave={(data) => updateMutation.mutate({ id: med.id, ...data })}
                              onCancel={() => setEditingId(null)}
                            />
                          ) : (
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-medium">{med.name}</p>
                                <p className="text-muted-foreground text-xs mt-0.5">
                                  {med.dosePerKgMg} mg/kg × {med.frequencyPerDay} dagligt — maks.{" "}
                                  {med.maxDoseMg} mg/dosis
                                  {med.notes && ` · ${med.notes}`}
                                </p>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => setEditingId(med.id)}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={() => deleteMutation.mutate(med.id)}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {showAddForm ? (
                      <div className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-sm font-medium">Nyt lægemiddel</p>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setShowAddForm(false)}
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <MedicationForm
                          onSave={(data) => addMutation.mutate(data)}
                          onCancel={() => setShowAddForm(false)}
                        />
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full gap-1.5"
                        onClick={() => setShowAddForm(true)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tilføj lægemiddel
                      </Button>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Vægt (kg)</Label>
                <Input
                  type="number"
                  placeholder="f.eks. 18"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Lægemiddel</Label>
                <Select value={selectedMedId} onValueChange={setSelectedMedId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Vælg lægemiddel…" />
                  </SelectTrigger>
                  <SelectContent>
                    {medications.map((med) => (
                      <SelectItem key={med.id} value={String(med.id)}>
                        {med.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {childResult && selectedMed && (
              <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  {childResult.exceeded ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  )}
                  <span className="font-medium text-sm">{selectedMed.name}</span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="rounded-lg bg-muted/50 px-3 py-3">
                    <p className="text-xs text-muted-foreground mb-1">Beregnet dosis</p>
                    <p className="text-xl font-semibold tabular-nums">{childResult.raw} mg</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedMed.dosePerKgMg} mg/kg
                    </p>
                  </div>
                  <div
                    className={`rounded-lg px-3 py-3 ${childResult.exceeded ? "bg-amber-50 border border-amber-200" : "bg-green-50 border border-green-200"}`}
                  >
                    <p className="text-xs text-muted-foreground mb-1">Anbefalet dosis</p>
                    <p
                      className={`text-xl font-semibold tabular-nums ${childResult.exceeded ? "text-amber-700" : "text-green-700"}`}
                    >
                      {childResult.capped} mg
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      × {selectedMed.frequencyPerDay} dagligt
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/50 px-3 py-3">
                    <p className="text-xs text-muted-foreground mb-1">Maks. dosis</p>
                    <p className="text-xl font-semibold tabular-nums">{selectedMed.maxDoseMg} mg</p>
                    <p className="text-xs text-muted-foreground mt-0.5">pr. enkeltdosis</p>
                  </div>
                </div>
                {childResult.exceeded && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-800">
                      <span className="font-semibold">Bemærk:</span> Den beregnede dosis (
                      {childResult.raw} mg) overstiger maks. voksendosis ({selectedMed.maxDoseMg} mg).
                      Anvend maks. dosis.
                    </p>
                  </div>
                )}
                {selectedMed.notes && (
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium">Bemærkning:</span> {selectedMed.notes}
                  </p>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="nyrejustering">
          <div className="space-y-5">
            <h2 className="text-base font-medium">Dosisreduktion ved nedsat nyrefunktion</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>eGFR (ml/min/1,73 m²)</Label>
                <Input
                  type="number"
                  placeholder="f.eks. 45"
                  value={egfr}
                  onChange={(e) => setEgfr(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Lægemiddel</Label>
                <Select value={selectedRenalDrug} onValueChange={setSelectedRenalDrug}>
                  <SelectTrigger>
                    <SelectValue placeholder="Vælg lægemiddel…" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(RENAL_DRUGS).map((drug) => (
                      <SelectItem key={drug} value={drug}>
                        {drug}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {renalResult && (
              <div
                className={`rounded-xl border p-5 space-y-3 ${
                  renalResult.color === "green"
                    ? "bg-green-50 border-green-200"
                    : renalResult.color === "yellow"
                      ? "bg-yellow-50 border-yellow-200"
                      : "bg-red-50 border-red-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <TrafficLight color={renalResult.color} />
                  <span
                    className={`font-semibold text-base ${
                      renalResult.color === "green"
                        ? "text-green-800"
                        : renalResult.color === "yellow"
                          ? "text-yellow-800"
                          : "text-red-800"
                    }`}
                  >
                    {renalResult.label}
                  </span>
                </div>
                <p
                  className={`text-sm ${
                    renalResult.color === "green"
                      ? "text-green-700"
                      : renalResult.color === "yellow"
                        ? "text-yellow-700"
                        : "text-red-700"
                  }`}
                >
                  {renalResult.desc}
                </p>
                <p className="text-xs text-muted-foreground pt-1">
                  eGFR: {egfrNum} ml/min/1,73 m² · {selectedRenalDrug}
                </p>
              </div>
            )}

            <div className="rounded-lg border bg-muted/30 p-4 text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground text-xs mb-2">Trafiklys-guide</p>
              {[
                { color: "green" as TrafficColor, text: "Normal dosis — ingen justering nødvendig" },
                { color: "yellow" as TrafficColor, text: "Reducér dosis eller brug med forsigtighed" },
                { color: "red" as TrafficColor, text: "Undgå / kontraindiceret / kraftig reduktion" },
              ].map(({ color, text }) => (
                <div key={color} className="flex items-center gap-2">
                  <TrafficLight color={color} />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="bmi">
          <div className="space-y-5">
            <h2 className="text-base font-medium">BMI-beregner</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Højde (cm)</Label>
                <Input
                  type="number"
                  placeholder="f.eks. 170"
                  value={bmiHeight}
                  onChange={(e) => setBmiHeight(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Vægt (kg)</Label>
                <Input
                  type="number"
                  placeholder="f.eks. 70"
                  value={bmiWeight}
                  onChange={(e) => setBmiWeight(e.target.value)}
                />
              </div>
            </div>

            {bmiValue !== null && bmiCat && (
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="rounded-lg bg-muted/50 px-3 py-3">
                    <p className="text-xs text-muted-foreground mb-1">BMI</p>
                    <p className="text-2xl font-semibold tabular-nums">{bmiValue.toFixed(1)}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 px-3 py-3">
                    <p className="text-xs text-muted-foreground mb-1">Kategori</p>
                    <p className={`text-sm font-semibold ${bmiCat.color}`}>{bmiCat.label}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 px-3 py-3">
                    <p className="text-xs text-muted-foreground mb-1">Idealvægt</p>
                    <p className="text-sm font-semibold tabular-nums">
                      {idealMin}–{idealMax} kg
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">BMI 18,5–24,9</p>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="font-medium text-xs text-foreground mb-2">BMI-kategorier (WHO)</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-muted-foreground">
                {[
                  { range: "< 18,5", label: "Undervægt" },
                  { range: "18,5–24,9", label: "Normalvægt" },
                  { range: "25,0–29,9", label: "Overvægt" },
                  { range: "30,0–34,9", label: "Fedme grad 1" },
                  { range: "35,0–39,9", label: "Fedme grad 2" },
                  { range: "≥ 40,0", label: "Svær fedme (grad 3)" },
                ].map(({ range, label }) => (
                  <div key={range} className="flex gap-2">
                    <span className="font-mono w-20 shrink-0">{range}</span>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
