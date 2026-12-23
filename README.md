# BloomWish 🌸

Send someone a wish that blooms. Write a message, pick a flower and share the link. They tear open a seed packet, a garden grows and their name comes up behind it.

Free, open source, no account needed. Plain HTML, CSS and JavaScript with no build step.

## What it does

- **One screen to make a wish.** Pick the occasion from the pictures on top, then fill in the sentence: "A birthday wish for ___ from ___". The page changes colour and the garden regrows as you choose.
- **16 occasions**: birthday, anniversary, wedding, engagement, Valentine's Day, graduation, Friendship Day, Mother's Day, Father's Day, new baby, congratulations, thank you, Eid, New Year, just because, and one you name yourself.
- **8 flowers that look real**, from bud to bloom, in a meadow that moves with the wind. 7 colour sets, 5 kinds of lettering. Bangla and English both look right in all of them.
- **Butterflies with a place of their own**: real-looking ones by day, an ink one on the letter, a blue flame that rises when the candles go out, and ones that leave trails of light at night.
- **Music**: a tune for every occasion, four calm ones, or a YouTube song.
- **For the person who opens it**: the seed packet, their name in the garden, your letter on the grass, a cake with twelve candles to blow out at dusk (or a thought, for other occasions), a butterfly flight through the flowers, and the garden at night.
- **Be the butterfly**: a small game that looks like a film. Hold to fly up, let go to glide. Drink nectar, visit the flowers, keep away from thorns, branches, webs and wasps, while the morning turns into night. Four butterflies to choose from, and they glow in the dark.

## Links

A wish is packed into a link that needs no server. That link is then made short:

| | Link looks like | Who keeps a copy of the wish |
| --- | --- | --- |
| Normal, on any host | `is.gd/8f1bHO` | [is.gd](https://is.gd), a free public shortener |
| Your own short links, on Cloudflare Pages (optional) | `your-site.pages.dev/k7Qm2xR` | you |
| When neither answers | `your-site/#4EAoA000GNSzvh...` (about 110 characters) | nobody |

is.gd needs no key and no setup. To do without it, set `SHORTENER` to `''` in `js/links.js`.

Links made with earlier versions (`#wish=...`) still open. See `DEPLOYMENT_GUIDE.txt` to put the site online.

## Run it on your computer

```bash
python -m http.server 8000                            # links stay long on your own computer
npx wrangler pages dev . --kv WISHES                  # with your own short links
```

Open it through a server as above. From a file on disk everything works except the butterfly flight, because browsers do not let such a page use its pictures in WebGL.

## Check it

```bash
for t in tests/test-*.js; do node "$t"; done
```

## Files

```text
index.html          the page: making a wish, opening a wish, the game
styles.css          all styles
_worker.js          your own short links (only used on Cloudflare Pages)
_routes.json        which addresses go through _worker.js
js/choices.js       flowers, occasions, colours, lettering, music
js/wish-maker.js    the form, and showing a wish
js/links.js         packing a wish into a link, and making it short
js/garden.js        the meadow: flowers, grass, wind, day and night
js/butterflies.js   the butterflies
js/pictures.js      sizes of the pictures (made by tools/pictures)
js/main.js          music, candles, petals
js/music.js         the calm tunes
js/youtube.js       YouTube songs
js/flight.js        the butterfly flight: rules
js/flight-view.js   the butterfly flight: picture (WebGL)
js/flight-sound.js  the butterfly flight: sounds
img/                all pictures
tools/pictures/     the scripts that made them
```

## Change it

- Flowers, occasions, suggested messages, colours and lettering are all in `js/choices.js`.
- When you add one, also add its id at the **end** of the matching list in `js/links.js`. Never reorder those lists or change the text below them: links people already sent are read with them.
- A new flower also needs pictures. `tools/pictures/README.md` shows how they are made.
- The tests check that both files match and that words stay readable on every colour.

## Pictures

Every flower, butterfly, tree, cloud, cake and button picture was made for this site with the scripts in `tools/pictures` (Blender and Python). No photos or stock art. They are under the same license.

## License

MIT. See `LICENSE`.
