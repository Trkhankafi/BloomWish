from kit import *

D = math.radians
S = np.interp


def rose_head(b, r, n=44, tone=1.):
    petals, green = [], []
    shape = lambda v: np.where(v < .66, .26 + .74 * np.sin(np.clip(v / .66, 0, 1) * np.pi / 2) ** 1.15, np.sqrt(np.clip(1 - ((v - .66) / .34) ** 2.3, 0, 1)) * .97 + .03 * (1 - v))
    for k in range(n):
        o = k / (n - 1)                       # 0 heart of the rose, 1 outermost petal
        op = o ** 1.05 * float(smooth(.12, 1.0, b)) * (1 - .10 * (1 - o)) + r.normal(0, .02)
        op = float(np.clip(op, 0, 1.02))
        grow = .62 + .38 * float(smooth(.0, .8, b))
        L = (.66 + .80 * o ** .8) * grow * (1 + r.normal(0, .035))
        W = (.34 + .56 * o ** .75) * (.8 + .2 * grow) * (1 + r.normal(0, .05))
        base, cup_, mid, tip = S(op, [0, .35, 1], [70, 44, 4]), S(op, [0, .4, 1], [92, 84, 40]), S(op, [0, .4, 1], [97, 80, 20]), S(op, [0, .25, .6, 1], [98, 78, 18, -52])
        j = r.normal(0, 4)
        elev = lambda v, a=(base, cup_, mid, tip), j=j: np.radians(np.interp(v, [0, .32, .68, 1], a) + j)
        roll = (.015 + .13 * op) * (1 + r.normal(0, .25))
        sd, ph = int(r.integers(1e6)), r.random() * 6
        ruff = .012 + .035 * op

        def relief(u, v, roll=roll, sd=sd, ph=ph, ruff=ruff):
            edge = -roll * (np.abs(u) ** 3.2 * smooth(.25, .85, v) * 1.5)
            return edge + ruff * np.sin(u * 5 + ph) * v ** 3 + .02 * value_noise(u * 2 + ph, v * 3, sd) * v

        def color(u, v, o=o, sd=sd, g=1 + r.normal(0, .045)):
            heart = ramp([(0, '#8e0d33'), (.35, '#b51543'), (.75, '#c92350'), (1, '#dc4a72')], v)
            outer = ramp([(0, '#d99a86'), (.10, '#c93a62'), (.35, '#d83265'), (.75, '#e54f80'), (1, '#f07da2')], v)
            c = mix(heart, outer, smooth(.0, .75, o))
            fan = np.abs(np.sin((u * 7 + value_noise(u * 3, v * 3, sd) * .7)))
            c = c * (1 - .07 * (1 - fan) ** 2)[..., None]
            c = c * (1 - .10 * smooth(.9, 1.0, np.abs(u)))[..., None]
            return c * g * tone
        petals.append(petal(k * GOLDEN + r.normal(0, .1), .035 + .05 * o, .10 * (1 - o) - .05 * o, L, W, wrap=float(S(op, [0, .4, 1], [1, .97, .72])), rho=float(S(o, [0, .3, 1], [.075, .16, .40])), cup=0, elev=elev,
                            outline=shape, relief=relief, color=color, nu=22, nv=26, lap=(.012 + .02 * (1 - o)) * (1 if k % 2 else 1), twist=r.normal(0, .06)))
    # sepals and hip
    blade = lambda v: np.where(v < .25, .8 + .2 * smooth(0, .25, v), (1 - ((v - .25) / .75) ** .9) * .98 + .02)
    late = float(smooth(.1, .75, b))
    for k in range(5):
        elev = lambda v, j=r.normal(0, 8): np.radians(np.interp(v, [0, .4, 1], [S(late, [0, 1], [70, -8]) + j, S(late, [0, 1], [84, -42]) + j, S(late, [0, 1], [88, -58]) + j]))
        green.append(petal(TAU * k / 5 + .2, .07, -.07, .95, .15, elev=elev, wrap=.4, rho=.2, cup=.25, outline=blade, nu=8, nv=18, twist=r.normal(0, .3),
                           color=lambda u, v: ramp([(0, '#5c8a3f'), (.6, '#4c7a33'), (1, '#7d9a4c')], v)))
    green.append(lathe([(.10, -.03), (.145, -.10), (.15, -.2), (.10, -.30), (.055, -.38), (.05, -.55)], 18, [lin(c) for c in ('#5c8a3f', '#5f8f42', '#5a883d', '#56833a', '#5b7f3a', '#5b7f3a')]))
    return join(petals), join(green)


