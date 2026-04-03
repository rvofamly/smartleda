import React, { useState } from "react";
import { 
  AlertOctagon, 
  CheckCircle2, 
  HelpCircle, 
  ChevronRight, 
  Activity,
  Send,
  Stethoscope,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";

type Priority = "udeluk" | "sandsynlig" | "overvej";

interface Diagnosis {
  id: string;
  name: string;
  priority: Priority;
  rationale: string;
  nextSteps: string;
}

const mockDiagnoses: Diagnosis[] = [
  {
    id: "d1",
    name: "Lungeemboli",
    priority: "udeluk",
    rationale: "Pludselig opstået brystsmerte hos yngre kvinde (p-piller?). Normalt EKG udelukker ikke LE. Smerter forværres ved dyb indånding er klassisk for lungehindepåvirkning.",
    nextSteps: "D-dimer, evt. Wells score. Ved høj klinisk mistanke direkte til CT-angio af thorax."
  },
  {
    id: "d2",
    name: "Perikarditis",
    priority: "udeluk",
    rationale: "Smerter lindres evt. ved fremoverbøjning (dog ikke nævnt her). Forværring ved lejeskift og respiration er typisk.",
    nextSteps: "EKG (stigning i ST-segment over mange afledninger), ekkokardiografi, infektionstal (CRP, leukocytter)."
  },
  {
    id: "d3",
    name: "Costochondritis / Tietzes syndrom",
    priority: "sandsynlig",
    rationale: "Skarp, lokaliseret smerte der forværres ved respiration og bevægelse. Meget almindeligt og benign.",
    nextSteps: "Klinisk diagnose ved palpationsømhed over costochondral-led. Ingen yderligere paraklinik nødvendig hvis typisk klinik."
  },
  {
    id: "d4",
    name: "Muskuloskeletal brystsmerte",
    priority: "sandsynlig",
    rationale: "Lokaliseret smerte forbundet med bevægelse og åndedræt. Ofte myoser eller efter uvant fysisk aktivitet.",
    nextSteps: "Uddybende anamnese ift. fysisk belastning. Reproducerbar smerte ved muskelpalpation eller bevægelse."
  },
  {
    id: "d5",
    name: "Pleurit",
    priority: "overvej",
    rationale: "Respirationssynkron smerte peger mod pleura. Kan være viral eller sekundær til pneumoni.",
    nextSteps: "Stetoskopi (pleural gnidningslyd?), rtg. thorax ved mistanke om pneumoni/effusion, CRP."
  },
  {
    id: "d6",
    name: "GERD (Gastroøsofageal refluks)",
    priority: "overvej",
    rationale: "Kan give atypiske brystsmerter. Ofte svidende, men kan føles skarpe. Sammenhæng med lejeskift (fladt leje) er muligt.",
    nextSteps: "Grundig symptomhistorie (halsbrand, sure opstød?). Evt. ex juvantibus PPI-behandling."
  }
];

const priorityConfig = {
  udeluk: {
    label: "Udeluk (Rød Flag)",
    icon: AlertOctagon,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    hoverBg: "hover:bg-red-500/20",
    activeBg: "bg-red-500/20",
    indicator: "bg-red-500",
  },
  sandsynlig: {
    label: "Mest sandsynlig",
    icon: CheckCircle2,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    hoverBg: "hover:bg-emerald-500/20",
    activeBg: "bg-emerald-500/20",
    indicator: "bg-emerald-500",
  },
  overvej: {
    label: "Overvej også",
    icon: HelpCircle,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    hoverBg: "hover:bg-amber-500/20",
    activeBg: "bg-amber-500/20",
    indicator: "bg-amber-500",
  }
};

export function Triagepanel() {
  const [expandedId, setExpandedId] = useState<string | null>("d3");
  const [inputText, setInputText] = useState("Kvinde, 34 år. Intermitterende brystsmerter de seneste 3 uger. Skarp, lokaliseret venstre side. Forværres ved dyb indånding og lejeskift. BT 122/78, puls 68, sat 98%.");

  const diagnosesByPriority = {
    udeluk: mockDiagnoses.filter(d => d.priority === "udeluk"),
    sandsynlig: mockDiagnoses.filter(d => d.priority === "sandsynlig"),
    overvej: mockDiagnoses.filter(d => d.priority === "overvej"),
  };

  return (
    <div className="flex h-screen w-full bg-[#0a0a0a] text-zinc-300 font-sans overflow-hidden dark">
      {/* Left Column - Input Panel */}
      <div className="w-80 border-r border-zinc-800/60 bg-[#0f0f11] flex flex-col shadow-[4px_0_24px_-12px_rgba(0,0,0,0.5)] z-10">
        <div className="p-5 border-b border-zinc-800/60 flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-zinc-800 flex items-center justify-center border border-zinc-700">
            <Stethoscope className="w-4 h-4 text-zinc-400" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-zinc-100">Klinisk Triage</h1>
            <p className="text-xs text-zinc-500">Differentialdiagnostik</p>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <label className="text-xs font-medium text-zinc-400 mb-2 uppercase tracking-wider flex items-center gap-2">
            Patientanamnese
          </label>
          <div className="relative flex-1 max-h-[250px] group">
            <textarea 
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full h-full resize-none rounded-lg bg-zinc-900/50 border border-zinc-800 p-4 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-600 focus:border-zinc-700 transition-all leading-relaxed"
              placeholder="Indtast symptomer og vitale værdier..."
            />
            <button className="absolute bottom-3 right-3 p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md transition-colors border border-zinc-700 shadow-sm opacity-0 group-hover:opacity-100 focus:opacity-100">
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-8 space-y-4">
            <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800/50">
              <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
                <Activity className="w-3.5 h-3.5 text-zinc-500" />
                Vigtige fund extraheret
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-1 text-[10px] font-medium rounded-sm bg-zinc-800 text-zinc-300 border border-zinc-700">Kvinde 34 år</span>
                <span className="px-2 py-1 text-[10px] font-medium rounded-sm bg-zinc-800 text-zinc-300 border border-zinc-700">Smerte v. inspiration</span>
                <span className="px-2 py-1 text-[10px] font-medium rounded-sm bg-zinc-800 text-zinc-300 border border-zinc-700">Lokaliseret v. side</span>
                <span className="px-2 py-1 text-[10px] font-medium rounded-sm bg-zinc-800 text-zinc-300 border border-zinc-700">Normale vitalia</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column - Results */}
      <div className="flex-1 overflow-y-auto bg-[#0a0a0a]">
        <div className="max-w-4xl mx-auto p-8 lg:p-12 space-y-12">
          
          {(Object.entries(diagnosesByPriority) as [Priority, Diagnosis[]][]).map(([priority, diagnoses]) => {
            const config = priorityConfig[priority];
            const Icon = config.icon;

            return (
              <section key={priority} className="space-y-4">
                <div className="flex items-center gap-3 mb-6">
                  <div className={cn("p-1.5 rounded-md", config.bg, config.border, "border")}>
                    <Icon className={cn("w-4 h-4", config.color)} />
                  </div>
                  <h2 className="text-sm font-semibold text-zinc-100 uppercase tracking-widest">{config.label}</h2>
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-zinc-800 to-transparent ml-4"></div>
                </div>

                <div className="space-y-2">
                  {diagnoses.map((diagnosis) => {
                    const isExpanded = expandedId === diagnosis.id;

                    return (
                      <div 
                        key={diagnosis.id}
                        className={cn(
                          "group rounded-lg border transition-all duration-200 overflow-hidden cursor-pointer",
                          isExpanded 
                            ? cn("bg-zinc-900/40 border-zinc-700 shadow-md", priority === "udeluk" && "border-red-900/30", priority === "sandsynlig" && "border-emerald-900/30", priority === "overvej" && "border-amber-900/30") 
                            : "bg-zinc-900/10 border-zinc-800/60 hover:border-zinc-700 hover:bg-zinc-900/30"
                        )}
                        onClick={() => setExpandedId(isExpanded ? null : diagnosis.id)}
                      >
                        <div className="flex items-center p-4">
                          <div className={cn("w-1.5 h-1.5 rounded-full mr-4 transition-transform duration-300", config.indicator, isExpanded ? "scale-150 shadow-[0_0_8px_rgba(255,255,255,0.2)]" : "")} />
                          <div className={cn("font-medium transition-colors text-sm", isExpanded ? "text-zinc-100" : "text-zinc-300 group-hover:text-zinc-200")}>
                            {diagnosis.name}
                          </div>
                          
                          <div className="ml-auto flex items-center gap-4 text-xs text-zinc-500">
                            {!isExpanded && (
                              <span className="hidden sm:inline-block max-w-[200px] truncate opacity-0 group-hover:opacity-100 transition-opacity">
                                {diagnosis.nextSteps}
                              </span>
                            )}
                            <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isExpanded ? "rotate-180 text-zinc-400" : "text-zinc-600")} />
                          </div>
                        </div>

                        <div 
                          className={cn(
                            "grid transition-all duration-300 ease-in-out",
                            isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                          )}
                        >
                          <div className="overflow-hidden">
                            <div className="p-4 pt-0 pl-10 pr-6 pb-5 flex flex-col md:flex-row gap-6 border-t border-zinc-800/50 mt-2 bg-zinc-950/20">
                              <div className="flex-1 space-y-2">
                                <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Rationale</div>
                                <p className="text-sm text-zinc-300 leading-relaxed">
                                  {diagnosis.rationale}
                                </p>
                              </div>
                              
                              <div className="w-px bg-zinc-800/50 hidden md:block"></div>
                              
                              <div className="flex-1 space-y-2">
                                <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Næste skridt / Paraklinik</div>
                                <div className="text-sm text-zinc-300 leading-relaxed flex items-start gap-2">
                                  <ChevronRight className="w-4 h-4 text-zinc-600 mt-0.5 shrink-0" />
                                  <span>{diagnosis.nextSteps}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
