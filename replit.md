# LexStudy - Law Student App

## Overview

A full-stack law student mobile app built with Expo React Native and an Express API server. Features flashcard decks for legal terms, case brief organization, an AI-powered legal concept explainer (GPT-5.2), and a Pomodoro study timer.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Mobile**: Expo (React Native) with Expo Router
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **AI**: OpenAI GPT-5.2 via Replit AI Integrations

## Features

1. **Home Dashboard** - Overview of mastery progress, study stats, quick actions
2. **Flashcard Decks** - Create decks by subject, add cards, study with flip animation, track mastery
3. **Case Briefs** - Full IRAC-format case note organization with search and filtering
4. **AI Legal Tutor** - GPT-5.2 powered streaming explanations of legal concepts
5. **Study Timer** - Pomodoro-style timer with subject tracking

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── mobile/             # Expo React Native app
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── integrations-openai-ai-server/  # OpenAI server-side client
│   └── integrations-openai-ai-react/   # OpenAI React hooks
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- **flashcard_decks** - Title, subject, color
- **flashcards** - front/back, mastered, reviewCount, correctCount
- **case_notes** - caseName, citation, subject, IRAC fields, tags

## API Endpoints

- `GET /api/healthz` - Health check
- `GET/POST /api/flashcards` - Flashcard decks
- `GET/PUT/DELETE /api/flashcards/:id` - Deck CRUD
- `POST /api/flashcards/:id/cards` - Add card
- `PUT/DELETE /api/flashcards/:id/cards/:cardId` - Card CRUD
- `POST /api/flashcards/:id/cards/:cardId/review` - Record review
- `GET/POST /api/cases` - Case notes
- `GET/PUT/DELETE /api/cases/:id` - Case CRUD
- `POST /api/ai/explain` - AI legal concept explainer (SSE streaming)

## AI Integration

Uses Replit AI Integrations for OpenAI access (no API key needed). Charges billed to Replit credits.
Model: GPT-5.2 for legal concept explanations with streaming SSE.
