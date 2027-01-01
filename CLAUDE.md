# team-pilot: agent operating manual

> Keep `AGENTS.md` and `CLAUDE.md` identical. Hermes reads AGENTS.md; Claude Code reads CLAUDE.md.
> Write only what was **verified** by running it. Anything unverified is marked `(unverified)`.

## What this project is
A throwaway pilot repo for testing the Hermes coding team (architect, coder, tester). It holds several small test projects, one folder each under `projects/`. The first is a tip-and-bill-split calculator web page (`projects/tip-split-calculator/`) for anyone with the link. The plan is `PLAN.md`.

## Setup
Verified 2027-01-01 on this machine (`npm ci` from a clean install, then both test suites pass):
```bash
cd projects/tip-split-calculator
npm ci
PLAYWRIGHT_BROWSERS_PATH=/opt/data/playwright-browsers npx playwright install chromium
```
Requires: Node v26.12.1 and npm 12.2.2 (verified on this machine 2026-12-09). Playwright pinned to exactly 1.65.2. No services, no env vars with secrets.

Verified on this machine (2026-12-09/10, in a throwaway folder):
- `node --test` runs and passes a probe test.
- The machine sets `PLAYWRIGHT_BROWSERS_PATH=/opt/hermes/tools`, which is read-only, so `npx playwright install` fails with `EACCES` unless the variable is overridden. With a writable folder under `/opt/data` the install (about 700 MB) and a browser test pass.
- `/opt/data/playwright-browsers` exists and holds Chromium (verified 2027-01-01). It is shared: never delete it.
- anime.js 5.0.1 `dist/bundles/anime.umd.min.js` loads by plain script tag and animates in the Playwright browser. It exposes a global `anime` object; `anime.animate(...)` is the call.

## Run / test / lint
All commands run from `projects/tip-split-calculator/`.

| Task | Command | Last verified |
|---|---|---|
| Run | `node tests/browser/server.js`, then open http://127.0.0.1:4173/ (set `PORT` to change it) | 2027-01-01: the browser tests start this server and load the page |
| Unit tests | `npm run test:unit` | 2027-01-01: 36 of 36 pass |
| Browser tests | `npm run test:browser` | 2027-01-01: 80 of 80 pass (about 2 minutes) |
| Layout check | see "Layout check" below | 2026-12-10: prints nothing on main |
| Lint / typecheck | none in this pilot | n/a |

Baseline (2027-01-01, on the pull-request branch): 36 unit and 80 browser tests, all passing. Nothing is expected to fail.

## Folder map (strict)
```
/                          only these: AGENTS.md, CLAUDE.md, PLAN.md, README.md,
                           .gitignore, .nojekyll, decisions/, planning/, projects/
projects/<project-name>/   one folder per test project, lowercase-with-hyphens,
                           fully self-contained (nothing reaches outside it)
  index.html               the page
  FEATURES.md              the feature map for this project
  package.json, package-lock.json, playwright.config.js
  src/                     the project's own JavaScript
  styles/                  the project's own CSS
  assets/                  images, icons, fonts (the project's own)
  vendor/                  third-party files copied in, plus VENDOR.md listing
                           each one's name, version, licence and source
  tests/unit/              Node tests
  tests/browser/           Playwright tests and their helpers
```
Tests live in: `projects/<project-name>/tests/unit/` and `projects/<project-name>/tests/browser/`.

Rules:
- A folder is created only when its first file needs it.
- No `misc/`, `tmp/`, `notes/`, `inbox/` or similar.
- Generated output (`node_modules/`, `test-results/`, `playwright-report/`) is never committed.
- Evidence screenshots go on the Kanban card as attachments, not in the repo.
- A file with no home in this map: stop and ask Cody (`kanban_block`). Do not invent a folder and do not edit this map or the check below to make a file fit.

### Layout check
Run from the repo root. It lists every tracked file that is outside the map. **It must print nothing.**
```bash
git ls-files | grep -Ev '^(AGENTS\.md|CLAUDE\.md|PLAN\.md|README\.md|\.gitignore|\.nojekyll|decisions/[^/]+|planning/[^/]+|projects/[a-z0-9]+(-[a-z0-9]+)*/(index\.html|FEATURES\.md|package\.json|package-lock\.json|playwright\.config\.js|(src|styles|assets|vendor)/.+|tests/(unit|browser)/.+))$'
```
Verified 2026-12-10: prints nothing on main; given sample paths it listed `calc.js`, `misc/a.md`, `projects/Tip_Calc/index.html`, `projects/tip-split-calculator/notes.txt`, `projects/tip-split-calculator/tmp/x.js` and `projects/tip-split-calculator/tests/helper.js`.

## Conventions
- Plain HTML, CSS and JavaScript. No framework, no build step: the files in the repo are the files the browser loads.
- Money is held as whole cents (integers), never as decimals.
- The maths and input rules live in `src/calc.js` with no page code in it.
- Nothing is loaded from other websites at run time. Third-party code is copied into `vendor/` and recorded in `vendor/VENDOR.md`.
- All paths in the page are relative, because the live page is served from a subfolder.
- The only npm dependency is `@playwright/test` (dev). Adding another needs Cody's OK.
- Branches: one per card (created by Hermes). Each card starts by bringing in its parent card's branch (the card says how). Commits: conventional (`feat:`, `fix:`, `test:` …).

## Definition of done (every card)
1. Every acceptance criterion on the card is met and shown by the proof it names (command + real output, or screenshot).
2. Full test suite passes.
3. The layout check prints nothing.
4. No new warnings, secrets, or debug leftovers.
5. Tester ran the feature the way a user would and attached the evidence; proved the new tests can fail; `team-audit` is clean.
6. `projects/<project-name>/FEATURES.md` is updated if a feature was added or changed.

## How to use it like a user (real-use check)
Start the server with `node tests/browser/server.js` (from `projects/tip-split-calculator/`), open http://127.0.0.1:4173/ in the Playwright browser, type a bill, press each tip button, type a custom tip, change the number of people, and enter one bad value. The machine is headless Linux; there is no screen, so the check is done through Playwright and screenshots. The browser tests cover these steps (80 passing, 2027-01-01).

## One-way doors (always need Cody's approval)
Agreed with Cody on 2026-12-10. A card that touches one is marked [ONE-WAY] and waits for him.

| Action | Where | Rule |
|---|---|---|
| Making the repo public | GitHub settings | Cody does it himself, after approving. No agent does it. |
| Switching GitHub Pages on | GitHub settings | Cody does it himself. The machine's GitHub login is refused by the Pages API (HTTP 403). |
| Merging to main | Pull request | Cody merges. Agents never push product code to main. |

## Do not touch
- `/opt/data/playwright-browsers` (shared; add to it, never delete it).
- `PLAN.md`, `decisions/`, `planning/`: architect only, and `PLAN.md` only with Cody's approval.
- Any other repo on this machine.

## Where things live
- `projects/<project-name>/FEATURES.md`: the feature map · `PLAN.md`: the locked plan · `decisions/log.md`: decisions and why · `planning/`: planning interviews
