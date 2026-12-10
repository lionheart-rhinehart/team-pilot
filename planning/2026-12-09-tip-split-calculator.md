# Tip and bill-split calculator: planning interview
Date: 2026-12-09 · Goal: small tip-and-bill-split calculator web page (throwaway pilot to test the team loop) · Status: complete (locked 2026-12-10)

## Summary (running)
- Confirmed (Cody's opening request): throwaway pilot to test the team; a small tip-and-bill-split calculator web page; plain JavaScript; with tests; 3 or 4 cards; repo lionheart-rhinehart/team-pilot; Kanban board "team-pilot".
- Confirmed (Q1): even split with tip buttons (15%, 18%, 20%) and a custom tip box. Inputs: bill, tip percent, number of people. Outputs: tip, total, per-person amount.
- Confirmed (Q2): each share is rounded up to the next cent; everyone pays the same; the page shows the extra collected.
- Confirmed (Q3): bad input shows a short message next to the bad box and blanks the results.
- Confirmed (Q4): tests = Node's built-in runner for the maths file plus Playwright browser tests for the page.
- Confirmed (Q5): Playwright's browser lives in one shared folder, `/opt/data/playwright-browsers`, and the test command points at it.
- Confirmed (Q6): the page is also published publicly with GitHub Pages; publishing is a one-way door with its own approval card; card count becomes about 5.
- Confirmed (Q7): Cody checks his GitHub plan first; if Pro or higher the repo stays private and Cody switches Pages on himself. Plan not yet known (Open). SUPERSEDED by Q8/Q9: plan is Free, so staying private is not possible with Pages.
- Confirmed (Q9): `team-pilot` goes public and the page is published with GitHub Pages; Cody does the GitHub steps himself.
- Confirmed (context): this is one of several pilots; Cody wants later ones to test harder work.
- Confirmed (Q10): out of scope = uneven splits, non-USD currencies, saving past bills, logins/accounts/server. In scope = a fancy design (details open). The "separate tax box" reading is SUPERSEDED by Q11.
- Confirmed (Q11): the page works out tax itself at a built-in rate and shows it on its own line; the user types the pre-tax bill and never types the tax. Rate: 8.25%, an arbitrary demo rate picked by the architect because Cody said "pick whatever you want".

## Repo baseline (verified by architect, 2026-12-09)
- Repo has one commit (`9e81212 chore: initial commit`): README.md, .gitignore, decisions/log.md (empty table). No product code, no tests, no PLAN.md, AGENTS.md, CLAUDE.md or FEATURES.md.
- Test baseline: none (there are no tests to run).
- `git config --local core.hooksPath`: not set. Global hooksPath is `/opt/data/repos/hermes-coding-team/hooks`, so team guardrails apply.
- Machine has Node v26.12.1 and npm 12.2.2.
- Kanban board "team-pilot": exists, 0 cards.

## Q&A log

### Q1 – What the calculator does
- Asked: What should the calculator do? Options: (1) even split only, (2) even split plus tip buttons, (3) uneven split, (4) something else. Architect suggested option 1.
- Confirmed: Cody answered "2" = even split plus tip buttons. Inputs: bill amount, tip percent, number of people. Outputs: tip, total, what each person pays. Quick tip buttons for 15%, 18% and 20%, plus a custom tip box.
- Suggested: (none outstanding; architect's suggestion of option 1 was not taken)
- Open: (none)
- Note: a first attempt to ask Q1 through a pop-up form timed out unanswered (architect omitted the options). The answer above came from chat.

### Q2 – Rounding when the split is uneven
- Asked: What happens when the split doesn't divide evenly (e.g. $100.00 total, 3 people)? Options: (1) round each share up to the next cent and show the extra collected, (2) exact to the cent with one person paying the difference, (3) plain rounding to the nearest cent. Architect suggested option 1.
- Confirmed: Cody answered "1" = round each person's share up to the next cent; everyone pays the same amount; the page shows the extra cents this collects (example: $100.00 / 3 = $33.34 each, 2 cents extra).
- Suggested: (none outstanding)
- Open: (none)

### Q3 – Bad input
- Asked: What should the page do with bad input (empty bill, negative bill, zero people, 2.5 people, letters in a number box)? Options: (1) short message next to the bad box and blank the results, (2) quietly show $0.00 until valid, (3) block bad typing. Architect suggested option 1.
- Confirmed: Cody answered "1" = show a short message next to the bad box (example wording: "Enter at least 1 person") and blank the results. No wrong numbers ever appear.
- Suggested: (none outstanding)
- Open: exact wording of each message and the exact limits (e.g. is a $0 bill allowed, is 0% tip allowed, maximum values) → architect to propose in the PLAN.md draft, Cody to approve at lock.

### Q4 – How the tests run
- Asked: How should the tests run? Options: (1) Node's built-in test runner only, page checked by hand with screenshots, (2) add a browser test tool as well (Playwright), (3) Jest or Vitest. Architect suggested option 1 and said Playwright's install and browser download were not verified on this machine.
- Confirmed: Cody answered "2" = Node's built-in test runner for the maths file (maths kept in its own JavaScript file, separate from the page) AND Playwright tests that click the real page automatically.
- Suggested: (none outstanding; architect's suggestion of option 1 was not taken)
- Open: does Playwright install and run on this machine? → architect to verify with a throwaway probe (result recorded below).
- Probe result (architect, 2026-12-09, in scratch, Playwright 1.65.2):
  - `npx playwright install chromium` FAILED with the machine's default setting: `EACCES: permission denied, mkdir '/opt/hermes/tools/__dirlock'`. The machine sets `PLAYWRIGHT_BROWSERS_PATH=/opt/hermes/tools`, a read-only, platform-owned folder with no browser in it.
  - With `PLAYWRIGHT_BROWSERS_PATH` pointed at a writable folder under /opt/data, the install worked (700 MB on disk) and a one-test click probe passed (`1 passed (925ms)`). No missing system libraries.
  - Open: where the browser download lives and how the project points at it → Cody (Q5).
### Q5 – Where the test browser lives
- Asked: Where should the Playwright browser live? Options: (1) one shared folder `/opt/data/playwright-browsers`, with the project's test command pointing at it, (2) inside each card's working copy, (3) drop Playwright. Architect suggested option 1.
- Confirmed: Cody answered "1" = one shared folder `/opt/data/playwright-browsers`; the project's test command points at it; downloaded once and reused by coder and tester. Cody was told this puts a machine-specific path in the test command and that the download is 700 MB.
- Suggested: (none outstanding)
- Open: (none; the folder does not exist yet and nothing has been installed there)
### Q6 – Where the finished page needs to work
- Asked: Where does the finished page need to work? Options: (1) on this machine only, never published, (2) also published as a public web page (GitHub Pages), with its own approval card, about 5 cards total. Architect suggested option 1.
- Confirmed: Cody answered "2" = also publish the page publicly with GitHub Pages so he can open it from his own Chrome. Publishing is a one-way door and gets its own blocked approval card. Cody was told this takes the card set to about 5 (his opening request said 3 or 4).
- Suggested: (none outstanding; architect's suggestion of option 1 was not taken)
- Open: is GitHub Pages available for this repo (visibility, plan, permissions of the logged-in account)? → architect to verify (result recorded below).
- Check result (architect, 2026-12-09, via `gh`):
  - Repo is PRIVATE; Pages is not enabled (`has_pages: false`); logged-in account `lionheart-rhinehart` has admin on the repo.
  - The token on this machine cannot use the Pages settings API (`403 Resource not accessible by personal access token`), so no agent can switch Pages on or check its status from here.
  - The account's GitHub plan is not visible to this token (`plan: null`).
  - GitHub docs ("What is GitHub Pages?", read 2026-12-09): Pages works in public repos on GitHub Free, and in private repos only with GitHub Pro, Team or Enterprise.
  - Open: how to make Pages possible for this private repo → Cody (Q7).
### Q7 – Making GitHub Pages possible for a private repo
- Asked: How to handle the two obstacles (private repo needs a paid plan for Pages; the machine's GitHub login cannot switch Pages on)? Options: (1) Cody checks his plan first; if Pro or higher the repo stays private and Cody switches Pages on himself at the publish card, (2) make the repo public, (3) skip publishing. Architect suggested option 1.
- Confirmed: Cody answered "1" = he checks his GitHub plan first. If it is Pro or higher, the repo stays private and Cody switches Pages on himself when the publish card reaches him.
- Suggested: (none outstanding)
- Open: which plan is the `lionheart-rhinehart` GitHub account on? → Cody. Cody answered "1" without stating the plan. If the plan is Free, Q7 must be re-asked (options 2 or 3).
### Q8 – Which GitHub plan (unanswered)
- Asked: Which plan is `lionheart-rhinehart` on? Architect gave a click path taken from GitHub's help pages (profile picture → Settings → "Access" section → Billing & licensing → Current plan).
- Confirmed: Cody reported the path is WRONG on his screen: after Settings there is no "Access" section, left or middle. He said he had already told the architect not to give unresearched, unverified directions.
- Correction: a click path read from docs is not verified for Cody's screen. Do not give him one again; work from his screenshot.
- Open: GitHub plan still unknown → Cody.
- Answer (Q8): Cody replied "free" = the `lionheart-rhinehart` account is on GitHub Free. Per GitHub docs (read 2026-12-09), Pages on Free needs a public repo. Q7 option 1 (stay private) is therefore not possible; Q7 is superseded by Q9.
### Q9 – Publish or not (in progress)
- Asked: (1) skip publishing, (2) make the repo public and publish. Architect suggested option 1.
- Cody (not yet a decision): asked why the repo must be public to get a link. Said, in his words: "Because we're just using this as a test repo, I'm not opposed to making it public if we absolutely need to."
- Confirmed (wider context, Cody's words): "We are gonna test a couple of projects before I make this live. And I need to test different difficulties because if we just do the super basic stuff, I mean, some of these projects I'm working on are pretty advanced and I really need to make sure that my agent is prepared to actually do that."
- Architect correction: earlier claim that publishing "tests nothing new about the team" was wrong; it would exercise the one-way-door approval card, which no other card in this pilot does.
- Confirmed (Q9): Cody answered "public" = make `team-pilot` public and publish with GitHub Pages. Only this repo. Cody does the two GitHub steps himself (make repo public, switch Pages on), working from his screenshots; no verified click path exists yet. About 5 cards; publishing has its own blocked approval card.
- Open: (none)
### Q10 – Out of scope
- Asked: architect suggested a "not building" list: uneven splits; non-USD currencies; tax as a separate box; saving past bills; logins/accounts/server; fancy design.
- Confirmed OUT of scope (Cody agreed): uneven splits (even split only: "That's fine"); currencies other than US dollars; saving or remembering past bills; logins, accounts or any server.
- Confirmed IN scope (Cody overruled the suggestion): tax as a separate box ("No, it should be a separate box"); a fancy design ("I do want a fancy design").
- Suggested: (none outstanding)
- Open: how the tax box works (percent or dollar amount; is the tip worked out before or after tax) → Cody (Q11). What "fancy design" means to Cody → Cody (Q12).
### Q11 – How tax works (in progress)
- Asked: how should the tax box work? Options: (1) typed dollar amount, tip on pre-tax bill, (2) typed dollar amount, tip on bill plus tax, (3) typed percent.
- Confirmed (Cody's words): "I think you're misunderstanding. I don't want to input the tax. I'm saying the tax should already be there as a part of the calculator. That's what I meant."
- Supersedes the Q10 reading "tax as a separate box the user types into": Cody does NOT want to type the tax.
- Open: what "already there" means: the page works the tax out itself from a built-in rate, or the bill typed in already includes tax → Cody (asked again as Q11b). Architect must not guess.
- Confirmed (Q11b): Cody answered "1" = the page works out the tax itself. The user types the bill before tax; the page adds tax at a built-in rate and shows it on its own line. The user never types the tax.
- Open: which tax rate to build in → Cody (he answered "1" without giving a rate; architect must not pick one). Is the tip worked out before or after tax → Cody.
- Confirmed (Q11c, Cody's words): "percent. pick whatever you want" = Cody delegated the rate to the architect.
- Architect's pick under that delegation: 8.25%. It is an arbitrary demo rate, not any real city's rate (none was looked up). Chosen because a fractional rate produces part-cent tax amounts, which gives the tester real rounding cases. The page labels the line with the rate, e.g. "Tax (8.25%)". Cody can change it at plan review.
- Open: is the tip worked out before or after tax → Cody (Q11d). How the tax amount itself is rounded → architect proposes in PLAN.md, Cody approves.
### Process change (Cody, during Q11d)
- Confirmed (Cody's words): "Is it possible without screwing up this process that you ask me more than one question at a time? I really just want to wrap this thing up."
- Effect: remaining questions are asked as one batch (A to F). Each answer is still saved separately. Q11d was not answered and is re-asked as A.
### Batch A to F (answered in one message)
- A, tip and tax. Confirmed: "tip is After Tax" = tip is worked out on bill plus tax. Supersedes the architect's suggestion (before tax). Example: bill $100.00, tax $8.25, tip 20% → tip $21.65, total $129.90.
- B, design. Confirmed (Cody's words): "I do want you to find whatever design library you can find on, you know, the internet. I just don't want to be completely boring." "you pick the design, you pick the elements, but it should look like a very expensive calculator." "nothing is flat." "Potentially there's even animations as long as it's still functional." Reason: "I build a lot of things that are going to have design elements. Landing pages, lead magnets, ebooks, quiz funnels... I need to see if this thing can actually code it or not." Supersedes the architect's "plain CSS, no design libraries" suggestion. A design library is allowed; architect picks design and elements.
- C, one-way doors. Confirmed: "I agree with everything in C" = making the repo public, switching GitHub Pages on, merging to main.
- D, card count. Confirmed: architect decides ("You have to tell me... Whatever the code is telling you to do, that's what we should do"). The 3-or-4 limit from the opening request is SUPERSEDED.
- E, names. Confirmed: architect picks ("I don't care about names, whatever you want to put").
- F, done. Confirmed: the suggested definition is clear; architect to add design-related checks now that design is in scope.
- NEW, repo layout. Confirmed (Cody's words): "I'm going to do a couple of different test projects inside of this repo, let's create a parent folder called projects or test projects. And then inside of that, we'll have a separate folder for each one of these test projects." And: "we need to have some sort of folder structure and schema set up for like where and how folders are created, where assets are moved to like the entire organization of everything. So there's not just random files put wherever they want to be put."
- Open: parent folder name (Cody offered "projects" or "test projects") → architect proposes in PLAN.md. Which design library, and proof it works here → architect to verify. Exact folder rules → architect proposes, Cody approves.

### Architect checks before drafting (2026-12-10)
- Design library: anime.js 5.0.1, MIT licence (from `npm view` and the file header). Its single file `anime.umd.min.js` (131 KB) was copied to a local folder, loaded by script tag from `file://`, and ran an animation in the Playwright browser (`1 passed`, final transform `matrix(1, 0, 0, 1, 200, 0)`). Also looked at: gsap 3.15.1 (own "no charge" licence, not MIT) and motion 15.0.2 (MIT); not probed.
- Guardrail hooks read: the architect may push to main only `PLAN.md`, `AGENTS.md`, `CLAUDE.md`, `decisions/`, `planning/` at the repo root. Not `FEATURES.md`, `.gitignore`, `.nojekyll` or anything under `projects/`; those arrive through cards and the pull request.
- Tester guardrail's built-in pattern already matches `projects/<name>/tests/...`, so no `.hermes-test-paths` file is needed.
- Worked examples for the maths computed with a throwaway script (table in PLAN.md).
- Draft `PLAN.md` written at the repo root, status draft, not committed.
- Architect's own choices in the draft (not from Cody; he approves or changes them at lock): parent folder name `projects/`; folder rules; live results with no Calculate button; starting state (18% selected, 1 person); input limits and message wording; design direction "luxury instrument"; system fonts; 5 work cards plus 2 approval cards; names.

### Folder rules are team-wide (Cody, after the draft)
- Confirmed (Cody's words): "this should be a part of this entire process, not just this one project. Like whatever design that we come up for the folders and where new folders should be created, assets to be moved. Like this thing needs to be super, super organized. We just want to use that with every single project that we do." He asked whether another agent is needed to do it.
- Architect check (2026-12-10): the team rules live in `/opt/data/repos/hermes-coding-team` (remote `lionheart-rhinehart/hermes-coding-team`). All three agents' `coding-team-playbook` skill folders are symlinks into that repo, so one edit there reaches architect, coder and tester. The pre-push hook does not let the architect push `skills/`, `templates/` or `hooks/` to main in that repo.
- Open: written standard only, or also an automatic check that rejects misplaced files → Cody. How the change reaches main in the team repo (pull request Cody merges, or the default agent) → Cody.

### Strictness, timing, and Cody's existing structure (2026-12-10)
- Confirmed (Cody's words): "it's got to be super strict where folders and files are put, like this organization has to stay." "We can't just say no to the organization."
- Confirmed (timing, Cody's words): "I really just want to keep going, I want to test this thing first before we get the nitty gritty, like we can come back and change stuff later." "we should maybe talk about that before we actually put it in place" (the team-wide hierarchy). = the pilot goes ahead now with its own folder rules; the team-wide standard is a separate later conversation, not put in place yet.
- Cody pointed at his `clients` repo as well organised and `the-kraken` as "an absolute mess" he is afraid to touch.
- Architect look at `lionheart-rhinehart/clients` (read-only, via `gh`, 2026-12-10): root has `CLIENTS-STRUCTURE.md` whose header is machine-readable (`root_allow`, `root_dirs_allow`, `forbidden_dirs_at_root`, `client_dirs`, `project_dirs`, `delete_patterns`, size limits), followed by plain-language "Where things go" / "Where things do NOT go" / "How to find something". Layout: `<client-slug>/01-brand, 02-projects, 03-research, 04-testimonials-proof, 99-archive`; each project has `1-brief, 2-source, 3-wip, 4-final, 5-superseded`. Skeletons in `_templates/__CLIENT_SKELETON__/`. A `.githooks/pre-commit` exists (not read). `the-kraken` was not opened.
- Suggested (for the later team-wide conversation, not agreed): reuse Cody's own pattern for code repos: one `<REPO>-STRUCTURE.md` per repo with an allow-list header, a skeleton, and a hook that rejects files outside it.
- Architect's addition to this pilot (in PLAN.md draft, Cody approves at lock): every work card carries a layout check as an acceptance criterion: a command that lists any tracked file outside the allowed folders and must print nothing. The tester runs it. This gives a strict, automatic check now without building the team-wide hook.

### Lock (2026-12-10)
- Asked: approve the drafted PLAN.md, including the architect's own choices listed above, or say what to change.
- Confirmed: Cody said "locked". PLAN.md is locked as drafted.
- Architect checks at lock: layout-check command tested against sample paths (6 bad paths listed, 4 good paths passed, current repo clean). Kanban docs read: a child card receives its parents' completion summary and metadata. NOT verified: whether a card's worktree starts from the previous card's branch, so each card is told to fetch and merge its parent's branch itself.
- Open: none blocking. Team-wide folder standard stays a later session.

### After lock: repo made public and Pages switched on early (2026-12-10)
- Cody sent a screenshot of the repo's GitHub Pages settings: Source "Deploy from a branch", branch `main`, folder `/ (root)`.
- Architect check: `gh api` reports `private: false`, `has_pages: true`. `https://lionheart-rhinehart.github.io/team-pilot/` returns 200 (404 for the first minute). So two of the three one-way doors are already done by Cody, ahead of the planned order (they were planned for after the merge).
- Architect check: secrets scan over the full history of main and risky-filename scan: no hits. Only branch on origin is `main`.
- Consequence: every card branch the coder pushes is public from now on. The secrets check on the pull-request card still runs before merge. The publishing approval card now only waits for Cody's merge.
- PLAN.md not changed: scope is the same; only the order of Cody's own steps changed.

## Open items
- LATER (after the pilot): team-wide folder standard and automatic check, modelled on `CLIENTS-STRUCTURE.md`; includes a look at `the-kraken` → Cody + architect, separate planning session.
- RESOLVED in draft, awaiting lock: design library (anime.js 5.0.1), folder rules and parent folder name (`projects/`), validation rules and wording, card count.
- RESOLVED: tip is worked out after tax (batch A).
- RESOLVED: "fancy design" = expensive-looking, nothing flat, animations allowed, design library allowed, architect picks (batch B).
- Design library choice and proof it works on this machine → architect.
- Folder rules and parent folder name → architect proposes, Cody approves.
- RESOLVED: built-in tax rate = 8.25%, arbitrary demo rate picked by architect at Cody's request (Q11c).
- Tip worked out before or after tax → Cody.
- What "fancy design" means (Q12) → Cody.
- RESOLVED: GitHub plan of `lionheart-rhinehart` = Free (Cody, Q8).
- RESOLVED: publish → yes, repo goes public (Cody, Q9).
- Exact validation rules and message wording (from Q3) → architect proposes in PLAN.md, Cody approves.
