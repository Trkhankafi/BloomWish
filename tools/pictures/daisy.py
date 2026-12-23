from kit import *

D = math.radians


def build(b=1., seed=0, stem=6.2, lean=.3, faces=((.1, 62), (-.5, 40), (.7, 78))):
    """A small clump of daisies: one tall, two shorter."""
    r = rng(300 + seed)
    heads = [dict(x=0, h=1., s=1., f=faces[0], lean=lean), dict(x=-.75, h=.70, s=.80, f=faces[1], lean=-.75), dict(x=.7, h=.52, s=.72, f=faces[2], lean=.8)]
    if seed % 3 == 1:
        heads = [dict(x=.1, h=1., s=1., f=(-.25, 70), lean=-.35), dict(x=.7, h=.66, s=.82, f=(.6, 48), lean=.85)]
    if seed % 3 == 2:
        heads = [dict(x=-.1, h=.94, s=.95, f=(.35, 52), lean=.55), dict(x=-.8, h=.72, s=.85, f=(-.55, 74), lean=-.6), dict(x=.55, h=.46, s=.6, f=(.2, 30), lean=.9)]
    petals, discs, greens, stems = [], [], [], []
    for hi, hd in enumerate(heads):
        bb = float(np.clip(b * 1.12 - hi * .06, 0, 1))
        p, d, g = flower(bb, r)
        size = hd['s'] * (.5 + .5 * float(smooth(0, .7, bb)))
        H = stem * hd['h']
        top = np.array([hd['x'] + hd['lean'], (hi - 1) * .12, H])
        turn, pitch = hd['f']
        R = rot_z(turn) @ rot_x(D(pitch) * (.2 + .8 * float(smooth(.15, .85, bb))))
        put = lambda q: move(q, R, top, size)
        petals.append(put(p)); discs.append(put(d)); greens.append(put(g))
        path = curve([(hd['x'] * .35, 0, -.3), (hd['x'] * .8 + r.normal(0, .08), 0, H * .35), (hd['x'] + hd['lean'] * .55, .02, H * .72), top + R @ np.array([0, 0, -.55]) * size, top + R @ np.array([0, 0, -.1]) * size], 46)
        stems.append(tube(path, np.linspace(.062, .05, 46) * (.65 + .35 * hd['s']), 10, mix(lin('#5d8a3c'), lin('#86a84f'), np.linspace(0, 1, 46))))
    # spoon-shaped leaves at the foot and a few small ones up the stem
    leaves = []
    spoon = lambda v: np.where(v < .55, .22 + .78 * smooth(.12, .62, v), np.sqrt(np.clip(1 - ((v - .55) / .45) ** 2.4, 0, 1)) + .003)
    for k in range(9):
        az = k * 2.4 + r.normal(0, .3)
        L = (1.5 + .7 * r.random()) 
        flat = np.array([math.cos(az), math.sin(az) * .5, 0])
        lf = leaf(L, .27, 4, .16, 7, .16, 1.15, .03, .012, spoon, ('#33601f', '#4d8430', '#7fa84f'), seed=seed * 20 + k, nu=22, nv=50, twist=r.normal(0, .3), lift=1.05)
        leaves.append(move(lf, frame([-flat[0] * .5, -.55, .7], flat * .8 + np.array([0, 0, .5])), np.array([flat[0] * .1, flat[1] * .1, -.12])))
    add('petals', join(petals), surface('white', .42, .55, .25, .12, (22, 2), .035, .14, 1.0))
    add('discs', join(discs), surface('disc', .1, .7, .2, .1, (6, 6), .08, .1, subsurface=.1))
    leaf_mat = surface('leaf', .3, .45, .4, .05, (24, 30), .12, .2, 1.4)
    add('greens', join(greens + leaves), leaf_mat)
    st = join(stems)
    add('stems', st, surface('stem', 0, .55, .35, .1, (14, 50), .1, .15, subsurface=.15))
    add('hair', fuzz(st, 5000, .028, 3, thick=.05), surface('hair', .5, .6, .2, 0, (1, 1), 0, 0, 1.3), False)
    return dict(height=stem)


