from kit import *

D = math.radians


def blossom(b, r):
    petals, inner = [], []
    o = float(smooth(.25, 1., b))
    shape = lambda v: np.where(v < .62, .16 + .84 * np.sin(np.clip(v / .62, 0, 1) * np.pi / 2) ** 1.25, np.sqrt(np.clip(1 - ((v - .62) / .383) ** 2.3, 0, 1)))
    for k in range(5):
        sd, ph = int(r.integers(1e6)), r.random() * 6
        e = D(24 + r.normal(0, 7)) * o + D(80) * (1 - o)
        d = D(-6 + r.normal(0, 9)) * o + D(48) * (1 - o)

        def relief(u, v, sd=sd, ph=ph):
            return .022 * np.sin(v * 6 + ph + u * 2) * np.abs(u) ** 1.5 + .014 * value_noise(u * 2 + ph, v * 4, sd)

        def color(u, v, sd=sd):
            c = ramp([(0, '#e98aae'), (.16, '#f6b9cf'), (.5, '#ffdfe9'), (1, '#fff0f5')], v + .05 * np.abs(u))
            vein = np.abs(np.sin(u * 9 * (1 - .3 * v) + .4 * value_noise(u * 3, v * 3, sd)))
            c = c * mix(np.ones(3), np.array([1, .93, .96]), (1 - vein) ** 3)
            return mix(lin('#e06a96') * np.ones_like(c), c, .25 + .75 * o)
        p = petal(TAU * k / 5 + r.normal(0, .05), .035, .0, .56 * (.6 + .4 * o), .29 * (.6 + .4 * o), e, d, 1.2, wrap=.5 * (1 - o) + .1, rho=.16, cup=.30, outline=shape, relief=relief, color=color, nu=14, nv=16, twist=r.normal(0, .15))
        # the small notch in every petal
        uu, vv = p['uv'][:, 0] * 2 - 1, p['uv'][:, 1]
        pull = np.exp(-(uu / .16) ** 2) * smooth(.78, 1, vv) * .085 * o
        dir_ = np.array([math.cos(TAU * k / 5), math.sin(TAU * k / 5), 0])
        p['v'] = p['v'] - pull[:, None] * dir_
        petals.append(p)
    if b > .35:
        for k in range(22):
            az = r.random() * TAU
            sp = (.10 + .19 * r.random()) * o
            tip = np.array([math.cos(az) * sp, math.sin(az) * sp, .20 + .10 * r.random()])
            inner.append(tube([(math.cos(az) * .015, math.sin(az) * .015, .0), tip * np.array([.5, .5, .55]), tip], [.0055, .005, .004], 4, lin('#f9d3e0')))
            inner.append(move(lathe([(0, -.014), (.014, 0), (0, .014)], 5, [lin('#e0a020'), lin('#ffd24a'), lin('#ffdf70')]), None, tip))
        inner.append(lathe([(.05, .0), (.03, .012), (0, .016)], 10, [lin('#c94f7d'), lin('#d96a92'), lin('#e58aa8')]))
    cup_ = lathe([(.012, -.20), (.034, -.17), (.046, -.09), (.050, -.01), (.03, .0)], 9, [lin(c) for c in ('#7a4a3a', '#8a3d45', '#973f4c', '#a04a55', '#a04a55')])
    inner.append(cup_)
    sep = lambda v: (1 - v ** 1.5) * .98 + .02
    for k in range(5):
        inner.append(petal(TAU * (k + .5) / 5, .045, -.02, .17, .05, D(10) * o + D(70) * (1 - o), D(-20), outline=sep, nu=4, nv=5, color=lambda u, v: lin('#96414d') * np.ones(u.shape + (3,))))
    return join(petals), join(inner)


