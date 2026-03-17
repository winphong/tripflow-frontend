# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server on port 3000
npm run build     # Production build
npm run lint      # TypeScript type checking (tsc --noEmit)
npm run preview   # Preview production build
npm run clean     # Remove dist/
```

No test framework is configured.

## Architecture

TripFlow is a React 19 + TypeScript SPA for trip planning, built with Vite. It has no backend persistence — all state is in-memory in `App.tsx`.

### State & Views

`App.tsx` is the central hub owning all state (`days: DayPlan[]`, active view, modal state, drag state). It renders one of three views:

- **Overview** — stats + `DayMap` (Leaflet map of all locations)
- **Planning** — Kanban board with `KanbanColumn` per day, `SortableItem` cards, powered by `@dnd-kit`
- **Itinerary** — Timeline via `TimelineItem` components

The `TripItemForm` modal handles both create and edit flows and is rendered at the App level.

### Core Types (`src/types.ts`)

```ts
TripItem { id, time (HH:mm), location, mapLink?, activity, notes?, type, lat?, lng? }
DayPlan  { id, date (YYYY-MM-DD), items: TripItem[] }
AppView  = 'overview' | 'planning' | 'itinerary'
```

Lat/lng coordinates are extracted from Google Maps URLs via regex in App.tsx — they are not stored independently.

### Utilities

- `src/utils/excel.ts` — Excel import (`parseTripFile`) and template export (`downloadExcelTemplate`) using the `xlsx` library
- `src/utils/cn.ts` — Tailwind class merging (clsx + tailwind-merge)

### Environment

```
GEMINI_API_KEY=   # Google Gemini AI features
APP_URL=          # AI Studio deployment URL
```

The app is also configured for Google AI Studio deployment (see `metadata.json` and the Express + better-sqlite3 deps).
