# Tip & Split Calculator: feature map

Every feature from the user's point of view, in the words the user would use. Write only what you have seen working; mark the rest `(unverified)`.

Plain look only so far; the luxury design is a later card. Test ids are the `data-testid` attributes in `index.html`.

| Feature (user's words) | Where it is in the app | How to get there | Code entry point | Real-use check |
|---|---|---|---|---|
| Tax, tip, total, each-person and extra maths (8.25% tax, tip on bill plus tax, share rounded up) | behind the results panel | `require('./src/calc.js')` in Node | `src/calc.js` `calculate()` | `npm run test:unit` (8 worked examples) |
| Input rules and messages for bill, custom tip and people | behind the three boxes | `require('./src/calc.js')` in Node | `src/calc.js` `parseBill()`, `parseTip()`, `parsePeople()` | `npm run test:unit` |
| Bill box (bill before tax, dollars; empty at first) | top of the calculator page | type in "Bill before tax ($)". Test id `bill-input`, message `bill-message` | `index.html`, `src/app.js` | `npm run test:browser` ("$100.00 / 20% / 4 people ...") |
| Tip buttons 15% / 18% / 20% (18% selected at first; the chosen one shows `aria-pressed="true"`) | under the bill box | press a button, or Tab to it and press Enter or Space. Test ids `tip-15`, `tip-18`, `tip-20`. Pressing one empties the custom box | `index.html`, `src/app.js` | `npm run test:browser` ("tip buttons and custom box") |
| Custom tip box (percent; typing unselects the buttons; emptied again it shows a message until a button is pressed; 0% allowed) | under the tip buttons | type in "Custom tip (%)". Test id `tip-custom`, message `tip-message` | `index.html`, `src/app.js` | `npm run test:browser` ("tip buttons and custom box") |
| Number of people (starts at 1; whole numbers 1 to 100) | below the tip | type in "Number of people". Test id `people-input`, message `people-message` | `index.html`, `src/app.js` | `npm run test:browser` |
| Results panel: Tax (8.25%), Tip, Total, Each person pays, Extra collected. Shows `$1,234.56`, or a dash (—) when blank. Updates as you type; no Calculate button. Each value also sits in `data-value` (e.g. `32.48`, empty when blank) | bottom of the page | type a valid bill. Test ids `result-tax`, `result-tip`, `result-total`, `result-each`, `result-extra` | `index.html`, `src/app.js` | `npm run test:browser` ("first-load state", "$100.00 / 20% / 4 people ...", "$100,000 / custom 100% ...") |
| Error messages next to bad boxes (red text, announced politely; the box gets `aria-invalid`; results go back to dashes). Shown only after the box is typed in or left | under each box | type a bad value, e.g. bill `abc` | `src/app.js` `update()`, text from `src/calc.js` | `npm run test:browser` ("messages: one test per rule") |
| Works with no outside requests, relative paths only | whole page | open the page and watch the network | `index.html` | `npm run test:browser` ("no outside requests") |

## Screens / areas
- Calculator page (`index.html`): bill box, tip buttons, custom tip box, people box, results panel.

## Words Cody uses
- "extra" = extra collected: what everyone's rounded-up shares add up to beyond the total.

## Look and motion ("luxury instrument")
- Dark graphite body with one brass accent; raised body, raised tip keys, recessed input wells, inset glass Results panel. No flat surfaces (every one has a box-shadow). Device fonts only.
- Tip keys press down 3 px when clicked; the chosen key stays lit in brass.
- "Each person pays" is the large hero number; all figures use tabular numerals.
- Result numbers roll to the new value (about 0.45 s). `data-value` is set first, at once. Changing inputs mid-roll heads to the newest value; an error ends on dashes.
- A bad box shakes once and its message slides in. Repeats never stack and the box ends where it started.
- The calculator eases into place once on load.
- anime.js 5.0.1 comes from `vendor/` (see `vendor/VENDOR.md`). If it fails to load, or `prefers-reduced-motion: reduce` is set, every change is instant and there is no movement.
- Focus ring is brass on every control. Checked at 390 px and 1440 px wide.
