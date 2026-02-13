import { ReactNode, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { Code2, LayoutGrid, Sparkles, TerminalSquare } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

function initials(firstName?: string | null, lastName?: string | null, email?: string | null) {
  const a = (firstName?.[0] ?? "").toUpperCase();
  const b = (lastName?.[0] ?? "").toUpperCase();
  if (a || b) return `${a}${b}` || "U";
  return (email?.[0] ?? "U").toUpperCase();
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, isLoggingOut } = useAuth();
  const [location] = useLocation();

  const nav = useMemo(
    () => [
      { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, testId: "nav-dashboard" },
      { href: "/studio", label: "AI Studio", icon: Sparkles, testId: "nav-studio" },
      { href: "/scripts", label: "Scripts", icon: Code2, testId: "nav-scripts" },
    ],
    []
  );

  return (
    <div className="min-h-screen mesh-bg grain">
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <Sidebar
            data-testid="sidebar"
            className={cn(
              "border-r border-sidebar-border/70 bg-sidebar/30 backdrop-blur-xl",
              "supports-[backdrop-filter]:bg-sidebar/20"
            )}
          >
            <SidebarHeader className="p-4">
              <Link
                href="/dashboard"
                data-testid="brand-home"
                className={cn(
                  "group flex items-center gap-3 rounded-2xl p-3",
                  "bg-[linear-gradient(180deg,hsl(var(--card)/0.70),hsl(var(--card)/0.45))]",
                  "border border-border/70 hover:border-primary/40 transition-all duration-300",
                  "shadow-[0_12px_30px_hsl(0_0%_0%/0.30)]"
                )}
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl glow-border bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.35),transparent_55%),linear-gradient(180deg,hsl(var(--card)/0.85),hsl(var(--card)/0.55))]">
                  <TerminalSquare className="h-5 w-5 text-primary" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-base font-bold tracking-tight">Forge-AI-v1</div>
                  <div className="truncate text-xs text-muted-foreground italic">Gemini 3 Flash</div>
                </div>
              </Link>
            </SidebarHeader>

            <SidebarContent className="px-3">
              <div className="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground/80">
                Navigate
              </div>
              <SidebarMenu>
                {nav.map((item) => {
                  const Icon = item.icon;
                  const active = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        data-testid={item.testId}
                        asChild
                        isActive={active}
                        className={cn(
                          "h-11 rounded-xl px-3 transition-all duration-300",
                          "hover:bg-card/40",
                          "data-[active=true]:bg-card/60 data-[active=true]:border data-[active=true]:border-primary/25",
                          "data-[active=true]:shadow-[0_0_0_4px_hsl(var(--primary)/0.08)]"
                        )}
                      >
                        <Link href={item.href} className="flex items-center gap-3">
                          <span
                            className={cn(
                              "grid h-8 w-8 place-items-center rounded-lg border border-border/70 bg-card/40",
                              "group-hover:border-primary/35 transition-colors"
                            )}
                          >
                            <Icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-foreground/80")} />
                          </span>
                          <span className="font-semibold">{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>

              <div className="mt-6 rounded-2xl glass glow-border p-4 scanlines">
                <div className="text-sm font-bold">Pro Tip</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Use <span className="kbd">⌘</span> <span className="kbd">K</span> for quick actions (coming soon).
                  For now, try AI Studio for instant generation.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_14px_hsl(var(--primary)/0.45)]" />
                  <span className="text-xs text-muted-foreground">Neon link stable</span>
                </div>
              </div>
            </SidebarContent>

            <SidebarFooter className="p-4">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/30 p-3 backdrop-blur">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl border border-border/70 bg-card/40">
                    {user?.profileImageUrl ? (
                      <img
                        data-testid="user-avatar"
                        src={user.profileImageUrl}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span data-testid="user-initials" className="text-sm font-bold text-foreground/90">
                        {initials(user?.firstName, user?.lastName, user?.email)}
                      </span>
                    )}
                    <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.18),transparent_55%)]" />
                  </div>
                  <div className="min-w-0">
                    <div data-testid="user-name" className="truncate text-sm font-semibold">
                      {user?.firstName || user?.lastName ? `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() : "Pilot"}
                    </div>
                    <div data-testid="user-email" className="truncate text-xs text-muted-foreground">
                      {user?.email ?? "Authenticated"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ThemeToggle className="h-10" />
                  <Button
                    data-testid="logout-button"
                    variant="outline"
                    onClick={() => logout()}
                    disabled={isLoggingOut}
                    className={cn(
                      "h-10 rounded-xl border-border/70 bg-card/40 px-3 font-semibold",
                      "hover:border-destructive/40 hover:bg-card/70 hover:shadow-[0_0_0_4px_hsl(var(--destructive)/0.10)]",
                      "transition-all duration-300"
                    )}
                  >
                    {isLoggingOut ? "…" : "Logout"}
                  </Button>
                </div>
              </div>
            </SidebarFooter>
          </Sidebar>

          <div className="flex min-h-screen flex-1 flex-col">
            <header className="sticky top-0 z-30 border-b border-border/70 bg-background/35 backdrop-blur-xl supports-[backdrop-filter]:bg-background/20">
              <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex h-2 w-2 rounded-full bg-primary shadow-[0_0_16px_hsl(var(--primary)/0.45)]" />
                    <span data-testid="status-text">Neon systems online</span>
                  </div>
                  <div className="mt-0.5 truncate text-lg font-bold tracking-tight">Command Deck</div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/editor/new"
                    data-testid="new-script-cta"
                    className={cn(
                      "group relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold",
                      "bg-[linear-gradient(135deg,hsl(var(--primary)/0.95),hsl(var(--accent)/0.75))] text-primary-foreground",
                      "shadow-[0_18px_50px_hsl(var(--primary)/0.18)]",
                      "hover:shadow-[0_22px_70px_hsl(var(--primary)/0.22)] hover:-translate-y-0.5 active:translate-y-0",
                      "transition-all duration-300"
                    )}
                  >
                    <span className="absolute inset-0 -z-10 rounded-xl opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary)/0.35),transparent_55%),radial-gradient(circle_at_80%_0%,hsl(var(--accent)/0.24),transparent_45%)]" />
                    <Sparkles className="h-4 w-4" />
                    Forge new
                  </Link>
                </div>
              </div>
            </header>

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
              <div className="enter-rise">{children}</div>
            </main>

            <footer className="border-t border-border/70 bg-background/20 py-5">
              <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                <div data-testid="footer-left">Forge-AI-v1 • Powered by Gemini 3 Flash</div>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline">Built for fast iteration</span>
                  <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
                  <span data-testid="footer-right" className="text-muted-foreground">
                    {new Date().getFullYear()} • Neon Cyan Accents
                  </span>
                </div>
              </div>
            </footer>
          </div>
        </div>
      </SidebarProvider>
    </div>
  );
}
