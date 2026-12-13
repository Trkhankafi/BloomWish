# BloomWish design notes

## Product direction
A premium, simple special-day template builder inspired by the original Farhana birthday experience. Visitors choose an occasion and favourite flower; a generated share link opens an occasion-specific celebration page. Birthday pages retain the cake and candle interaction, while non-birthday pages show a themed quote moment.

## User flow
1. Fill To and From.
2. Choose an occasion, or name a custom special day.
3. Write a message or cycle through occasion-specific suggested quotes and insert one.
4. Choose one of eight favourite flowers.
5. Preview the occasion palette, flower artwork and wish card live.
6. Create a shareable URL.
7. Share it; the recipient sees the personalized special-day page.

## Theme system
Each flower theme defines accent colors, dark background colors, paper colors, glow, petal palette, flower glyph and SVG petal geometry. The browser applies these as CSS variables and regenerates the flower artwork. Occasion palettes are layered over the flower palette: the flower selection controls the floral illustration, while the occasion selection controls the overall mood, headings, card labels and suggested copy. The runner's flower character uses the selected petal palette too.

## Technical architecture
Vanilla HTML, CSS and JavaScript. The payload is encoded into a URL hash, so each generated wish is self-contained and can be hosted on GitHub Pages without server-side storage. Names and messages are assigned with textContent. The share payload is length-limited and the flower id is allowlisted.

## Scope
The original Farhana repository is not overwritten. BloomWish is packaged as a separate repository so the personal site remains intact.


## User-selected visual styling and occasion music

The selected flower controls floral artwork. The selected occasion provides the default page mood and its own original music. Visitors may override the occasion colours with one of seven curated palettes and select one of five font pairings. These settings are serialized into the share URL so the recipient sees the creator's chosen styling. Background music is generated locally through the Web Audio API, remains opt-in, and changes when the selected occasion changes.
