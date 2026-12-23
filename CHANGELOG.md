# Changelog

## 2.2.0: be the butterfly
- The flower run is now a butterfly flight that looks like a nature film. Hold to fly up, let go to glide down.
- The meadow is made of the flower of the wish, with real-looking trees and clouds behind it. Morning turns into golden hour, dusk, night and dawn. At night the butterfly glows and leaves a trail of light.
- Four butterflies to choose from: monarch, blue morpho, violet swallowtail, rose sunset.
- Nectar drops, flowers to visit, thorny canes, branches, dew webs that stretch and tear, wasps. A soap bubble takes one bump, a breeze brings nectar, a blue flame burns through everything.
- When the hearts are gone, the butterfly rests on a flower and tells something about it.
- New sounds: breeze, birds in the morning, crickets at night. The tune steps back while flying.
- Works with finger, mouse and keyboard, on phones held either way. Slow devices get fewer effects. Without WebGL there is a still picture and a message.
- `js/game.js`, `js/game-art.js` and `js/flowers.js` are gone.

## 2.1.1
- Light trails of the night butterflies and the blue flame look the same on every screen. On fast screens (120 Hz and up) they were burning out to white.

## 2.1.0: real flowers, butterflies, day into night
- All 8 flowers now look real. They grow from bud to bloom when the seed packet is opened.
- The garden has depth, wind, real grass, clouds, sun, moon and stars.
- Day turns into night on the way down the wish page.
- Four kinds of butterflies: real ones, ink on the letter, a blue flame from the candles, and light trails at night.
- Every occasion is a picture button at the top of the page, so nothing is hidden in the sentence any more.
- A cream cake with the chosen flower on it. When the last candle goes out, it gets dark and the wish flies away.
- Candles in the back row are easy to put out.
- New pictures are made by the scripts in `tools/pictures`. Links people already sent still open.

## 2.0.0: new look and short links
- New design for the whole site: a living garden, flat colour skies, one-screen wish maker, seed packet opening. The wish page went from about 9,500 to 4,200 pixels tall, and the letter is now the second screen.
- Short links such as `is.gd/8f1bHO`, made by the free is.gd shortener. No key, no setup.
- Optional: your own short links such as `your-site.pages.dev/k7Qm2xR` with `_worker.js` on Cloudflare Pages (free). See `DEPLOYMENT_GUIDE.txt`.
- When no shortener answers, links are still about four times shorter than before. Bangla messages gain the most.
- After making a wish you get the link with Copy, WhatsApp and "See it open" buttons.
- With your own short links, chat apps show who the wish is for.
- Bangla letters are now shown in a matching font instead of the device's own.
- Fixed: "Open your birthday card" on a shared wish threw the reader out to the wish maker.
- Fixed: letters such as g, y and p were cut off in headings.
- Candles can be blown out by swiping across them, and are large enough to tap on a phone.
- Links from earlier versions still open.
- `motion.css`, `redesign.css`, `js/motion.js` and `js/scroll-fx.js` are gone; `styles.css` is one clean file.

## 1.0.0 — BloomWish public builder
- Added a free no-sign-up wish creator with To, From, message and favourite flower fields.
- Added eight flower-based visual themes and live preview.
- Added browser-only share links using a Base64URL URL fragment.
- Personalized the birthday card, signature, hero, floral artwork and finale from the link.
- Reused the existing interactive birthday experience and classic side-scrolling runner.
- Kept the infinite milestone progression: 20, 100, 150, 200, 250 and onward.
- Added privacy, MIT license and GitHub Pages deployment documentation.

## Occasion templates update
- Added a celebration selector for birthdays, anniversaries, weddings, engagements, Valentine's Day, graduations, friendship, Mother's/Father's Day, new baby, congratulations, thank-you, Eid, New Year, just-because and custom occasions.
- Added occasion-specific palettes, page copy, card labels and original suggested messages.
- Anniversary selection applies a romantic rose-toned palette and sweet, relationship-focused quotes.
- Added custom occasion naming, live preview and a rotating suggested-quote picker.
- Upgraded share payloads to v2 while retaining compatibility with existing v1 birthday links.
- Non-birthday pages show an occasion quote moment instead of birthday cake/candles.


## Personalization update — occasion music, palettes and fonts

- Fixed the shared background music bug: the sound control now selects a distinct original instrumental for each occasion.
- Added independent colour palette selection, including Golden & Royal Red and Black & Emerald.
- Added five font pairings with live preview.
- Extended share-link data to preserve palette and typography while maintaining v1/v2 compatibility.
- Music remains opt-in and does not autoplay.

## Music, colour palette and typography update

- Replaced the single shared background melody with 16 original occasion-specific Web Audio instrumentals.
- Fixed anniversary music: Anniversary now plays its own gentle romantic melody rather than the birthday track.
- Added original soundtracks for every predefined occasion and the custom occasion option.
- Music changes automatically when a different personalized wish is loaded while sound is enabled; music remains opt-in.
- Added seven independent colour palettes: Occasion default, Golden & Royal Red, Black & Emerald, Blush & Champagne, Midnight & Lavender, Ocean & Silver, and Terracotta & Olive.
- Added five font pairings: Editorial, Romantic, Modern, Classic, and Playful.
- Saved palette and typography choices in share links while retaining v1/v2 link compatibility.
