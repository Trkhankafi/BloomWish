# BloomWish test report

## Checks completed in this build

- `node --check js/wish-maker.js` — passed.
- `node --check js/main.js` — passed.
- `node --check js/game.js` — passed.
- `node tests/test-wish-links.js` — passed. Covers Unicode names, emoji, multi-line messages, validation, unknown-flower fallback and all eight theme IDs.
- HTML ID audit — 77 unique IDs; no duplicates.
- Local script and stylesheet reference audit — passed.
- CSS parser audit — 0 top-level parse errors.
- Source audit — no Farhana/Kafi-specific names remain in the generic public site source.
- ZIP integrity check — passed.

## Browser testing limitation

A full interactive Chromium run and real-device screenshot could not be completed in this build environment because browser navigation was blocked by its administrator policy. The source package therefore does not claim that physical Android/iPhone rendering has been verified.

## Manual checks after deployment

1. Create a wish with each of the eight flower themes.
2. Test accented characters, emoji and multi-line messages.
3. Copy/share the generated link and open it in a private/incognito browser.
4. Confirm the recipient name, sender, message, floral artwork and theme load correctly.
5. Open the card and extinguish all twelve candles.
6. Launch the flower runner; test jump, slide, collisions, pause and restart.
7. Verify milestone celebrations at 20, 100, 150, 200, 250 and later thresholds do not end the run.
8. Test mobile layout on an actual Android phone and desktop layout in a desktop browser.
