import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// =========================
// AUTH TABLES (Required)
// =========================

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// =========================
// ScriptForge AI tables
// =========================

export const scripts = pgTable("scripts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  language: varchar("language", { length: 32 }).notNull(),
  codeContent: text("code_content").notNull(),
  isPublic: boolean("is_public").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const scriptVersions = pgTable("script_versions", {
  id: serial("id").primaryKey(),
  scriptId: integer("script_id").notNull().references(() => scripts.id, { onDelete: "cascade" }),
  versionLabel: varchar("version_label", { length: 64 }).notNull().default("AI"),
  codeContent: text("code_content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// =========================
// Zod + explicit API types
// =========================

export const insertScriptSchema = createInsertSchema(scripts).omit({
  id: true,
  userId: true,
  createdAt: true,
});

export const insertScriptVersionSchema = createInsertSchema(scriptVersions).omit({
  id: true,
  createdAt: true,
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Script = typeof scripts.$inferSelect;
export type InsertScript = z.infer<typeof insertScriptSchema>;
export type ScriptVersion = typeof scriptVersions.$inferSelect;
export type InsertScriptVersion = z.infer<typeof insertScriptVersionSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type CreateScriptRequest = InsertScript;
export type UpdateScriptRequest = Partial<InsertScript>;
export type ScriptResponse = Script;
export type ScriptsListResponse = Script[];

export type CreateScriptVersionRequest = Omit<InsertScriptVersion, "scriptId"> & {
  scriptId: number;
};

export type ScriptVersionResponse = ScriptVersion;
export type ScriptVersionsListResponse = ScriptVersion[];

export const LANGUAGES = [
  "python",
  "javascript",
  "bash",
  "powershell",
  "sql",
  "yaml",
  "rust",
  "html",
  "css",
  "typescript",
  "go",
  "c",
  "cpp",
  "java",
  "ruby",
  "php",
  "json",
  "markdown",
] as const;
export type ScriptLanguage = (typeof LANGUAGES)[number];

export type GenerateScriptRequest = {
  prompt: string;
  language: ScriptLanguage;
  temperature: number;
  thinkingLevel: "standard" | "flash-thinking";
};

export interface StreamChunk {
  type: "data" | "error" | "done";
  content?: string;
  error?: string;
}
