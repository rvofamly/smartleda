import { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListAgents, getListAgentsQueryKey, getListProcessingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, FileText, CheckCircle2, Loader2, Sparkles, Check, Settings2 } from "lucide-react";
import { Link } from "wouter";
import { toast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { MarkdownOutput } from "@/components/markdown-output";

export default function Home() {
  const queryClient = useQueryClient();
  const { data: agents = [], isLoading: isLoadingAgents } = useListAgents(undefined, {
    query: { enabled: true, queryKey: getListAgentsQueryKey() },
  });

  const [activeAgentId, setActiveAgentId] = useState<string>("");
  const [inputNotes, setInputNotes] = useState("");
  const [outputText, setOutputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (agents.length > 0 && !activeAgentId) {
      setActiveAgentId(agents[0].id.toString());
    }
  }, [agents, activeAgentId]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [outputText]);

  const handleProcess = async () => {
    if (!activeAgentId) {
      toast({ title: "Fejl", description: "Vælg venligst en template først.", variant: "destructive" });
      return;
    }
    if (!inputNotes.trim()) {
      toast({ title: "Fejl", description: "Indsæt venligst noter.", variant: "destructive" });
      return;
    }
    setIsProcessing(true);
    setOutputText("");

    try {
      const response = await fetch("/api/processings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: parseInt(activeAgentId), inputNotes }),
      });

      if (!response.ok || !response.body) throw new Error("Fejl under behandling af noter.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) setOutputText((prev) => prev + data.content);
            if (data.done) queryClient.invalidateQueries({ queryKey: getListProcessingsQueryKey() });
          } catch {}
        }
      }
    } catch (error: unknown) {
      toast({
        title: "Fejl",
        description: error instanceof Error ? error.message : "Der skete en uventet fejl.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = async () => {
    if (!outputText) return;
    await navigator.clipboard.writeText(outputText);
    setIsCopied(true);
    toast({ title: "Kopieret!" });
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-screen p-6 gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-serif text-foreground tracking-tight">Attester</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Generer attester og dokumenter fra konsultationsnoter.
        </p>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-6 min-h-0">
        <div className="flex flex-col min-h-0 gap-4">
          <div className="shrink-0 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Vælg template</label>
              <Link href="/agents">
                <Button variant="ghost" size="sm" className="h-6 gap-1 text-xs text-muted-foreground hover:text-foreground px-2">
                  <Settings2 className="w-3 h-3" />
                  Administrer
                </Button>
              </Link>
            </div>
            {isLoadingAgents ? (
              <Skeleton className="h-10 w-full" />
            ) : agents.length === 0 ? (
              <div className="p-4 border rounded-xl bg-muted/50 text-sm text-muted-foreground">
                Ingen templates fundet. Opret en under Templates.
              </div>
            ) : (
              <Select value={activeAgentId} onValueChange={setActiveAgentId}>
                <SelectTrigger className="w-full h-10 bg-card">
                  <SelectValue placeholder="Vælg en template" />
                </SelectTrigger>
                <SelectContent>
                  {agents.map((a) => (
                    <SelectItem key={a.id} value={a.id.toString()}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex-1 flex flex-col min-h-0 gap-1.5">
            <label className="text-sm font-medium text-foreground shrink-0">Rå noter</label>
            <Textarea
              className="flex-1 min-h-0 resize-none p-4 text-sm leading-relaxed bg-card focus-visible:ring-1"
              placeholder="Indsæt noter her..."
              value={inputNotes}
              onChange={(e) => setInputNotes(e.target.value)}
            />
          </div>

          <Button
            className="w-full h-11 text-base shadow-sm hover:shadow-md transition-all group shrink-0"
            onClick={handleProcess}
            disabled={isProcessing || !inputNotes.trim() || !activeAgentId}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Behandler noter...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2 group-hover:text-yellow-200 transition-colors" />
                Behandl noter
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-col min-h-0 gap-3">
          <div className="flex items-center justify-between shrink-0">
            <label className="text-sm font-medium text-foreground">Færdig journal</label>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              disabled={!outputText}
              className="h-8 px-3 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {isCopied ? "Kopieret" : "Kopiér"}
            </Button>
          </div>

          <div
            ref={outputRef}
            className="flex-1 min-h-0 bg-card border rounded-xl p-6 overflow-hidden flex flex-col shadow-sm"
          >
            {!outputText && !isProcessing ? (
              <div className="m-auto flex flex-col items-center gap-3 text-muted-foreground">
                <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center">
                  <FileText className="w-5 h-5 opacity-50" />
                </div>
                <p className="text-sm">Output vil vises her</p>
              </div>
            ) : isProcessing && !outputText ? (
              <div className="space-y-2 p-1">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-3/4 mt-4" />
                <Skeleton className="h-4 w-full" />
              </div>
            ) : (
              <MarkdownOutput content={outputText} isStreaming={isProcessing} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
