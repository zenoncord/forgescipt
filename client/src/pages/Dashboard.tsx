import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { z } from "zod";
import { LANGUAGES } from "@shared/schema";
import { api } from "@shared/routes";
import AppShell from "@/components/AppShell";
import NeoCard from "@/components/NeoCard";
import EmptyState from "@/components/EmptyState";
import { useScripts, useCreateScript, useDeleteScript } from "@/hooks/use-scripts";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError, redirectToLogin } from "@/lib/auth-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import {
  Code2,
  Grid3X3,
  List,
  Plus,
  Search,
  Trash2,
  Wand2,
  ArrowUpRight,
  Globe2,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";

const createSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional().default(""),
  language: z.enum(LANGUAGES),
  codeContent: z.string().min(1, "Code content is required"),
  isPublic: z.boolean().optional().default(false),
});

export default function Dashboard() {
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState<string>("all");
  const [onlyMine, setOnlyMine] = useState(true);
  const [view, setView] = useState<"grid" | "list">("grid");

  const queryParams = useMemo(() => {
    const p: any = {};
    if (search.trim()) p.search = search.trim();
    if (language !== "all") p.language = language;
    p.onlyMine = onlyMine;
    return p as z.infer<NonNullable<typeof api.scripts.list.input>>;
  }, [search, language, onlyMine]);

  const { data, isLoading, error } = useScripts(queryParams);
  const create = useCreateScript();
  const del = useDeleteScript();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    language: "python" as (typeof LANGUAGES)[number],
    codeContent: "# Start here\n",
    isPublic: false,
  });

  useEffect(() => {
    if (!error) return;
    if (isUnauthorizedError(error as Error)) redirectToLogin((opts) => toast(opts));
  }, [error, toast]);

  const scripts = data ?? [];

  const onCreate = async () => {
    const parsed = createSchema.safeParse(form);
    if (!parsed.success) {
      const msg = parsed.error.errors[0]?.message ?? "Invalid form";
      toast({ title: "Validation", description: msg, variant: "destructive" });
      return;
    }

    create.mutate(parsed.data, {
      onSuccess: (created) => {
        toast({ title: "Script created", description: "Opening editor…" });
        setCreateOpen(false);
        window.setTimeout(() => {
          window.location.href = `/editor/${created.id}`;
        }, 250);
      },
      onError: (e: any) => {
        if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
        toast({ title: "Create failed", description: e?.message ?? "Unknown error", variant: "destructive" });
      },
    });
  };

  const onDelete = (id: number) => {
    del.mutate(id, {
      onSuccess: () => toast({ title: "Deleted", description: "Script removed from library." }),
      onError: (e: any) => {
        if (isUnauthorizedError(e)) return redirectToLogin((opts) => toast(opts));
        toast({ title: "Delete failed", description: e?.message ?? "Unknown error", variant: "destructive" });
      },
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
          <NeoCard variant="glow" className="p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_14px_hsl(var(--primary)/0.45)]" />
                  <span data-testid="dashboard-kicker">Script Library</span>
                </div>
                <h2 data-testid="dashboard-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Your forge, organized.
                </h2>
                <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                  Search, filter by language, and jump into the editor. Everything is wired to the backend—no mocks.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <ToggleGroup
                  data-testid="view-toggle"
                  type="single"
                  value={view}
                  onValueChange={(v) => (v ? setView(v as any) : null)}
                  className="rounded-2xl border border-border/70 bg-card/20 p-1"
                >
                  <ToggleGroupItem data-testid="view-grid" value="grid" className="rounded-xl">
                    <Grid3X3 className="h-4 w-4" />
                  </ToggleGroupItem>
                  <ToggleGroupItem data-testid="view-list" value="list" className="rounded-xl">
                    <List className="h-4 w-4" />
                  </ToggleGroupItem>
                </ToggleGroup>

                <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                  <DialogTrigger asChild>
                    <Button
                      data-testid="create-script-open"
                      className={cn(
                        "h-11 rounded-2xl px-4 font-extrabold",
                        "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                        "shadow-[0_18px_50px_hsl(var(--primary)/0.18)]",
                        "hover:shadow-[0_22px_70px_hsl(var(--primary)/0.22)] hover:-translate-y-0.5 active:translate-y-0",
                        "transition-all duration-300"
                      )}
                      onClick={() => setCreateOpen(true)}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      New Script
                    </Button>
                  </DialogTrigger>

                  <DialogContent className="max-w-2xl rounded-3xl border-border/70 bg-card/60 backdrop-blur-xl">
                    <DialogHeader>
                      <DialogTitle data-testid="create-script-title" className="text-2xl font-extrabold tracking-tight">
                        Create script
                      </DialogTitle>
                      <DialogDescription className="text-muted-foreground">
                        Set the basics. You can generate/refine inside the editor.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Title
                        </div>
                        <Input
                          data-testid="create-title"
                          value={form.title}
                          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                          placeholder="e.g. Log parser + stats"
                          className="h-11 rounded-2xl bg-background/30"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Language
                        </div>
                        <Select
                          value={form.language}
                          onValueChange={(v) => setForm((p) => ({ ...p, language: v as any }))}
                        >
                          <SelectTrigger data-testid="create-language" className="h-11 rounded-2xl bg-background/30">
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

                      <div className="md:col-span-2 space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Description
                        </div>
                        <Input
                          data-testid="create-description"
                          value={form.description}
                          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                          placeholder="What does this do?"
                          className="h-11 rounded-2xl bg-background/30"
                        />
                      </div>

                      <div className="md:col-span-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Code
                          </div>
                          <Badge variant="secondary" className="rounded-full bg-muted/30">
                            Starter content
                          </Badge>
                        </div>
                        <Textarea
                          data-testid="create-code"
                          value={form.codeContent}
                          onChange={(e) => setForm((p) => ({ ...p, codeContent: e.target.value }))}
                          className={cn(
                            "min-h-44 rounded-2xl bg-background/25 font-mono text-xs leading-relaxed",
                            "shadow-[inset_0_1px_0_hsl(0_0%_100%/0.06)]"
                          )}
                        />
                      </div>
                    </div>

                    <DialogFooter className="gap-2 sm:gap-2">
                      <Button
                        data-testid="create-cancel"
                        variant="outline"
                        onClick={() => setCreateOpen(false)}
                        className="rounded-2xl"
                      >
                        Cancel
                      </Button>
                      <Button
                        data-testid="create-submit"
                        onClick={onCreate}
                        disabled={create.isPending}
                        className={cn(
                          "rounded-2xl font-extrabold",
                          "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                          "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                        )}
                      >
                        {create.isPending ? "Creating…" : "Create"}
                        <ArrowUpRight className="ml-2 h-4 w-4" />
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </NeoCard>

          <NeoCard className="p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold tracking-tight">Filters</div>
              <Badge className="rounded-full bg-card/40" variant="outline">
                {scripts.length} scripts
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  data-testid="scripts-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search scripts…"
                  className="h-11 rounded-2xl bg-background/25 pl-10"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Language
                  </div>
                  <Select value={language} onValueChange={(v) => setLanguage(v)}>
                    <SelectTrigger data-testid="scripts-language" className="h-11 rounded-2xl bg-background/25">
                      <SelectValue placeholder="All languages" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      {LANGUAGES.map((l) => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Scope
                  </div>
                  <div className="flex gap-2">
                    <Button
                      data-testid="scope-mine"
                      variant={onlyMine ? "default" : "outline"}
                      onClick={() => setOnlyMine(true)}
                      className={cn(
                        "h-11 flex-1 rounded-2xl font-bold transition-all duration-300",
                        onlyMine
                          ? "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground"
                          : "bg-background/15 hover:bg-background/25"
                      )}
                    >
                      Mine
                    </Button>
                    <Button
                      data-testid="scope-all"
                      variant={!onlyMine ? "default" : "outline"}
                      onClick={() => setOnlyMine(false)}
                      className={cn(
                        "h-11 flex-1 rounded-2xl font-bold transition-all duration-300",
                        !onlyMine
                          ? "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground"
                          : "bg-background/15 hover:bg-background/25"
                      )}
                    >
                      All
                    </Button>
                  </div>
                </div>
              </div>

              <Button
                data-testid="jump-studio"
                variant="outline"
                onClick={() => (window.location.href = "/studio")}
                className="h-11 w-full rounded-2xl border-border/70 bg-card/25 font-extrabold hover:border-primary/35 hover:bg-card/45 transition-all duration-300"
              >
                <Wand2 className="mr-2 h-4 w-4 text-primary" />
                Open AI Studio
              </Button>
            </div>
          </NeoCard>
        </div>

        {isLoading ? (
          <div data-testid="scripts-loading" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-44 rounded-3xl border border-border/70 bg-card/20 animate-pulse"
              />
            ))}
          </div>
        ) : scripts.length === 0 ? (
          <EmptyState
            testId="scripts-empty"
            icon={<Code2 className="h-6 w-6 text-primary" />}
            title="No scripts yet"
            description="Create your first script to begin. Then open the editor for AI generation, refinement, and version control."
            action={
              <Button
                data-testid="empty-create"
                onClick={() => setCreateOpen(true)}
                className={cn(
                  "h-11 rounded-2xl px-5 font-extrabold",
                  "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                  "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                )}
              >
                <Plus className="mr-2 h-4 w-4" />
                Create script
              </Button>
            }
          />
        ) : (
          <div
            data-testid="scripts-list"
            className={cn(
              view === "grid"
                ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                : "space-y-3"
            )}
          >
            {scripts.map((s) => (
              <NeoCard
                key={s.id}
                variant="subtle"
                className={cn(
                  "p-5",
                  view === "list" && "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div data-testid={`script-title-${s.id}`} className="truncate text-lg font-extrabold tracking-tight">
                      {s.title}
                    </div>
                    <Badge data-testid={`script-lang-${s.id}`} variant="secondary" className="rounded-full bg-muted/25">
                      {s.language}
                    </Badge>
                    <Badge
                      data-testid={`script-visibility-${s.id}`}
                      variant="outline"
                      className={cn(
                        "rounded-full",
                        s.isPublic ? "border-primary/35 text-primary" : "border-border/70 text-muted-foreground"
                      )}
                    >
                      {s.isPublic ? (
                        <span className="inline-flex items-center gap-1">
                          <Globe2 className="h-3.5 w-3.5" /> public
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Lock className="h-3.5 w-3.5" /> private
                        </span>
                      )}
                    </Badge>
                  </div>
                  <p data-testid={`script-desc-${s.id}`} className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {s.description || "No description."}
                  </p>
                </div>

                <div className={cn("flex items-center gap-2", view === "list" && "sm:shrink-0")}>
                  <Button
                    data-testid={`open-editor-${s.id}`}
                    onClick={() => (window.location.href = `/editor/${s.id}`)}
                    className={cn(
                      "h-10 rounded-xl px-3 font-extrabold",
                      "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                      "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                    )}
                  >
                    Open
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        data-testid={`delete-script-${s.id}`}
                        variant="outline"
                        className="h-10 rounded-xl border-border/70 bg-card/25 hover:border-destructive/40 hover:bg-card/45 transition-all duration-300"
                        onClick={() => {}}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-3xl border-border/70 bg-card/60 backdrop-blur-xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle data-testid={`delete-title-${s.id}`} className="text-xl font-extrabold">
                          Delete script?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-muted-foreground">
                          This action cannot be undone. Versions will be deleted too.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel
                          data-testid={`delete-cancel-${s.id}`}
                          className="rounded-2xl"
                        >
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          data-testid={`delete-confirm-${s.id}`}
                          className="rounded-2xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => onDelete(s.id)}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </NeoCard>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
