# Renovation Idea Tracker

Collect inspiration, plan home projects and estimate costs, on a phone or a computer.

**App:** https://wmcbay13.github.io/renovation-tracker/

## How your data is stored

Everything is saved in the browser you use, on that device only. Nothing is uploaded, and there are no accounts. To move to another device or keep a safe copy, use **Settings > Download backup** and import the file there. Clearing browser data erases your projects.

Sign-in, invites (Viewer and Editor) and syncing are planned but not included yet.

All prices are rough estimates, not quotes.

## Development

Needs Node 22 or newer.

    npm install
    npm run dev        # local server
    npm test           # unit tests
    npx playwright install chromium
    npm run test:e2e   # browser tests at desktop and phone sizes

Set `BASE_URL=https://wmcbay13.github.io/renovation-tracker/` to run the browser tests against the live site.

## Where things are

- `src/store/repo.ts`: the storage interface. A synced version can replace `LocalRepo` without changing any screens.
- `src/store/store.ts`: the app's data and every change to it. Records carry an id, version and edit time.
- `src/lib/`: budget math, measurements, CSV and backup.
- `src/data/`: colors, styles, templates and starter projects.
- `src/pages/`, `src/ui/`: screens and shared parts.
