# Contributing to BloomWish

Contributions are welcome. Please keep the site easy to host and free of paid services.

## Guidelines
- Add what people type with `textContent`, never as HTML.
- The site must keep working on plain static hosting, and without any shortener. `_worker.js` stays optional. No analytics, sign-in or API keys.
- Keep `PRIVACY.md` true when links or storage change.
- Do not change the lists, primer or numbers in `js/links.js`: links people already sent depend on them.
- Keep pictures small: WebP, and no larger than they are shown on a phone with a sharp screen.
- Try a wish link in a private browser window, on a phone size, with the keyboard, and with reduced motion on.
- After changing the butterfly flight, fly it once on a phone and once with the keyboard. `js/flight.js` knows nothing about drawing and `js/flight-view.js` nothing about rules; please keep it so.
- Run the tests: `for t in tests/test-*.js; do node "$t"; done`
