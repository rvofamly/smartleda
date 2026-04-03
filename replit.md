# Lægenotes

## Overview

A professional Danish medical notes assistant built for Dr. Khaleda. Doctors can create custom AI agents with specific formats (lægeattest, specialist referrals, consultation summaries) and paste raw consultation notes — the agent processes and generates the formatted document in real time with streaming output.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/khaleda-notes, serves at /)
- **API framework**: Express 5 (artifacts/api-server, serves at /api)
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI gpt-5.2 via Replit AI Integrations (no API key needed)
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Features

1. **Main Workspace** — Select an agent, paste Danish clinical notes, get streaming AI-generated output (attest, summary, referral, etc.)
2. **Agents** — Create/edit/delete custom agents with a name, description, system prompt, and output format template
3. **History** — Browse past processings with full input/output, copy to clipboard, delete entries

## Pre-seeded Agents

1. Lægeattest — Official medical certificate for authorities/insurance
2. Konsultationsresumé — Structured consultation summary
3. Specialisthenvisning — Specialist referral letter

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Architecture

- `lib/api-spec/openapi.yaml` — single source of truth for API contracts
- `lib/db/src/schema/` — Drizzle schema (agents, processings, conversations, messages)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/khaleda-notes/src/` — React frontend
- `lib/integrations-openai-ai-server/` — OpenAI server-side client

## Processing Flow

1. User selects agent and pastes notes in frontend
2. Frontend POSTs to `/api/processings` with agentId + inputNotes
3. Backend fetches agent from DB, builds system prompt with outputFormat
4. Streams gpt-5.2 response back via SSE
5. On completion, saves processing record to DB
6. Frontend invalidates history query cache

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
