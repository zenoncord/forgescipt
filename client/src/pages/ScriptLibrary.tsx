import Dashboard from "@/pages/Dashboard";

/**
 * Alias route page for /scripts so nav feels natural.
 * Dashboard already contains the full scripts library UI.
 */
export default function ScriptLibrary() {
  return <Dashboard />;
}
