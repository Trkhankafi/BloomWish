from kit import *

D = math.radians
S = np.interp


def lily_head(b, r):
    r0_ = r.integers(1e6)
    petals, inner = [], []
    o = float(smooth(.18, 1., b))
    for ring in (0, 1):
        wide = .47 if ring == 0 else .33
        shape = lambda v, ring=ring: np.where(v < .45, .22 + .78 * np.sin(np.clip(v / .45, 0, 1) * np.pi / 2) ** (1.2 if ring == 0 else 1.0), np.clip(1 - ((v - .45) / .55) ** 2.0, 0, 1) ** .85 + .005)
        for k in range(3):
            j = r.normal(0, 4)
            a = (S(o, [0, 1], [82, 58]), S(o, [0, 1], [84, 30]), S(o, [0, 1], [90, -8]), S(o, [0, 1], [100, -78]))
            elev = lambda v, a=a, j=j: np.radians(np.interp(v, [0, .35, .68, 1], a) + j * v)
            sd, ph = int(r.integers(1e6)), r.random() * 6
            L = 2.15 * (.62 + .38 * float(smooth(0, .8, b)))

            def relief(u, v, sd=sd, ph=ph, ring=ring):
                keel = .05 * np.exp(-(u / .12) ** 2) * (1 - v * .7) - .05 * np.exp(-((np.abs(u) - .28) / .12) ** 2) * (1 - v)
                bumps = .028 * np.clip(value_noise(u * 7, v * 26, sd) - .25, 0, 1) * smooth(.04, .12, v) * (1 - smooth(.35, .52, v)) * (1 - np.abs(u) ** 2)
                return keel + bumps * 2 + (.05 if ring == 0 else .025) * np.sin(v * 11 + ph) * np.abs(u) ** 2.4 * smooth(.2, .6, v) + .02 * value_noise(u * 1.5 + ph, v * 3, sd)

            def color(u, v, sd=sd, ring=ring):
                c = ramp([(0, '#9dbb4a'), (.12, '#d6dd8c'), (.3, '#f7f4dc'), (.7, '#fffdf6'), (1, '#fdf9e6')], v)
                mid = np.exp(-(u / .16) ** 2) * (1 - smooth(.35, .85, v))
                c = mix(c, lin('#e7d65a') * np.ones_like(c), mid * .75)
                c = c * (1 - .05 * (1 - np.abs(np.sin(u * 15 + value_noise(u * 3, v * 2, sd)))) ** 2)[..., None]
                return mix(mix(lin('#a9bf63') * np.ones_like(c), lin('#e9ecc4') * np.ones_like(c), .5 + .5 * np.abs(u)), c, float(smooth(.15, .6, b)))
            petals.append(petal(TAU * (k + ring * .5) / 3 + r.normal(0, .03), .07 + .03 * ring, -.02 * ring, L, wide * (.6 + .4 * o), wrap=S(o, [0, 1], [.95, .30]), rho=.24, elev=elev, outline=shape, relief=relief, color=color, nu=30, nv=54, cup=.18, twist=r.normal(0, .12) * o))
    if b > .3:
        k_ = float(smooth(.3, .9, b))
        r = rng(4242 + int(r0_))
        for k in range(6):
            az = TAU * (k + .5) / 6 + r.normal(0, .06)
            d = np.array([math.cos(az), math.sin(az), 0])
            tip = d * (.62 + .1 * r.random()) * k_ + np.array([0, 0, 1.28 + .12 * r.random()])
            inner.append(tube(curve([d * .05, d * .16 * k_ + np.array([0, 0, .7]), tip], 16), np.linspace(.03, .016, 16), 7, mix(lin('#cfe0a0'), lin('#eef0cf'), np.linspace(0, 1, 16))))
            pod = lathe([(0, -.19), (.035, -.17), (.05, -.08), (.048, .06), (.036, .16), (0, .19)], 9, [lin(c) for c in ('#7a3208', '#9a430c', '#b7560f', '#a94b0d', '#94400b', '#7a3208')])
            tang = np.array([-d[1], d[0], .15 + r.normal(0, .3)])
            inner.append(move(pod, frame(tang), tip))
        inner.append(tube(curve([(0, 0, .1), (.02, .02, .9), (.10, -.06, 1.62)], 18), np.linspace(.05, .034, 18), 9, mix(lin('#a9c65c'), lin('#dfe6b8'), np.linspace(0, 1, 18))))
        inner.append(move(lathe([(.03, -.05), (.08, 0), (.09, .04), (.05, .065), (0, .05)], 6, [lin(c) for c in ('#cfd9a0', '#8d6a86', '#7a5678', '#8d6a86', '#7a5678')]), frame([.1, -.08, 1]), (.10, -.06, 1.62)))
    return join(petals), (join(inner) if inner else None)


