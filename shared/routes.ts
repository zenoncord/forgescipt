import { z } from "zod";
import {
  insertScriptSchema,
  insertScriptVersionSchema,
  scripts,
  scriptVersions,
  LANGUAGES,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    me: {
      method: "GET" as const,
      path: "/api/auth/user" as const,
      responses: {
        200: z.unknown(),
        401: errorSchemas.unauthorized,
      },
    },
    login: {
      method: "GET" as const,
      path: "/api/login" as const,
      responses: {
        302: z.unknown(),
      },
    },
    logout: {
      method: "GET" as const,
      path: "/api/logout" as const,
      responses: {
        302: z.unknown(),
      },
    },
  },

  scripts: {
    list: {
      method: "GET" as const,
      path: "/api/scripts" as const,
      input: z
        .object({
          search: z.string().optional(),
          language: z.enum(LANGUAGES).optional(),
          onlyMine: z.coerce.boolean().optional(),
        })
        .optional(),
      responses: {
        200: z.array(z.custom<typeof scripts.$inferSelect>()),
        401: errorSchemas.unauthorized,
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/scripts/:id" as const,
      responses: {
        200: z.custom<typeof scripts.$inferSelect>(),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/scripts" as const,
      input: insertScriptSchema,
      responses: {
        201: z.custom<typeof scripts.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/scripts/:id" as const,
      input: insertScriptSchema.partial(),
      responses: {
        200: z.custom<typeof scripts.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/scripts/:id" as const,
      responses: {
        204: z.void(),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },

    versions: {
      list: {
        method: "GET" as const,
        path: "/api/scripts/:id/versions" as const,
        responses: {
          200: z.array(z.custom<typeof scriptVersions.$inferSelect>()),
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
      create: {
        method: "POST" as const,
        path: "/api/scripts/:id/versions" as const,
        input: insertScriptVersionSchema
          .omit({ scriptId: true })
          .extend({ versionLabel: z.string().min(1).max(64).optional() }),
        responses: {
          201: z.custom<typeof scriptVersions.$inferSelect>(),
          400: errorSchemas.validation,
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
      revert: {
        method: "POST" as const,
        path: "/api/scripts/:id/versions/:versionId/revert" as const,
        responses: {
          200: z.custom<typeof scripts.$inferSelect>(),
          401: errorSchemas.unauthorized,
          404: errorSchemas.notFound,
        },
      },
    },
  },

  ai: {
    generate: {
      method: "GET" as const,
      path: "/api/ai/generate" as const,
      input: z.object({
        prompt: z.string().min(1),
        language: z.enum(LANGUAGES),
        temperature: z.coerce.number().min(0).max(2),
        thinkingLevel: z.enum(["standard", "flash-thinking"]),
      }),
      responses: {
        200: z.unknown(),
        401: errorSchemas.unauthorized,
        400: errorSchemas.validation,
      },
    },
    refine: {
      method: "GET" as const,
      path: "/api/ai/refine" as const,
      input: z.object({
        scriptId: z.coerce.number(),
        prompt: z.string().min(1),
        temperature: z.coerce.number().min(0).max(2),
        thinkingLevel: z.enum(["standard", "flash-thinking"]),
      }),
      responses: {
        200: z.unknown(),
        401: errorSchemas.unauthorized,
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ScriptInput = z.infer<typeof api.scripts.create.input>;
export type ScriptUpdateInput = z.infer<typeof api.scripts.update.input>;
export type ScriptsListResponse = z.infer<typeof api.scripts.list.responses[200]>;
