import { useEffect, useMemo, useState } from "react";
import { LANGUAGES } from "@shared/schema";
import type { ScriptLanguage } from "@shared/schema";
import AppShell from "@/components/AppShell";
import NeoCard from "@/components/NeoCard";
import CopyButton from "@/components/CopyButton";
import { useGenerateStream } from "@/hooks/use-ai-stream";
import { useCreateScript } from "@/hooks/use-scripts";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError, redirectToLogin } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Sparkles, StopCircle, Zap, ArrowUpRight, Thermometer, Brain } from "lucide-react";
import { cn } from "@/lib/utils";

type ThinkingLevel = "standard" | "flash-thinking";

export default function AIStudio() {
  const { toast } = useToast();
  const create = useCreateScript();

  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState<ScriptLanguage>("python");
  const [temperature, setTemperature] = useState(0.7);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>("standard");

  const [runInput, setRunInput] = useState<{
    prompt: string;
    language: ScriptLanguage;
    temperature: number;
    thinkingLevel: ThinkingLevel;
  } | null>(null);

  const stream = useGenerateStream(runInput);

  const canRun = useMemo(() => prompt.trim().length > 0, [prompt]);

  useEffect(() => {
    // surface SSE errors
    if (!stream.error) return;
    if (stream.error.includes("401")) return redirectToLogin((opts) => toast(opts));
    toast({ title: "Stream error", description: stream.error, variant: "destructive" });
  }, [stream.error, toast]);

  const onRun = () => {
    if (!canRun) {
      toast({ title: "Prompt required", description: "Describe what you want to generate.", variant: "destructive" });
      return;
    }
    setRunInput({
      prompt: prompt.trim(),
      language,
      temperature,
      thinkingLevel,
    });
  };

  const onStop = () => {
    stream.stop();
    toast({ title: "Stopped", description: "Streaming halted." });
  };

  const onCreateScriptFromOutput = () => {
    const code = stream.text.trim();
    if (!code) {
      toast({ title: "Nothing to save", description: "Generate some code first.", variant: "destructive" });
      return;
    }

    create.mutate(
      {
        title: `AI: ${prompt.trim().slice(0, 48)}${prompt.trim().length > 48 ? "…" : ""}`,
        description: `Generated in AI Studio (${language})`,
        language,
        codeContent: code,
        isPublic: false,
      },
      {
        onSuccess: (created) => {
          toast({ title: "Saved", description: "Opening editor…" });
          window.setTimeout(() => {
            window.location.href = `/editor/${created.id}`;
          }, 250);
        },
        onError: (e: any) => {
          if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
          toast({ title: "Save failed", description: e?.message ?? "Unknown error", variant: "destructive" });
        },
      }
    );
  };

  return (
    <AppShell>
      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <NeoCard variant="glow" className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                AI Studio
              </div>
              <h2 data-testid="studio-title" className="mt-1 text-2xl font-extrabold tracking-tight">
                Generate a script—streaming in real time.
              </h2>
            </div>
            <Badge data-testid="studio-badge" className="rounded-full bg-card/40" variant="outline">
              SSE
            </Badge>
          </div>

          <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Prompt
              </div>
              <Textarea
                data-testid="studio-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Write a script that parses nginx logs and outputs a summary…"
                className={cn(
                  "min-h-40 rounded-2xl bg-background/20",
                  "focus-visible:ring-2 focus-visible:ring-primary/30"
                )}
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span data-testid="prompt-count">{prompt.trim().length} chars</span>
                <span className="inline-flex items-center gap-2">
                  <span className="kbd">⌘</span>
                  <span className="kbd">Enter</span>
                  <span className="hidden sm:inline">to run (manual)</span>
                </span>
              </div>
            </div>

            <Separator className="bg-border/70" />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  <Zap className="h-4 w-4 text-primary" />
                  Language
                </div>
                <Select value={language} onValueChange={(v) => setLanguage(v as ScriptLanguage)}>
                  <SelectTrigger data-testid="studio-language" className="h-11 rounded-2xl bg-background/20">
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
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  <Brain className="h-4 w-4 text-accent" />
                  Thinking
                </div>
                <Select value={thinkingLevel} onValueChange={(v) => setThinkingLevel(v as ThinkingLevel)}>
                  <SelectTrigger data-testid="studio-thinking" className="h-11 rounded-2xl bg-background/20">
                    <SelectValue placeholder="Thinking level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">standard</SelectItem>
                    <SelectItem value="flash-thinking">flash-thinking</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  <Thermometer className="h-4 w-4 text-primary" />
                  Temperature
                </div>
                <Badge data-testid="studio-temp" variant="secondary" className="rounded-full bg-muted/25">
                  {temperature.toFixed(2)}
                </Badge>
              </div>
              <Slider
                data-testid="studio-temperature"
                value={[temperature]}
                onValueChange={(v) => setTemperature(v[0] ?? 0.7)}
                min={0}
                max={2}
                step={0.05}
                className="py-2"
              />
              <div className="text-xs text-muted-foreground">
                Lower = deterministic. Higher = more creative.
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                data-testid="studio-run"
                onClick={onRun}
                disabled={!canRun}
                className={cn(
                  "h-12 flex-1 rounded-2xl text-base font-extrabold",
                  "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                  "shadow-[0_18px_50px_hsl(var(--primary)/0.18)]",
                  "hover:shadow-[0_22px_70px_hsl(var(--primary)/0.22)] hover:-translate-y-0.5 active:translate-y-0",
                  "transition-all duration-300",
                  !canRun && "opacity-60"
                )}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                Stream Generate
              </Button>
              <Button
                data-testid="studio-stop"
                variant="outline"
                onClick={onStop}
                disabled={stream.done || !runInput}
                className="h-12 rounded-2xl border-border/70 bg-card/20 font-extrabold hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
              >
                <StopCircle className="mr-2 h-4 w-4 text-primary" />
                Stop
              </Button>
            </div>
          </div>
        </NeoCard>

        <NeoCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Output</div>
              <h3 data-testid="studio-output-title" className="mt-1 text-xl font-extrabold tracking-tight">
                Neon console stream
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton value={stream.text} testId="studio-copy" />
              <Button
                data-testid="studio-save"
                onClick={onCreateScriptFromOutput}
                disabled={create.isPending || !stream.text.trim()}
                className={cn(
                  "h-10 rounded-xl px-3 font-extrabold",
                  "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                  "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300",
                  (!stream.text.trim() || create.isPending) && "opacity-60"
                )}
              >
                {create.isPending ? "Saving…" : "Save as Script"}
                <ArrowUpRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border/70 bg-background/15 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span data-testid="stream-status">
                {runInput ? (stream.done ? "done" : "streaming…") : "idle"}
              </span>
              <span>
                chars: <span data-testid="output-count" className="font-semibold text-foreground/90">{stream.text.length}</span>
              </span>
            </div>
          </div>

          <pre
            data-testid="studio-output"
            className={cn(
              "mt-3 max-h-[620px] overflow-auto rounded-2xl border border-border/70 bg-card/25 p-4",
              "font-mono text-xs leading-relaxed text-foreground/90",
              "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06)]"
            )}
          >
            {stream.text || "// Stream output will appear here…"}
          </pre>
        </NeoCard>
      </div>
    </AppShell>
  );
}
