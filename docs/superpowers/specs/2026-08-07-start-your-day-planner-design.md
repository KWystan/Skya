# Start Your Day — full-screen day planner

**Date:** 2026-08-07
**Status:** Approved

## Context

The floating `+` button in the bottom nav currently opens the generic add-task
bottom sheet. The user wants it restructured into a dedicated **"Start Your
Day"** entry point: a full-screen planner where the user names the day, then
builds a time-blocked schedule for the selected calendar date. On save, the
named day plan persists in AppState and its blocks expand into discrete
single-day tasks visible across the calendar grid, agenda, and task list.

The state layer is **already fully built** in `src/hooks/use-app-state.tsx`
(`PlannerState`, `PlannerBlockDraft`, the full `planner*` API, `dayPlans`,
`dayNameFor`) and the models live in `src/utils/events.ts` (`DayPlan`,
`DayTimeBlock`, `DURATION_OPTIONS`, `fmtDuration`, `Task.planOf`). Only the UI
is missing. This design is a pure view layer over that existing API — **no new
state**.

## Approach

A new `/start-day` route (Expo Router), thin shell → `src/screens/start-day/`
screen. A full-screen Modal was considered and rejected: it complicates overlay
and nav-hiding for no gain, and the state layer's own comment names the
`/start-day` route as its home.

## Architecture

- **`src/app/start-day.tsx`** — thin route shell delegating to the screen.
- **`src/screens/start-day/index.tsx`** — the entire planner UI, one file.
- **`src/components/bottom-nav.tsx`** — `+` button calls `openPlanner(selectedK)`
  instead of `openSheet()`. Reopening a date that already has a plan seeds its
  existing blocks (already built into `openPlanner`).
- **`src/app/_layout.tsx`** — hide `<BottomNav />` when `usePathname()` ===
  `/start-day`. `TaskSheet` + `Toast` stay mounted (TaskSheet is reused for the
  "＋ Add single task" link).
- **`src/screens/home/agenda.tsx`** — show the day name via
  `dayNameFor(selectedK)` as a subtle label in the agenda header when the date
  has a plan.

No new dependencies. No new state. All data flows through the existing
`planner*` API and `openSheet()`.

## Screen flow (mirrors `planner.step`)

### Step 1 — Name your day (`step === 'name'`)

Full-screen, centered hero:

- "Start Your Day" title + the selected date subtitle.
- One large free-text `TextInput` for the day name (e.g. "Monday Focus",
  "Deep Work Day"), suggestion placeholder.
- Primary "Start planning →" button — **disabled until the name is non-empty** —
  calls `plannerGoPlan()`.
- X close (top-left) → `closePlanner()` + `router.back()`.

### Step 2 — Plan the timeline (`step === 'plan'`)

- **Header**: back chevron, day name as title, date, and a **running-total
  pill** ("Planned · 3h 30m" via `fmtDuration` of the sum of block
  `durationMin`) so overcommitment is visible.
- **Block cards** (vertical, sorted by start time — `plannerSaveBlock` already
  sorts): start time, duration chip (`fmtDuration`), activity title, category
  dot + label, notes preview line if present. Duration is shown via a
  **time-span chip**, not proportional card height (simpler, scroll-friendly).
  Each card has **↑ ↓ arrows** (`plannerMoveBlock`), **pencil** (edit →
  `plannerBeginBlock(block)`), **trash** (`plannerRemoveBlock`).
- **Empty timeline** → friendly hint ("Add your first time block") + the Add
  CTA.
- **Block form** (inline card when `planner.blockFormOpen`, for new or editing):
  - **Start time** row → opens the existing `TimePickerModal`, sets `draft.start`.
  - **Duration chips**: 15m / 30m / 45m / 1h / 2h (`DURATION_OPTIONS`) +
    **Custom**, which reveals a − / value / + stepper in 15-min steps (no
    keyboard conflict inside a scroll view).
  - **Activity title** `TextInput`.
  - **Category** chip row (base + custom, dot + label) reusing
    `categories` / `catStyle`.
  - **Optional notes** — tap-to-expand multiline `TextInput`
    (`draft.notesOpen`).
  - **Cancel / Save** → `plannerSaveBlock()` (existing validation + toast).
- **Footer**:
  - Secondary link "＋ Add single task" → `openSheet()` — the old TaskSheet
    opens over the planner, preserving the quick-add flow.
  - Primary "Save day" → `plannerSave()`; on success `closePlanner()` +
    `router.back()`. On failure (empty name) `plannerSave` already toasts and
    bounces back to Step 1.

## Data flow

`plannerSave` validates the name, upserts the `DayPlan` in `dayPlans` (keyed by
date `k`, replacing any prior plan for that date), expands each block into a
single-day `Task` (`id: plan-${k}-${b.id}`, `start: k`, `end: k`, `time:
b.start`, `priority: 'normal'`, `planOf: k`), preserving `done`/`reminder` from
any existing plan tasks for that date, then closes the planner. The expanded
tasks render in calendar grid, agenda, and task list via existing logic — no
rendering changes needed.

## Error handling

- Empty block title / invalid duration → `plannerSaveBlock` toasts and stays.
- Empty day name on save → `plannerSave` toasts "Name your day first" and
  returns to Step 1.
- Empty timeline is allowed (saves a named plan with no blocks).

## Out of scope

- Drag/swipe reorder (user chose up/down arrows + trash, matching the existing
  `plannerMoveBlock` / `plannerRemoveBlock` API).
- A "clear day" / delete-plan action.
- Proportional card heights.

## Verification

1. `npx tsc --noEmit` — typecheck (strict) passes.
2. `npx expo start` in Expo Go:
   - `+` opens the full-screen planner (bottom nav hidden), not the sheet.
   - Empty name → "Start planning" disabled; typing enables it.
   - Step 2: add/edit/reorder/delete blocks; running total updates; Custom
     duration stepper works; start time opens the analog clock.
   - "＋ Add single task" opens the original TaskSheet over the planner.
   - "Save day" → back to home; agenda shows the day-name label; calendar grid
     and task list show the block tasks.
   - Reopening `+` for that date seeds the existing plan.
3. Optional gate: `npx expo export --platform android`.
