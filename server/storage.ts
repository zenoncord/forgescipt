import { db } from "./db";
import {
  scripts,
  scriptVersions,
  conversations,
  messages,
  type Script,
  type ScriptVersion,
  type Conversation,
  type Message,
  type InsertMessage,
  type CreateScriptRequest,
  type UpdateScriptRequest,
} from "@shared/schema";
import { and, desc, eq, ilike } from "drizzle-orm";

export interface IStorage {
  listScripts(params: {
    userId: string;
    search?: string;
    language?: string;
  }): Promise<Script[]>;
  getScript(params: { id: number; userId: string }): Promise<Script | undefined>;
  createScript(params: { userId: string; input: CreateScriptRequest }): Promise<Script>;
  updateScript(params: {
    id: number;
    userId: string;
    updates: UpdateScriptRequest;
  }): Promise<Script>;
  deleteScript(params: { id: number; userId: string }): Promise<void>;

  listVersions(params: {
    scriptId: number;
    userId: string;
  }): Promise<ScriptVersion[]>;
  createVersion(params: {
    scriptId: number;
    userId: string;
    input: { versionLabel?: string; codeContent: string };
  }): Promise<ScriptVersion>;
  getVersion(params: {
    scriptId: number;
    versionId: number;
    userId: string;
  }): Promise<ScriptVersion | undefined>;
}

export class DatabaseStorage implements IStorage {
  async listScripts(params: {
    userId: string;
    search?: string;
    language?: string;
  }): Promise<Script[]> {
    const where: any[] = [eq(scripts.userId, params.userId)];

    if (params.search && params.search.trim()) {
      where.push(ilike(scripts.title, `%${params.search.trim()}%`));
    }

    if (params.language) {
      where.push(eq(scripts.language, params.language));
    }

    return db
      .select()
      .from(scripts)
      .where(and(...where))
      .orderBy(desc(scripts.createdAt));
  }

  async getScript(params: {
    id: number;
    userId: string;
  }): Promise<Script | undefined> {
    const [row] = await db
      .select()
      .from(scripts)
      .where(and(eq(scripts.id, params.id), eq(scripts.userId, params.userId)));
    return row;
  }

  async createScript(params: {
    userId: string;
    input: CreateScriptRequest;
  }): Promise<Script> {
    const [created] = await db
      .insert(scripts)
      .values({
        userId: params.userId,
        title: params.input.title,
        description: params.input.description ?? "",
        language: params.input.language,
        codeContent: params.input.codeContent,
        isPublic: params.input.isPublic ?? false,
      })
      .returning();

    await db
      .insert(scriptVersions)
      .values({
        scriptId: created.id,
        versionLabel: "Initial",
        codeContent: created.codeContent,
      })
      .returning();

    return created;
  }

  async updateScript(params: {
    id: number;
    userId: string;
    updates: UpdateScriptRequest;
  }): Promise<Script> {
    const existing = await this.getScript({ id: params.id, userId: params.userId });
    if (!existing) {
      throw new Error("NOT_FOUND");
    }

    const [updated] = await db
      .update(scripts)
      .set({
        ...params.updates,
      })
      .where(and(eq(scripts.id, params.id), eq(scripts.userId, params.userId)))
      .returning();

    return updated;
  }

  async deleteScript(params: { id: number; userId: string }): Promise<void> {
    const existing = await this.getScript({ id: params.id, userId: params.userId });
    if (!existing) {
      throw new Error("NOT_FOUND");
    }

    await db
      .delete(scripts)
      .where(and(eq(scripts.id, params.id), eq(scripts.userId, params.userId)));
  }

  async listVersions(params: {
    scriptId: number;
    userId: string;
  }): Promise<ScriptVersion[]> {
    const script = await this.getScript({ id: params.scriptId, userId: params.userId });
    if (!script) {
      throw new Error("NOT_FOUND");
    }

    return db
      .select()
      .from(scriptVersions)
      .where(eq(scriptVersions.scriptId, params.scriptId))
      .orderBy(desc(scriptVersions.createdAt));
  }

  async createVersion(params: {
    scriptId: number;
    userId: string;
    input: { versionLabel?: string; codeContent: string };
  }): Promise<ScriptVersion> {
    const script = await this.getScript({ id: params.scriptId, userId: params.userId });
    if (!script) {
      throw new Error("NOT_FOUND");
    }

    const [created] = await db
      .insert(scriptVersions)
      .values({
        scriptId: params.scriptId,
        versionLabel: params.input.versionLabel?.trim() || "AI",
        codeContent: params.input.codeContent,
      })
      .returning();

    return created;
  }

  async getVersion(params: {
    scriptId: number;
    versionId: number;
    userId: string;
  }): Promise<ScriptVersion | undefined> {
    const script = await this.getScript({ id: params.scriptId, userId: params.userId });
    if (!script) {
      throw new Error("NOT_FOUND");
    }

    const [row] = await db
      .select()
      .from(scriptVersions)
      .where(
        and(
          eq(scriptVersions.scriptId, params.scriptId),
          eq(scriptVersions.id, params.versionId),
        ),
      );

    return row;
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt));
  }

  async createMessage(input: InsertMessage): Promise<Message> {
    const [created] = await db.insert(messages).values(input).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
