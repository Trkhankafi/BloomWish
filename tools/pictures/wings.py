"""Butterfly wings, drawn from curves and distance fields. One side only (right); the site mirrors it.
Wing space: x outwards from the body, y forwards (towards the head), 1 unit = one wing length."""
import json, math, os, sys
import numpy as np, cv2
from scipy.ndimage import gaussian_filter as blur, map_coordinates

S = 1000                      # working pixels per unit
X0, Y0, W, H = -.12, 1.55, 1.75, 3.3
w_, h_ = int(W * S), int(H * S)
gx, gy = np.meshgrid(np.arange(w_), np.arange(h_))
PX, PY = X0 + gx / S, Y0 - gy / S
rad = np.hypot(PX, PY) + 1e-6
ang = np.arctan2(PY, PX)


def lin(h):
    n = int(h.lstrip('#'), 16)
    return np.array([(n >> 16) & 255, (n >> 8) & 255, n & 255], np.float32) / 255


def px(p):
    p = np.asarray(p, float)
    return np.stack([(p[..., 0] - X0) * S, (Y0 - p[..., 1]) * S], -1)


def spline(P, closed=True, n=24):
    P = np.asarray(P, float)
    Q = np.vstack([P[-1], P, P[:2]]) if closed else np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(len(Q) - 3):
        a, b, c, d = Q[i:i + 4]
        # centripetal, so tight corners do not loop
        ta = 0; tb = ta + max(1e-4, np.linalg.norm(b - a)) ** .5; tc = tb + max(1e-4, np.linalg.norm(c - b)) ** .5; td = tc + max(1e-4, np.linalg.norm(d - c)) ** .5
        t = np.linspace(tb, tc, n, endpoint=False)[:, None]
        A1 = (tb - t) / (tb - ta) * a + (t - ta) / (tb - ta) * b
        A2 = (tc - t) / (tc - tb) * b + (t - tb) / (tc - tb) * c
        A3 = (td - t) / (td - tc) * c + (t - tc) / (td - tc) * d
        B1 = (tc - t) / (tc - ta) * A1 + (t - ta) / (tc - ta) * A2
        B2 = (td - t) / (td - tb) * A2 + (t - tb) / (td - tb) * A3
        out.append((tc - t) / (tc - tb) * B1 + (t - tb) / (tc - tb) * B2)
    if not closed:
        out.append(P[-1:])
    return np.vstack(out)


