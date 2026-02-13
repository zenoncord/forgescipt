# ScriptForge AI

## Overview

ScriptForge AI is a SaaS platform for developers to generate, test, version-control, and manage automation scripts using AI. Users interact with Google Gemini (via Replit AI Integrations) through a "Command Center" interface to generate scripts in multiple languages (Python, JavaScript, Bash, PowerShell, SQL, YAML, Rust), refine them via chat, and organize them in a personal script library with version history.

The app follows a "Deep Space" dark-mode-first design theme with neon cyan and violet accents. It uses Replit Auth (OpenID Connect) for authentication and PostgreSQL for persistent storage.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Monorepo Structure
The project uses a three-folder monorepo pattern:
- **`client/`** — React SPA (Vite + React 19)
- **`server/`** — Express.js API server
- **`shared/`** — Shared TypeScript types, Zod schemas, and Drizzle ORM table definitions used by both client and server

### Frontend (`client/src/`)
- **Framework:** React with TypeScript, bundled by Vite
- **Routing:** Wouter (lightweight client-side router)
- **State Management:** TanStack React Query for all server state; no separate local state library
- **UI Components:** Shadcn/UI (new-york style) built on Radix UI primitives, styled with Tailwind CSS
- **Theming:** CSS custom properties in `client/src/index.css` with light/dark mode toggle; dark mode is default. Custom "Deep Space" theme with neon cyan (`--primary`) and neon violet (`--accent`)
- **Fonts:** IBM Plex Sans, IBM Plex Mono, Oxanium (loaded via Google Fonts)
- **Key Pages:**
  - `/` — Root (redirects to Dashboard if authenticated, Landing if not)
  - `/landing` — Marketing/login page
  - `/dashboard` — Script library with search, filter, CRUD operations
  - `/studio` — AI generation workspace (prompt → code with SSE streaming)
  - `/editor/:id` — Script editor with version history and AI refinement sidebar
  - `/scripts` — Alias for Dashboard
- **AI Streaming:** Uses `EventSource` (Server-Sent Events) via GET requests with query parameters to `/api/ai/generate` and `/api/ai/refine`. Custom hooks in `use-ai-stream.ts` manage streaming state.
- **No Monaco Editor:** The editor uses a styled textarea with code-editor aesthetics instead of Monaco, to avoid heavy dependencies.

### Backend (`server/`)
- **Framework:** Express.js running on Node.js with TypeScript (via tsx)
- **Entry Point:** `server/index.ts` creates HTTP server, registers routes, and serves static files in production or Vite dev middleware in development
- **API Design:** REST API endpoints under `/api/` with Zod validation on both request and response schemas (defined in `shared/routes.ts`)
- **AI Integration:** Google Gemini accessed through `@google/genai` SDK via Replit AI Integrations (environment variables `AI_INTEGRATIONS_GEMINI_API_KEY` and `AI_INTEGRATIONS_GEMINI_BASE_URL`). Supports text generation, code refinement (SSE streaming), and image generation.
- **Replit Integrations (`server/replit_integrations/`):**
  - `auth/` — Replit OpenID Connect auth with Passport.js, session stored in PostgreSQL via `connect-pg-simple`
  - `chat/` — General conversation/chat functionality with Gemini
  - `image/` — Image generation endpoint using `gemini-2.5-flash-image`
  - `batch/` — Batch processing utilities with concurrency control and retry logic

### Database
- **Engine:** PostgreSQL (required, provisioned via Replit)
- **ORM:** Drizzle ORM with `drizzle-zod` for schema-to-validation integration
- **Schema Location:** `shared/schema.ts` (primary) and `shared/models/` (auth and chat models)
- **Key Tables:**
  - `users` — User profiles (synced from Replit Auth)
  - `sessions` — Express session storage (mandatory for Replit Auth, do NOT drop)
  - `scripts` — User scripts with title, description, code content, language, visibility
  - `script_versions` — Version history for scripts
  - `conversations` / `messages` — Chat conversation storage
- **Migrations:** Managed via `drizzle-kit push` (`npm run db:push`)
- **Connection:** `server/db.ts` creates a `pg.Pool` from `DATABASE_URL` environment variable

### Authentication
- **Method:** Replit Auth (OpenID Connect)
- **Flow:** Users click "Login" → redirected to `/api/login` → Replit OIDC → callback → session created
- **Session:** Stored in PostgreSQL `sessions` table, 7-day TTL, secure httpOnly cookies
- **Middleware:** `isAuthenticated` middleware protects API routes; client redirects to `/api/login` on 401
- **User Sync:** On login, user profile is upserted into the `users` table

### Build & Deployment
- **Development:** `npm run dev` runs tsx with Vite dev server middleware (HMR enabled)
- **Production Build:** `npm run build` runs `script/build.ts` which builds the client with Vite and bundles the server with esbuild
- **Production Start:** `npm start` runs the compiled `dist/index.cjs`
- **Static Serving:** In production, Express serves built client files from `dist/public/` with SPA fallback

### Storage Layer
- **Pattern:** Repository/Storage pattern — `server/storage.ts` defines an `IStorage` interface with a `DatabaseStorage` implementation
- **Seeding:** On first access, demo scripts are seeded for new users

## External Dependencies

### Required Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (provisioned by Replit)
- `AI_INTEGRATIONS_GEMINI_API_KEY` — API key for Gemini via Replit AI Integrations
- `AI_INTEGRATIONS_GEMINI_BASE_URL` — Base URL for Gemini API proxy
- `SESSION_SECRET` — Secret for Express session encryption
- `ISSUER_URL` — OpenID Connect issuer (defaults to `https://replit.com/oidc`)
- `REPL_ID` — Replit environment identifier (set automatically by Replit)

### Third-Party Services
- **Google Gemini (via Replit AI Integrations):** Used for script generation, code refinement (streaming), and image generation. Models: `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.5-flash-image`
- **Replit Auth (OpenID Connect):** Authentication provider — no separate auth service needed
- **PostgreSQL:** Primary data store for all application data and sessions

### Key NPM Packages
- `@google/genai` — Google Generative AI SDK
- `drizzle-orm` + `drizzle-kit` + `drizzle-zod` — ORM, migrations, and Zod schema generation
- `express` + `express-session` — HTTP server and session management
- `passport` + `openid-client` — Authentication middleware
- `connect-pg-simple` — PostgreSQL session store
- `@tanstack/react-query` — Server state management on the client
- `wouter` — Client-side routing
- `zod` — Schema validation (shared between client and server)
- Shadcn/UI + Radix UI — Component library
- `p-limit` + `p-retry` — Batch processing utilities for AI calls