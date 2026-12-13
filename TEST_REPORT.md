# BloomWish — Music, Palette & Typography Update Test Report

## Automated checks passed

- JavaScript syntax checks passed for `js/wish-maker.js`, `js/main.js`, and the unchanged `js/game.js`.
- Wish-link tests passed for Unicode, multiline messages, v1/v2 backward compatibility, all 15 predefined occasions, custom occasions, 8 flowers, 7 colour palettes, and 5 font pairings.
- Audio-track tests passed: all 16 occasion keys have their own distinct original note sequence, plus accompaniment (harmony and bass).
- Personalization UI tests passed: palette/font controls, live-preview hooks, and share-link fields are present.
- HTML validation passed: 96 unique IDs and all local script/stylesheet references resolve.
- CSS parser reported zero top-level parse errors.
- ZIP integrity checks passed for both delivery packages.

## Music behaviour

- Music is opt-in and starts only after the visitor presses the sound control, respecting browser autoplay restrictions.
- Anniversary, wedding, engagement, Valentine's Day, graduation, friendship, Mother's Day, Father's Day, new baby, congratulations, thank-you, Eid, New Year, just-because, custom occasions, and birthdays each map to an original generated instrumental.
- If a different wish is loaded while music is enabled, the soundtrack switches to the new occasion.
- The sound button's accessible label reflects the selected occasion.

## Personalization behaviour

- The selected colour palette is independent of the selected flower.
- Palette and font choices are serialized into the share URL and restored when the link is opened.
- Older v1/v2 wish links remain readable and default to Occasion default palette + Editorial typography.
- The selected font pairing is applied to the generated page and live preview.

## Not yet verified

Full interactive browser QA and physical Android/iPhone playback testing remain outstanding. The headless browser process did not complete in this build environment, so this report does not claim device-level audio or visual testing.
