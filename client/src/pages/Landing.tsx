import { Link } from "wouter";
import { ArrowRight, Code2, Cpu, ShieldCheck, Sparkles, TerminalSquare } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

export default function Landing() {
  const { isLoading, isAuthenticated } = useAuth();

  // If already authed, the router will typically render Dashboard; keep this as safe fallback
  const ctaHref = "/api/login";

  return (
    <div className="min-h-screen mesh-bg grain">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/35 backdrop-blur-xl supports-[backdrop-filter]:bg-background/20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" data-testid="landing-brand" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl glow-border bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.35),transparent_55%),linear-gradient(180deg,hsl(var(--card)/0.85),hsl(var(--card)/0.55))]">
              <TerminalSquare className="h-5 w-5 text-primary" />
            </span>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight">Forge-AI-v1</div>
              <div className="text-xs text-muted-foreground">Powered by Gemini 3 Flash • Deep Space</div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              data-testid="landing-login"
              asChild
              className={cn(
                "h-10 rounded-xl px-4 font-bold",
                "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                "shadow-[0_18px_50px_hsl(var(--primary)/0.18)]",
                "hover:shadow-[0_22px_70px_hsl(var(--primary)/0.22)] hover:-translate-y-0.5 active:translate-y-0",
                "transition-all duration-300"
              )}
            >
              <a href={ctaHref}>Launch Console</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
          <div className="enter-rise">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/25 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_14px_hsl(var(--primary)/0.45)]" />
              Developer-centric automation, refined by Gemini
            </div>

            <h1 data-testid="landing-title" className="mt-6 text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl">
              Forge scripts in the dark—<span className="text-primary">with neon intelligence</span>.
            </h1>

            <p data-testid="landing-subtitle" className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Forge-AI-v1 is a deep-space command deck for generating, refining, versioning, and publishing scripts.
              Fast ideation. Clean output. Zero fluff.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                data-testid="landing-cta-primary"
                onClick={() => {
                  window.location.href = ctaHref;
                }}
                className={cn(
                  "h-12 rounded-2xl px-5 text-base font-extrabold",
                  "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                  "shadow-[0_22px_70px_hsl(var(--primary)/0.18)]",
                  "hover:shadow-[0_28px_90px_hsl(var(--primary)/0.24)] hover:-translate-y-0.5 active:translate-y-0",
                  "transition-all duration-300"
                )}
              >
                Enter the Forge
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <div className="rounded-xl border border-border/70 bg-card/20 px-3 py-2">
                  <div className="font-semibold text-foreground/90">No credit card</div>
                  <div>Replit Auth</div>
                </div>
                <div className="rounded-xl border border-border/70 bg-card/20 px-3 py-2">
                  <div className="font-semibold text-foreground/90">Streaming AI</div>
                  <div>SSE output</div>
                </div>
              </div>
            </div>

            <div className="mt-7 flex items-center gap-3 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span data-testid="landing-auth-hint">
                {isLoading ? "Authenticating…" : isAuthenticated ? "Authenticated" : "Auth handled via Replit OIDC"}
              </span>
            </div>
          </div>

          <div className="enter-fade">
            <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/20 p-5 shadow-[0_22px_80px_hsl(0_0%_0%/0.45)] glow-border">
              <div className="pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_20%_10%,hsl(var(--primary)/0.18),transparent_55%),radial-gradient(circle_at_85%_20%,hsl(var(--accent)/0.14),transparent_55%)]" />
              <div className="relative grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border/70 bg-card/30 p-4 backdrop-blur">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Generate
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Prompt → streaming code with temperature and thinking level controls.
                  </p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-card/30 p-4 backdrop-blur">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Code2 className="h-4 w-4 text-accent" />
                    Version
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Save versions, revert instantly, and keep the best output.
                  </p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-card/30 p-4 backdrop-blur">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Cpu className="h-4 w-4 text-primary" />
                    Refine
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Iteratively improve scripts with focused prompts and constraints.
                  </p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-card/30 p-4 backdrop-blur">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <TerminalSquare className="h-4 w-4 text-foreground/90" />
                    Publish
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Make scripts public, share with your team, and iterate fast.
                  </p>
                </div>
              </div>

              <div className="relative mt-5 rounded-2xl border border-border/70 bg-background/20 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Live Preview (mock)
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_14px_hsl(var(--primary)/0.45)]" />
                    streaming
                  </div>
                </div>
                <pre className="mt-3 max-h-56 overflow-auto rounded-xl border border-border/70 bg-card/35 p-3 text-xs leading-relaxed text-foreground/90">
{`<!-- HTML -->
<div class="forge-container">
  <h1>Forge-AI-v1</h1>
  <p>Building something great...</p>
</div>`}
                </pre>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-12 grid gap-4 lg:grid-cols-3">
          {[
            {
              title: "Bento layout",
              desc: "Crisp spacing, glassy surfaces, neon edges.",
            },
            {
              title: "Production wiring",
              desc: "Every button calls the backend. No fake data.",
            },
            {
              title: "Deep Space aesthetic",
              desc: "Cyan glow + violet accent + developer typography.",
            },
          ].map((f, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-border/70 bg-card/20 p-5 shadow-[0_14px_50px_hsl(0_0%_0%/0.32)] backdrop-blur enter-rise"
              style={{ animationDelay: `${idx * 80}ms` } as any}
            >
              <div className="text-lg font-extrabold tracking-tight">{f.title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-border/70 bg-background/20 py-7">
        <div className="mx-auto max-w-7xl px-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <div data-testid="landing-footer" className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Forge-AI-v1</span>
            <span>Powered by Gemini 3 Flash • Deep Space UI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
