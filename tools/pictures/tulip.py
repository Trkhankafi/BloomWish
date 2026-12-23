from kit import *

D = math.radians
S = np.interp


def tulip_head(b, r, tone=1.):
    petals = []
    shape = lambda v: np.where(v < .48, .36 + .64 * np.sin(np.clip(v / .48, 0, 1) * np.pi / 2) ** 1.1, np.clip(1 - ((v - .48) / .52) ** 2.5, 0, 1) ** .78 + .006)
    for ring in (0, 1):                      # inner three, outer three
        for k in range(3):
            o = float(smooth(.15, 1., b)) * (1 + r.normal(0, .06))
            j = r.normal(0, 3)
            a = (S(o, [0, 1], [14, 10]) , S(o, [0, 1], [84, 74 - 5 * ring]), S(o, [0, 1], [99, 90 - 6 * ring]), S(o, [0, 1], [108, 84 - 26 * ring]))
            elev = lambda v, a=a, j=j: np.radians(np.interp(v, [0, .22, .6, 1], a) + j * v)
            L = (2.0 + .1 * ring) * (.6 + .4 * float(smooth(0, .8, b)))
            sd, ph = int(r.integers(1e6)), r.random() * 6

            def relief(u, v, sd=sd, ph=ph, ring=ring):
                rib = -.035 * np.exp(-(u / .10) ** 2) * (1 - v * .6)
                return rib + .03 * np.sin(v * 7 + ph) * np.abs(u) ** 3 - .05 * np.abs(u) ** 4 * v * (.5 + ring) + .022 * value_noise(u * 1.6 + ph, v * 3, sd)

            def color(u, v, sd=sd, g=1 + r.normal(0, .03), ring=ring):
                c = ramp([(0, '#f2d060'), (.10, '#f0a040'), (.24, '#e4552c'), (.6, '#e23e2a'), (1, '#e8563a')], v + .06 * value_noise(u * 6, v * 2, sd))
                edge = smooth(.62, 1.0, np.abs(u)) * smooth(.12, .5, v)
                c = mix(c, lin('#ff9a5c') * np.ones_like(c), edge * .75)
                flame = np.exp(-(u / (.34 * (1 - v * .7) + .04)) ** 2) * smooth(.1, .4, v) * (.7 + .3 * value_noise(u * 12, v * 3, sd))
                c = mix(c, lin('#c21f2c') * np.ones_like(c), np.clip(flame, 0, 1) * .6)
                line = np.abs(np.sin(u * 22 + value_noise(u * 4, v * 3, sd) * .8))
                c = c * (1 - .07 * (1 - line) ** 2)[..., None]
                early = lin('#9fb04a') * np.ones_like(c)
                return mix(mix(early, c, smooth(-.1, .5, v)), c, float(smooth(.1, .55, b))) * g * tone
            petals.append(petal(TAU * (k + ring * .5) / 3 + r.normal(0, .04), .10 + .02 * ring, .02 * (1 - ring), L, .70 * (.72 + .28 * float(smooth(0, .7, b))), wrap=.94, rho=.44, elev=elev, outline=shape, relief=relief, color=color, nu=30, nv=40, lap=.05, twist=r.normal(0, .04)))
    inside = []
    fil = lathe([(.03, 0), (.028, .35), (.05, .4), (.055, .75), (.03, .86), (0, .88)], 8, [lin(c) for c in ('#e8d27a', '#3a2a40', '#241a2c', '#2c2036', '#241a2c', '#241a2c')])
    inside.append(copies(fil, [(frame([math.cos(a) * .22, math.sin(a) * .22, 1]), np.array([math.cos(a) * .15, math.sin(a) * .15, .1]), 1., np.ones(3)) for a in np.arange(6) * TAU / 6]))
    inside.append(lathe([(.10, .05), (.12, .5), (.10, .8), (.17, .9), (.12, .97), (0, .95)], 9, [lin('#c9d98a')] * 6))
    return join(petals), join(inside)


