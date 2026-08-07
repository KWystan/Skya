# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Stack — pinned to Expo SDK 54, do not bump

This app runs on the user's phone via **Expo Go SDK 54**, so the core matrix is pinned: `expo ~54.0.35`, `react-native 0.81.5`, `react 19.1.0`, `expo-router ~6.0.24`, `reanimated ~4.1.x`, `react-native-worklets 0.5.1`, `react-native-safe-area-context ~5.6.0`. `react-native-reanimated@4.5+` requires RN 0.83+, so any version drift breaks the build. Expo's `peerDependencies` are all `"*"`, so npm will happily install incompatible versions — install new packages with `npx expo install <pkg>` (picks SDK-matched versions) and verify with `npx expo-doctor`. Any new native package must be bundled into Expo Go (e.g. `expo-linear-gradient`, `react-native-svg`, `react-native-screens` are; anything else will need a dev build).

## Commands

- `npx expo start` — dev server for Expo Go (scan QR). `--android` / `--ios` / `--web` to target a platform.
- `npx tsc --noEmit` — typecheck (strict). There are no lint or test scripts configured; use this + `expo export` as the CI gate.
- `npx expo-doctor` — dependency/version health check (was 18/18).
- `npx expo export --platform android` — verifies the app bundles end-to-end (Metro + Babel + NativeWind compile).
- `node scripts/embed-flaticon.mjs` — regenerate `src/utils/flaticon-icons.generated.ts` from `assets/icons/flaticon/*.svg` after adding an icon.

## Architecture

Expo Router with file-based routes; the app is a React Native port of **`prototype.html`** (the SkyPlan design source at the repo root — when in doubt about visual behavior, read it).

- **`src/app/`** — routes. Files are thin shells that delegate to a screen component. `_layout.tsx` wires the whole chrome: NativeWind `global.css` import, `SafeAreaProvider` → `AppStateProvider`, a flat `bg-[#FAF6F3]` warm background with decorative blob clouds, a fading `Stack`, and the floating `BottomNav` / `TaskSheet` (RN Modal) / `Toast` overlays. The layout's content `View` already applies `px-4`, so screens' `ScrollView`s use only `contentContainerClassName="pb-[150px]"` (bottom-nav clearance) and no horizontal padding.
- **`src/screens/`** — one folder per route with the page UI (`home/` has `week-strip`, `agenda`, `daily-notes`, `task-list`; `calendar/` has `month-selector`, `calendar-grid`). This follows the `expo-app-folder-structure` skill (route shells, page UI in screens, shared UI in components, named exports, kebab-case, styles colocated).
- **`src/hooks/use-app-state.tsx`** — the single `AppStateProvider` holds ALL app state (selected date, view month, tasks, repeating notes, templates, custom categories, toast, sheet-open) and exposes it via `useAppState()`. State is in-memory only — **nothing persists across reloads**; the app launches at real `today` and starts empty. `monthEvents` expands recurring tasks to one single-day copy per occurrence in the view month. If you add state, it belongs here.
- **`src/utils/`** — pure logic: `date.ts`, `colors.ts`, `events.ts` (task/note/template models, base + custom categories, repeat rules, recurrence helpers `occursOn`/`noteMatches`, formatting), `flaticon.ts` (emoji→Flaticon SVG catalog) + generated `flaticon-icons.generated.ts` (never hand-edit — rerun the script).
- **`src/components/`** — reusable UI: `icon` (feather SVG set — icons take an explicit hex color, never `currentColor`), `gradient`, `event-icon` (Flaticon SVG via `flaticonXml`, plain-emoji fallback), `checkbox`, `bottom-nav`, `toast`, `task-sheet`, `templates-strip`, `template-sheet`, `template-apply-sheet`, `date-picker-modal`, `time-picker-modal`, `repeat-modal` / `custom-repeat-modal`, `analog-clock`.

## Conventions & hard-won constraints

- **Brand palette (blue)** — the only blue shades are `brand-50 #E3F2FD` (backgrounds/surfaces), `brand-200 #90CAF9` (borders/secondary), `brand-500 #2196F3` (primary/active), `brand-900 #0D47A1` (emphasis/high-contrast), wired into `tailwind.config.js` and `utils/colors.ts` (`C`). Do not introduce other blue shades. Category accents live in `BASE_CAT_STYLE` / `TONE_STYLE` (`events.ts`) — only `work` uses brand blue; the other base categories get slate/violet/emerald/rose/amber and user-created categories rotate through teal/orange/fuchsia/lime/red.
- **NativeWind wiring** — four files make `className` work: `babel.config.js` (`nativewind/babel` preset), `metro.config.js` (`withNativeWind`, input `./global.css`), `tailwind.config.js` (`nativewind/preset`), and `global.css` imported at the top of `_layout.tsx`. A class added without all four present silently does nothing.
- **Date model** — every `Date` is noon-anchored (`12:00`) and dates are compared/grouped by ISO `YYYY-MM-DD` string keys (`keyOf`/`parseKey`/`makeKey`) that sort lexicographically = chronologically. Never construct midnight dates or compare with `setHours(0)`.
- **RN doesn't support CSS `calc()`/`min()`** in styles — bar positions/widths in `calendar-grid` are computed in pixels from a measured `onLayout` width. Use fixed widths or `flex` rows instead of `calc`.
- **No `ring-*` Tailwind classes** (they don't work in RN) — use `border-2` + a color. No `bg-gradient-*` (needs react-native-linear-gradient) — use the `Gradient` wrapper over `expo-linear-gradient`.
- **Popovers** (`month-selector`, the Home "All Tasks" category filter) use a "giant absolute Pressable" backdrop (`absolute -top-64 -left-64 w-[9999px] h-[9999px]`) to dismiss on outside tap; RN's default `overflow: visible` lets it extend past its parent.
- **Date/time/repeat pickers are custom RN modals**, not native: `date-picker-modal` (month-grid single-date dialog committing a `YYYY-MM-DD` key), `time-picker-modal` (analog clock + digital `HH:MM` input + suggestion chips → `"HH:MM"`), `repeat-modal` (grid of the ten recurrence modes) with `custom-repeat-modal` (every-N stepper + Sunday-first day circles). The `@react-native-community/datetimepicker` dependency is still in `package.json` / `app.json` but unused.
- **Recurring tasks expand per-occurrence** in `monthEvents` — one single-day copy per occurrence inside the view month, with `id` suffixed `#<YYYY-MM-DD>`. Strip the suffix before `toggleTask` / `editTask` / `deleteTask` (the base task id is the part before `#`).
- **Templates** (`TaskTemplate` in `events.ts`) are reusable task definitions applied two ways: `applyTemplateToDay` creates a one-off task for a date; `applyTemplateAsNote` creates a recurring note that carries the template's category + priority so the agenda renders it task-style. Notes track checked-off dates per-day in `doneOn` (`toggleNoteDone` is per-date).
- **`@/*` maps to `src/*`** via `tsconfig` `paths` + `experiments.tsconfigPaths` — always import with the alias.
- **Reusable chips/fields** convention: large cards `bg-white rounded-3xl border border-brand-200/60 shadow-sm`, dividers `bg-brand-200/40`, selected chips `border-2 ${c.ring}` (ring values are border classes), gradients via `Gradient colors={[C.brand500, C.brand900]}` with white text.
