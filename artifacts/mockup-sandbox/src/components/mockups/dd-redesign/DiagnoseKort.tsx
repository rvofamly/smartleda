import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Textarea } from "../../ui/textarea";
import { ScrollArea } from "../../ui/scroll-area";
import { Separator } from "../../ui/separator";
import { 
  Activity, 
  AlertCircle, 
  Stethoscope,
  Wind,
  Heart,
  Bone,
  Coffee,
  CheckCircle2,
  HelpCircle,
  AlertTriangle,
  RefreshCw
} from "lucide-react";

interface Diagnosis {
  id: number;
  name: string;
  category: string;
  probability: "Most likely" | "Likely" | "Consider" | "Rule out";
  rationale: string;
}

const diagnoses: Diagnosis[] = [
  {
    id: 1,
    name: "Costochondritis (Tietzes syndrom)",
    category: "Muskuloskeletal",
    probability: "Most likely",
    rationale: "Skarp, lokaliseret smerte ved palpation over costae, forværres ved lejeskift og dyb indånding. Ingen kardielle tegn. Klinisk diagnose.",
  },
  {
    id: 2,
    name: "Muskuloskeletal brystsmerte",
    category: "Muskuloskeletal",
    probability: "Likely",
    rationale: "Diffus muskelømhed, evt. relateret til overanstrengelse. EKG og biokemi normalt.",
  },
  {
    id: 3,
    name: "Pleurit",
    category: "Pulmonal",
    probability: "Consider",
    rationale: "Inspiratorisk smerte, evt. gnidningslyd. Overvej CRP, rtg. thorax.",
  },
  {
    id: 4,
    name: "Gastroøsofageal reflux (GERD)",
    category: "Gastrointestinal",
    probability: "Consider",
    rationale: "Surt opstød, retrosternal brænden. Overvej PPI-forsøg.",
  },
  {
    id: 5,
    name: "Perikarditis",
    category: "Kardiel",
    probability: "Rule out",
    rationale: "Typisk positional smerte, gnidningslyd. EKG (saddle ST), ekko.",
  },
  {
    id: 6,
    name: "Lungeemboli",
    category: "Kardiel",
    probability: "Rule out",
    rationale: "D-dimer, Wells score, CT-angio ved klinisk mistanke.",
  }
];

const getCategoryIcon = (category: string) => {
  switch (category) {
    case "Muskuloskeletal": return <Bone className="w-4 h-4" />;
    case "Pulmonal": return <Wind className="w-4 h-4" />;
    case "Gastrointestinal": return <Coffee className="w-4 h-4" />;
    case "Kardiel": return <Heart className="w-4 h-4" />;
    default: return <Activity className="w-4 h-4" />;
  }
};

const getProbabilityConfig = (prob: string) => {
  switch (prob) {
    case "Most likely": 
      return { color: "bg-teal-500", icon: <CheckCircle2 className="w-4 h-4 text-teal-600" />, label: "Mest sandsynlig" };
    case "Likely": 
      return { color: "bg-teal-300", icon: <CheckCircle2 className="w-4 h-4 text-teal-500" />, label: "Sandsynlig" };
    case "Consider": 
      return { color: "bg-slate-300", icon: <HelpCircle className="w-4 h-4 text-slate-500" />, label: "Overvej" };
    case "Rule out": 
      return { color: "bg-rose-500", icon: <AlertTriangle className="w-4 h-4 text-rose-500" />, label: "Udeluk" };
    default: 
      return { color: "bg-slate-200", icon: null, label: prob };
  }
};

export function DiagnoseKort() {
  const [input, setInput] = useState("Kvinde, 34 år. Intermitterende brystsmerter de seneste 3 uger. Skarp, lokaliseret venstre side. Forværres ved dyb indånding og lejeskift. BT 122/78, puls 68, sat 98%. Let palperingsømhed costae 6-7 parasternal.");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => setIsGenerating(false), 800);
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-[#FAFAFA] text-slate-900 font-sans overflow-hidden">
      
      {/* LEFT PANEL: Input Area */}
      <div className="w-full md:w-[320px] lg:w-[380px] bg-white border-r border-slate-200 flex flex-col shadow-sm z-10 shrink-0">
        <div className="p-4 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
          <Stethoscope className="w-5 h-5 text-teal-600" />
          <h1 className="font-semibold text-slate-800 tracking-tight">Differentialdiagnoser</h1>
        </div>
        
        <div className="p-4 flex flex-col gap-4 flex-grow">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Patientnoter (Symptomer & Fund)</label>
            <Textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="resize-none h-40 bg-slate-50 border-slate-200 focus-visible:ring-teal-500 text-sm leading-relaxed"
              placeholder="Indtast patientens symptomer her..."
            />
          </div>
          
          <Button 
            onClick={handleGenerate} 
            className="w-full bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-all"
            disabled={isGenerating}
          >
            {isGenerating ? (
              <span className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" /> Analyserer...
              </span>
            ) : (
              "Generér diagnoser"
            )}
          </Button>

          <div className="mt-6 bg-slate-50 rounded-lg p-3 text-xs text-slate-500 border border-slate-100">
            <div className="flex gap-2 items-start">
              <AlertCircle className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
              <p>Dette er et AI-støtteværktøj. Resultaterne skal altid valideres af en læge. Det erstatter ikke klinisk dømmekraft.</p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Output Grid */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F4F6F8]">
        <div className="p-6 pb-2">
          <h2 className="text-xl font-semibold text-slate-800 tracking-tight">Foreslåede diagnoser</h2>
          <p className="text-sm text-slate-500 mt-1">Baseret på de indtastede kliniske oplysninger</p>
        </div>

        <ScrollArea className="flex-1 px-6 pb-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mt-4 pb-12">
            {diagnoses.map((diag, index) => {
              const probConfig = getProbabilityConfig(diag.probability);
              
              return (
                <Card key={diag.id} className="border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow bg-white overflow-hidden group">
                  <div className="flex h-full">
                    {/* Rank Number Strip */}
                    <div className="w-12 shrink-0 bg-slate-50 border-r border-slate-100 flex flex-col items-center justify-start py-4">
                      <span className="text-lg font-bold text-slate-400">#{index + 1}</span>
                    </div>
                    
                    {/* Card Content */}
                    <div className="flex-1 p-4 flex flex-col">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h3 className="font-semibold text-slate-800 text-base leading-snug group-hover:text-teal-700 transition-colors">
                          {diag.name}
                        </h3>
                        
                        {/* Probability Dot/Indicator */}
                        <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 px-2 py-1 rounded-full border border-slate-100">
                          <div className={`w-2 h-2 rounded-full ${probConfig.color}`} />
                          <span className="text-xs font-medium text-slate-600">{probConfig.label}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mb-3">
                        <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-200 border-none font-normal text-xs px-2 py-0.5 flex items-center gap-1">
                          {getCategoryIcon(diag.category)}
                          {diag.category}
                        </Badge>
                      </div>
                      
                      <Separator className="mb-3 bg-slate-100" />
                      
                      <p className="text-sm text-slate-600 leading-relaxed flex-grow">
                        {diag.rationale}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      </div>

    </div>
  );
}
