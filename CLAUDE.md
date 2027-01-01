# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Branch state

As of 2027-01-01, `main` holds only the README and `.gitignore`. The whole app is on `feature/initial_build`, not yet merged. If `src/` is missing, you are on `main`: read or branch from `feature/initial_build` rather than scaffolding a new app. Everything below describes that branch. Delete this section once it is merged.

## Commands

Needs Node 22 or newer.

```sh
npm install
npm run dev                          # local server
npm run typecheck                    # covers src and tests/unit, not tests/e2e
npm run build                        # typecheck, then vite build
npm test                             # unit tests (vitest)
npx vitest run -t 'sizes quantities' # one unit test by name

npx playwright install chromium      # once
npm run test:e2e                     # builds, serves on :4173, runs at desktop and phone sizes
npx playwright test -g 'every screen' --project=phone   # one browser test at one size
```

Browser test environment variables: `BASE_URL=https://wmcbay13.github.io/renovation-tracker/` tests the live site instead of a local build, `CHROMIUM=<path>` uses an existing browser, `SHOTS=<dir>` saves a screenshot of every screen.

There is no linter. Pushing to `main` or `feature/initial_build` runs `.github/workflows/deploy.yml`, which runs the unit tests and **deploys to GitHub Pages**. CI does not run the browser tests.

## Architecture

A React 19 + Vite + TypeScript app with no backend: all data stays in the browser's IndexedDB. Accounts, sharing and sync are planned, and the storage layer is shaped for them.

**Data flow.** `src/store/repo.ts` defines the `Repo` storage interface and its IndexedDB version, `LocalRepo`. `src/store/store.ts` wraps it in a single `Store` that holds every record in memory and contains every mutation. Screens call `useStore()` to re-render on changes and never touch the repo for writes. A synced backend should be a new `Repo`, with no screen changes.

**Records.** All user data is one flat map of records, discriminated by `kind` (the `Rec` union in `src/types.ts`) and linked by ids such as `projectId`, `listId` and `areaId`. Photo bytes are stored separately under the photo record's id.

- Change records only through `Store` methods. They replace rather than mutate, and bump `v` and `updatedAt`, which cross-tab updates (and future sync) rely on to decide which copy is newer.
- Related changes go in one `commit()`, or inside `store.together(() => …)` (synchronous only), so they are saved in one transaction.
- Saves are optimistic and queued. `await store.flush()` waits for the disk; failures appear as `state.saveError` and are retried after each later save. Read photo bytes with `store.getBlob`, not `repo.getBlob`, so photos still waiting to be saved are found.
- Deleting sets `deletedAt`, which makes undo and restore possible. Children are not marked when their parent is deleted, so anything that walks all records (such as `makeBackup`) must check the parent too. `init()` purges records deleted over 30 days ago, along with their children.

**Adding a record kind or field** touches more than `types.ts`: in `src/lib/backup.ts`, `KINDS` and `validRec` decide what imports (one unrecognized record rejects the whole file), and `importCopy` must remap any new id reference. Check the child handling in `Store.init` and `Store.duplicate` too. Backups and databases already on people's devices lack new fields, so handle them being absent.

**Estimates** (`src/lib/estimate.ts`). Missing prices, quantities or labor are `null` and reported as gaps (`state: 'none' | 'partial' | 'full'`), never counted as zero. The exception is blank labor on a DIY project, which is $0. Materials with a `sizing` rule get quantities from room measurements until the user types their own (`qtyAuto`). `spending()` drives the budget bar on project cards: the limit is `targetBudget`, else a complete estimate; the amount is `actual`, else the estimated cost of purchased materials.

**Library.** Built-in colors, styles and templates are static data in `src/data/`. `useLibrary()` in `src/ui/library.ts` merges them with the user's own entries (`library` records). Unit tests check the built-in data, for example that each color's three pairings name other colors in the list.

**Room artwork.** `ROOMS` and `FINISHES` in `src/data/rooms.ts` define the seven customizable slots per room. `src/ui/scene.tsx` draws them as SVG, for both the Preview screen and the art on project cards.

**Platform constraints**

- Routing is by URL hash (`src/lib/router.ts`; routes are in `App.tsx`) and Vite's `base` is `./`, because the site is served from a GitHub Pages subpath. Keep asset URLs relative.
- `public/sw.js` provides offline use and is registered only in production builds. It serves `/assets/` cache-first, which is safe only because those filenames are hashed.
- Theme colors are CSS variables at the top of `src/styles.css`, defined for light and dark. The light set also applies to `.sheet`, so printouts stay light. An inline script in `index.html` sets the theme before first paint and must agree with `src/lib/theme.ts`.
- For toasts with undo, confirmations and prompts, use `toast`, `confirmBox` and `promptBox` from `src/ui/feedback.tsx`.

## Tests

- Unit tests run in Node with `fake-indexeddb`, and each opens a `Store` on its own fresh database.
- Every browser test fails on any console or page error in its main page (not in extra tabs or contexts it opens), and runs at both 1280px and 375px wide. Screens must not scroll sideways.
- Browser tests start from the seeded data (`STARTERS` in `src/data/templates.ts`) and assert exact names and totals, so changing starter projects or template prices can break them.
