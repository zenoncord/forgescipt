import { Link } from "wouter";
import { FileQuestion, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="min-h-screen mesh-bg grain flex items-center justify-center px-4">
      <div className="w-full max-w-xl rounded-3xl border border-border/70 bg-card/25 p-8 text-center shadow-[0_22px_80px_hsl(0_0%_0%/0.45)] glow-border">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl border border-border/70 bg-card/40">
          <FileQuestion className="h-7 w-7 text-primary" />
        </div>
        <h1 data-testid="notfound-title" className="mt-5 text-3xl font-extrabold tracking-tight">
          Page lost in the void
        </h1>
        <p data-testid="notfound-desc" className="mt-2 text-sm text-muted-foreground">
          The route you requested doesn’t exist. Return to the command deck.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            data-testid="notfound-back"
            asChild
            className={cn(
              "h-11 rounded-2xl px-5 font-extrabold",
              "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
              "hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
            )}
          >
            <Link href="/dashboard">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
          <Button
            data-testid="notfound-login"
            variant="outline"
            onClick={() => {
              window.location.href = "/api/login";
            }}
            className="h-11 rounded-2xl border-border/70 bg-card/20 font-extrabold hover:border-primary/35 hover:bg-card/35 transition-all duration-300"
          >
            Login
          </Button>
        </div>
      </div>
    </div>
  );
}
