from kit import *

D = math.radians


def spike(b, r, whorls=9):
    """One flower spike along +Z, about 2.4 tall."""
    cal = lathe([(.018, 0), (.045, .05), (.055, .14), (.050, .22), (.058, .26), (.03, .255)], 7, [lin(c) for c in ('#9aa08f', '#9a93bd', '#8b80bd', '#7f72b8', '#9486cc', '#5d4f96')])
    lob = []
    for k in range(5):
        lob.append(petal(TAU * k / 5, .012, .0, .115 if k < 2 else .09, .046, e0=.75, de=-1.0, cup=.2, outline=lambda v: np.sin(np.pi * np.clip(.18 + v * .78, 0, 1)) ** .7,
                         color=lambda u, v: ramp([(0, '#7a5fc4'), (.35, '#a98de8'), (1, '#cdbcf8')], v), nu=4, nv=5))
    cor = join([lathe([(.012, -.1), (.02, -.02), (.016, .0)], 6, [lin('#9a80dc')] * 3)] + lob)
    calyces, corollas = [], []
    o = float(smooth(.35, 1., b))
    z = 0.
    for w in range(whorls):
        q = w / (whorls - 1)
        n = 10 if w < whorls - 2 else 7
        rad = .085 * (1 - .35 * q)
        for k in range(n):
            a = TAU * (k + .5 * (w % 2)) / n + r.normal(0, .16)
            tilt = .72 - .30 * q + r.normal(0, .13)
            d = np.array([math.cos(a) * math.sin(tilt), math.sin(a) * math.sin(tilt), math.cos(tilt)])
            base = np.array([math.cos(a) * rad, math.sin(a) * rad, z + r.normal(0, .025)])
            s = (1 - .32 * q) * (.55 + .45 * float(smooth(0, .7, b))) * (1 + r.normal(0, .08))
            calyces.append((frame(d), base, s, np.full(3, .8 + .4 * r.random())))
            pick, jig, sp, sz, tn = r.random(), r.normal(0, .22, 3), r.random() * TAU, r.normal(0, .12), r.random()
            op = float(smooth(.30 + .5 * pick, .62 + .5 * pick, b))
            if pick < .60 and op > .02:
                corollas.append((frame(d + jig) @ rot_z(sp), base + d * .26 * s, s * 1.12 * (1 + sz) * (.25 + .75 * op), np.full(3, .85 + .4 * tn)))
        z += (.245 if w else .40) * (1 - .30 * q) * (.55 + .45 * float(smooth(0, .8, b)))
    out = [copies(cal, calyces)]
    if corollas:
        out.append(copies(cor, corollas))
    out.append(tube([(0, 0, -.1), (0, 0, z * .5), (0, 0, z)], [.035, .03, .02], 7, lin('#7d8a72')))
    early = join(out)
    early['c'] = mix(early['c'] * lin('#b9c79a') * 1.6, early['c'], float(smooth(.1, .65, b)))
    return early


def build(b=1., seed=0, stem=6.4, count=9):
    r = rng(1100 + seed)
    flowers, stems, leaves = [], [], []
    xs = np.linspace(-1, 1, count) + r.normal(0, .06, count)
    for i, x in enumerate(xs):
        bb = float(np.clip(b * 1.18 - .18 * r.random(), 0, 1))
        h = (stem * .66) * (1 - .30 * abs(x) ** 1.6) * (1 + r.normal(0, .07))
        y = r.normal(0, .3)
        end = np.array([x * 1.55 + r.normal(0, .06), y, h])
        path = curve([(x * .30, y * .3, -.3), (x * .55, y * .6, h * .38), (x * 1.05, y, h * .74), end], 40)
        stems.append(tube(path, np.linspace(.036, .03, 40), 7, mix(lin('#6d8a55'), lin('#8b9a7a'), np.linspace(0, 1, 40))))
        axis = path[-1] - path[-4]
        s = (.90 + .2 * r.random()) * (.6 + .4 * float(smooth(0, .8, bb)))
        flowers.append(move(spike(bb, r, 8 + int(r.integers(0, 3))), frame(axis) @ rot_z(r.random() * 6), end, s))
        # a lone whorl a little lower down, as lavender has
        low = path[-7]
        flowers.append(move(spike(bb, r, 2), frame(path[-6] - path[-8]) @ rot_z(r.random() * 6), low, s * .72))
    thin = lambda v: np.sin(np.pi * np.clip(.1 + v * .88, 0, 1)) ** .6
    for k in range(56):
        az = r.random() * TAU
        L = (.9 + .9 * r.random())
        flat = np.array([math.cos(az), math.sin(az) * .7, 0])
        x = r.normal(0, .32)
        lf = leaf(L, .055, 1, 0, 1, -.35, .55 + r.normal(0, .35), .0, .0, thin, ('#64805a', '#86a077', '#a9bd98'), seed=k, nu=6, nv=16, twist=r.normal(0, .5), lift=.2, vein_width=.2)
        leaves.append(move(lf, frame([-flat[0], -.5, .4], flat * .62 + np.array([0, 0, .9])), (x, r.normal(0, .18), -.15 + .9 * r.random() ** 2)))
    add('flowers', join(flowers), surface('floret', .28, .62, .2, .3, (8, 6), .12, .1, 1.2))
    add('stems', join(stems + leaves), surface('leaf', .22, .6, .3, .2, (12, 20), .1, .1, 1.2))
    return dict(height=stem)
