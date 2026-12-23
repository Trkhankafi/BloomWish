# How the pictures are made

Everything in `img/` comes from these scripts. Nothing is a photo or bought art.

You need Python 3.13, a C compiler, and about 2 GB of space.

```bash
cd tools/pictures
python -m venv env && ./env/bin/pip install bpy==5.3.1 pillow scipy opencv-python-headless
```

| Script | Makes |
| --- | --- |
| `kit.py` | shared: petals, leaves, stems, materials, light |
| `sunflower.py`, `rose.py`, ... | one flower each: `build(b, seed)`, where `b` goes from 0 (bud) to 1 (open) |
| `bake.py rose 0,1,2` | three plants of a flower, and 14 frames of each one opening |
| `cuts.py all raw/cuts` | cut flowers for the packet, the letter and the buttons |
| `icons.py all raw/icons 56 288` | the 16 occasion pictures |
| `cake.py raw/cake.png 80` | the cake |
| `grass.py strip raw/grass.png 40`, `grass.py turf raw/turf.png 40` | grass and lawn |
| `wings.py` | butterfly wings |
| `night.py` | stars and moon |
| `cloud.c`, `clouds.py` | clouds |
| `pack.py`, `pack.py fields`, `pack.py objects` | shrinks it all into `img/` and writes `js/pictures.js` |

A flower takes about 6 minutes on two processor cores. No graphics card needed.

## The butterfly flight

| Script | Makes |
| --- | --- |
| `flight.py cane 0 raw/cane0.png 120 1.1` | a thorny cane (also 1 and 2). The same with `bare` at the end, as `raw/cane0-bare.png`: the part that can be hit |
| `flight.py branch 0 raw/branch0.png 120 1.1` | a hanging branch (also 1 and 2) |
| `flight.py stalk 0 raw/stalk0.png 90 1.1` | a dry stalk that holds a web |
| `flight.py wasp 0 raw/wasp0.png 160` | the wasp. In the same way `body`, `puff` and `floater` (one flying seed) |
| `treeline.py 1 raw/treeline1.png 20`, `treeline.py 4 raw/treeline2.png 20` | two rows of trees, each with about 700,000 leaves |
| `panorama.c` | the sky: clouds of noise with light marched through them. The first lines show how to run it |
| `flight_paint.py` | the web with dew on it, and the wing of the wasp |
| `wings_close.py` | the four butterflies close up, upper and lower side |
| `pack_flight.py` | puts far things out of focus, shrinks it all into `img/flight/` and adds the sizes to `js/pictures.js`. Run it after `pack.py` |

`img/flight/poster-*.webp` are pictures of the game itself.

## A new flower

1. Copy the script of a similar flower and change its petals. Try it with `python shot.py myflower test.png --view Standard`.
2. Add it to `FL` in `pack.py` and to `cuts.py`, then run `bake.py`, `cuts.py` and `pack.py`.
3. Add it to `js/choices.js` and at the end of the flower list in `js/links.js`.
4. Add its name and a fact or two to `js/flight.js`, and a still picture `img/flight/poster-myflower.webp` (900 x 562).
