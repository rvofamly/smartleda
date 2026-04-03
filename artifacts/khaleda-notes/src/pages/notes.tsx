import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Copy, Check, Settings2, X, Save, NotebookPen } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MarkdownOutput } from "@/components/markdown-output";

const PROMPT_KEY = "notes-prompt";

export default function Notes() {
  const { toast } = useToast();
  const [inputNotes, setInputNotes] = useState("");
  const [outputText, setOutputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const handleProcess = async () => {
    if (!inputNotes.trim()) {
      toast({ title: "Fejl", description: "Indsæt noter først.", variant: "destructive" });
      return;
    }
    setIsProcessing(true);
    setOutputText("");

    try {
      const response = await fetch("/api/notes/stream", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: inputNotes }),
      });

      if (!response.ok || !response.body) throw new Error("Fejl under renskrivning.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const payload = JSON.parse(line.slice(6));
            if (payload.content) setOutputText((prev) => prev + payload.content);
            if (payload.done || payload.error) break;
          } catch {}
        }
      }
    } catch {
      toast({ title: "Fejl", description: "Noterne kunne ikke renskives.", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
    <div className="flex flex-col h-screen p-6 gap-4">
      <div className="shrink-0 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-serif text-foreground tracking-tight">Konsultationsnoter</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Indsæt rå konsultationsnoter og få dem renskrevet.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => { setDraftPrompt(prompt); setShowPromptDialog(true); }}
          disabled={isLoadingPrompt}
          className="gap-2 shrink-0"
        >
          <Settings2 className="w-4 h-4" />
          Prompt
        </Button>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-6 min-h-0">
        <div className="flex flex-col min-h-0 gap-3">
          <label className="text-sm font-medium text-foreground shrink-0">Rå noter</label>
          <Textarea
            className="flex-1 min-h-0 resize-none p-4 text-sm leading-relaxed bg-card focus-visible:ring-1"
            placeholder="Indsæt konsultationsnoter her..."
            value={inputNotes}
            onChange={(e) => setInputNotes(e.target.value)}
          />
          <Button
            className="w-full h-11 text-base shadow-sm hover:shadow-md transition-all shrink-0"
            onClick={handleProcess}
            disabled={isProcessing || !inputNotes.trim()}
          >
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                Renskriver...
              </span>
            ) : (
              "Renskiv noter"
            )}
          </Button>
        </div>

        <div className="flex flex-col min-h-0 gap-3">
          <div className="flex items-center justify-between shrink-0">
            <label className="text-sm font-medium text-foreground">Renskrevet</label>
            {outputText && (
              <Button variant="ghost" size="sm" onClick={handleCopy} className="gap-1.5 h-7 text-xs">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Kopieret" : "Kopiér"}
              </Button>
            )}
          </div>
          <div className="flex-1 min-h-0 rounded-xl border bg-card p-5 overflow-hidden flex flex-col">
            {!outputText && !isProcessing ? (
              <div className="m-auto flex flex-col items-center gap-3 text-muted-foreground">
                <div className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center">
                  <NotebookPen className="w-4 h-4 opacity-50" />
                </div>
                <p className="text-sm">Output vises her</p>
              </div>
            ) : isProcessing && !outputText ? (
              <div className="space-y-2 p-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ) : (
              <MarkdownOutput content={outputText} isStreaming={isProcessing} />
            )}
          </div>
        </div>
      </div>

      <Dialog open={showPromptDialog} onOpenChange={setShowPromptDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Redigér prompt</DialogTitle>
            <DialogDescription>
              Tilpas den instruktion AI'en bruger til at renskrive konsultationsnoter.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={draftPrompt}
            onChange={(e) => setDraftPrompt(e.target.value)}
            className="min-h-[200px] resize-y font-mono text-sm"
            placeholder="Beskriv hvordan noterne skal renskives..."
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowPromptDialog(false)}>
              <X className="w-4 h-4 mr-1.5" />
              Annuller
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
