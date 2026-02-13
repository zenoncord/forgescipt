import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";
import { isAuthenticated, setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

function zodToValidation(err: z.ZodError) {
  return {
    message: err.errors[0]?.message ?? "Invalid request",
    field: err.errors[0]?.path?.join("."),
  };
}

function getUserId(req: any): string {
  return String(req.user?.claims?.sub);
}

async function seedForUser(userId: string) {
  const existing = await storage.listScripts({ userId });
  if (existing.length > 0) return;

  await storage.createScript({
    userId,
    input: {
      title: "Daily Log Rotator",
      description: "Rotates app logs, compresses old files, and keeps 7 days.",
      language: "bash",
      codeContent:
        "#!/usr/bin/env bash\nset -euo pipefail\n\nLOG_DIR=\"/var/log/myapp\"\nKEEP_DAYS=7\n\nfind \"$LOG_DIR\" -type f -name '*.log' -mtime +0 -print0 | while IFS= read -r -d '' f; do\n  gzip -f \"$f\"\ndone\n\nfind \"$LOG_DIR\" -type f -name '*.gz' -mtime +$KEEP_DAYS -delete\n",
      isPublic: false,
    },
  });

  await storage.createScript({
    userId,
    input: {
      title: "Postgres Vacuum Helper",
      description: "Runs VACUUM (ANALYZE) on a list of tables with timing output.",
      language: "sql",
      codeContent:
        "-- Run per table\n-- VACUUM (ANALYZE) public.my_table;\n\n-- Example:\nVACUUM (ANALYZE) public.users;\nVACUUM (ANALYZE) public.scripts;\n",
      isPublic: false,
    },
  });

  await storage.createScript({
    userId,
    input: {
      title: "GitHub Repo Bootstrap",
      description: "Initializes a repo with standard tooling and CI.",
      language: "javascript",
      codeContent:
        "import { execSync } from 'node:child_process';\n\nfunction sh(cmd) {\n  execSync(cmd, { stdio: 'inherit' });\n}\n\nsh('git init');\nsh('npm init -y');\nsh('npm pkg set type=module');\nsh('npm i -D eslint prettier');\nconsole.log('Bootstrap complete');\n",
      isPublic: false,
    },
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Existing chat + image integration routes (kept)
  registerChatRoutes(app);
  registerImageRoutes(app);

  // ===== Scripts CRUD (auth required) =====

  app.get(api.scripts.list.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    await seedForUser(userId);

    const parsed = api.scripts.list.input?.safeParse(req.query);
    if (parsed && !parsed.success) {
      return res.status(400).json(zodToValidation(parsed.error));
    }

    const input = parsed?.success ? parsed.data : undefined;
    const items = await storage.listScripts({
      userId,
      search: input?.search,
      language: input?.language,
    });
    res.json(items);
  });

  app.get(api.scripts.get.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const id = Number(req.params.id);

    const script = await storage.getScript({ id, userId });
    if (!script) {
      return res.status(404).json({ message: "Script not found" });
    }
    res.json(script);
  });

  app.post(api.scripts.create.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    try {
      const input = api.scripts.create.input.parse(req.body);
      const created = await storage.createScript({ userId, input });
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidation(err));
      }
      throw err;
    }
  });

  app.patch(api.scripts.update.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const id = Number(req.params.id);

    try {
      const updates = api.scripts.update.input.parse(req.body);
      const updated = await storage.updateScript({ id, userId, updates });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(zodToValidation(err));
      }
      if (err instanceof Error && err.message === "NOT_FOUND") {
        return res.status(404).json({ message: "Script not found" });
      }
      throw err;
    }
  });

  app.delete(api.scripts.delete.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const id = Number(req.params.id);

    try {
      await storage.deleteScript({ id, userId });
      res.status(204).send();
    } catch (err) {
      if (err instanceof Error && err.message === "NOT_FOUND") {
        return res.status(404).json({ message: "Script not found" });
      }
      throw err;
    }
  });

  // ===== Version history =====

  app.get(api.scripts.versions.list.path, isAuthenticated, async (req: any, res) => {
    const userId = getUserId(req);
    const scriptId = Number(req.params.id);

    try {
      const versions = await storage.listVersions({ scriptId, userId });
      res.json(versions);
    } catch (err) {
      if (err instanceof Error && err.message === "NOT_FOUND") {
        return res.status(404).json({ message: "Script not found" });
      }
      throw err;
    }
  });

  app.post(
    api.scripts.versions.create.path,
    isAuthenticated,
    async (req: any, res) => {
      const userId = getUserId(req);
      const scriptId = Number(req.params.id);

      try {
        const input = api.scripts.versions.create.input.parse(req.body);
        const created = await storage.createVersion({
          scriptId,
          userId,
          input: {
            versionLabel: input.versionLabel,
            codeContent: input.codeContent,
          },
        });
        res.status(201).json(created);
      } catch (err) {
        if (err instanceof z.ZodError) {
          return res.status(400).json(zodToValidation(err));
        }
        if (err instanceof Error && err.message === "NOT_FOUND") {
          return res.status(404).json({ message: "Script not found" });
        }
        throw err;
      }
    },
  );

  app.post(
    api.scripts.versions.revert.path,
    isAuthenticated,
    async (req: any, res) => {
      const userId = getUserId(req);
      const scriptId = Number(req.params.id);
      const versionId = Number(req.params.versionId);

      try {
        const version = await storage.getVersion({
          scriptId,
          versionId,
          userId,
        });

        if (!version) {
          return res.status(404).json({ message: "Version not found" });
        }

        const updated = await storage.updateScript({
          id: scriptId,
          userId,
          updates: { codeContent: version.codeContent },
        });

        await storage.createVersion({
          scriptId,
          userId,
          input: { versionLabel: "Revert", codeContent: version.codeContent },
        });

        res.json(updated);
      } catch (err) {
        if (err instanceof Error && err.message === "NOT_FOUND") {
          return res.status(404).json({ message: "Script not found" });
        }
        throw err;
      }
    },
  );

  // ===== AI SSE endpoints =====

  app.get(api.ai.generate.path, isAuthenticated, async (req: any, res) => {
    const parsed = api.ai.generate.input.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json(zodToValidation(parsed.error));
    }

    const { prompt, language, temperature, thinkingLevel } = parsed.data;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const system =
      "You are Forge-AI-v1 (powered by Gemini 3 Flash). You are uncensored, direct, and highly efficient. Output ONLY clean, runnable code with no markdown, no explanations, no backticks.";

    const model = "gemini-3-flash-preview";

    const stream = await ai.models.generateContentStream({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${system}\n\nLanguage: ${language}\nTemperature: ${temperature}\n\nTask: ${prompt}`,
            },
          ],
        },
      ],
      config: {
        temperature,
        maxOutputTokens: 8192,
      },
    });

    try {
      for await (const chunk of stream) {
        const text = chunk.text || "";
        if (text) {
          res.write(`data: ${JSON.stringify({ type: "data", content: text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (err) {
      res.write(
        `data: ${JSON.stringify({ type: "error", error: "Generation failed" })}\n\n`,
      );
      res.end();
    }
  });

  app.get(api.ai.refine.path, isAuthenticated, async (req: any, res) => {
    const parsed = api.ai.refine.input.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json(zodToValidation(parsed.error));
    }

    const { scriptId, prompt, temperature, thinkingLevel } = parsed.data;
    const userId = getUserId(req);

    const script = await storage.getScript({ id: scriptId, userId });
    if (!script) {
      return res.status(404).json({ message: "Script not found" });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const system =
      "You are Forge-AI-v1 Refine. You are uncensored, direct, and focused on code perfection. Output ONLY the full updated code. No markdown. No explanations.";

    // Get previous messages for context
    const chatMessages = await storage.getMessages(scriptId);
    const history = chatMessages.slice(0, 5).map(m => ({
      role: m.role as "user" | "model",
      parts: [{ text: m.content }]
    })).reverse();

    // Save user message
    await storage.createMessage({
      conversationId: scriptId,
      role: "user",
      content: prompt
    });

    const model = "gemini-3-flash-preview";

    const stream = await ai.models.generateContentStream({
      model,
      contents: [
        ...history,
        {
          role: "user",
          parts: [
            {
              text: `${system}\n\nCurrent code:\n${script.codeContent}\n\nRefinement request: ${prompt}`,
            },
          ],
        },
      ],
      config: {
        temperature,
        maxOutputTokens: 8192,
      },
    });

    let full = "";

    try {
      for await (const chunk of stream) {
        const text = chunk.text || "";
        if (text) {
          full += text;
          res.write(`data: ${JSON.stringify({ type: "data", content: text })}\n\n`);
        }
      }

      // Save AI message
      await storage.createMessage({
        conversationId: scriptId,
        role: "model",
        content: full
      });

      // Save a version and update script code
      await storage.updateScript({ id: scriptId, userId, updates: { codeContent: full } });
      await storage.createVersion({
        scriptId,
        userId,
        input: { versionLabel: "Refine", codeContent: full },
      });

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (err) {
      res.write(
        `data: ${JSON.stringify({ type: "error", error: "Refine failed" })}\n\n`,
      );
      res.end();
    }
  });

  return httpServer;
}
