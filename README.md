# Renovation Idea Tracker

A free planner for home projects, from the first idea to the finished room. Collect inspiration, work out what a project might cost, and keep track of tasks, shopping and spending in one place. There's no account to create, and your data stays on your device.

**App:** https://wmcbay13.github.io/renovation-tracker/

## Who it's for

Homeowners planning their own projects, whether they do the work themselves or hire it out. For example:

- **Planning a room refresh:** start from a template, enter the room's measurements, and get a materials list with a rough cost.
- **Choosing a look:** try paint colors and finishes on a drawn room, save a few versions and compare them.
- **Staying on budget:** set the most you want to spend and see on each project card when you're getting close.
- **Shopping:** take one list of everything you still need to buy, filtered by area, on your phone or on paper.
- **Talking to a contractor:** print a project with its tasks, materials and budget, or export it as a spreadsheet file (CSV).
- **Saving ideas for later:** jot them down now and turn one into a project when you're ready.

## Key features

- **Projects:** tasks, materials, notes, photos, priorities and target dates, shown as cards or a status board.
- **Budgets:** materials, labor and a cushion for surprises. Missing prices are marked "Needs estimate" instead of counting as $0.
- **Budget bars:** green, then amber from 80% of your limit, then red once you go over.
- **Measurements:** room sizes fill in quantities such as paint and flooring.
- **Pro and permit reminders:** flags work that may need a licensed professional or a permit.
- **Inspiration:** paint colors, design styles, project templates, your own entries, and suggestions from Inspire Me.
- **Room preview:** change colors and materials in seven drawn spaces, from kitchen to back patio.
- **Before-and-after slider:** compare two photos of the same project.
- **Everyday extras:** search, custom lists, dark mode, Undo, and 30 days to restore deleted items.

All prices are rough estimates, not quotes.

## Device support

The app runs in a web browser, with layouts for phones and computers. There's nothing to install, but browsers that support it let you add the app to your home screen or desktop. After your first visit, it also works offline.

| | Status |
|---|---|
| Chromium on a computer (the basis for Chrome and Edge) | Tested automatically |
| Phone-size screens | Tested automatically in Chromium, not yet on physical phones |
| Safari (including iPhone and iPad) and Firefox | Not yet tested |

Projects don't sync between devices yet.

## How your data is stored

Everything is saved in the browser you use, on that device only. Nothing is uploaded, and there are no accounts. To move to another device or keep a safe copy, use **Settings > Download backup** and import the file there. Clearing browser data erases your projects.

Sign-in, invites (Viewer and Editor) and syncing are planned but not included yet.

## Development

Needs Node 22 or newer.

    npm install
    npm run dev        # local server
    npm test           # unit tests
    npx playwright install chromium   # once, for the browser tests
    npm run test:e2e   # browser tests at desktop and phone sizes

Set `BASE_URL=https://wmcbay13.github.io/renovation-tracker/` to run the browser tests against the live site.

## Where things are

- `src/store/repo.ts`: the storage interface. A synced version can replace `LocalRepo` without changing any screens.
- `src/store/store.ts`: the app's data and every change to it. Records carry an id, version and edit time.
- `src/lib/`: budget math, measurements, CSV and backup.
- `src/data/`: colors, styles, templates and starter projects.
- `src/pages/`, `src/ui/`: screens and shared parts.
