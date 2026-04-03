import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAgents,
  useCreateAgent,
  useUpdateAgent,
  useDeleteAgent,
  useGetAgentStats,
  getListAgentsQueryKey,
  getGetAgentStatsQueryKey,
  getGetAgentQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, BarChart3, ChevronDown, ChevronUp, ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

type AgentFormData = {
  name: string;
  description: string;
  systemPrompt: string;
  outputFormat: string;
};

function AgentStatsDisplay({ agentId }: { agentId: number }) {
  const { data: stats } = useGetAgentStats(agentId, {
    query: { enabled: true, queryKey: getGetAgentStatsQueryKey(agentId) },
  });
  if (!stats) return null;
  return (
    <span className="text-xs text-muted-foreground flex items-center gap-1">
      <BarChart3 className="w-3 h-3" />
      {stats.totalProcessings} behandlinger
    </span>
  );
}

function AgentForm({
  initial,
  onSubmit,
  onCancel,
  isPending,
}: {
  initial?: Partial<AgentFormData>;
  onSubmit: (data: AgentFormData) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [form, setForm] = useState<AgentFormData>({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    systemPrompt: initial?.systemPrompt ?? "",
    outputFormat: initial?.outputFormat ?? "",
  });

  const handleChange = (field: keyof AgentFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Navn</label>
        <Input
          data-testid="input-agent-name"
          placeholder="F.eks. Lægeattest"
          value={form.name}
          onChange={handleChange("name")}
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Beskrivelse</label>
        <Input
          data-testid="input-agent-description"
          placeholder="Kort beskrivelse af templatens formål"
          value={form.description}
          onChange={handleChange("description")}
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Systeminstruktion</label>
        <p className="text-xs text-muted-foreground">
          Beskriv templatens rolle og hvad den skal gøre med noterne.
        </p>
        <Textarea
          data-testid="input-agent-system-prompt"
          placeholder="Du er en erfaren dansk læge der udfærdiger officielle lægeerklæringer..."
          value={form.systemPrompt}
          onChange={handleChange("systemPrompt")}
          className="min-h-[140px] resize-y font-mono text-sm"
          required
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Outputformat</label>
        <p className="text-xs text-muted-foreground">
          Definer præcist det format du ønsker i outputtet. Brug [PLACEHOLDERS] til variable felter.
        </p>
        <Textarea
          data-testid="input-agent-output-format"
          placeholder="LÆGEATTEST&#10;&#10;Dato: [DATO]&#10;Patient: [NAVN]&#10;&#10;DIAGNOSE:&#10;..."
          value={form.outputFormat}
          onChange={handleChange("outputFormat")}
          className="min-h-[180px] resize-y font-mono text-sm"
          required
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Annuller
        </Button>
        <Button type="submit" disabled={isPending} data-testid="button-save-agent">
          {isPending ? "Gemmer..." : "Gem template"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function Agents() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: agents = [], isLoading } = useListAgents(undefined, {
    query: { enabled: true, queryKey: getListAgentsQueryKey() },
  });

  const createAgent = useCreateAgent();
  const updateAgent = useUpdateAgent();
  const deleteAgent = useDeleteAgent();

  const [showCreate, setShowCreate] = useState(false);
  const [editingAgent, setEditingAgent] = useState<(typeof agents)[0] | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListAgentsQueryKey() });
  };

  const handleCreate = (data: AgentFormData) => {
    createAgent.mutate(
      { data },
      {
        onSuccess: () => {
          toast({ title: "Template oprettet" });
          setShowCreate(false);
          invalidate();
        },
        onError: () => {
          toast({ title: "Fejl", description: "Kunne ikke oprette template.", variant: "destructive" });
        },
      }
    );
  };

  const handleUpdate = (data: AgentFormData) => {
    if (!editingAgent) return;
    updateAgent.mutate(
      { id: editingAgent.id, data },
      {
        onSuccess: () => {
          toast({ title: "Template opdateret" });
          setEditingAgent(null);
          invalidate();
          queryClient.invalidateQueries({ queryKey: getGetAgentQueryKey(editingAgent.id) });
        },
        onError: () => {
          toast({ title: "Fejl", description: "Kunne ikke opdatere template.", variant: "destructive" });
        },
      }
    );
  };

  const handleDelete = () => {
    if (deletingId == null) return;
    deleteAgent.mutate(
      { id: deletingId },
      {
        onSuccess: () => {
          toast({ title: "Template slettet" });
          setDeletingId(null);
          invalidate();
        },
        onError: () => {
          toast({ title: "Fejl", description: "Kunne ikke slette template.", variant: "destructive" });
        },
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto p-8 lg:p-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-2">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2">
            <ChevronLeft className="w-4 h-4" />
            Tilbage til Attester
          </Button>
        </Link>
      </div>
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2 tracking-tight">Templates</h1>
          <p className="text-muted-foreground text-sm">
            Opret og administrer dine templates og dokumentformater.
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="gap-2 shadow-sm"
          data-testid="button-new-agent"
        >
          <Plus className="w-4 h-4" />
          Ny template
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : agents.length === 0 ? (
        <div className="text-center py-20 border rounded-xl bg-card text-muted-foreground">
          <p className="text-lg font-medium mb-2">Ingen templates endnu</p>
          <p className="text-sm mb-6">Opret din første template for at komme i gang.</p>
          <Button onClick={() => setShowCreate(true)} variant="outline" className="gap-2">
            <Plus className="w-4 h-4" />
            Opret template
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {agents.map((agent) => {
            const isExpanded = expandedId === agent.id;
            return (
              <div
                key={agent.id}
                data-testid={`card-agent-${agent.id}`}
                className="border rounded-xl bg-card overflow-hidden transition-all duration-200 shadow-sm hover:shadow-md"
              >
                <div className="p-5 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground text-base truncate">
                        {agent.name}
                      </h3>
                      <Badge variant="secondary" className="text-xs shrink-0">
                        Template
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      {agent.description}
                    </p>
                    <div className="mt-2">
                      <AgentStatsDisplay agentId={agent.id} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0"
                      onClick={() => setExpandedId(isExpanded ? null : agent.id)}
                      data-testid={`button-expand-${agent.id}`}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0"
                      onClick={() => setEditingAgent(agent)}
                      data-testid={`button-edit-${agent.id}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      onClick={() => setDeletingId(agent.id)}
                      data-testid={`button-delete-${agent.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t px-5 py-4 space-y-4 bg-muted/30 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Systeminstruktion
                      </p>
                      <pre className="text-xs text-foreground font-mono whitespace-pre-wrap bg-card rounded-lg p-3 border max-h-40 overflow-y-auto">
                        {agent.systemPrompt}
                      </pre>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Outputformat
                      </p>
                      <pre className="text-xs text-foreground font-mono whitespace-pre-wrap bg-card rounded-lg p-3 border max-h-40 overflow-y-auto">
                        {agent.outputFormat}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Agent Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Opret ny template</DialogTitle>
            <DialogDescription>
              Definer templatens rolle og det format du ønsker i outputtet.
            </DialogDescription>
          </DialogHeader>
          <AgentForm
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
            isPending={createAgent.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Agent Dialog */}
      <Dialog open={!!editingAgent} onOpenChange={(open) => !open && setEditingAgent(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Rediger template</DialogTitle>
            <DialogDescription>
              Opdater templatens instruktioner og outputformat.
            </DialogDescription>
          </DialogHeader>
          {editingAgent && (
            <AgentForm
              initial={editingAgent}
              onSubmit={handleUpdate}
              onCancel={() => setEditingAgent(null)}
              isPending={updateAgent.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deletingId != null} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slet template</AlertDialogTitle>
            <AlertDialogDescription>
              Er du sikker? Denne handling kan ikke fortrydes. Alle behandlingshistorikker for
              denne template vil også blive slettet.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuller</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Slet
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
