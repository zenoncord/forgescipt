import { useEffect, useMemo, useState } from "react";
import { useRoute } from "wouter";
import { LANGUAGES } from "@shared/schema";
import type { ScriptLanguage } from "@shared/schema";
import AppShell from "@/components/AppShell";
import NeoCard from "@/components/NeoCard";
import CopyButton from "@/components/CopyButton";
import EmptyState from "@/components/EmptyState";
import { useScript, useUpdateScript, useDeleteScript } from "@/hooks/use-scripts";
import { useScriptVersions, useCreateScriptVersion, useRevertScriptVersion } from "@/hooks/use-script-versions";
import { useRefineStream } from "@/hooks/use-ai-stream";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError, redirectToLogin } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  ArrowUpRight,
  History,
  Save,
  Sparkles,
  StopCircle,
  Trash2,
  Undo2,
  Wand2,
  Globe2,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ThinkingLevel = "standard" | "flash-thinking";

function safeNumber(value: string | null) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export default function Editor() {
  const { toast } = useToast();
  const [, params] = useRoute("/editor/:id");
  const idParam = params?.id ?? "";
  const scriptId = idParam === "new" ? null : safeNumber(idParam);

  const isNew = scriptId == null;

  // NOTE: /editor/new is a route, but backend has no "draft" endpoint; we redirect user to dashboard create dialog.
  useEffect(() => {
    if (!isNew) return;
    toast({ title: "Create script first", description: "Use Dashboard → New Script, then open editor." });
    window.setTimeout(() => (window.location.href = "/dashboard"), 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew]);

  const { data: script, isLoading, error } = useScript(scriptId ?? -1);
  const update = useUpdateScript();
  const del = useDeleteScript();

  const versionsQuery = useScriptVersions(scriptId ?? -1);
  const createVersion = useCreateScriptVersion();
  const revert = useRevertScriptVersion();

  const [localTitle, setLocalTitle] = useState("");
  const [localDesc, setLocalDesc] = useState("");
  const [localLanguage, setLocalLanguage] = useState<ScriptLanguage>("html");
  const [localCode, setLocalCode] = useState("");
  const [localPublic, setLocalPublic] = useState(false);

  const [dirty, setDirty] = useState(false);

  // Command center
  const [refinePrompt, setRefinePrompt] = useState("");
  const [temperature, setTemperature] = useState(0.55);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>("standard");
  const [runRefine, setRunRefine] = useState<{
    scriptId: number;
    prompt: string;
    temperature: number;
    thinkingLevel: ThinkingLevel;
  } | null>(null);

  const refineStream = useRefineStream(runRefine);

  useEffect(() => {
    if (!error) return;
    if (isUnauthorizedError(error as Error)) redirectToLogin((opts) => toast(opts));
  }, [error, toast]);

  useEffect(() => {
    if (!script) return;
    setLocalTitle(script.title);
    setLocalDesc(script.description ?? "");
    setLocalLanguage(script.language as ScriptLanguage);
    setLocalCode(script.codeContent ?? "");
    setLocalPublic(!!script.isPublic);
    setDirty(false);
  }, [script?.id]); // intentionally key by id

  const statusBadge = useMemo(() => {
    return localPublic ? (
      <Badge data-testid="editor-public" variant="outline" className="rounded-full border-primary/35 text-primary">
        <span className="inline-flex items-center gap-1">
          <Globe2 className="h-3.5 w-3.5" /> public
        </span>
      </Badge>
    ) : (
      <Badge data-testid="editor-private" variant="outline" className="rounded-full border-border/70 text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Lock className="h-3.5 w-3.5" /> private
        </span>
      </Badge>
    );
  }, [localPublic]);

  const onSave = () => {
    if (!scriptId) return;
    update.mutate(
      {
        id: scriptId,
        updates: {
          title: localTitle,
          description: localDesc,
          language: localLanguage,
          codeContent: localCode,
          isPublic: localPublic,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Saved", description: "Script synced to server." });
          setDirty(false);
        },
        onError: (e: any) => {
          if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
          toast({ title: "Save failed", description: e?.message ?? "Unknown error", variant: "destructive" });
        },
      }
    );
  };

  const onDelete = () => {
    if (!scriptId) return;
    del.mutate(scriptId, {
      onSuccess: () => {
        toast({ title: "Deleted", description: "Returning to Dashboard…" });
        window.setTimeout(() => (window.location.href = "/dashboard"), 350);
      },
      onError: (e: any) => {
        if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
        toast({ title: "Delete failed", description: e?.message ?? "Unknown error", variant: "destructive" });
      },
    });
  };

  const onCreateVersion = () => {
    if (!scriptId) return;
    createVersion.mutate(
      { scriptId, versionLabel: "Manual", codeContent: localCode },
      {
        onSuccess: () => toast({ title: "Version saved", description: "Snapshot stored in history." }),
        onError: (e: any) => {
          if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
          toast({ title: "Version failed", description: e?.message ?? "Unknown error", variant: "destructive" });
        },
      }
    );
  };

  const onRevert = (versionId: number) => {
    if (!scriptId) return;
    revert.mutate(
      { scriptId, versionId },
      {
        onSuccess: () => toast({ title: "Reverted", description: "Editor updated to selected version." }),
        onError: (e: any) => {
          if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
          toast({ title: "Revert failed", description: e?.message ?? "Unknown error", variant: "destructive" });
        },
      }
    );
  };

  const onRunRefine = () => {
    if (!scriptId) return;
    if (!refinePrompt.trim()) {
      toast({ title: "Prompt required", description: "Tell the AI how to refine this script.", variant: "destructive" });
      return;
    }
    setRunRefine({
      scriptId,
      prompt: refinePrompt.trim(),
      temperature,
      thinkingLevel,
    });
  };

  const onApplyRefine = () => {
    const text = refineStream.text.trim();
    if (!text) {
      toast({ title: "No output", description: "Wait for the refine stream.", variant: "destructive" });
      return;
    }
    setLocalCode(text);
    setDirty(true);
    toast({ title: "Applied", description: "Refined code applied to editor buffer." });
  };

  const onStopRefine = () => {
    refineStream.stop();
    toast({ title: "Stopped", description: "Refine stream halted." });
  };

  if (isNew) return null;

  if (isLoading) {
    return (
      <AppShell>
        <div data-testid="editor-loading" className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="h-[620px] rounded-3xl border border-border/70 bg-card/20 animate-pulse" />
          <div className="h-[620px] rounded-3xl border border-border/70 bg-card/20 animate-pulse" />
        </div>
      </AppShell>
    );
  }

  if (!script) {
    return (
      <AppShell>
        <EmptyState
          testId="editor-notfound"
          icon={<Wand2 className="h-6 w-6 text-primary" />}
          title="Script not found"
          description="The script ID may be invalid, or you may not have access."
          action={
            <Button
              data-testid="back-dashboard"
              onClick={() => (window.location.href = "/dashboard")}
              className={cn(
                "h-11 rounded-2xl px-5 font-extrabold",
                "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
              )}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <NeoCard variant="glow" className="p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  data-testid="editor-back"
                  variant="outline"
                  onClick={() => (window.location.href = "/dashboard")}
                  className="h-10 rounded-xl border-border/70 bg-card/20 hover:bg-card/35 transition-all duration-300"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Library
                </Button>
                {statusBadge}
                <Badge data-testid="editor-language-badge" className="rounded-full bg-muted/25" variant="secondary">
                  {localLanguage}
                </Badge>
                {dirty ? (
                  <Badge data-testid="editor-dirty" variant="outline" className="rounded-full border-accent/35 text-accent">
                    unsaved
                  </Badge>
                ) : (
                  <Badge data-testid="editor-clean" variant="outline" className="rounded-full border-border/70 text-muted-foreground">
                    synced
                  </Badge>
                )}
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-[1fr_260px] md:items-center">
                <Input
                  data-testid="editor-title"
                  value={localTitle}
                  onChange={(e) => {
                    setLocalTitle(e.target.value);
                    setDirty(true);
                  }}
                  className="h-12 rounded-2xl bg-background/20 text-lg font-extrabold"
                />

                <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-card/20 px-4 py-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Public
                    </div>
                    <div data-testid="editor-public-text" className="text-sm font-bold">
                      {localPublic ? "Visible" : "Private"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="pub" className="sr-only">
                      Public
                    </Label>
                    <Switch
                      data-testid="editor-public-toggle"
                      id="pub"
                      checked={localPublic}
                      onCheckedChange={(v) => {
                        setLocalPublic(!!v);
                        setDirty(true);
                      }}
                    />
                  </div>
                </div>
              </div>

              <Input
                data-testid="editor-description"
                value={localDesc}
                onChange={(e) => {
                  setLocalDesc(e.target.value);
                  setDirty(true);
                }}
                placeholder="Description…"
                className="mt-3 h-11 rounded-2xl bg-background/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              <Select
                value={localLanguage}
                onValueChange={(v) => {
                  setLocalLanguage(v as ScriptLanguage);
                  setDirty(true);
                }}
              >
                <SelectTrigger data-testid="editor-language" className="h-10 w-[170px] rounded-xl bg-card/20">
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((l) => (
                    <SelectItem key={l} value={l}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <CopyButton value={localCode} testId="editor-copy" />

              <Button
                data-testid="editor-save"
                onClick={onSave}
                disabled={update.isPending || !dirty}
                className={cn(
                  "h-10 rounded-xl px-4 font-extrabold",
                  "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                  "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300",
                  (!dirty || update.isPending) && "opacity-60"
                )}
              >
                <Save className="mr-2 h-4 w-4" />
                {update.isPending ? "Saving…" : "Save"}
              </Button>

              <Button
                data-testid="editor-snapshot"
                variant="outline"
                onClick={onCreateVersion}
                disabled={createVersion.isPending}
                className="h-10 rounded-xl border-border/70 bg-card/20 hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
              >
                <History className="mr-2 h-4 w-4 text-primary" />
                {createVersion.isPending ? "Saving…" : "Snapshot"}
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    data-testid="editor-delete-open"
                    variant="outline"
                    onClick={() => {}}
                    className="h-10 rounded-xl border-border/70 bg-card/20 hover:border-destructive/40 hover:bg-card/35 transition-all duration-300"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl border-border/70 bg-card/60 backdrop-blur-xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle data-testid="editor-delete-title" className="text-xl font-extrabold">
                      Delete this script?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-muted-foreground">
                      This removes the script and all versions. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel data-testid="editor-delete-cancel" className="rounded-2xl">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      data-testid="editor-delete-confirm"
                      onClick={onDelete}
                      className="rounded-2xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </NeoCard>

        <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
          <NeoCard className="p-5">
            <Tabs defaultValue="refine" className="w-full">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Command Center
                  </div>
                  <div data-testid="command-center-title" className="mt-1 text-xl font-extrabold tracking-tight">
                    Steer the AI.
                  </div>
                </div>
                <TabsList className="rounded-2xl bg-card/20">
                  <TabsTrigger data-testid="tab-refine" value="refine" className="rounded-xl">
                    Refine
                  </TabsTrigger>
                  <TabsTrigger data-testid="tab-versions" value="versions" className="rounded-xl">
                    Versions
                  </TabsTrigger>
                  {localLanguage === "html" && (
                    <TabsTrigger data-testid="tab-preview" value="preview" className="rounded-xl">
                      Preview
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>

              <TabsContent value="refine" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Refine prompt
                  </div>
                  <Textarea
                    data-testid="refine-prompt"
                    value={refinePrompt}
                    onChange={(e) => setRefinePrompt(e.target.value)}
                    placeholder="Improve error handling, add CLI args, include tests…"
                    className="min-h-28 rounded-2xl bg-background/15"
                  />
                </div>

                <Separator className="bg-border/70" />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Thinking
                    </div>
                    <Select value={thinkingLevel} onValueChange={(v) => setThinkingLevel(v as any)}>
                      <SelectTrigger data-testid="refine-thinking" className="h-11 rounded-2xl bg-background/15">
                        <SelectValue placeholder="Thinking level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard">standard</SelectItem>
                        <SelectItem value="flash-thinking">flash-thinking</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Temperature
                      </div>
                      <Badge data-testid="refine-temp" variant="secondary" className="rounded-full bg-muted/25">
                        {temperature.toFixed(2)}
                      </Badge>
                    </div>
                    <Slider
                      data-testid="refine-temperature"
                      value={[temperature]}
                      onValueChange={(v) => setTemperature(v[0] ?? 0.55)}
                      min={0}
                      max={2}
                      step={0.05}
                      className="py-2"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    data-testid="refine-run"
                    onClick={onRunRefine}
                    className={cn(
                      "h-12 flex-1 rounded-2xl text-base font-extrabold",
                      "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                      "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                    )}
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    Stream Refine
                  </Button>
                  <Button
                    data-testid="refine-stop"
                    variant="outline"
                    onClick={onStopRefine}
                    disabled={!runRefine || refineStream.done}
                    className="h-12 rounded-2xl border-border/70 bg-card/20 font-extrabold hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
                  >
                    <StopCircle className="mr-2 h-4 w-4 text-primary" />
                    Stop
                  </Button>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/10 p-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span data-testid="refine-status">{runRefine ? (refineStream.done ? "done" : "streaming…") : "idle"}</span>
                    <span>chars: <span data-testid="refine-chars" className="font-semibold text-foreground/90">{refineStream.text.length}</span></span>
                  </div>
                </div>

                <pre
                  data-testid="refine-output"
                  className={cn(
                    "max-h-64 overflow-auto rounded-2xl border border-border/70 bg-card/20 p-4",
                    "font-mono text-xs leading-relaxed text-foreground/90"
                  )}
                >
                  {refineStream.text || "// Refine stream output…"}
                </pre>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    data-testid="refine-apply"
                    onClick={onApplyRefine}
                    disabled={!refineStream.text.trim()}
                    className={cn(
                      "h-11 flex-1 rounded-2xl font-extrabold",
                      "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                      "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300",
                      !refineStream.text.trim() && "opacity-60"
                    )}
                  >
                    Apply to Editor
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Button
                    data-testid="refine-revert-buffer"
                    variant="outline"
                    onClick={() => {
                      setLocalCode(script.codeContent ?? "");
                      setDirty(false);
                      toast({ title: "Reset buffer", description: "Restored from server copy." });
                    }}
                    className="h-11 rounded-2xl border-border/70 bg-card/20 font-extrabold hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
                  >
                    <Undo2 className="mr-2 h-4 w-4 text-primary" />
                    Reset
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="versions" className="mt-4">
                {versionsQuery.isLoading ? (
                  <div data-testid="versions-loading" className="space-y-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-16 rounded-2xl border border-border/70 bg-card/20 animate-pulse" />
                    ))}
                  </div>
                ) : versionsQuery.data == null ? (
                  <div data-testid="versions-none" className="rounded-2xl border border-border/70 bg-card/15 p-4 text-sm text-muted-foreground">
                    No versions available (or script not found).
                  </div>
                ) : versionsQuery.data.length === 0 ? (
                  <div data-testid="versions-empty" className="rounded-2xl border border-border/70 bg-card/15 p-4 text-sm text-muted-foreground">
                    No versions yet. Click <span className="font-semibold text-foreground/90">Snapshot</span> to create one.
                  </div>
                ) : (
                  <div data-testid="versions-list" className="space-y-3">
                    {versionsQuery.data
                      .slice()
                      .reverse()
                      .map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-card/18 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge data-testid={`version-label-${v.id}`} className="rounded-full bg-muted/25" variant="secondary">
                                {v.versionLabel}
                              </Badge>
                              <div data-testid={`version-id-${v.id}`} className="text-sm font-extrabold">
                                v{v.id}
                              </div>
                            </div>
                            <div data-testid={`version-date-${v.id}`} className="mt-1 text-xs text-muted-foreground">
                              {new Date(v.createdAt as any).toLocaleString()}
                            </div>
                          </div>

                          <Button
                            data-testid={`version-revert-${v.id}`}
                            variant="outline"
                            onClick={() => onRevert(v.id)}
                            disabled={revert.isPending}
                            className="h-10 rounded-xl border-border/70 bg-card/20 font-extrabold hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
                          >
                            <Undo2 className="mr-2 h-4 w-4 text-primary" />
                            Revert
                          </Button>
                        </div>
                      ))}
                  </div>
                )}
              </TabsContent>

              {localLanguage === "html" && (
                <TabsContent value="preview" className="mt-4">
                  <div className="rounded-2xl border border-border/70 bg-white p-2">
                    <iframe
                      data-testid="html-preview"
                      title="HTML Preview"
                      srcDoc={localCode}
                      className="h-[500px] w-full rounded-xl border-none"
                      sandbox="allow-scripts"
                    />
                  </div>
                </TabsContent>
              )}
            </Tabs>
          </NeoCard>

          <NeoCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Editor</div>
                <div data-testid="editor-pane-title" className="mt-1 text-xl font-extrabold tracking-tight">
                  Monaco-like buffer (no dependency)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge data-testid="editor-buffer-meta" variant="outline" className="rounded-full">
                  lines {localCode.split("\n").length}
                </Badge>
                <Button
                  data-testid="editor-format"
                  variant="outline"
                  onClick={() => {
                    // Minimal "format": trim trailing spaces
                    const formatted = localCode
                      .split("\n")
                      .map((l) => l.replace(/\s+$/g, ""))
                      .join("\n");
                    setLocalCode(formatted);
                    setDirty(true);
                    toast({ title: "Formatted", description: "Trimmed trailing whitespace." });
                  }}
                  className="h-10 rounded-xl border-border/70 bg-card/20 font-extrabold hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
                >
                  <Wand2 className="mr-2 h-4 w-4 text-primary" />
                  Clean
                </Button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-border/70 bg-background/10 p-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span data-testid="buffer-status">{dirty ? "unsaved buffer" : "synced buffer"}</span>
                <span>
                  chars:{" "}
                  <span data-testid="buffer-chars" className="font-semibold text-foreground/90">
                    {localCode.length}
                  </span>
                </span>
              </div>
            </div>

            <Textarea
              data-testid="editor-code"
              value={localCode}
              onChange={(e) => {
                setLocalCode(e.target.value);
                setDirty(true);
              }}
              className={cn(
                "mt-3 min-h-[520px] rounded-2xl bg-card/20 font-mono text-xs leading-relaxed",
                "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06)]",
                "focus-visible:ring-2 focus-visible:ring-primary/30"
              )}
              spellCheck={false}
            />

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-muted-foreground">
                Tip: Snapshot before big refactors. Revert instantly from the versions tab.
              </div>
              <Button
                data-testid="editor-save-bottom"
                onClick={onSave}
                disabled={update.isPending || !dirty}
                className={cn(
                  "h-11 rounded-2xl px-5 font-extrabold",
                  "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                  "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300",
                  (!dirty || update.isPending) && "opacity-60"
                )}
              >
                Save changes
                <ArrowUpRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </NeoCard>
        </div>
      </div>
    </AppShell>
  );
}
