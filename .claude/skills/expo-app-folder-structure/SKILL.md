---
name: expo-app-folder-structure
description: How to organize an Expo Router codebase for clarity and scalability — the folder structure for app routes, components, screens, hooks, utils, server/API code, platform-specific files, styles, and tests. Use this skill whenever the user is scaffolding a new Expo Router project, restructuring or refactoring an existing Expo app's file organization, asking where a given file should live in an Expo project, or creating new screens, components, routes, hooks, or utilities in an Expo app. Make sure to use this skill whenever the user mentions organizing an Expo app, Expo folder structure, Expo project layout, restructuring an Expo codebase, "where should I put X in my Expo app", or scaffolding an Expo Router project — even if they don't explicitly ask for folder organization.
---

# Expo App Folder Structure

A convention for organizing Expo Router codebases so every file has a predictable home and the app scales without turning into a tangle. This is the structure recommended by Expo's engineering team (blog: "How to organize Expo app folder structure for clarity and scalability").

The goal is simple: **every file has one obvious place, and the navigation tree (routes) is visually distinct from the rest of the app code.** A tidy layout also makes AI-assisted coding more reliable — if the model follows the same plan as you, the code it generates lands where you'd look for it.

## When to apply this

- Scaffolding a new Expo Router project (folder-by-folder setup)
- Restructuring an existing Expo project's file layout
- Deciding where a new file belongs (component, screen, hook, util, API route, …)
- Building platform-specific variants or colocating tests/styles

> **Expo changes quickly.** Before writing any code, check the exact versioned docs for the SDK in use (e.g. `https://docs.expo.dev/versions/v54.0.0/`). Naming conventions and template defaults evolve between SDKs — the kebab-case filenames recommended here match Expo SDK 55+ defaults.

## The canonical structure

The main folder of the scaffold is `src/` — every piece of app code lives under it (routes in `src/app/`, components, screens, hooks, utils, server). Only config, tooling, and assets sit at the project root next to it.

```
├── assets/
├── scripts/                  # build/dev scripts that aren't app code
├── src/                      # THE main app folder — all app code lives here
│   ├── app/                  # file-based routes — every file here is a route
│   │   ├── api/              # API routes grouped in one folder
│   │   │   ├── event+api.ts
│   │   │   └── user+api.ts
│   │   ├── _layout.tsx       # root layout
│   │   ├── _layout.web.tsx   # platform-specific root layout for web
│   │   ├── index.tsx
│   │   ├── events.tsx
│   │   └── settings.tsx
│   ├── components/           # reusable UI, used across screens
│   │   ├── table/
│   │   │   ├── cell.tsx
│   │   │   └── index.tsx     # index re-exports the folder's main component
│   │   ├── bar-chart.tsx
│   │   ├── bar-chart.web.tsx # web-specific variant
│   │   └── button.tsx
│   ├── screens/              # one folder/file per route's page content
│   │   ├── home/
│   │   │   ├── card.tsx      # component only used by the home page
│   │   │   └── index.tsx     # returned from src/app/index.tsx
│   │   ├── events.tsx        # returned from src/app/events.tsx
│   │   └── settings.tsx
│   ├── server/               # code only used by API routes (server runtime)
│   │   ├── auth.ts
│   │   └── db.ts
│   │   ├── format-date.ts
│   │   ├── format-date.test.ts   # unit test colocated next to its file
│   │   └── pluralize.ts
│   └── hooks/                # reusable hooks
│       ├── use-app-state.ts
│       └── use-theme.ts
├── app.json
├── eas.json
└── package.json
```

## The rules, and why they work

### 1. `src/` is the main folder — put all app code there

The scaffold's main folder is `src/`. Everything that runs in the app goes under it; only config (`app.json`, `eas.json`), tooling (`scripts/`), and `assets/` live at the root. That makes it obvious at a glance what is app code and what supports it.

Routes are the one special case: Expo Router requires an `app` directory, so routes live at `src/app/` (never flattened directly into `src/`). If you're switching an existing project, move your files under `src/` and restart the bundler.

### 2. Components: reusable UI in `components/`

Every file in `app/` becomes a route, so shared UI can't live there. Put reusable components (buttons, cards, inputs…) in `src/components/`.

