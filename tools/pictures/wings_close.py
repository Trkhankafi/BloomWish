"""The four real butterflies close up, upper and lower side, for the flight game.
python wings_close.py [kind ...]"""
import os, sys
sys.argv, args = sys.argv[:1], sys.argv[1:]
from wings import *

_grain = np.random.default_rng(3).normal(0, 1, (h_, w_)).astype(np.float32)
GRAIN = blur(_grain, 1.5) * 3.2                                  # single scales
ROWS = noise(ang * 330, rad * 150, 5) * .6 + noise(ang * 150, rad * 420, 9) * .5   # scales lie in rows


def eyes(P):
    """Ring-shaped spots, as on the lower side of a morpho."""
    rgb = np.zeros((h_, w_, 3), np.float32); a = np.zeros((h_, w_), np.float32)
    for x, y, s in P:
        d = np.hypot((PX - x) * 1.1, PY - y) / s * (1 + .05 * noise(PX * 30, PY * 30, 3))
        c = ramp([(0, '#f6f0e4'), (.10, '#f6f0e4'), (.17, '#6d7fa8'), (.30, '#140d0a'), (.60, '#1b110b'), (.66, '#d9a441'), (.84, '#c98f35'), (.90, '#3a2517'), (1, '#4a3222')], d)
        m = 1 - sm(.96, 1.06, d); rgb = lerp(rgb, c, m); a = np.maximum(a, m)
    return rgb, a


