import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function CopyButton({ value, testId }: { value: string; testId: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1100);
    } catch (e) {
      console.error("Copy failed", e);
    }
  };

  return (
    <Button
      data-testid={testId}
      type="button"
      variant="outline"
      onClick={onCopy}
      className={cn(
        "h-10 rounded-xl border-border/70 bg-card/35 px-3",
        "hover:border-primary/35 hover:bg-card/60 hover:shadow-[0_0_0_4px_hsl(var(--primary)/0.08)]",
        "transition-all duration-300"
      )}
    >
      <span className="flex items-center gap-2">
        {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
        <span className="text-sm font-semibold">{copied ? "Copied" : "Copy"}</span>
      </span>
    </Button>
  );
}
