# Tip & Split Calculator: plan

Status: **locked** by Cody on 2026-12-10. Changed only with his approval.
Planning capture: `planning/2026-12-09-tip-split-calculator.md`

## Goal
Build a small tip-and-bill-split calculator web page that looks expensive, with automated tests, and publish it at a public link. It is a throwaway pilot: the real purpose is to prove the architect → coder → tester loop, including design work and a one-way-door approval, before real projects. (Opening request, Q6, Q9, batch B.)

## Users and main flows
- Anyone with the link can type a bill, pick a tip, set the number of people, and read the tax, tip, total and what each person pays.

## In scope
1. Inputs: bill amount before tax (US dollars), tip percent, number of people. Traces to Q1, Q11.
2. Tip: three buttons (15%, 18%, 20%) and a custom tip box. Choosing a button clears the custom box; typing in the custom box unselects the buttons. Traces to Q1.
3. Tax: the page works it out at a built-in 8.25% and shows it on its own line labelled "Tax (8.25%)". The user never types the tax. 8.25% is a made-up demo rate. Traces to Q11.
4. Tip is worked out on bill plus tax. Traces to batch A.
5. Even split only. Each share is rounded up to the next cent, everyone pays the same, and the page shows the extra this collects. Traces to Q1, Q2.
6. Results update as you type; there is no Calculate button. Results shown: tax, tip, total, each person pays, extra collected. (Architect's choice; nothing in the capture decides it.)
7. Bad input shows a short message next to the bad box and blanks the results. Traces to Q3. Exact rules below.
8. Expensive-looking design: nothing flat, animations allowed as long as the page stays usable. Traces to batch B. Direction below.
9. Published with GitHub Pages from a public repo. Traces to Q6, Q9.
10. Repo layout: every test project lives in its own folder under `projects/`, following written folder rules. Traces to batch "NEW, repo layout".

### The maths (all amounts held as whole cents, never as decimals)
- tax = bill × 8.25%, rounded to the nearest cent, halves up
- tip = (bill + tax) × tip percent, rounded to the nearest cent, halves up
- total = bill + tax + tip
- each person pays = total ÷ people, rounded up to the next cent
- extra collected = (each person pays × people) − total

Worked examples (computed by the architect with a script on 2026-12-10; the coder's tests must reproduce them):

| Bill | Tip | People | Tax | Tip amount | Total | Each pays | Extra |
|---|---|---|---|---|---|---|---|
| $100.00 | 20% | 3 | $8.25 | $21.65 | $129.90 | $43.30 | $0.00 |
| $100.00 | 20% | 4 | $8.25 | $21.65 | $129.90 | $32.48 | $0.02 |
| $45.50 | 18% | 2 | $3.75 | $8.87 | $58.12 | $29.06 | $0.00 |
| $10.00 | 15% | 3 | $0.83 | $1.62 | $12.45 | $4.15 | $0.00 |
| $33.33 | 0% | 7 | $2.75 | $0.00 | $36.08 | $5.16 | $0.04 |
| $19.99 | 12.5% | 6 | $1.65 | $2.71 | $24.35 | $4.06 | $0.01 |
| $0.01 | 20% | 1 | $0.00 | $0.00 | $0.01 | $0.01 | $0.00 |
| $100,000.00 | 100% | 100 | $8,250.00 | $108,250.00 | $216,500.00 | $2,165.00 | $0.00 |

### Input rules and messages (architect's proposal from Q3; Cody approves by locking)
When the page opens: bill box empty, 18% selected, people = 1, results show a dash, no messages. A message appears only after that box has been typed in or left.

| Box | Rule | Message |
|---|---|---|
| Bill | empty | Enter the bill amount |
| Bill | not a number | Enter a number, like 45.50 |
| Bill | zero or negative | Bill must be more than $0 |
| Bill | more than 2 decimal places | Use dollars and cents, like 45.50 |
| Bill | above $100,000 | Bill must be $100,000 or less |
| Custom tip | not a number | Enter a tip percent, like 18 |
| Custom tip | negative | Tip can't be negative |
| Custom tip | above 100 | Tip must be 100% or less |
| Custom tip | more than 2 decimal places | Use up to 2 decimal places, like 12.5 |
| People | empty | Enter the number of people |
| People | not a whole number | People must be a whole number |
| People | below 1 | Enter at least 1 person |
| People | above 100 | People must be 100 or fewer |

A 0% tip is allowed. An empty custom tip box with no button selected counts as "Enter a tip percent, like 18".

### Design direction (architect's pick, as Cody asked)
"Luxury instrument": a dark graphite body with a warm metallic accent, built to look like a machined object.
- Depth everywhere: raised keys with highlights and shadows, an inset glass-look results display, a body that sits above the background. No flat surfaces.
- Tip buttons press down physically and the chosen one stays lit.
- Result numbers roll to their new value when inputs change.
- A bad box gives a short shake and its message slides in.
- Works on a phone (390 px wide) and a laptop (1440 px wide).
- Animation never gets in the way: typing is never blocked, numbers settle within 0.6 seconds, and visitors whose device asks for reduced motion get instant changes.
- Usable by keyboard alone, with a visible focus ring.

## Out of scope
- Uneven splits (each person paying for what they ordered) (Q10)
- Currencies other than US dollars (Q10)
- Saving or remembering past bills (Q10)
- Logins, accounts or any server (Q10)
- Typing the tax, or changing the tax rate on the page (Q11)
- A real location's tax rate (Q11c)

## Architecture
- Plain HTML, CSS and JavaScript. No framework and no build step: the files in the repo are the files the browser loads.
- `src/calc.js`: the maths and the input rules, with no page code in it. Unit-tested with Node's built-in runner (`node --test`). Verified on this machine: Node v26.12.1, a probe test passed.
- `src/app.js`: wires the page to `calc.js`. The settled value of every result is also written to a `data-value` attribute at once, so tests never race an animation.
- Design: hand-written CSS for the look, plus **anime.js 5.0.1** (MIT licence) for animation. One 131 KB file copied into `vendor/`, loaded with a plain script tag. Verified on this machine: it loaded from a local file and ran an animation in the test browser. Nothing is loaded from other websites at run time.
- Browser tests: **Playwright 1.65.2**, pinned to that exact version. Its browser lives in the shared folder `/opt/data/playwright-browsers`, and the test command sets `PLAYWRIGHT_BROWSERS_PATH` to it. Verified on this machine: the default location is read-only and fails; a writable folder under `/opt/data` works. The shared folder itself does not exist yet; the first card that needs it creates it.
- Fonts: the device's own fonts. No font downloads.

### Folder rules (go into AGENTS.md at lock)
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
  tests/browser/           Playwright tests
```
- A folder is created only when its first file needs it.
- No `misc/`, `tmp/`, `notes/`, `inbox/` or similar.
- Generated output (`node_modules/`, `test-results/`, `playwright-report/`) is never committed.
- Evidence screenshots go on the Kanban card as attachments, not in the repo.
- A file with no home in this list: the agent stops and asks Cody instead of inventing a folder.
- **Layout check on every work card:** a command lists any tracked file that sits outside the folders above, and it must print nothing. The tester runs it before approving. The exact command is in `AGENTS.md` and on each card.
- These rules are for this pilot. A team-wide standard, modelled on Cody's `CLIENTS-STRUCTURE.md`, is a separate later conversation (see the planning capture).
- This project's folder: `projects/tip-split-calculator/`.
- `PLAN.md` at the root is the plan for the project being built now. When the next test project starts, the architect moves it to `planning/` under the project's name.

## Milestones (one card each, plus two cards that only wait for Cody)
| # | Card | Done when |
|---|---|---|
| G | Cody: approve this card set (waits for Cody) | Cody says "approve the card set" |
| 1 | Set up the project folder and build the maths with unit tests | `npm run test:unit` passes and reproduces every worked example above |
| 2 | Build the working page with messages and browser tests (plain look) | `npm run test:browser` passes; every rule in the message table has a test |
| 3 | Apply the luxury design and animations | Screenshots at 390 px and 1440 px attached; all tests still pass; reduced-motion test passes |
| 4 | Open pull request to main | PR is open with the full summary; Cody merges |
| P | Cody: approve publishing (waits for Cody) | Cody has merged, made the repo public and switched Pages on, and says so |
| 5 | [ONE-WAY] Check the live link | The live page loads and passes a browser check run against the public address; link and screenshot posted on the card |

## Risks and open questions
- No verified click path for "make the repo public" or "switch Pages on". GitHub's help pages did not match Cody's screen once already. → At card P, work from Cody's screenshots. Owner: Cody + architect.
- No agent can switch Pages on or read its status: the GitHub login on this machine is refused (HTTP 403, checked 2026-12-09). → Cody does it by hand.
- Unverified until the link is live: that Pages serves a project from a subfolder at `https://lionheart-rhinehart.github.io/team-pilot/projects/tip-split-calculator/`, and that an empty `.nojekyll` file is needed for the `vendor/` folder to be served. → Card 5 proves it against the live address. Owner: coder/tester.
- Going public exposes the whole history of this repo, including the planning notes. The architect found no secrets or client material on 2026-12-09. → Tester repeats a secrets check on the final branch in card 4, before Cody makes it public.
- "Looks expensive" is a judgement. → Cody judges it from the card 3 screenshots and the live page. If it falls short, that is a new design card, not a failed test.
- The browser-test command contains a path that only exists on this machine (accepted by Cody, Q5).
- Card 3 runs on the coder's normal model. → If the design is rejected twice, the playbook pins the retry to the stronger model.

## Definition of done (whole project)
- `npm run test:unit` and `npm run test:browser` both pass on the final branch, run by the tester.
- The tester approved every work card with evidence it produced itself.
- Cody merged the pull request.
- The live link opens in Cody's Chrome and he has tried it: a bill, each tip button, a custom tip, several people, and one bad input.
- Design: Cody has seen the phone-size and laptop-size screenshots and the live page; nothing on the page is flat; animations play and never block typing; the page still works with reduced motion and by keyboard alone.
- Every file sits where the folder rules say.