def spray(at, direction, L, r, seed, grow=1.):
    """A rose leaf: five toothed leaflets on one stalk."""
    d = np.asarray(direction, float); d /= np.linalg.norm(d)
    side = np.cross([0, 0, 1.], d); side /= np.linalg.norm(side)
    P = curve([at, at + d * L * .3 + np.array([0, 0, .06 * L]), at + d * L * .62 + np.array([0, 0, .03 * L]), at + d * L * .8 + np.array([0, 0, -.03 * L])], 20)
    out = [tube(P, np.linspace(.03, .018, 20) * grow, 6, lin('#7a8f4a'))]
    toothed = lambda v: np.sin(np.pi * np.clip(v, 0, 1) ** .82) ** .72 * .99 + .008
    for i, (t, sgn, s) in enumerate([(.45, 1, .72), (.45, -1, .72), (.78, 1, .86), (.78, -1, .86), (1, 0, 1.)]):
        p = P[int(t * 19)]
        ax = d * (1 if sgn == 0 else .55) + side * sgn * .85 + np.array([0, 0, -.12 + r.normal(0, .1)])
        ll = L * .46 * s * grow
        lf = leaf(ll, ll * .34, 6, .06, 19, .20, .55 + r.normal(0, .15), .02, .02 * ll, toothed, ('#265420', '#3a7330', '#5f9048'), seed=seed + i, nu=44, nv=114, twist=r.normal(0, .2), vein_angle=1.3, vein_width=.03)
        out.append(move(lf, frame([d[0] * -.15, -.62, .75], ax), p))
    return join(out)


def build(b=1., seed=0, stem=6.3, lean=.25):
    r = rng(500 + seed)
    heads = [dict(x=0, h=1., s=1.08, f=(.08, 56), lean=lean, b=1.), dict(x=.95, h=.66, s=.62, f=(.5, 30), lean=.5, b=.52)]
    if seed % 3 == 1:
        heads = [dict(x=0, h=.96, s=1.05, f=(-.35, 66), lean=-.3, b=.94), dict(x=-.9, h=.60, s=.5, f=(-.4, 22), lean=-.4, b=.34)]
    if seed % 3 == 2:
        heads = [dict(x=0, h=1., s=1.0, f=(.4, 44), lean=.3, b=.86), dict(x=-1.0, h=.72, s=.86, f=(-.45, 62), lean=-.45, b=.98)]
    petals, greens, stems, leaves = [], [], [], []
    main = None
    for hi, hd in enumerate(heads):
        bb = float(np.clip(b * 1.1 - hi * .08, 0, 1)) * hd['b']
        p, g = rose_head(bb, r, 44 if hd['s'] > .8 else 34)
        size = hd['s'] * (.55 + .45 * float(smooth(0, .7, b)))
        H = stem * hd['h']
        top = np.array([hd['x'] + hd['lean'], -.1 * hi, H])
        turn, pitch = hd['f']
        R = rot_z(turn) @ rot_x(D(pitch) * (.25 + .75 * float(smooth(.15, .85, b))))
        petals.append(move(p, R, top, size)); greens.append(move(g, R, top, size))
        under = top + R @ np.array([0, 0, -.5]) * size
        if hi == 0:
            path = curve([(0, 0, -.4), (.10, .02, H * .3), (-.06, .04, H * .62), under + np.array([0, .08, -.5]), under, top + R @ np.array([0, 0, -.25]) * size], 60)
            main = path
            stems.append(tube(path, np.linspace(.085, .055, 60), 12, mix(lin('#41682c'), lin('#7a8f43'), np.linspace(0, 1, 60) ** 1.5)))
        else:
            j = main[int(59 * .34)]
            path = curve([j, j + np.array([(top[0] - j[0]) * .42, 0, (under[2] - j[2]) * .30]), j + np.array([(top[0] - j[0]) * .86, .02, (under[2] - j[2]) * .72]), under, top + R @ np.array([0, 0, -.25]) * size], 40)
            stems.append(tube(path, np.linspace(.055, .040, 40), 10, mix(lin('#4a7030'), lin('#8a9348'), np.linspace(0, 1, 40))))
    # thorns
    thorn = lathe([(.05, 0), (.032, .05), (.012, .11), (0, .15)], 7, [lin('#7d8a45'), lin('#a56b4a'), lin('#b04a45'), lin('#8a3a3a')])
    places = []
    for k in range(9):
        p = main[8 + k * 5]
        a = k * 2.3 + r.normal(0, .3)
        n = np.array([math.cos(a), math.sin(a) * .6, -.25])
        places.append((frame(n), p + n * .05, .75, np.ones(3)))
    stems.append(copies(thorn, places))
    for i, (at, az, L) in enumerate([(.22, -.3, 1.9), (.36, math.pi + .2, 1.8), (.55, .25, 1.6), (.70, math.pi - .3, 1.35)]):
        grow = 1.
        if True:
            az += r.normal(0, .2)
            leaves.append(spray(main[int(at * 59)], [math.cos(az), math.sin(az) * .6 - .15, .28], L * (.4 + .6 * grow), r, seed * 40 + i * 6, max(.5, grow)))
    add('petals', join(petals), surface('petal', .42, .58, .22, .30, (26, 2.6), .07, .16, 1.12, subsurface=.08))
    leaf_mat = surface('leaf', .24, .34, .5, .0, (30, 44), .12, .18, 1.5)
    add('green', join(greens + leaves), leaf_mat)
    add('stem', join(stems), surface('stem', 0, .45, .4, 0, (10, 40), .12, .12, subsurface=.12))
    return dict(height=stem)
