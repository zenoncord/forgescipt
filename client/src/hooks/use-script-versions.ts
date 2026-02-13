import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useScriptVersions(scriptId: number) {
  return useQuery({
    queryKey: [api.scripts.versions.list.path, scriptId],
    queryFn: async () => {
      const url = buildUrl(api.scripts.versions.list.path, { id: scriptId });
      const res = await fetch(url, { credentials: "include" });

      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.versions.list.responses[401], await res.json(), "versions.list.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch versions");
      return parseWithLogging(api.scripts.versions.list.responses[200], await res.json(), "versions.list.200");
    },
  });
}

export function useCreateScriptVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      scriptId,
      versionLabel,
      codeContent,
    }: {
      scriptId: number;
      versionLabel?: string;
      codeContent: string;
    }) => {
      const input = parseWithLogging(
        api.scripts.versions.create.input,
        { versionLabel, codeContent },
        "versions.create.input"
      );

      const url = buildUrl(api.scripts.versions.create.path, { id: scriptId });
      const res = await fetch(url, {
        method: api.scripts.versions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        credentials: "include",
      });

      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.versions.create.responses[401], await res.json(), "versions.create.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 400) {
        const err = parseWithLogging(api.scripts.versions.create.responses[400], await res.json(), "versions.create.400");
        throw new Error(err.message);
      }
      if (res.status === 404) {
        const err = parseWithLogging(api.scripts.versions.create.responses[404], await res.json(), "versions.create.404");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to create version");
      return parseWithLogging(api.scripts.versions.create.responses[201], await res.json(), "versions.create.201");
    },
    onSuccess: async (_data, vars) => {
      await qc.invalidateQueries({ queryKey: [api.scripts.versions.list.path, vars.scriptId] });
    },
  });
}

export function useRevertScriptVersion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ scriptId, versionId }: { scriptId: number; versionId: number }) => {
      const url = buildUrl(api.scripts.versions.revert.path, { id: scriptId, versionId });
      const res = await fetch(url, {
        method: api.scripts.versions.revert.method,
        credentials: "include",
      });

      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.versions.revert.responses[401], await res.json(), "versions.revert.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 404) {
        const err = parseWithLogging(api.scripts.versions.revert.responses[404], await res.json(), "versions.revert.404");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to revert version");
      return parseWithLogging(api.scripts.versions.revert.responses[200], await res.json(), "versions.revert.200");
    },
    onSuccess: async (script, vars) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: [api.scripts.get.path, vars.scriptId] }),
        qc.invalidateQueries({ queryKey: [api.scripts.versions.list.path, vars.scriptId] }),
        qc.invalidateQueries({ queryKey: [api.scripts.list.path] }),
      ]);
      qc.setQueryData([api.scripts.get.path, vars.scriptId], script);
    },
  });
}