def flower(b, r):
    petals, disc, green = [], [], []
    n = 34
    shape = lambda v: np.where(v < .7, .42 + .58 * smooth(0, .62, v), np.sqrt(np.clip(1 - ((v - .7) / .305) ** 2.6, 0, 1)))
    for row, (cnt, off, e_, d_, len_) in enumerate([(21, 0, 10, -20, 1.32), (19, .5, 0, -22, 1.36)]):
        for k in range(cnt):
            late = float(smooth(.2 + r.random() * .15, .85 + r.random() * .14, b))
            e = D(e_ + r.normal(0, 6)) * late + D(92) * (1 - late)
            d = D(d_ + r.normal(0, 10)) * late + D(26) * (1 - late)
            sd = int(r.integers(1e6)); ph = r.random() * 6
            L = len_ * (1 + r.normal(0, .05)) * (.4 + .6 * float(smooth(.05, .9, b)))

            def relief(u, v, sd=sd, ph=ph):
                # two grooves, and a notched tip
                return .02 * np.cos(u * np.pi * 2.9) * np.sin(np.pi * np.clip(v, .02, 1)) ** .4 + .014 * value_noise(u * 1.4 + ph, v * 3, sd) - .05 * v ** 6 * np.cos(u * 5 + ph)

            def color(u, v, sd=sd, g=1 + r.normal(0, .02), late=late):
                c = ramp([(0, '#dfe3a8'), (.12, '#f3f1dc'), (.4, '#fbfaf5'), (1, '#ffffff')], v)
                line = np.abs(np.cos(u * np.pi * 1.45))
                c = c * (1 - .05 * (1 - line) ** 3)[..., None]
                c = mix(c, c * lin('#ffd3e2') * 1.0, smooth(.86, 1.02, v) * .35 * (sd % 3 == 0))
                return mix(lin('#c3d08a') * np.ones_like(c), c, float(smooth(-.1, .8, late))) * g
            petals.append(petal(TAU * (k + off) / cnt + r.normal(0, .05), .42, -.03 - .03 * row, L, .118 * (1 + r.normal(0, .08)) * (.6 + .4 * late), e, d, 1.4, cup=r.normal(.15, .3), twist=r.normal(0, .28) * late,
                                outline=shape, relief=relief, color=color, nu=12, nv=24, side=r.normal(0, .05)))
    N = 420
    i = np.arange(N); q = np.sqrt((i + .5) / N); th = i * GOLDEN
    dome = lambda q: .30 * np.sqrt(np.clip(1.02 - q ** 2.2, 0, 2)) - .06 * np.exp(-(q / .28) ** 2)
    base = lathe([(0, .1), (.3, .1), (.5, -.02), (.56, -.15)], 28, [lin('#a86a00')] * 4)
    base['v'][:, 2] = dome(np.clip(np.hypot(base['v'][:, 0], base['v'][:, 1]) / .55, 0, 1)) - .09
    disc.append(base)
    bud = lathe([(.008, 0), (.021, .012), (.026, .04), (.02, .066), (.008, .078), (0, .08)], 6, [lin(c) for c in ('#b87800', '#d99100', '#f0ad00', '#ffc61a', '#ffd84a', '#ffe06a')])
    star = lathe([(.01, 0), (.018, .03), (.034, .07), (.02, .066), (.008, .075), (.009, .11), (0, .118)], 5, [lin(c) for c in ('#b87800', '#e09a00', '#ffcb1f', '#e8a200', '#e09000', '#ffb400', '#ffe37a')])
    for piece, test in ((bud, q < .62), (star, q >= .62)):
        places = []
        for k in np.flatnonzero(test):
            out = np.array([math.cos(th[k]), math.sin(th[k]), 0])
            axis = np.array([0, 0, 1.]) + out * 1.35 * q[k] ** 2.2 + r.normal(0, .08, 3)
            s = (.8 + .35 * q[k]) * (1 + r.normal(0, .07))
            places.append((frame(axis) @ rot_z(r.random() * TAU), out * q[k] * .55 + np.array([0, 0, dome(q[k]) - .05]), s, mix(np.array([.82, 1.0, .55]), np.ones(3), smooth(.08, .34, q[k])) * (.85 + .3 * r.random())))
        disc.append(copies(piece, places))
    leafy = lambda v: np.where(v < .5, 1., np.sqrt(np.clip(1 - ((v - .5) / .505) ** 2.2, 0, 1)))
    for row in range(2):
        for k in range(13):
            late = float(smooth(.05, .6, b))
            e = D(-6 - 14 * row + r.normal(0, 4)) * late + D(86) * (1 - late)
            green.append(petal(TAU * (k + row * .5) / 13, .34, -.12 - .03 * row, .5 * (1 + .25 * (1 - late)), .10, e, D(8) * late + D(34) * (1 - late), 1, cup=.3, outline=leafy, nu=6, nv=10,
                               color=lambda u, v: ramp([(0, '#5d8a3c'), (.7, '#4d7a32'), (1, '#7d8f4a')], v)))
    green.append(lathe([(.5, -.08), (.42, -.2), (.2, -.32), (.07, -.42), (.05, -.6)], 20, [lin('#5a8a3a')] * 5))
    disc = join(disc)
    ripe = float(smooth(.22, .62, b))
    disc['c'] = mix(np.array([.16, .24, .07]) * (.6 + disc['c'].mean(1, keepdims=True)), disc['c'], ripe)
    disc['v'] = disc['v'] * np.array([1, 1, .55 + .45 * ripe])
    return join(petals), disc, join(green)
