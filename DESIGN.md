---
name: FocusDay
description: Gestor diario minimalista de tareas por prioridad estricta y calendario personal.
colors:
  warm-paper: "#F8F7F4"
  pure-surface: "#FFFFFF"
  soft-stone: "#F1EFEA"
  hairline-border: "#E7E5E0"
  strong-border: "#D4D1C9"
  obsidian-ink: "#18181B"
  slate-body: "#52525B"
  muted-ash: "#71717A"
  category-rose: "#E11D48"
  category-violet: "#7C3AED"
  category-blue: "#2563EB"
  category-amber: "#D97706"
  category-emerald: "#059669"
  status-pending-amber: "#F59E0B"
  status-complete-emerald: "#10B981"
typography:
  headline:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.obsidian-ink}"
    textColor: "{colors.pure-surface}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-secondary:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.slate-body}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  card-task:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.obsidian-ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  card-focus:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.obsidian-ink}"
    rounded: "{rounded.xl}"
    padding: "20px"
  pill-filter:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.slate-body}"
    rounded: "{rounded.full}"
    padding: "6px 14px"
---

# Design System: FocusDay

## Overview

**Creative North Star: "Quiet Paper, One Active Focus"**

FocusDay is an anti-overwhelm daily task manager built for calm, daylight-first execution across mobile PWA and desktop browsers. Rather than competing for attention with bright chrome or multi-column dashboards, the interface rests on a warm alabaster paper ground with crisp elevated white surfaces and obsidian ink typography.

Visual energy is strictly reserved for functional signals: the elevated **Enfoque Principal #1** card and the five fixed semantic category colors. Everything else recedes so the user can identify, execute, and close one task at a time.

**Key Characteristics:**
- Warm alabaster ground paired with pure white task surfaces and whisper-thin stone borders.
- Single-column strict priority hierarchy (`#1` elevated above `#2`–`#N`, closed tasks tucked below).
- Category colors used strictly as functional metadata (inset side bar, category pill, filter chip), never as noisy full-card fills.
- Tabular numerals across calendar dates, priority tags, and completion counters.

## Colors

A restrained neutral paper-and-ink shell paired with five semantic category accents and two calendar status indicators.

### Primary
- **Obsidian Ink** (`#18181B`): Primary buttons, active `#1` focus card border, today's date circle, and primary headings.

### Neutral
- **Warm Paper** (`#F8F7F4`): Page canvas background to reduce harsh glare compared to stark white.
- **Pure Surface** (`#FFFFFF`): Monthly calendar card, pending task cards, and modal sheets.
- **Soft Stone** (`#F1EFEA`): Recessed segmented controls, priority number chips, hover surfaces, and closed-task backdrop.
- **Hairline Border** (`#E7E5E0`) & **Strong Border** (`#D4D1C9`): Soft structural separation between surfaces without heavy outlines.
- **Slate Body** (`#52525B`) & **Muted Ash** (`#71717A`): Secondary metadata, progress counters, and closed task labels.

### Semantic Categories & Status
- **Cosas importantes** (`#E11D48` Rose), **Importante negocios a futuro** (`#7C3AED` Violet), **Estudio** (`#2563EB` Blue), **Oficio casa** (`#D97706` Amber), **Juegos** (`#059669` Emerald).
- **Calendar Dots**: Pending Amber (`#F59E0B`) and Completed Emerald (`#10B981`).

### Named Rules
**The Functional Color Rule.** Category hues appear only on the inset side bar, category badge, and active category filter pill—never as full-bleed card backgrounds.

## Typography

**Body & UI Font:** Inter Variable (self-hosted via `@fontsource-variable/inter`, system-ui fallback).

**Character:** Calm, crisp, highly legible workhorse UI sans-serif tuned with stylistic alternates (`cv02`, `cv03`, `cv04`, `cv11`) and `tabular-nums` for dates, priorities (`#1`–`#N`), and completion counters.

### Hierarchy
- **Headline** (600, `1.5rem`, line-height `1.25`): Full Spanish date heading in Day Menu and FocusDay login title.
- **Title** (600, `1.125rem`, line-height `1.35`): Month/year heading and Focus `#1` task title.
- **Body** (500, `0.9375rem`, line-height `1.45`): Pending task titles and form controls.
- **Label** (500, `0.75rem`, line-height `1.3`): Filter pills, category badges, progress counters, and calendar weekday headers.

## Layout

Single-column centered workspace (`max-w-2xl`, `672px`) with `16px` mobile / `24px` desktop horizontal padding. Mobile-first PWA safe-area insets protect the floating `+` button and bottom-sheet drawer on iOS/Android home-screen launches.

## Elevation & Depth

Tonal layering paired with subtle, soft-offset ambient shadows. Standard surfaces stay quiet at rest; only the **Enfoque Principal #1** card and the floating `+` action button carry lifted elevation.

### Shadow Vocabulary
- **Card Ambient** (`0 1px 2px rgba(24, 24, 27, 0.04), 0 4px 12px rgba(24, 24, 27, 0.03)`): Default task cards and calendar container.
- **Focus Lift** (`0 2px 6px rgba(24, 24, 27, 0.06), 0 12px 28px -8px rgba(24, 24, 27, 0.1)`): Elevated `#1` Focus Card.
- **Floating Action** (`0 8px 24px -4px rgba(24, 24, 27, 0.24), 0 2px 6px rgba(24, 24, 27, 0.12)`): Floating `+` button.

## Shapes

Generous soft rounded corners throughout: `24px` (`rounded-3xl`) for major containers (calendar, Focus `#1` card, modal sheet), `16px` (`rounded-2xl`) for task cards, `12px` (`rounded-xl`) for action buttons and inputs, and `9999px` (`rounded-full`) for category filter pills and status dots.

## Components

### Focus Card (#1)
Elevated `24px`-radius card with a `2px` Obsidian Ink border, inset rounded category side bar, `Enfoque Principal #1` pill, category badge, prominent title, and three full-clarity closure buttons (`Completa`, `Incompleta`, `Continuar mañana`).

### Priority Task Card (#2–#N)
Clean `16px`-radius white card with inset `4px` category side bar, `#N` tabular priority badge, category badge, up/down reorder buttons + drag handle, and compact closure controls.

### Category Filter Pills
Horizontally scrollable pill strip starting with `Todas` followed by the five categories, displaying colored dots at rest and category-tinted fills when selected.

### New Task Drawer / Modal
Bottom-sheet drawer on mobile (`rounded-t-3xl`) and centered modal on desktop (`rounded-3xl`) featuring title input, one-tap 5-category selector, and smart `#1..#(N+1)` priority picker.

## Do's and Don'ts

### Do:
- **Do** keep `#1` visually unmistakable above all remaining priorities.
- **Do** preserve `tabular-nums` on every calendar day, priority badge, and progress counter.
- **Do** keep touch targets ≥ `36px–44px` on mobile controls and calendar cells.

### Don't:
- **Don't** introduce nested sub-lists or folders that hide daily priority order.
- **Don't** color entire cards with saturated category backgrounds.
- **Don't** add decorative animations or heavy chrome that distract from executing `#1`.
