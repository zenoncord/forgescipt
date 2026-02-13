import { useEffect } from "react";
import { Route, Switch } from "wouter";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import { useAuth } from "@/hooks/use-auth";

export default function Root() {
  const { isAuthenticated, isLoading } = useAuth();

  // Dark default on initial load (before ThemeToggle interaction)
  useEffect(() => {
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  }, []);

  if (isLoading) return <Landing />;
  return isAuthenticated ? <Dashboard /> : <Landing />;
}

export function RootRoutes() {
  return (
    <Switch>
      <Route path="/" component={Root} />
    </Switch>
  );
}