def build(b=1., seed=0, stem=6.3):
    r = rng(1300 + seed)
    H = stem * .92
    trunk = curve([(0, 0, -.4), (.10, 0, H * .26), (-.18, .05, H * .52), (.14, 0, H * .78), (-.02, 0, H * 1.0)], 60)
    limbs = [(.30, .92, 2.5), (.40, math.pi - .74, 2.7), (.56, .70, 2.3), (.66, math.pi - .62, 2.0), (.80, .85, 1.35), (.88, math.pi - .95, 1.0)]
    if seed % 3 == 1:
        limbs = [(.26, math.pi - .85, 2.5), (.38, .72, 2.9), (.54, math.pi - .58, 2.4), (.70, .66, 1.8), (.84, math.pi - .8, 1.2)]
    if seed % 3 == 2:
        limbs = [(.32, .80, 2.7), (.36, math.pi - .66, 2.3), (.58, .78, 1.9), (.62, math.pi - .70, 2.1), (.82, math.pi - 1.0, 1.2), (.86, .8, 1.0)]
    bark, paths, petals, inner, leaves = [(trunk, np.linspace(.125, .032, 60))], [trunk[32:]], [], [], []
    for n_, (at, ang, L) in enumerate(limbs):
        q_ = rng(seed * 77 + n_)
        p = trunk[int(at * 59)]
        d = np.array([math.cos(ang), q_.normal(0, .22), math.sin(ang)])
        q = curve([p, p + d * L * .33 + np.array([0, 0, -.05]), p + d * L * .66 + np.array([d[0] * .12, 0, .05 * L]), p + d * L + np.array([d[0] * .1, 0, .15 * L])], 40)
        bark.append((q, np.linspace(.062, .016, 40)))
        paths.append(q[9:])
        # a side twig
        j = q[int(18 + 8 * q_.random())]
        e = d * .55 + np.array([0, q_.normal(0, .3), .85 if n_ % 2 else -.10])
        tw = curve([j, j + e * L * .16, j + e * L * .34 + np.array([0, 0, .04])], 18)
        bark.append((tw, np.linspace(.03, .012, 18)))
        paths.append(tw[4:])
    wood = []
    for q, rad in bark:
        t = tube(q, rad * (1 + .10 * value_noise(np.arange(len(q)) * .7, np.zeros(len(q)), seed)), 11)
        n = value_noise(t['uv'][:, 0] * 5, t['uv'][:, 1] * 46, seed)
        t['c'] = mix(lin('#3d2620'), lin('#7a5548'), .5 + .5 * n)
        wood.append(t)
    k = 0
    for q in paths:
        L = np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
        spots = max(2, int(L / .30))
        for c in range(spots):
            k += 1
            w = rng(seed * 5000 + k)
            at = (c + .5 + w.normal(0, .18)) / spots
            p = q[int(np.clip(at, 0, .999) * len(q))]
            for f in range(int(w.integers(1, 4))):
                g = rng(seed * 90000 + k * 10 + f)
                late, small, a, up = g.random(), g.random(), g.random() * TAU, g.normal(0, 1)
                bb = float(np.clip(b * 1.28 - .28 * late, 0, 1))
                if small < .15:
                    bb = min(bb, .32)
                d = np.array([math.cos(a), -.60 + .35 * up, .25 + .75 * math.sin(a)])
                d /= np.linalg.norm(d)
                s = (.56 + .20 * g.random()) * (.45 + .55 * float(smooth(.1, .8, bb)))
                ped = .15 + .14 * g.random()
                end = p + d * ped
                R = frame(d + g.normal(0, .25, 3)) @ rot_z(g.random() * TAU)
                pt, i_ = blossom(bb, g)
                at_ = end + R @ np.array([0, 0, .15 * s])
                petals.append(move(pt, R, at_, s)); inner.append(move(i_, R, at_, s))
                inner.append(tube(curve([p, p + d * ped * .5 + np.array([0, 0, .02]), end], 7), .010, 5, lin('#7f8f45')))
            if w.random() < .42:
                a = w.random() * TAU
                d = np.array([math.cos(a), -.2, .5 + .5 * math.sin(a)])
                ll = (.34 + .24 * w.random()) * (.45 + .55 * float(smooth(.5, 1, b)))
                lf = leaf(ll, ll * .24, 7, .07, 18, .35, .5, .02, .02 * ll, lambda v: np.sin(np.pi * np.clip(v, 0, 1) ** .85) ** .8 * .99 + .008, ('#6a7a2a', '#8f9a42', '#c2b46a'), seed=k, nu=14, nv=30)
                leaves.append(move(lf, frame([0, -.7, .6], d), p))
    add('petals', join(petals), surface('petal', .46, .55, .2, .1, (16, 2), .03, .06, 1.05))
    add('inner', join(inner), surface('inner', .15, .6, .2))
    if leaves:
        add('leaves', join(leaves), surface('leaf', .35, .4, .4, 0, (20, 30), .1, .1, 1.4))
    add('wood', join(wood), surface('bark', 0, .8, .2, 0, (12, 60), .3, .8))
    return dict(height=stem)
