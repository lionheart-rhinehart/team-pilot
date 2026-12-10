# Decision log

Append-only. Newest at the bottom. Never edit past entries; supersede them with a new entry.

| Date | Decision | Why | Decided by |
|---|---|---|---|
| 2026-12-10 | Calculator: even split, tip buttons 15/18/20% plus custom tip, tax auto-added at a built-in 8.25% on its own line, tip worked out on bill plus tax, each share rounded up to the next cent with the extra shown. | Cody's answers Q1, Q2, Q11 and batch A. 8.25% is an arbitrary demo rate. | Cody (rate picked by architect at his request) |
| 2026-12-10 | Tests: Node's built-in runner for the maths plus Playwright 1.65.2 browser tests; browser stored in /opt/data/playwright-browsers. | Cody chose both (Q4, Q5). The machine's default browser folder is read-only. | Cody |
| 2026-12-10 | Design: expensive-looking, nothing flat, animations allowed; hand-written CSS plus anime.js 5.0.1 copied into vendor/. | Cody wants to see whether the team can code design (batch B). anime.js is MIT and was proven to load and animate on this machine. | Cody (direction), architect (library and look) |
| 2026-12-10 | Publish with GitHub Pages; team-pilot becomes public. | The account is on GitHub Free, where Pages needs a public repo. Publishing also exercises the one-way-door approval (Q6, Q8, Q9). | Cody |
| 2026-12-10 | One-way doors for this repo: making the repo public, switching GitHub Pages on, merging to main. | They cannot be quietly undone (batch C). | Cody |
| 2026-12-10 | Repo layout: each test project lives in projects/<name>/ under written folder rules, with a layout check on every work card. | Cody wants strict organisation and several test projects in one repo. | Cody (requirement), architect (exact rules) |
| 2026-12-10 | Team-wide folder standard is deferred to a separate planning session after the pilot, modelled on CLIENTS-STRUCTURE.md. | Cody wants to test the team first and talk the hierarchy through before putting it in place. | Cody |
| 2026-12-10 | Card set: 5 work cards plus 2 approval cards. Supersedes the 3-or-4 limit in the opening request. | Scope grew (design, publishing, folders); Cody told the architect to decide (batch D). | Architect, delegated by Cody |
| 2026-12-10 | PLAN.md locked. | Cody said "locked". | Cody |
| 2026-12-10 | team-pilot made public and GitHub Pages switched on (main, root) before the build, instead of after the merge. | Cody did both himself while asking how; verified by the architect (public, Pages on, site answers, no secrets in history). | Cody |