def build(b=1., seed=0, stem=6.6, lean=.1):
    r = rng(900 + seed)
    # flowers look outwards from the top of one stem; upper buds are still closed
    heads = [dict(p=(-.62, -.35, .86), f=(-.62, 74), s=.92, b=1.), dict(p=(.70, -.30, .77), f=(.66, 80), s=.90, b=.93), dict(p=(.12, .1, 1.0), f=(.1, 34), s=.62, b=.24), dict(p=(-.30, .25, .985), f=(-.4, 48), s=.5, b=.12)]
    if seed % 3 == 1:
        heads = [dict(p=(.45, -.4, .84), f=(.35, 70), s=1., b=1.), dict(p=(-.62, -.1, .92), f=(-.75, 66), s=.72, b=.5), dict(p=(.1, .1, 1.0), f=(.0, 26), s=.52, b=.1)]
    if seed % 3 == 2:
        heads = [dict(p=(-.42, -.4, .80), f=(-.28, 82), s=.96, b=1.), dict(p=(.62, -.2, .93), f=(.55, 60), s=.9, b=.96), dict(p=(-.1, .2, 1.0), f=(-.3, 40), s=.55, b=.18)]
    H = stem
    main = curve([(0, 0, -.4), (.08, .02, H * .35), (-.04, .04, H * .65), (lean, .05, H * .92)], 60)
    stems = [tube(main, np.linspace(.105, .06, 60), 12, mix(lin('#4a7a35'), lin('#7ea653'), np.linspace(0, 1, 60)))]
    petals, inner, leaves = [], [], []
    for hi, hd in enumerate(heads):
        bb = float(np.clip(b * 1.15 - hi * .06, 0, 1)) * hd['b']
        p, i_ = lily_head(bb, r)
        size = hd['s'] * (.42 + .58 * float(smooth(0, .75, b)))
        spread = .62 + .38 * float(smooth(.05, .8, b))
        top = np.array([hd['p'][0] * spread * 1.15, hd['p'][1] * spread, H * hd['p'][2]])
        turn, pitch = hd['f']
        R = rot_z(turn) @ rot_x(D(pitch) * (.35 + .65 * float(smooth(.1, .8, b))))
        spin = rot_z(r.random() * TAU)
        petals.append(move(p, R @ spin, top, size))
        if i_ is not None:
            inner.append(move(i_, R @ spin, top, size))
        j = main[int(59 * min(.98, .80 + .05 * hi))]
        back = R @ np.array([0, 0, -1.])
        stems.append(tube(curve([j, j + (top - j) * .5 + np.array([0, 0, .12]), top + back * .28 * size, top + back * -.05 * size], 18), np.linspace(.05, .062, 18), 9, lin('#7ea653')))
    lance = lambda v: np.where(v < .4, .5 + .5 * smooth(0, .4, v), (1 - ((v - .4) / .6) ** 1.6) + .004)
    for k in range(20):
        at = .10 + .68 * k / 19
        g = 1.
        az = k * 2.4 + r.normal(0, .2)
        flat = np.array([math.cos(az), math.sin(az) * .75, 0])
        L = (1.75 - .7 * at) * (.35 + .65 * g) * (1 + r.normal(0, .1))
        lf = leaf(L, .20, 2, 0, 1, .28, 1.0 + r.normal(0, .3), .02, .004, lance, ('#2f6a2a', '#4a8a38', '#7fae5c'), seed=seed * 30 + k, nu=14, nv=36, twist=r.normal(0, .4), lift=.55, vein_width=.12)
        leaves.append(move(lf, frame([-flat[0] * .4, -.45, .8], flat + np.array([0, 0, .25])), main[int(at * 59)]))
    add('petals', join(petals), surface('petal', .40, .48, .3, .1, (30, 2), .03, .10, 1.0))
    if inner:
        add('inner', join(inner), surface('inner', .1, .6, .25, .2, (12, 6), .12, .1))
    add('leaves', join(leaves), surface('leaf', .28, .34, .5, 0, (40, 2), .08, .1, 1.4))
    add('stem', join(stems), surface('stem', 0, .42, .4, 0, (10, 40), .08, .08, subsurface=.15))
    return dict(height=stem)
