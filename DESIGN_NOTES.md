# BloomWish design notes

## Product direction
A premium, simple birthday template builder inspired by the original Farhana birthday experience. The builder is a separate public-facing entry point; a generated share link opens the immersive birthday page.

## User flow
1. Fill To, From and Your message.
2. Choose one of eight favourite flowers.
3. Preview the themed wish card live.
4. Create a shareable URL.
5. Share it; the recipient sees the personalized birthday page.

## Theme system
Each flower theme defines accent colors, dark background colors, paper colors, glow, petal palette, flower glyph and SVG petal geometry. The browser applies these as CSS variables and regenerates the flower artwork. The runner's flower character uses the selected petal palette too.

## Technical architecture
Vanilla HTML, CSS and JavaScript. The payload is encoded into a URL hash, so each generated wish is self-contained and can be hosted on GitHub Pages without server-side storage. Names and messages are assigned with textContent. The share payload is length-limited and the flower id is allowlisted.

## Scope
The original Farhana repository is not overwritten. BloomWish is packaged as a separate repository so the personal site remains intact.
