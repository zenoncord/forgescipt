import { useEffect, useMemo, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Theme = "dark" | "light";

function getInitialTheme(): Theme {
  const saved = typeof window !== "undefined" ? window.localStorage.getItem("sf-theme") : null;
  if (saved === "light" || saved === "dark") return saved;
  return "dark";
}

export default function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());

  const isDark = useMemo(() => theme === "dark", [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
    window.localStorage.setItem("sf-theme", theme);
  }, [theme]);

  return (
    <Button
      data-testid="theme-toggle"
      type="button"
      variant="outline"
      onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      className={cn(
        "group relative h-10 rounded-xl border-border/70 bg-card/40 px-3 text-foreground/90",
        "hover:bg-card/70 hover:border-primary/40 hover:shadow-[0_0_0_4px_hsl(var(--primary)/0.08)]",
        "transition-all duration-300",
        className
      )}
    >
      <span className="absolute inset-0 -z-10 rounded-xl opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100 bg-[radial-gradient(circle_at_30%_30%,hsl(var(--primary)/0.28),transparent_55%),radial-gradient(circle_at_80%_10%,hsl(var(--accent)/0.16),transparent_45%)]" />
      <span className="flex items-center gap-2">
        {isDark ? <Moon className="h-4 w-4 text-primary" /> : <Sun className="h-4 w-4 text-accent" />}
        <span className="hidden sm:inline text-sm font-semibold">{isDark ? "Dark" : "Light"}</span>
      </span>
    </Button>
  );
}
