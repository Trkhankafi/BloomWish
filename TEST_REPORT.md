# BloomWish test report — occasion templates update

## Automated checks completed

- `node --check js/wish-maker.js` — passed.
- `node --check js/main.js` — passed.
- `node --check js/game.js` — passed.
- `node tests/test-wish-links.js` — passed. Covers Unicode names, emoji, multiline messages, required-field validation, unknown-flower fallback, all 15 predefined occasion IDs, custom occasion names, and v1 birthday-link compatibility.
- HTML ID audit — 91 IDs; no duplicates.
- Local script and stylesheet reference audit — passed; no missing local references.
- CSS parser audit — 0 top-level parse errors.
- ZIP integrity check — passed.

## Browser testing limitation

A full interactive browser session and rendered screenshot could not be completed in this container: the installed headless Chromium process did not finish starting. Therefore, this report does not claim that the new occasion flows have been visually verified on a real browser or Android/iPhone device.

## Manual checks after deployment

1. Select Birthday and confirm the cake, twelve candles and birthday copy remain visible.
2. Select Anniversary and confirm the rose-toned palette, romantic wording, quote suggestions and non-birthday quote card appear; the birthday cake/candles should be hidden.
3. Use **Another idea** to cycle through anniversary quotes, then **Use this quote** to place one into the message field.
4. Test Wedding, Engagement, Valentine's Day, Graduation, Friendship Day, Mother's Day, Father's Day, New Baby, Congratulations, Thank You, Eid, New Year and Just Because.
5. Select Other special day, enter a custom occasion name, and confirm it appears in the preview and generated page.
6. Generate a link and open it in a private/incognito browser; confirm occasion, flower, recipient, sender and message persist.
7. Open an older v1 birthday link and confirm it still renders as a birthday page.
8. Confirm the flower artwork still follows the selected flower while the occasion controls the overall palette and copy.
9. Test the page, card, sound and game on Android and desktop.