- **One named export per file** (`export function Button()`, not a default export at the component level).
- **kebab-case filenames** (SDK 55+ convention): `button.tsx`, `bar-chart.tsx`. (PascalCase like `Button.tsx` is also valid — pick one and stay consistent.)
- **Component folders with an `index.tsx`**: when a component needs sub-parts, make a folder named after it and put the main component in `index.tsx`. Colocate the sub-parts (`row.tsx`, `cell.tsx`) in a `components/` subfolder. The import path (`@/components/table`) never changes as the component grows, and `index.tsx` is instantly recognizable as the root component.

### 3. Screens: route files delegate to `screens/`

A route file should be a thin shell: read route params, then render a screen component from `src/screens/`.

```tsx
import { Home } from "@/screens/home";

export default function HomeScreen() {
  return <Home />;
}
```

This gives each page the same "folder + sub-components" room that components get, without creating routes. It also makes it trivial to render the same screen from multiple routes.

### 4. Utils and hooks

- `utils/` — small standalone functions with no UI: date formatters, currency converters, data transformers.
- `hooks/` — reusable React hooks (`use-app-state`, `use-theme`).

Put logic here when it's used from more than one place. If only one screen uses it, keep it in that screen's folder instead.

### 5. Server code: `app/api/` + `server/`

Appending `+api` to a file in `app/` turns it into an API route (deployable with EAS Hosting or the web export). Group them all under `src/app/api/` so routes read like `/api/user`, and to avoid route collisions with screens.

Code shared by API routes — auth, DB access, anything that only runs server-side — goes in `src/server/`, visually flagged as "different rules apply here" (e.g. `process.env` is available; frontend code only gets `EXPO_PUBLIC_*` vars). Consider separate ESLint config for `+api` and `server/` files.

### 6. Platform-specific code

When a component needs different implementations per platform, create variants with platform extensions. Metro picks the right one automatically at bundle time.

Supported extensions: `.web`, `.native`, `.ios`, `.android` — e.g. `bar-chart.tsx` + `bar-chart.web.tsx`, imported as `@/components/bar-chart`.

Rules for variants:
- All variants must share identical props.
- Always keep a default version without an extension. If a component is web-only, make the native default a no-op.
- Isolate platform differences to these files — if you find yourself writing many `Platform.OS` checks, that's the signal to extract a variant.

### 7. Styles live with the component

Skip separate `.styles.tsx` files. Put the `StyleSheet.create(...)` at the bottom of the component file so it's visible and easy to maintain next to the JSX it styles.

### 8. Tests are colocated

Put each test file next to the file it tests: `format-date.ts` → `format-date.test.ts`. At a glance you can tell which files are tested. (A separate `__tests__/` tree is also valid — pick one and be consistent.)

## Deciding where a file goes

Ask these questions in order:

1. Is it a **route** (a page, a `+api` endpoint)? → `src/app/...` — thin shell only.
2. Is it a **page's UI**? → `src/screens/<route>/...` (folder for page-local parts, `index.tsx` as the page).
3. Is it **reused across screens**? → `src/components/...` (single file, or folder + `index.tsx` if it has sub-parts).
4. Is it **logic without UI**, used in several places? → `src/utils/` (pure functions) or `src/hooks/` (hooks).
5. Is it **server-only** (used by `+api` routes)? → `src/server/`.
6. Does it **differ per platform**? → split into `<name>.tsx` + `<name>.<platform>.tsx`.

## Applying it

**Scaffolding a new project** — create the main `src/` folder first, then build top-down: `src/app/` + `_layout.tsx` (verify the app boots), then `components/`, `screens/`, `utils/`, `hooks/`, and `api/` + `server/` when routes need them. Add path aliases (`"@/*": ["./src/*"]`) in `tsconfig.json` so imports read cleanly.

**Restructuring an existing project** — move in dependency order: pure utils/hooks first (no imports from app code), then components, then screens, then route shells. Update imports as you go and keep the app booting between moves. Leave genuinely-miscellaneous one-off files in a `utils/` drawer rather than inventing new folders for them.

## Verification checklist

- [ ] Every route file in `src/app/` is a thin shell that delegates to a screen (or IS the whole page if small).
- [ ] No `default export` inside `src/components/` — components use named exports.
- [ ] Component files use consistent naming (kebab-case recommended).
- [ ] Reusable UI is in `components/`; page-only UI is in that screen's folder.
- [ ] Shared pure logic is in `utils/`; shared hooks in `hooks/`.
- [ ] `+api` files only import from `server/` or `utils/`, never from screens/components.
- [ ] Platform variants: identical props, a default version always present.
- [ ] Styles are colocated at the bottom of their component file.
- [ ] Tests sit next to the code they test.
- [ ] The app still boots: `npx expo start` runs without module-resolution errors.