def wing(kind, part, under):
    P, veins = (FORE, fore_veins()) if part == 'fore' else (HIND, hind_veins())
    lo, hi = (5, 13) if part == 'fore' else (3, 12)
    if kind == 'violet' and part == 'hind':
        P = [(.02, .04), (.22, .075), (.48, .085), (.70, .045), (.84, -.07), (.885, -.23), (.85, -.39), (.77, -.52), (.72, -.62), (.735, -.75), (.755, -.90), (.70, -.945), (.655, -.86), (.62, -.73), (.55, -.695), (.44, -.755), (.29, -.74), (.17, -.62), (.085, -.38), (.02, -.12)]
        lo, hi = 3, 18
    m = fill(scallop(P, .024 if part == 'hind' else .013, 15 if part == 'hind' else 11, lo, hi - 1))
    D = inside(m); outer = edge_part(P, lo, hi); Dm = dist_to([outer]); V = dist_to(veins)
    n1, n2 = fbm(PX * 5, PY * 5, 11), fbm(PX * 2.2 + 3, PY * 2.2, 17)
    t = rad + .06 * n1
    fore = part == 'fore'
    if kind == 'monarch':
        base = ramp([(0, '#a8440c'), (.25, '#d2640f'), (.6, '#e8801c'), (1, '#dd6d12')], t + .10 * n2)
        if under: base = lerp(base, ramp([(0, '#c9894a'), (.6, '#e2ad6a'), (1, '#e9bd80')] if fore else [(0, '#cf9f63'), (.6, '#e6c48d'), (1, '#ecd0a0')], t), np.full((h_, w_), .55 if fore else .86, np.float32))
        dark, band, vw = '#120a06', (.125 if fore else .105), .0150
    elif kind == 'morpho':
        base = ramp([(0, '#0a1b58'), (.2, '#1046b4'), (.5, '#1f78e6'), (.75, '#4aa6fb'), (1, '#86cdfb')], t + .05 * np.sin(ang * 9) + .08 * n2)
        dark, band, vw = '#08080f', (.15 if fore else .10), .0070
        if under:
            base = ramp([(0, '#3a2a1d'), (.35, '#5f4631'), (.7, '#7a5d42'), (1, '#55402d')], t + .16 * n2)
            wave = np.exp(-(((Dm - .17 - .02 * n1) / .012) ** 2)); base = lerp(base, lin('#c9b08a') * np.ones_like(base), wave * .75)
            wave = np.exp(-(((Dm - .055 - .01 * n1) / .009) ** 2)); base = lerp(base, lin('#b89a72') * np.ones_like(base), wave * .7)
            dark, band, vw = '#2a1c12', .022, .0060
    elif kind == 'violet':
        base = ramp([(0, '#46349c'), (.25, '#745cc9'), (.6, '#a693e6'), (1, '#bdabf2')], t + .08 * n2) if fore else ramp([(0, '#5242a8'), (.3, '#8494de'), (.7, '#acbaf0'), (1, '#bdabf2')], t + .08 * n2)
        if under: base = lerp(base, lin('#d8d3e6') * np.ones_like(base), np.full((h_, w_), .52, np.float32))
        dark, band, vw = '#150b1c', (.085 if fore else .055), .0085
    else:
        base = ramp([(0, '#6e0a44'), (.25, '#b01564'), (.6, '#dc3482'), (1, '#f0589e')], t + .08 * n2) if fore else ramp([(0, '#6e0a44'), (.3, '#c22456'), (.65, '#ee6244'), (1, '#f59a4c')], t + .08 * n2)
        if under: base = lerp(base, lin('#e8cdc4') * np.ones_like(base), np.full((h_, w_), .50, np.float32))
        dark, band, vw = '#180711', (.10 if fore else .075), .0090
    cell = sm(.0, .045, V)
    rgb = base * (.93 + .09 * cell)[..., None] * (1 + .055 * ROWS + .050 * GRAIN)[..., None]
    pale = (GRAIN > 1.9) * .22                                    # a few pale and a few missing scales
    rgb = lerp(rgb, np.ones_like(rgb) * lin('#fff2dc'), pale.astype(np.float32) * .5)
    ink_ = lin(dark)
    tip = sm(.62, 1.0, PY) * sm(.5, .95, PX) if fore else 0
    b = band * (1 + 1.25 * tip * (0 if (kind == 'morpho' and under) else 1) + .30 * noise(PX * 16, PY * 16, 5) + .35 * np.exp(-(V / .02) ** 2))
    margin = 1 - sm(b * .86, b * 1.05, Dm)
    if fore:
        lead = dist_to([edge_part(P, 0, 7)])
        margin = np.maximum(margin, 1 - sm(.016, .028, lead + .006 * noise(PX * 22, PY * 22, 8)))
    w = vw * (1.35 - .5 * np.clip(rad, 0, 1)) * (1 + .22 * noise(PX * 26, PY * 26, 13)) * (1.25 if under and kind == 'monarch' and not fore else 1)
    vein = 1 - sm(w * .62, w * 1.45, V)
    if kind == 'violet' and not fore:
        red = np.exp(-((Dm - .085) / .036) ** 2) * (.75 + .5 * noise(PX * 18, PY * 18, 3))
        rgb = lerp(rgb, ramp([(0, '#c9301c'), (1, '#f07430')], sm(.05, .13, Dm)), np.clip(red * cell, 0, 1) * (.7 if under else 1))
    edge = 1 - sm(.0, .008, D)
    d = np.clip(np.maximum.reduce([margin, vein * .96, edge * .9]), 0, 1)
    rgb = lerp(rgb, ink_ * (1 + .45 * noise(ang * 70, rad * 30, 9) + .35 * GRAIN * .5)[..., None] + .012, d * (.84 if under else 1))
    if not (kind == 'morpho' and under):
        k = 1.25 if under else 1
        dots = spots(outer, .034, 17 if fore else 16, .0125 * k, 21)
        if kind != 'morpho': dots = np.maximum(dots, spots(outer, .070, 15 if fore else 14, .0155 * k, 22) * (kind == 'monarch' or fore))
        rgb = lerp(rgb, lin('#fbf3e6') * np.ones_like(rgb) * (1 + .05 * GRAIN)[..., None], dots * margin * (.95 if kind != 'violet' else .8))
        if fore:
            patch = np.zeros((h_, w_), np.float32)
            for p, s in [((.80, .795), .040), ((.865, .765), .034), ((.90, .70), .026), ((.735, .775), .026)]:
                patch = np.maximum(patch, 1 - sm(.84, 1.06, np.hypot((PX - p[0]) * .8 + (PY - p[1]) * .5, (PY - p[1]) * 1.1 - (PX - p[0]) * .3) / s * (1 + .24 * noise(PX * 30, PY * 30, 6))))
            col = {'monarch': '#f6cf96', 'morpho': '#eef7fb', 'violet': '#f1eafa', 'magenta': '#f8dbe8'}[kind]
            rgb = lerp(rgb, lin(col) * np.ones_like(rgb), patch * (1 - vein) * .92)
    else:
        e, a = eyes([(.50, .34, .070), (.62, .52, .055), (.70, .14, .048)] if fore else [(.50, -.12, .085), (.56, -.34, .060), (.36, -.50, .070), (.30, -.22, .040)])
        rgb = lerp(rgb, e * (1 + .05 * GRAIN)[..., None], a * .95)
    rgb = fur(rgb, {'monarch': '#3a1d0c', 'morpho': '#1c2a5e' if not under else '#3a2a1d', 'violet': '#4a3a78', 'magenta': '#5a1440'}[kind], .15)
    relief = np.exp(-(V / .008) ** 2) * .5 + .05 * noise(ang * 60, rad * 10, 2)
    # soft pleats between the veins
    fold = np.sin(ang * (26 if fore else 22) + 1.3) * sm(.15, .5, rad)
    return finish(np.clip(rgb * (1 + .035 * fold)[..., None], 0, 1), m, relief, .10)


if __name__ == '__main__':
    for k in args or ['monarch', 'morpho', 'violet', 'magenta']:
        np.savez_compressed(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', f'close-{k}.npz'), **{f'{p}{u}': (np.clip(wing(k, p, bool(u)), 0, 1) * 255 + .5).astype(np.uint8) for p in ('fore', 'hind') for u in (0, 1)})
        print(k, flush=True)
