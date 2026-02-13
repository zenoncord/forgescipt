import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function NeoCard({
  children,
  className,
  variant = "default",
}: {
  children: ReactNode;
  className?: string;
  variant?: "default" | "glow" | "subtle";
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-card/30 backdrop-blur",
        "shadow-[0_18px_55px_hsl(0_0%_0%/0.35)]",
        "transition-all duration-300",
        variant === "glow" && "glow-border hover:shadow-[0_26px_80px_hsl(var(--primary)/0.16)]",
        variant === "subtle" && "hover:border-primary/25 hover:bg-card/40",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_20%_10%,hsl(var(--primary)/0.18),transparent_60%),radial-gradient(circle_at_85%_20%,hsl(var(--accent)/0.12),transparent_55%)]" />
      <div className="relative">{children}</div>
    </div>
  );
}
