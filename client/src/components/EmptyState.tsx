import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function EmptyState({
  icon,
  title,
  description,
  action,
  testId,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border/70 bg-card/25 p-8 text-center",
        "shadow-[0_18px_55px_hsl(0_0%_0%/0.35)]"
      )}
    >
      <div className="pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--primary)/0.14),transparent_55%),radial-gradient(circle_at_80%_10%,hsl(var(--accent)/0.12),transparent_55%)]" />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-border/70 bg-card/40">
          {icon}
        </div>
        <div className="mt-4 text-xl font-bold tracking-tight">{title}</div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </div>
  );
}
