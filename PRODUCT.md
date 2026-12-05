# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + React + Tailwind CSS + Lucide Icons; Supabase (PostgreSQL + Supabase Auth + Realtime) with automatic localStorage fallback when `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not configured; PWA (`manifest.json` + service worker).

## Users

Individual users managing their personal daily tasks and monthly schedule across both mobile (installed PWA on Android/iOS) and desktop (PC) browsers.

## Product Purpose

**FocusDay** is a minimalist, anti-overwhelm personal daily task manager and monthly calendar. It exists to help users decide what matters most each day and execute one task at a time without list anxiety, synchronizing seamlessly between mobile and desktop.

## Positioning

Unlike conventional task managers that fragment work across nested folders, boards, and ambiguous priority labels, FocusDay enforces a single master daily list numbered strictly `#1` through `#N`—elevating `#1` into a dedicated *"Enfoque Principal #1"* focus card—and resolves every task cleanly through three explicit daily closure states (*Completa*, *Incompleta*, *Continuar mañana*).

## Operating Context

- Used daily on both mobile phones (as an installable PWA on Android/iOS home screens) and desktop browsers, typically in daylight or home/office lighting.
- Entire user-facing interface, date formatting, labels, and empty/error states are in **Spanish**.
- Each authenticated user sees only their own tasks, synchronized in real time via Supabase (or locally via `localStorage` in demo/offline setup before Supabase credentials are provided).

## Capabilities and Constraints

- **Authentication:** Clean email/password sign-in and sign-up flow via Supabase Auth (with local demo session fallback when Supabase env vars are absent).
- **Vista 1 — Calendario Mensual:** Main screen after login; monthly grid with previous/next month navigation and quick **"Hoy"** button; small colored dots under day numbers (amber when pending tasks exist, emerald when all tasks for that day are closed/completed); tapping any day opens its Day Menu.
- **Vista 2 — Menú del Día (Anti-Abrumamiento):**
  - Header with back-to-calendar button, full Spanish date (e.g. *Sábado, 5 de diciembre*), and discreet progress counter (`X/Y completadas`).
  - Horizontally scrollable category filter pills starting on **`Todas`**, followed by 5 fixed categories with fixed semantic colors:
    1. `Cosas importantes` (Rojo / Rose)
    2. `Importante negocios a futuro` (Morado / Violet)
    3. `Estudio` (Azul / Blue)
    4. `Oficio casa` (Amarillo / Amber)
    5. `Juegos` (Verde / Emerald)
  - Single master list strictly ordered `#1` to `#N`, with pending `#1` highlighted in an elevated *"Enfoque Principal #1"* card.
  - Reordering via quick up/down controls and drag-and-drop, automatically renumbering priorities `1..N`.
  - Three direct task closure actions: **Completa** (strikes through and moves to *"Completadas / Cerradas"*), **Incompleta** (marks not done in day history and moves to closed section), and **Continuar mañana** (marks current task *"Movida a mañana"* and clones title + category onto `task_date + 1 day` with next available priority).
- **Modal / Drawer de Nueva Tarea (`+`):** Floating `+` button at bottom-right inside Day Menu; captures title, one-tap category selector (5 categories), and initial priority number (defaults to next available, supports choosing `1` to insert at top and shift remaining priorities).
- **Database & Security:** Ready-to-run Supabase SQL script defining `tasks` (`id`, `user_id`, `task_date`, `title`, `category`, `priority`, `status` in `['pending', 'completed', 'incomplete', 'moved']`, `created_at`) with Row Level Security (RLS) policies scoping all CRUD operations strictly to the owning user.

## Brand Commitments

- **Product name:** FocusDay.
- **Aesthetic mandate (binding):** Ultra-clean minimalist anti-overwhelm design—generous whitespace, soft rounded corners, crisp readable typography, zero visual noise.
- **Category color mapping (binding):** Rose (`Cosas importantes`), Violet (`Importante negocios a futuro`), Blue (`Estudio`), Amber (`Oficio casa`), Emerald (`Juegos`).
- **UI language (binding):** Spanish.

## Evidence on Hand

- Greenfield repository; no pre-existing brand assets, icons, or production database credentials are present yet.
- App icons (PWA 192×192 and 512×512) and initial demo sample tasks (for local fallback exploration) will be authored cleanly as part of the build.

## Product Principles

1. **One thing at a time:** Strict `#1`–`#N` ranking with `#1` unmistakably elevated eliminates decision paralysis.
2. **Calm clarity over chrome:** Generous whitespace and restrained neutrals let category colors and priority numbers carry meaning without visual fatigue.
3. **Clean daily closure:** Every task ends the day explicitly completed, dismissed as incomplete, or rolled forward to tomorrow in one tap.
4. **Native-feeling mobile & desktop parity:** Touch-first PWA ergonomics on phones paired with crisp keyboard/pointer speed on desktop.
5. **Zero-friction start, production-grade cloud:** Works instantaneously out of the box with local fallback while shipping complete Supabase Auth, Realtime sync, and strict RLS SQL ready for production.

## Accessibility & Inclusion

- WCAG AA contrast (≥4.5:1 body text, ≥3:1 large text and UI indicators), full keyboard focus visibility, semantic landmarks/ARIA labels in Spanish, touch targets ≥44px on mobile, and `prefers-reduced-motion` support.
