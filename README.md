# BloomWish — Make Someone's Day Bloom 🌸

BloomWish is a free, open-source special-day website builder. Anyone can choose an occasion (birthday, anniversary, wedding, graduation and more), enter a recipient, sender and personal message, select a favourite flower, then create a personalized celebration page and share it with a link.

## What it does

- Personalization fields: **To**, **From**, **Occasion**, **Your message**, and **Favourite flower**.
- Occasion templates for birthdays, anniversaries, weddings, engagements, Valentine's Day, graduations, Friendship Day, Mother's Day, Father's Day, new babies, congratulations, thank-you notes, Eid, New Year, just-because wishes and custom special days.
- Occasion-specific headlines, card labels, page copy, palettes and original suggested messages. Anniversary pages use a romantic rose-toned palette and sweet relationship-focused quotes.
- Eight flower-driven visual themes: Sunflower, Rose, Tulip, Lily, Lavender, Daisy, Cherry Blossom and Hydrangea.
- Live preview while the wish is being created.
- Personalized celebration page with an animated card, occasion-specific quote moment (or birthday cake and twelve interactive candles), sound toggle and the original-style side-scrolling flower runner.
- Live occasion and flower preview; rotating occasion-specific quote suggestions with one-click insertion.
- Shareable links generated entirely in the browser. New v3 links include occasion, palette and font metadata; existing v1/v2 links remain compatible.
- Infinite seed milestones in the game: first at 20, then 100, 150, 200, 250 and every 50 seeds after that. Milestones celebrate without ending the run.
- Best score stored locally per recipient in the visitor's browser.
- Mobile-friendly and desktop-friendly. No account, database, backend, API key, payment or build process.

## How sharing works

BloomWish serializes the occasion and personalization fields into a compact Base64URL payload in the URL hash (`#wish=...`). GitHub Pages serves the same static files for every visitor. The browser reads the hash and renders the personalized page.

**Privacy note:** BloomWish does not upload or store wish details on a server. However, the share URL contains the names and message. Anyone who receives the link can read them, and the link may be visible in browser history or messaging apps. Do not put sensitive or private information in a wish.

## Run the automated checks

With Node.js installed:

```bash
node tests/test-wish-links.js
node tests/test-audio-tracks.js
node tests/test-personalization-ui.js
```

## Run locally

Use any static server, for example:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Publish free with GitHub Pages

1. Create a new **public** GitHub repository, for example `bloomwish`.
2. Upload the contents of this folder to the repository root (not the ZIP itself and not an extra nested folder).
3. In GitHub, open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Choose branch `main` and folder `/ (root)`, then save.
6. Wait for the Pages deployment and open the URL GitHub provides.
7. Create a test wish and open the generated link in a private/incognito browser window to verify sharing.

No paid hosting or domain is required. GitHub Pages provides free static hosting for public repositories subject to GitHub's current plan and usage rules.

## Project structure

```text
BloomWish/
├── index.html
├── styles.css
├── js/
│   ├── wish-maker.js   # builder, share links, themes and personalization
│   ├── main.js         # card, candles, ambient effects and audio
│   └── game.js         # classic side-scrolling runner and infinite milestones
├── README.md
├── LICENSE
├── PRIVACY.md
├── DEPLOYMENT_GUIDE.txt
├── CONTRIBUTING.md
├── tests/
│   ├── test-wish-links.js
│   ├── test-audio-tracks.js
│   └── test-personalization-ui.js
├── DESIGN_NOTES.md
├── CHANGELOG.md
└── TEST_REPORT.md
```

## Customize

- Add or edit flowers in `FLOWERS` inside `js/wish-maker.js`.
- Add or edit occasion templates and suggested copy in `OCCASIONS` inside `js/wish-maker.js`.
- Theme colors are applied as CSS custom properties. Visitors can choose Occasion default, Golden & Royal Red, Black & Emerald, Blush & Champagne, Midnight & Lavender, Ocean & Silver, or Terracotta & Olive.
- Font pairings are Editorial, Romantic, Modern, Classic, and Playful.
- The selected palette and font are included in the generated share link.
- Flower artwork is generated as SVG in the browser; no external flower image downloads are required.
- Occasion palettes provide the default mood; a visitor-selected palette overrides those colours. The selected flower continues to control the floral artwork independently.
- The mini-game's flower-head palette is in `FLOWER_PALETTES` inside `js/game.js`.

## License

MIT. See `LICENSE`.


## Personalization options (latest update)

- **Occasion-specific music:** Every occasion now has its own original Web Audio instrumental. Music starts only after the visitor presses the sound control (browser autoplay policies are respected). Anniversary, wedding, Valentine’s Day, graduation, Eid and the other occasion types no longer reuse the birthday melody.
- **Independent colour palettes:** Choose Occasion default, Golden & Royal Red, Black & Emerald, Blush & Champagne, Midnight & Lavender, Ocean & Silver, or Terracotta & Olive. Palette selection is independent of the favourite flower.
- **Font pairings:** Editorial, Romantic, Modern, Classic and Playful. The selected font pairing applies to the generated celebration page.
- **Share links:** Palette and font preferences are encoded into the wish link. Older v1/v2 links remain valid and fall back to Occasion default + Editorial defaults.

All music is generated from original note sequences using the Web Audio API; no commercial recordings or copyrighted songs are bundled.