def build(b=1., seed=0, stem=6.0, lean=.2):
    r = rng(700 + seed)
    heads = [dict(x=0, h=1., s=1., f=(.1, 20), lean=lean, o=.96), dict(x=-1.0, h=.76, s=.88, f=(-.35, 14), lean=-.45, o=.72), dict(x=.95, h=.62, s=.84, f=(.4, 26), lean=.5, o=1.)]
    if seed % 3 == 1:
        heads = [dict(x=0, h=.95, s=1., f=(-.2, 30), lean=-.25, o=1.), dict(x=.95, h=.8, s=.84, f=(.4, 8), lean=.35, o=.6)]
    if seed % 3 == 2:
        heads = [dict(x=-.1, h=1., s=.95, f=(.3, 10), lean=.3, o=.78), dict(x=-.95, h=.66, s=.9, f=(-.5, 30), lean=-.5, o=1.), dict(x=.95, h=.84, s=.82, f=(.45, 18), lean=.3, o=.86)]
    petals, inner, stems, leaves = [], [], [], []
    for hi, hd in enumerate(heads):
        bb = float(np.clip(b * 1.1 - hi * .07, 0, 1))
        p, i_ = tulip_head(bb * hd['o'], r)
        size = hd['s'] * (.5 + .5 * float(smooth(0, .7, bb)))
        H = stem * .72 * hd['h']
        top = np.array([hd['x'] + hd['lean'], .1 * hi - .1, H])
        turn, pitch = hd['f']
        R = rot_z(turn + r.normal(0, .5)) if False else rot_z(turn) @ rot_x(D(pitch) * bb)
        spin = rot_z(.35 + r.random() * 2)
        petals.append(move(p, R @ spin, top, size)); inner.append(move(i_, R @ spin, top, size))
        path = curve([(hd['x'] * .4, 0, -.3), (hd['x'] * .85, .02, H * .4), (hd['x'] + hd['lean'] * .6, .02, H * .75), top + R @ np.array([0, 0, -.25]) * size, top + R @ np.array([0, 0, .06]) * size], 44)
        stems.append(tube(path, np.linspace(.095, .085, 44), 12, mix(lin('#6d9a52'), lin('#93b36a'), np.linspace(0, 1, 44))))
    lance = lambda v: np.where(v < .35, .55 + .45 * smooth(0, .35, v), (1 - ((v - .35) / .65) ** 1.7) ** .9 + .004)
    for k, (az, L, x) in enumerate([(-.2, 4.3, .15), (math.pi + .15, 4.0, -.2), (.5, 3.2, .55), (math.pi - .5, 3.3, -.6), (-1.2, 2.7, .1)]):
        grow = 1.
        flat = np.array([math.cos(az), math.sin(az) * .4, 0])
        lf = leaf(L * grow, .46, 2, 0, 1, .55, 1.0 + r.normal(0, .25), .05, .004, lance, ('#3f7350', '#5b9168', '#8fb88f'), seed=seed * 9 + k, nu=26, nv=60, twist=r.normal(0, .55), lift=.55, vein_width=.0001)
        # parallel veins
        uu = lf['uv'][:, 0] * 2 - 1
        lf['c'] = lf['c'] * (1 + .10 * np.cos(uu * 34))[:, None]
        leaves.append(move(lf, frame([-flat[0] * .8, -.5, .35], flat * .30 + np.array([0, 0, 1.0])), np.array([x + flat[0] * .1, flat[1] * .1 - .05, -.2])))
    add('petals', join(petals), surface('petal', .42, .42, .35, .2, (46, 1.6), .06, .12, 1.15))
    add('inner', join(inner), surface('inner', 0, .6))
    add('leaves', join(leaves), surface('leaf', .30, .42, .4, .1, (60, 2), .07, .12, 1.4))
    add('stem', join(stems), surface('stem', 0, .45, .35, .1, (10, 40), .06, .08, subsurface=.18))
    return dict(height=stem)
