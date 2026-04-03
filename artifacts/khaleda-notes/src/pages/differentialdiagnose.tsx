import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertCircle,
  Stethoscope,
  RefreshCw,
  Settings2,
  X,
  Save,
  Lightbulb,
  MessageCircleQuestion,
  CornerDownRight,
} from "lucide-react";

const PROMPT_KEY = "dd-prompt";

const EXAMPLE_SYMPTOMS = `Kvinde, 34 år.
Intermitterende brystsmerter de seneste 3 uger. Smerten er skarp, lokaliseret til venstre side, forværres ved dyb indånding og lejeskift, men ikke ved anstrengelse. Ingen udstråling. Ingen åndenød eller palpitationer.
Afebril. BT 122/78, puls 68/min, saturation 98%.
Let palperingsydme over costae 6-7 parasternal venstre side.`;

interface Diagnosis {
  name: string;
  category: string;
  probability: "Most likely" | "Likely" | "Consider" | "Rule out";
  rationale: string;
  for_diagnosen: string[];
  imod_diagnosen: string[];
}

const PROB_CONFIG: Record<string, { dot: string; label: string; text: string }> = {
  "Most likely": { dot: "bg-teal-500",  label: "Mest sandsynlig", text: "text-teal-700" },
  "Likely":      { dot: "bg-teal-300",  label: "Sandsynlig",      text: "text-teal-600" },
  "Consider":    { dot: "bg-amber-300", label: "Overvej",         text: "text-amber-600" },
  "Rule out":    { dot: "bg-rose-400",  label: "Udeluk",          text: "text-rose-600" },
};