def fill(poly):
    m = np.zeros((h_, w_), np.uint8)
    cv2.fillPoly(m, [np.round(px(poly) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return m.astype(np.float32) / 255


def dist_to(lines):
    """Distance (units) to the nearest of some curves."""
    m = np.full((h_, w_), 255, np.uint8)
    for l in lines:
        cv2.polylines(m, [np.round(px(l)).astype(np.int32)], False, 0, 1)
    return cv2.distanceTransform(m, cv2.DIST_L2, 5) / S


def inside(m):
    return cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / S


def sm(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


_perm = np.random.default_rng(7).random((512, 512)).astype(np.float32) * 2 - 1


def noise(x, y, seed=0):
    x, y = x + seed * 17.3, y + seed * 9.1
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    xf, yf = x - xi, y - yi
    u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    g = lambda a, b: _perm[(a + 31 * seed) % 512, b % 512]
    return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v


def fbm(x, y, seed=0, o=4):
    return sum(noise(x * 2 ** k, y * 2 ** k, seed + k) / 2 ** k for k in range(o)) / 1.9


def lerp(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def ramp(stops, x):
    pos = [p for p, _ in stops]
    col = np.array([lin(c) for _, c in stops])
    return np.stack([np.interp(x, pos, col[:, k]) for k in range(3)], -1).astype(np.float32)


# ---------- shared anatomy ----------

def fore_veins(k=1., lift=1.):
    B = (.03, .03)
    up, low, end = (.56 * k, .56 * lift), (.53 * k, .29 * lift), (.60 * k, .42 * lift)
    cell_up = spline([B, (.24 * k, .29 * lift), (.42 * k, .46 * lift), up], False)
    cell_low = spline([B, (.22 * k, .10 * lift), (.40 * k, .20 * lift), low], False)
    cross = spline([up, end, low], False)
    out = [cell_up, cell_low, cross, spline([B, (.22 * k, .33 * lift), (.50 * k, .66 * lift), (.86 * k, .93 * lift)], False)]
    for a, c, t in [(up, (.74 * k, .74 * lift), (.98 * k, .92 * lift)), (up, (.76 * k, .68 * lift), (1.03 * k, .80 * lift)), ((.585 * k, .49 * lift), (.78 * k, .57 * lift), (.99 * k, .64 * lift)), (end, (.76 * k, .45 * lift), (.94 * k, .47 * lift)),
                    (low, (.70 * k, .30 * lift), (.89 * k, .30 * lift)), ((.41 * k, .205 * lift), (.62 * k, .17 * lift), (.84 * k, .145 * lift)), ((.18 * k, .085 * lift), (.48 * k, .045 * lift), (.78 * k, .03 * lift))]:
        out.append(spline([a, c, t], False))
    return out


def hind_veins(k=1.):
    B = (.03, -.01)
    a, b, c = (.36 * k, -.06 * k), (.40 * k, -.18 * k), (.27 * k, -.27 * k)
    out = [spline([B, (.20 * k, .0), a], False), spline([a, b, c], False), spline([B, (.12 * k, -.13 * k), c], False)]
    for s, m, t in [((.10 * k, .015), (.42 * k, .045 * k), (.74 * k, .0)), (a, (.58 * k, -.06 * k), (.83 * k, -.13 * k)), ((.39 * k, -.12 * k), (.60 * k, -.17 * k), (.83 * k, -.28 * k)), (b, (.58 * k, -.30 * k), (.77 * k, -.45 * k)),
                    ((.34 * k, -.235 * k), (.48 * k, -.42 * k), (.64 * k, -.62 * k)), (c, (.36 * k, -.48 * k), (.46 * k, -.72 * k)), ((.18 * k, -.19 * k), (.22 * k, -.45 * k), (.28 * k, -.70 * k)), (B, (.08 * k, -.25 * k), (.13 * k, -.50 * k))]:
        out.append(spline([s, m, t], False))
    return out


FORE = [(.015, .09), (.12, .24), (.30, .45), (.52, .68), (.78, .88), (.97, .955), (1.045, .90), (1.03, .76), (.965, .60), (.925, .45), (.885, .29), (.85, .13), (.79, .015), (.62, -.02), (.36, -.03), (.02, -.025)]
HIND = [(.02, .04), (.22, .075), (.48, .085), (.70, .045), (.83, -.07), (.875, -.23), (.835, -.40), (.74, -.56), (.60, -.69), (.44, -.765), (.29, -.75), (.17, -.62), (.085, -.38), (.02, -.12)]


def edge_part(P, lo, hi):
    """The outer margin only, as a curve."""
    return spline(P[lo:hi], False)


def scallop(P, amp, n, lo, hi):
    """Waves along part of an outline, as real wing edges have."""
    c = spline(P)
    m = len(P)
    t = np.arange(len(c)) / 24
    on = (t > lo) & (t < hi)
    d = np.gradient(c, axis=0)
    nrm = np.stack([d[:, 1], -d[:, 0]], -1) / (np.linalg.norm(d, axis=1)[:, None] + 1e-9)
    ph = (t - lo) / (hi - lo) * n * math.pi
    c = c + nrm * (np.abs(np.sin(ph)) - .5)[:, None] * amp * on[:, None] * np.sin(np.clip((t - lo) / (hi - lo), 0, 1) * math.pi)[:, None] ** .3
    return c


def finish(rgb, a, relief, light=.16):
    """A little relief from the veins, lit from the upper left, plus the soft fur near the body."""
    r = blur(relief, 5)
    dx, dy = np.gradient(r, axis=1), np.gradient(r, axis=0)
    shade = np.clip((-dx - dy) * 60, -1, 1)
    rgb = np.clip(rgb * (1 + light * shade)[..., None], 0, 1)
    return np.dstack([rgb, a])


def scales(amount=.07, seed=1):
    s = noise(ang * 95, rad * 60, seed) * .6 + noise(ang * 210, rad * 130, seed + 3) * .4
    return 1 + amount * s


def spots(curve, inset, n, size, seed, lo=.03, hi=.97, squash=.7, veins=None):
    """Pale dots in a row inside the margin, kept clear of the veins."""
    r = np.random.default_rng(seed)
    seg = np.linalg.norm(np.diff(curve, axis=0), axis=1)
    L = np.concatenate([[0], np.cumsum(seg)]) / seg.sum()
    d = np.gradient(curve, axis=0)
    out = np.zeros((h_, w_), np.float32)
    for k in range(n):
        t = lo + (hi - lo) * (k + .5) / n + r.normal(0, .004)
        i = int(np.clip(np.searchsorted(L, t), 1, len(curve) - 2))
        tg = d[i] / np.linalg.norm(d[i])
        nn = np.array([tg[1], -tg[0]])
        p = curve[i] + nn * inset * (1 + r.normal(0, .05))
        s = size * (.75 + .5 * r.random())
        ax, ay = (PX - p[0]), (PY - p[1])
        u, v = (ax * tg[0] + ay * tg[1]) / s, (ax * nn[0] + ay * nn[1]) / (s * squash)
        out = np.maximum(out, 1 - sm(.72, 1.08, np.sqrt(u * u + v * v) * (1 + .12 * noise(PX * 40, PY * 40, seed))))
    return out


def fur(rgb, colour, reach=.17, seed=4):
    """Fine hairs over the wing roots."""
    f = (1 - sm(.0, reach, rad * (1 + .35 * noise(ang * 42, rad * 5, seed)))) * .85
    return lerp(rgb, lin(colour) * (1 + .35 * noise(ang * 120, rad * 8, seed + 2))[..., None], f)


# ---------- 1. butterflies like real ones ----------

def real(kind):
    out = {}
    for part in ('fore', 'hind'):
        P, veins = (FORE, fore_veins()) if part == 'fore' else (HIND, hind_veins())
        lo, hi = (5, 13) if part == 'fore' else (3, 12)
        if kind == 'violet' and part == 'hind':   # tails
            P = [(.02, .04), (.22, .075), (.48, .085), (.70, .045), (.84, -.07), (.885, -.23), (.85, -.39), (.77, -.52), (.72, -.62), (.735, -.75), (.755, -.90), (.70, -.945), (.655, -.86), (.62, -.73), (.55, -.695), (.44, -.755), (.29, -.74), (.17, -.62), (.085, -.38), (.02, -.12)]
            lo, hi = 3, 18
        c = scallop(P, .024 if part == 'hind' else .013, 15 if part == 'hind' else 11, lo, hi - 1)
        m = fill(c)
        D = inside(m)
        outer = edge_part(P, lo, hi)
        Dm = dist_to([outer])
        V = dist_to(veins)
        n1 = fbm(PX * 5, PY * 5, 11)
        t = rad + .06 * n1
        if kind == 'monarch':
            base = ramp([(0, '#b34708'), (.25, '#e06a12'), (.6, '#f48a1f'), (1, '#e8700f')], t)
            dark, band, vw = '#160b06', (.125 if part == 'fore' else .105), .0135
        elif kind == 'morpho':
            base = ramp([(0, '#0a1f66'), (.2, '#0f49c4'), (.5, '#1f7df2'), (.75, '#56b4ff'), (1, '#9adcff')], t + .05 * np.sin(ang * 9))
            dark, band, vw = '#0a0a14', (.15 if part == 'fore' else .10), .0065
        elif kind == 'violet':
            base = ramp([(0, '#4d3aa8'), (.25, '#7e66d8'), (.6, '#b3a0f2'), (1, '#c9b8fa')], t) if part == 'fore' else ramp([(0, '#5a49b8'), (.3, '#8fa0ec'), (.7, '#b9c6fb'), (1, '#c9b8fa')], t)
            dark, band, vw = '#170d1e', (.085 if part == 'fore' else .055), .008
        else:
            base = ramp([(0, '#7a0a4c'), (.25, '#c2156f'), (.6, '#f03a92'), (1, '#ff62ac')], t) if part == 'fore' else ramp([(0, '#7a0a4c'), (.3, '#d8245f'), (.65, '#ff6a4a'), (1, '#ffa24d')], t)
            dark, band, vw = '#1a0713', (.10 if part == 'fore' else .075), .0085
        cellwise = sm(.0, .055, V)
        rgb = base * (.80 + .26 * cellwise)[..., None] * scales(.07)[..., None]
        ink = lin(dark)
        # margin, wider at the tip of the forewing
        tip = sm(.62, 1.0, PY) * sm(.5, .95, PX) if part == 'fore' else 0
        b = band * (1 + 1.25 * tip + .35 * noise(PX * 16, PY * 16, 5) + .35 * np.exp(-(V / .02) ** 2))
        margin = 1 - sm(b * .72, b * 1.08, Dm)
        if part == 'fore':
            lead = dist_to([edge_part(P, 0, 7)])
            margin = np.maximum(margin, 1 - sm(.014, .034, lead + .008 * noise(PX * 22, PY * 22, 8)))
        vein = np.exp(-(V / (vw * (1.35 - .5 * np.clip(rad, 0, 1)))) ** 2)
        if kind == 'monarch':
            vein = np.maximum(vein, .55 * np.exp(-(V / (vw * 2.0)) ** 2))
        if kind == 'violet' and part == 'hind':   # glowing red band inside the dark edge
            red = np.exp(-((Dm - .085) / .036) ** 2) * (.75 + .5 * noise(PX * 18, PY * 18, 3))
            rgb = lerp(rgb, ramp([(0, '#d8341f'), (1, '#ff7a2e')], sm(.05, .13, Dm)), np.clip(red * cellwise, 0, 1))
        edge = 1 - sm(.0, .010, D)
        d = np.clip(np.maximum.reduce([margin, vein * .95, edge * .9]), 0, 1)
        rgb = lerp(rgb, ink * (1 + .5 * noise(ang * 70, rad * 30, 9))[..., None], d)
        dots = spots(outer, .034, 17 if part == 'fore' else 16, .0125, 21)
        if kind != 'morpho':
            dots = np.maximum(dots, spots(outer, .070, 15 if part == 'fore' else 14, .0155, 22) * (kind == 'monarch' or part == 'fore'))
        rgb = lerp(rgb, lin('#fff6ea') * np.ones_like(rgb), dots * margin * (.95 if kind != 'violet' else .8))
        if part == 'fore':   # larger pale patches near the tip
            r = np.random.default_rng(5)
            patch = np.zeros((h_, w_), np.float32)
            for p, s in [((.80, .795), .040), ((.865, .765), .034), ((.90, .70), .026), ((.735, .775), .026)]:
                patch = np.maximum(patch, 1 - sm(.7, 1.1, np.hypot((PX - p[0]) * .8 + (PY - p[1]) * .5, (PY - p[1]) * 1.1 - (PX - p[0]) * .3) / s * (1 + .2 * noise(PX * 30, PY * 30, 6))))
            col = {'monarch': '#ffd9a0', 'morpho': '#f3fbff', 'violet': '#f7f0ff', 'magenta': '#ffe3f0'}[kind]
            rgb = lerp(rgb, lin(col) * np.ones_like(rgb), patch * (1 - vein) * .92)
        rgb = fur(rgb, {'monarch': '#3a1d0c', 'morpho': '#1c2a5e', 'violet': '#4a3a78', 'magenta': '#5a1440'}[kind])
        relief = np.exp(-(V / .010) ** 2) * .5 + .03 * noise(ang * 60, rad * 10, 2)
        out[part] = finish(rgb, m, relief)
    return out


# ---------- 2. ink ----------

def ink():
    out = {}
    fore = [(.02, .07), (.10, .28), (.20, .46), (.36, .60), (.47, .78), (.66, .90), (.86, 1.10), (1.16, 1.30), (1.02, 1.06), (.985, .90), (1.03, .74), (.93, .60), (.945, .43), (.83, .30), (.80, .14), (.62, .045), (.40, .0), (.02, -.03)]
    hind = [(.02, .03), (.24, .03), (.46, .02), (.66, -.02), (.98, -.10), (.80, -.20), (.86, -.33), (.99, -.52), (.77, -.46), (.70, -.55), (.76, -.74), (.60, -.66), (.535, -.80), (.50, -1.06), (.455, -.84), (.40, -.74), (.335, -.90), (.29, -.72), (.20, -.62), (.155, -.80), (.115, -.52), (.02, -.14)]
    for part, P, veins in (('fore', fore, fore_veins(.98, 1.03)), ('hind', hind, hind_veins(.98))):
        c = spline(P)
        m = fill(c)
        if part == 'hind':        # ink gathers in drops at the lowest tips
            for x, y, s in ((.50, -1.10, .036), (.335, -.93, .020), (.155, -.83, .016)):
                drop = np.hypot((PX - x) / s, (PY - y) / (s * (1.25 + .75 * (PY > y)))) < 1
                m = np.maximum(m, blur(drop.astype(np.float32), 1.2))
        D = inside(m)
        extra = [spline(p, False) for p in ([[(.10, .08), (.34, .40), (.62, .66), (.92, .98)], [(.12, .05), (.42, .22), (.66, .38), (.90, .52)], [(.2, .06), (.45, .12), (.70, .17)]] if part == 'fore' else
                                            [[(.10, -.03), (.36, -.10), (.62, -.22), (.82, -.42)], [(.08, -.06), (.24, -.30), (.40, -.52), (.48, -.80)], [(.07, -.10), (.13, -.36), (.16, -.60)]])]
        V, E = dist_to(veins), dist_to(extra)
        wob = .5 + .5 * fbm(PX * 7, PY * 7, 31)
        stroke = lambda d, w: 1 - sm(w * .72, w * 1.12, d)
        near = np.minimum(np.minimum(V, D * 1.1), .09)
        t = np.clip(near / .062, 0, 1) ** .8
        rgb = ramp([(0, '#06222f'), (.22, '#0d4d6b'), (.5, '#1f86ad'), (.78, '#4fb9dc'), (1, '#a9e6f8')], t)
        rgb = rgb * (.62 + .46 * sm(.05, .55, rad))[..., None] * (1 + .10 * fbm(ang * 16, rad * 6, 5))[..., None]
        # airbrushed sheen across each wing
        rgb = lerp(rgb, lin('#c9f1fb') * np.ones_like(rgb), np.clip(np.exp(-((ang - (.78 if part == 'fore' else -.62)) / .16) ** 2) * sm(.25, .5, rad) * (1 - sm(.75, .95, rad)) * t * .55, 0, 1))
        black = np.maximum.reduce([stroke(D, .010 + .040 * wob ** 2.2), stroke(V, .004 + .019 * wob ** 2.6), stroke(E, .0028), np.exp(-(rad / .10) ** 2)])
        rgb = lerp(rgb, lin('#040709') * np.ones_like(rgb), np.clip(black, 0, 1))
        out[part] = np.dstack([np.clip(rgb, 0, 1), m])
    return out


# ---------- 3. blue flame ----------

def tongue(p, q, width, curl, n=40):
    """A lick of flame from p to q that bends like an S and ends in a point."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    t = np.linspace(0, 1, n)[:, None]
    d = q - p
    side = np.array([-d[1], d[0]])
    mid = p + d * t + side * curl * np.sin(t * math.pi * 1.75) * (.35 + .65 * t)
    g = np.gradient(mid, axis=0)
    nn = np.stack([-g[:, 1], g[:, 0]], -1) / (np.linalg.norm(g, axis=1)[:, None] + 1e-9)
    w = width * (1 - t) ** .82 * (1 + .30 * np.sin(t * math.pi * 1.2))
    return np.vstack([mid + nn * w, (mid - nn * w)[::-1]])


def flame():
    out = {}
    r = np.random.default_rng(12)
    fore = [(.02, .08), (.14, .30), (.30, .50), (.50, .70), (.70, .84), (.84, .82), (.88, .66), (.85, .48), (.80, .30), (.72, .14), (.50, .03), (.02, -.02)]
    hind = [(.02, .03), (.26, .05), (.50, .05), (.66, -.03), (.72, -.17), (.66, -.34), (.54, -.48), (.38, -.54), (.22, -.46), (.10, -.28), (.02, -.10)]
    licks = {'fore': [((.18, .36), (.16, .80), .060, .26), ((.34, .53), (.40, 1.08), .072, -.24), ((.52, .70), (.66, 1.32), .078, .24), ((.70, .82), (.98, 1.42), .078, -.20), ((.82, .74), (1.24, 1.16), .070, .22), ((.86, .58), (1.30, .80), .060, -.22), ((.83, .42), (1.16, .50), .052, .24), ((.78, .26), (1.10, .24), .046, -.22), ((.70, .13), (.98, .03), .036, .20)],
             'hind': [((.62, .0), (1.02, .02), .048, .22), ((.70, -.14), (1.12, -.20), .054, -.22), ((.68, -.30), (1.06, -.52), .056, .22), ((.58, -.44), (.84, -.86), .058, -.20), ((.44, -.52), (.54, -1.18), .056, .16), ((.30, -.50), (.26, -.96), .046, -.22), ((.18, -.42), (.08, -.76), .034, .20)]}
    for part, P, veins in (('fore', fore, fore_veins(.86, .90)), ('hind', hind, hind_veins(.86))):
        core = fill(spline(P))
        m = core.copy()
        for a, b, w, c in licks[part]:
            m = np.maximum(m, fill(tongue(a, b, w, c)))
        # melt the licks into the wing
        soft = blur(m, 13)
        m2 = np.maximum(sm(.46, .54, soft), m)
        D = inside(m2)
        V = dist_to(veins)
        Dc = inside(core)
        wav = fbm(PX * 6, PY * 6, 41)
        body = ramp([(0, '#0a22d8'), (.25, '#0b46ff'), (.6, '#1e86ff'), (1, '#58bcff')], np.clip(D / .055, 0, 1))
        # royal blue fire runs between the pale cells
        deep = sm(.0, .05, Dc)
        body = lerp(body, ramp([(0, '#0a2be6'), (1, '#1257ff')], np.clip(.5 + .7 * fbm(PX * 9, PY * 9, 44), 0, 1)), np.clip(deep * 1.1, 0, 1))
        cell = sm(.015, .030, V + .007 * wav) * sm(.030, .060, Dc)
        inner = ramp([(0, '#2f9dff'), (.35, '#79d2ff'), (.75, '#c2f1ff'), (1, '#f0fdff')], np.clip(V / .075, 0, 1) * (.75 + .5 * sm(.1, .8, rad)))
        rgb = lerp(body, inner, np.clip(cell, 0, 1))
        # thin electric lines wandering through the fire
        ridge = np.exp(-(np.abs(fbm(PX * 2.6 + 3, PY * 2.6, 51, 2)) / .012) ** 2) * (1 - cell * .7)
        rgb = lerp(rgb, lin('#c8f6ff') * np.ones_like(rgb), np.clip(ridge * .6, 0, 1))
        rim = np.exp(-(D / .007) ** 2)
        rgb = lerp(rgb, lin('#2a5bff') * np.ones_like(rgb), rim * .5)
        halo = blur(m2, 26) * .55
        a = np.clip(m2 + (1 - m2) * halo * .75, 0, 1)
        rgb = lerp(lin('#0d3cff') * np.ones_like(rgb), rgb, m2)
        out[part] = np.dstack([np.clip(rgb, 0, 1), a])
    return out


# ---------- 4. neon, like a long exposure ----------

def neon(kind):
    A, B, C = {'pink': ('#ff4fa0', '#12c4d8', '#fff0f6'), 'blue': ('#3a6bff', '#19e0d0', '#eafcff'), 'gold': ('#ff8a3c', '#ff4fa0', '#fff6e0')}[kind]
    out = {}
    for part, P, veins in (('fore', FORE, fore_veins()), ('hind', HIND, hind_veins())):
        m = blur(fill(spline(P)), 9)
        D = inside(m)
        V = dist_to(veins)
        a0 = ang if part == 'fore' else -ang
        streak = np.clip(.5 + .75 * fbm(ang * 13, rad * .9, 61, 4), 0, 1) ** 1.6
        fine = np.clip(.5 + .6 * noise(ang * 55, rad * 1.4, 65), 0, 1) ** 2
        lead = np.exp(-(dist_to([edge_part(P, 0, 7 if part == 'fore' else 5)]) / .11) ** 2)
        mix_ = np.clip(sm(.18, .70, rad) * (1 - lead) + .25 * fbm(PX * 3, PY * 3, 63), 0, 1)
        hue = lerp(lin(A) * np.ones((h_, w_, 3), np.float32), lin(B), mix_)
        hot = np.clip(lead * .9 * sm(.1, .5, rad) + streak * fine * .8 + np.exp(-(V / .006) ** 2) * .30, 0, 1)
        rgb = lerp(hue, lin(C) * np.ones_like(hue), hot * .85)
        k = m * (.30 + .75 * streak + .35 * lead) * (.65 + .35 * sm(0, .10, D))
        glow = blur(k, 34) * .8 + blur(k, 90) * .55
        light = rgb * np.clip(k, 0, 1.2)[..., None] + hue * glow[..., None] * .55
        a = np.clip(light.max(-1), 0, 1)
        rgb = light / np.maximum(a, 1e-3)[..., None]
        out[part] = np.dstack([np.clip(rgb, 0, 1), a])
    return out


# ---------- bodies, seen from above ----------

def body(kind):
    """Head up. Drawn in the same space, centred on x = 0."""
    global PX, PY, X0, w_
    keep = PX, PY, X0, w_
    X0, w_ = -.35, int(.70 * S)
    gx_, gy_ = np.meshgrid(np.arange(w_), np.arange(h_))
    PX, PY = X0 + gx_ / S, Y0 - gy_ / S
    try:
        return _body(kind)
    finally:
        PX, PY, X0, w_ = keep


def _body(kind):
    Y, X = PY, PX
    dark, mid, pale = {'monarch': ('#140c08', '#3a2a1e', '#d9c8a8'), 'morpho': ('#0c0d14', '#2a3148', '#9fb4d8'), 'violet': ('#150e1c', '#3b2f52', '#c9b8e8'), 'magenta': ('#170810', '#4a2036', '#e8b0cc'),
                       'ink': ('#030506', '#0a0d10', '#24343c'), 'flame': ('#0a2be0', '#1f7dff', '#d6f7ff'), 'pink': ('#ff9ac8', '#ffd0e4', '#ffffff'), 'blue': ('#8fb4ff', '#c4f4ff', '#ffffff'), 'gold': ('#ffb27a', '#ffd9b0', '#ffffff')}[kind]
    glow = kind in ('flame', 'pink', 'blue', 'gold')
    el = lambda cy, rx, ry: 1 - np.sqrt((X / rx) ** 2 + ((Y - cy) / ry) ** 2)
    ab_r = .036 * (1 - .55 * np.clip((-.06 - Y) / .42, 0, 1))
    ab = np.where((Y < -.02) & (Y > -.50), 1 - np.abs(X) / np.maximum(ab_r * np.sqrt(np.clip(1 - ((Y + .26) / .245) ** 4, 1e-4, 1)), 1e-4), -1)
    tx, hd = el(.055, .056, .125), el(.215, .036, .040)
    hair = 1 + (.0 if glow or kind == 'ink' else .22) * noise(np.arctan2(Y - .05, X) * 30, np.hypot(X, Y - .05) * 6, 71)
    f = np.maximum.reduce([ab, tx * hair, hd])
    a = sm(-.03, .06, f)
    h = np.sqrt(np.clip(f, 0, 1))
    shade = np.clip(.5 - X / .09 * .55 + .25 * (h - .5), 0, 1)
    rgb = lerp(lin(dark) * np.ones((h_, w_, 3), np.float32), lin(mid), shade)
    rgb = lerp(rgb, lin(pale) * np.ones_like(rgb), np.clip(np.exp(-((X + .012) / .012) ** 2) * h * (.65 if glow else .32), 0, 1))
    if not glow and kind != 'ink':
        rgb = rgb * (1 - .35 * (np.sin(Y * 92) > .35) * (ab > 0) * (Y < -.08))[..., None]
        rgb = lerp(rgb, lin(pale) * np.ones_like(rgb), np.clip((tx > 0) * (.5 + .5 * noise(X * 200 + 9, Y * 26, 73)) * .30, 0, 1))
    m = np.zeros((h_, w_), np.uint8)
    for s in (-1, 1):
        c = spline([(s * .012, .245), (s * .055, .37), (s * .125, .50), (s * .20, .585)], False)
        cv2.polylines(m, [np.round(px(c) * 16).astype(np.int32)], False, 255, 5 if not glow else 7, cv2.LINE_AA, 4)
        tip = px(np.array([s * .20, .585]))
        cv2.ellipse(m, (int(tip[0]), int(tip[1])), (8, 16), s * 48, 0, 360, 255, -1, cv2.LINE_AA)
    an = m.astype(np.float32) / 255
    rgb = lerp(rgb, lin(dark if not glow else mid) * np.ones_like(rgb), an * (1 - a))
    a = np.maximum(a, an)
    if glow:
        g = blur(a, 30) * .8
        rgb = lerp(lin(dark) * np.ones_like(rgb), rgb, a)
        a = np.clip(a + (1 - a) * g, 0, 1)
    return np.dstack([np.clip(rgb, 0, 1), a])


def crop(img, scale, floor=.004, X0=X0):
    h_, w_ = img.shape[:2]
    """Cut to the drawn part and shrink. Returns the picture and its place in wing space."""
    ys, xs = np.where(img[..., 3] > floor)
    x0, x1, y0, y1 = max(0, xs.min() - 4), min(w_, xs.max() + 5), max(0, ys.min() - 4), min(h_, ys.max() + 5)
    part = img[y0:y1, x0:x1]
    pre = np.dstack([part[..., :3] * part[..., 3:], part[..., 3]])
    tw, th = max(1, round((x1 - x0) / S * scale)), max(1, round((y1 - y0) / S * scale))
    small = cv2.resize(pre, (tw, th), interpolation=cv2.INTER_AREA)
    a = small[..., 3:]
    rgb = np.where(a > 1e-3, small[..., :3] / np.maximum(a, 1e-3), 0)
    return np.dstack([rgb, a]), [round(X0 + x0 / S, 4), round(Y0 - y0 / S, 4), round((x1 - x0) / S, 4), round((y1 - y0) / S, 4)]


if __name__ == '__main__':
    from PIL import Image
    which = sys.argv[1:] or ['monarch', 'morpho', 'violet', 'magenta', 'ink', 'flame', 'pink', 'blue', 'gold']
    make = {'ink': ink, 'flame': flame, 'pink': lambda: neon('pink'), 'blue': lambda: neon('blue'), 'gold': lambda: neon('gold')}
    for k in which:
        parts = make[k]() if k in make else real(k)
        parts['body'] = body(k)
        np.savez_compressed(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', f'{k}.npz'), **{p: (v * 255 + .5).astype(np.uint8) for p, v in parts.items()})
        print(k, flush=True)
