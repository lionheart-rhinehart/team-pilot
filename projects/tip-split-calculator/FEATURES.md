# Tip & Split Calculator: feature map

Every feature from the user's point of view, in the words the user would use. Write only what you have seen working; mark the rest `(unverified)`.

| Feature (user's words) | Where it is in the app | How to get there | Code entry point | Real-use check |
|---|---|---|---|---|
| Tax, tip, total, each-person and extra maths (8.25% tax, tip on bill plus tax, share rounded up) | no page yet (maths only) | `require('./src/calc.js')` in Node | `src/calc.js` `calculate()` | `npm run test:unit` (8 worked examples) |
| Input rules and messages for bill, custom tip and people | no page yet (maths only) | `require('./src/calc.js')` in Node | `src/calc.js` `parseBill()`, `parseTip()`, `parsePeople()` | `npm run test:unit` |
| Bill box (not built yet) | page | (not built yet) | (not built yet) | (not built yet) |
| Tip buttons 15% / 18% / 20% and custom tip box (not built yet) | page | (not built yet) | (not built yet) | (not built yet) |
| Number of people (not built yet) | page | (not built yet) | (not built yet) | (not built yet) |
| Results display: tax, tip, total, each person pays, extra collected (not built yet) | page | (not built yet) | (not built yet) | (not built yet) |
| Error messages next to bad boxes (not built yet) | page | (not built yet) | (not built yet) | (not built yet) |

## Screens / areas
- Calculator page: (not built yet)

## Words Cody uses
- "extra" = extra collected: what everyone's rounded-up shares add up to beyond the total.
