import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type ScriptInput, type ScriptUpdateInput } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useScripts(params?: z.infer<NonNullable<typeof api.scripts.list.input>>) {
  return useQuery({
    queryKey: [api.scripts.list.path, params ?? {}],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.search) searchParams.set("search", params.search);
      if (params?.language) searchParams.set("language", params.language);
      if (typeof params?.onlyMine !== "undefined") searchParams.set("onlyMine", String(params.onlyMine));

      const url = `${api.scripts.list.path}${searchParams.toString() ? `?${searchParams}` : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.list.responses[401], await res.json(), "scripts.list.401");
        throw new Error(`401: ${err.message}`);
      }
      if (!res.ok) throw new Error(`Failed to fetch scripts (${res.status})`);
      return parseWithLogging(api.scripts.list.responses[200], await res.json(), "scripts.list.200");
    },
  });
}

export function useScript(id: number) {
  return useQuery({
    queryKey: [api.scripts.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.scripts.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.get.responses[401], await res.json(), "scripts.get.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Failed to fetch script (${res.status})`);
      return parseWithLogging(api.scripts.get.responses[200], await res.json(), "scripts.get.200");
    },
  });
}

export function useCreateScript() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: ScriptInput) => {
      const validated = parseWithLogging(api.scripts.create.input, data, "scripts.create.input");
      const res = await fetch(api.scripts.create.path, {
        method: api.scripts.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.create.responses[401], await res.json(), "scripts.create.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 400) {
        const err = parseWithLogging(api.scripts.create.responses[400], await res.json(), "scripts.create.400");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to create script");
      return parseWithLogging(api.scripts.create.responses[201], await res.json(), "scripts.create.201");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.scripts.list.path] });
    },
  });
}

export function useUpdateScript() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: ScriptUpdateInput }) => {
      const validated = parseWithLogging(api.scripts.update.input, updates, "scripts.update.input");
      const url = buildUrl(api.scripts.update.path, { id });
      const res = await fetch(url, {
        method: api.scripts.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.update.responses[401], await res.json(), "scripts.update.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 400) {
        const err = parseWithLogging(api.scripts.update.responses[400], await res.json(), "scripts.update.400");
        throw new Error(err.message);
      }
      if (res.status === 404) {
        const err = parseWithLogging(api.scripts.update.responses[404], await res.json(), "scripts.update.404");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to update script");
      return parseWithLogging(api.scripts.update.responses[200], await res.json(), "scripts.update.200");
    },
    onSuccess: async (_data, vars) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: [api.scripts.list.path] }),
        qc.invalidateQueries({ queryKey: [api.scripts.get.path, vars.id] }),
      ]);
    },
  });
}

export function useDeleteScript() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.scripts.delete.path, { id });
      const res = await fetch(url, { method: api.scripts.delete.method, credentials: "include" });

      if (res.status === 401) {
        const err = parseWithLogging(api.scripts.delete.responses[401], await res.json(), "scripts.delete.401");
        throw new Error(`401: ${err.message}`);
      }
      if (res.status === 404) {
        const err = parseWithLogging(api.scripts.delete.responses[404], await res.json(), "scripts.delete.404");
        throw new Error(err.message);
      }
      if (!res.ok) throw new Error("Failed to delete script");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: [api.scripts.list.path] });
    },
  });
}
