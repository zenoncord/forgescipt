import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Root from "@/pages/Root";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import ScriptLibrary from "@/pages/ScriptLibrary";
import AIStudio from "@/pages/AIStudio";
import Editor from "@/pages/Editor";
import NotFound from "@/pages/NotFound";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Root} />

      {/* Explicit routes (some users may deep-link) */}
      <Route path="/landing" component={Landing} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/scripts" component={ScriptLibrary} />
      <Route path="/studio" component={AIStudio} />
      <Route path="/editor/:id" component={Editor} />

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