export default function Differentialdiagnose() {
  const { toast } = useToast();
  const [symptoms, setSymptoms] = useState("");
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [followUpQuestions, setFollowUpQuestions] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const [activeQuestion, setActiveQuestion] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState("");
  const answerInputRef = useRef<HTMLInputElement>(null);

  const [showPromptDialog, setShowPromptDialog] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [draftPrompt, setDraftPrompt] = useState("");
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);
  const [isLoadingPrompt, setIsLoadingPrompt] = useState(true);

  useEffect(() => {
    fetch(`/api/settings/${PROMPT_KEY}`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => { if (data.value) setPrompt(data.value); })
      .catch(() => {})
      .finally(() => setIsLoadingPrompt(false));
  }, []);

  useEffect(() => {
    if (activeQuestion !== null) setTimeout(() => answerInputRef.current?.focus(), 50);
  }, [activeQuestion]);

  const runGenerate = async (symptomsText: string) => {
    setIsGenerating(true);
    setDiagnoses([]);
    setFollowUpQuestions([]);
    setActiveQuestion(null);
    setAnswerText("");

    try {
      const res = await fetch("/api/dd/structured", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: symptomsText }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "Fejl under generering.");
      }
      const data = await res.json() as { diagnoses: Diagnosis[] };
      const newDiagnoses = data.diagnoses ?? [];
      setDiagnoses(newDiagnoses);
      setIsGenerating(false);

      fetch("/api/dd/follow-up", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: symptomsText, diagnoses: newDiagnoses }),
      })
        .then((r) => r.ok ? r.json() : null)
        .then((d) => { if (d?.follow_up_questions) setFollowUpQuestions(d.follow_up_questions); })
        .catch(() => {});
    } catch (e) {
      toast({
        title: "Fejl",
        description: e instanceof Error ? e.message : "Differentialdiagnosen kunne ikke genereres.",
        variant: "destructive",
      });
      setIsGenerating(false);
    }
  };

  const handleGenerate = () => {
    if (!symptoms.trim()) {
      toast({ title: "Fejl", description: "Beskriv symptomerne først.", variant: "destructive" });
      return;
    }
    runGenerate(symptoms);
  };

  const handleAnswerSubmit = (i: number) => {
    const answer = answerText.trim();
    if (!answer) return;
    const updated = symptoms + `\n\nOpfølgning – ${followUpQuestions[i]}\nSvar: ${answer}`;
    setSymptoms(updated);
    runGenerate(updated);
  };

  const handleSavePrompt = async () => {
    setIsSavingPrompt(true);
    try {
      const res = await fetch(`/api/settings/${PROMPT_KEY}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: draftPrompt }),
      });
      if (!res.ok) throw new Error();
      setPrompt(draftPrompt);
      setShowPromptDialog(false);
      toast({ title: "Prompt gemt" });
    } catch {
      toast({ title: "Fejl", description: "Kunne ikke gemme prompt.", variant: "destructive" });
    } finally {
      setIsSavingPrompt(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#FAFAFA] text-slate-900 font-sans overflow-hidden">

      {/* LEFT PANEL */}
      <div className="w-[420px] shrink-0 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-teal-600" />
            <h1 className="font-semibold text-slate-800 tracking-tight">Differentialdiagnoser</h1>
          </div>
          <Button
            variant="ghost" size="sm"
            onClick={() => { setDraftPrompt(prompt); setShowPromptDialog(true); }}
            disabled={isLoadingPrompt}
            className="h-7 w-7 p-0 text-slate-400 hover:text-slate-600"
          >
            <Settings2 className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-600">Symptomer og fund</label>
              <Button
                variant="ghost" size="sm"
                className="h-6 gap-1 text-xs text-muted-foreground hover:text-foreground px-2"
                onClick={() => setSymptoms(EXAMPLE_SYMPTOMS)}
              >
                <Lightbulb className="w-3 h-3" /> Eksempel
              </Button>
            </div>
            <Textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="resize-none h-44 bg-slate-50 border-slate-200 focus-visible:ring-teal-500 text-sm leading-relaxed"
              placeholder="Beskriv patientens symptomer, varighed, karakter og relevante fund..."
            />
          </div>

          <Button
            onClick={handleGenerate}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white shadow-sm"
            disabled={isGenerating || !symptoms.trim()}
          >
            {isGenerating
              ? <span className="flex items-center gap-2"><RefreshCw className="w-4 h-4 animate-spin" /> Analyserer...</span>
              : "Generér diagnoser"}
          </Button>

          {followUpQuestions.length > 0 && !isGenerating && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <MessageCircleQuestion className="w-3.5 h-3.5 text-violet-500" />
                <span className="text-xs font-semibold text-violet-700 uppercase tracking-wide">Opfølgende spørgsmål</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {followUpQuestions.map((q, i) => (
                  <div key={i}>
                    <button
                      onClick={() => { setActiveQuestion(activeQuestion === i ? null : i); setAnswerText(""); }}
                      className={`w-full text-left text-xs px-3 py-2 rounded-lg border transition-colors ${
                        activeQuestion === i
                          ? "bg-violet-50 border-violet-200 text-violet-800"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-violet-50 hover:border-violet-200 hover:text-violet-700"
                      }`}
                    >
                      {q}
                    </button>
                    {activeQuestion === i && (
                      <div className="ml-2 mt-1.5 flex gap-1.5 items-center">
                        <CornerDownRight className="w-3 h-3 text-violet-400 shrink-0" />
                        <Input
                          ref={answerInputRef}
                          value={answerText}
                          onChange={(e) => setAnswerText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && answerText.trim()) handleAnswerSubmit(i);
                            if (e.key === "Escape") { setActiveQuestion(null); setAnswerText(""); }
                          }}
                          placeholder="Skriv svar..."
                          className="h-7 text-xs flex-1 bg-white border-violet-200 focus-visible:ring-violet-400"
                        />
                        <Button
                          size="sm"
                          onClick={() => handleAnswerSubmit(i)}
                          disabled={!answerText.trim()}
                          className="h-7 px-2 text-xs bg-violet-600 hover:bg-violet-700 text-white shrink-0"
                        >
                          Tilføj
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-400 border border-slate-100">
            <div className="flex gap-2 items-start">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <p>AI-støtteværktøj. Skal altid valideres af en læge.</p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — table */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {diagnoses.length === 0 && !isGenerating ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-400">
            <div className="w-12 h-12 rounded-full bg-slate-200/60 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 opacity-50" />
            </div>
            <p className="text-sm">Diagnoser vises her</p>
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 sticky top-0 z-10">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 w-8">#</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 w-52">Diagnose</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 w-36">Sandsynlighed</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Beskrivelse</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 w-52">For</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 w-52">Imod</th>
                </tr>
              </thead>
              <tbody>
                {isGenerating
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50/60"}>
                        {Array.from({ length: 6 }).map((__, j) => (
                          <td key={j} className="px-4 py-4">
                            <div className="h-3 bg-slate-200 rounded animate-pulse w-3/4" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : diagnoses.map((diag, i) => {
                      const prob = PROB_CONFIG[diag.probability] ?? PROB_CONFIG["Consider"];
                      return (
                        <tr
                          key={i}
                          className={`border-b border-slate-100 align-top ${i % 2 === 0 ? "bg-white" : "bg-slate-50/50"}`}
                        >
                          {/* # */}
                          <td className="px-4 py-4 text-xs font-bold text-slate-300 whitespace-nowrap">
                            {i + 1}
                          </td>

                          {/* Diagnose */}
                          <td className="px-4 py-4">
                            <div className="font-semibold text-slate-800 text-sm leading-snug">{diag.name}</div>
                            <div className="text-xs text-slate-400 mt-0.5">{diag.category}</div>
                          </td>

                          {/* Sandsynlighed */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${prob.dot}`} />
                              <span className={`text-xs font-medium ${prob.text}`}>{prob.label}</span>
                            </div>
                          </td>

                          {/* Beskrivelse */}
                          <td className="px-4 py-4 text-xs text-slate-600 leading-relaxed max-w-xs">
                            {diag.rationale}
                          </td>

                          {/* For */}
                          <td className="px-4 py-4">
                            <ul className="space-y-1">
                              {(diag.for_diagnosen ?? []).map((p, j) => (
                                <li key={j} className="flex items-start gap-1.5 text-xs text-slate-600">
                                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-teal-400 shrink-0" />
                                  {p}
                                </li>
                              ))}
                            </ul>
                          </td>

                          {/* Imod */}
                          <td className="px-4 py-4">
                            <ul className="space-y-1">
                              {(diag.imod_diagnosen ?? []).length > 0
                                ? (diag.imod_diagnosen ?? []).map((p, j) => (
                                    <li key={j} className="flex items-start gap-1.5 text-xs text-slate-600">
                                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-300 shrink-0" />
                                      {p}
                                    </li>
                                  ))
                                : <li className="text-xs text-slate-400 italic">–</li>
                              }
                            </ul>
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Prompt dialog */}
      <Dialog open={showPromptDialog} onOpenChange={setShowPromptDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Redigér DD-prompt</DialogTitle>
            <DialogDescription>
              Tilpas den instruktion AI'en bruger. JSON-outputformat med for/imod tilføjes automatisk.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={draftPrompt}
            onChange={(e) => setDraftPrompt(e.target.value)}
            className="min-h-[240px] resize-y font-mono text-sm"
            placeholder="Beskriv hvordan AI'en skal vurdere differentialdiagnoser..."
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowPromptDialog(false)}>
              <X className="w-4 h-4 mr-1.5" /> Annuller
            </Button>
            <Button onClick={handleSavePrompt} disabled={isSavingPrompt || !draftPrompt.trim()}>
              <Save className="w-4 h-4 mr-1.5" />
              {isSavingPrompt ? "Gemmer..." : "Gem prompt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
