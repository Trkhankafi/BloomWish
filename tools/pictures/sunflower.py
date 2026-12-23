from kit import *

D = math.radians


FACES = [((.12, 74), .35, 6.4), ((-.58, 66), -.45, 5.8), ((.62, 80), .5, 6.8)]


def build(b=1., seed=0, stem=None, face=None, lean=None, head_only=False):
    """b: 0 closed bud, 1 open. face: (turn, pitch in degrees) of the head."""
    f_, l_, s_ = FACES[seed % 3]
    face, lean, stem = face or f_, l_ if lean is None else lean, stem or s_
    r = rng(100 + seed)
    open_ = smooth(.18, .92, b)
    size = .5 + .5 * float(smooth(0, .75, b))
    head, green = [], []

    # ---- seeds and florets, in the spiral real sunflowers use
    N = 1000
    i = np.arange(N)
    q = np.sqrt((i + .5) / N)
    th = i * GOLDEN
    dome = lambda q: .2 * (1 - q ** 2.4) - .1 * np.exp(-(q / .3) ** 2)
    slope = np.gradient(dome(np.linspace(0, 1, 200)), 1 / 199)
    base = lathe([(0, .1), (.5, .09), (.9, -.02), (1.0, -.12)], 40, [lin('#241104')] * 4)
    base['v'][:, 2] = dome(np.clip(np.hypot(base['v'][:, 0], base['v'][:, 1]), 0, 1)) - .07
    head.append(base)
    bud = lambda c: lathe([(.012, 0), (.027, .02), (.031, .07), (.024, .115), (.010, .14), (0, .143)], 6, [lin(x) for x in c])
    tube_ = lambda c: lathe([(.014, 0), (.024, .03), (.026, .1), (.045, .135), (.03, .12), (.012, .13), (.012, .2), (.016, .225), (0, .235)], 7, [lin(x) for x in c])
    kinds = [
        (bud(['#2b2c08', '#43450f', '#64671d', '#8a8a2c', '#a5a23c', '#b8b24a']), lambda q: q < .3),
        (bud(['#1c0d03', '#33190a', '#4b270e', '#6d3c12', '#9a5a18', '#b9721f']), lambda q: (q >= .3) & (q < .66)),
        (tube_(['#221004', '#4a2309', '#8a4a10', '#f0a31a', '#5b2c0a', '#3a1b07', '#4a2208', '#ffc02e', '#ffd75c']), lambda q: q >= .66)
    ]
    for piece, test in kinds:
        places = []
        for k in np.flatnonzero(test(q + r.normal(0, .025, N))):
            a = -float(np.interp(q[k], np.linspace(0, 1, 200), slope))
            out = np.array([math.cos(th[k]), math.sin(th[k]), 0])
            axis = np.array([0, 0, 1.]) + out * (a * .8 + .25 * q[k] ** 2) + r.normal(0, .07, 3)
            t = out * q[k] + np.array([0, 0, dome(q[k]) - .06])
            s = (.8 + .45 * q[k]) * (1 + r.normal(0, .08))
            places.append((frame(axis) @ rot_z(r.random() * TAU), t, (s, s, s * (.85 + .4 * r.random())), np.full(3, .75 + .5 * r.random())))
        head.append(copies(piece, places))
    disc = join(head)
    disc['c'] = mix(disc['c'] * lin('#d6e39a') * 1.4, disc['c'], float(smooth(.35, .9, b)))

    # ---- the golden rays
    shape = lambda v: np.where(v < .4, .4 + .6 * np.sin(np.clip(v / .4, 0, 1) * np.pi / 2) ** .9, (1 - np.clip((v - .4) / .6, 0, 1) ** 2.1) ** .8 * .985 + .015 * (1 - v))
    rays = []
    rows = [(21, .0, 17, -34, 1.38), (22, .5, 5, -30, 1.46), (14, .25, -8, -22, 1.36)]
    for row, (n, off, e_, d_, len_) in enumerate(rows):
        for k in range(n):
            late = float(smooth(.2 + r.random() * .14, .82 + r.random() * .16, b))
            sd = int(r.integers(1e6))
            e = D(e_ + r.normal(0, 6)) * late + D(97 + r.normal(0, 4)) * (1 - late)
            d = D(d_ + r.normal(0, 13)) * late + D(48) * (1 - late)
            L = len_ * (1 + r.normal(0, .07)) * (.38 + .62 * float(smooth(.05, .9, b)))
            ph, amp = r.random() * 6, .02 + .035 * r.random()
            notch = r.random() * .3

            def relief(u, v, ph=ph, amp=amp, sd=sd):
                groove = .028 * np.cos(u * np.pi * 2.6) * np.sin(np.pi * np.clip(v * 1.05, 0, 1)) ** .5
                edge = amp * np.sin(v * 8 + ph) * u * np.abs(u)
                return groove + edge + .022 * value_noise(u * 1.7 + ph, v * 4, sd)

            def color(u, v, sd=sd, late=late, g=1 + r.normal(0, .07), warm=r.random()):
                c = ramp([(0, '#cf6a00'), (.12, '#f2a000'), (.35, '#ffc60a'), (.75, '#ffd21f'), (1, '#ffdf55')], v + .05 * value_noise(u * 5, v * 2, sd))
                line = np.abs(np.sin(u * 8.5 + value_noise(u * 2, v * 3, sd) * .8))
                c = c * (1 - .16 * (1 - line) ** 2 * (1 - v * .5))[..., None]
                c = c * mix(np.array([1, .94, .7]), np.array([1, 1.05, 1.2]), warm)
                return mix(ramp([(0, '#7d9a3a'), (.6, '#a9b93c'), (1, '#c9c83e')], v), c, float(smooth(-.15, .9, late))) * g
            rays.append(petal(TAU * (k + off) / n + r.normal(0, .06), .9, -.05 - .045 * row, L, .255 * (1 + r.normal(0, .08)) * (.55 + .45 * late), e, d, 1.35,
                              cup=.35 * r.normal(.5, .5), twist=r.normal(0, .3) * late, outline=shape, relief=relief, color=color, nu=16, nv=30, side=r.normal(0, .05)))

    # ---- green bracts and the back of the head
    leafy = lambda v: np.where(v < .3, .72 + .28 * np.sin(np.clip(v / .3, 0, 1) * np.pi / 2), (1 - np.clip((v - .3) / .7, 0, 1) ** 1.25) ** 1.05 + .01)
    for row, (n, e_, len_) in enumerate([(17, -14, .85), (16, -34, .95)]):
        for k in range(n):
            late = float(smooth(.0 + .1 * r.random(), .5 + r.random() * .15, b))
            e = D(e_ + r.normal(0, 9)) * late + D(88) * (1 - late)
            d = D(-32 + r.normal(0, 12)) * late + D(66) * (1 - late)
            sd = int(r.integers(1e6))
            tone = lambda u, v, sd=sd: mix(ramp([(0, '#5d8f3a'), (.5, '#47792c'), (1, '#6f9a3f')], v), lin('#a7c777') * np.ones(3), np.exp(-(u / .1) ** 2) * .6 * (1 - v)) * (1 + .12 * value_noise(u * 3, v * 5, sd))[..., None]
            green.append(petal(TAU * (k + row * .5) / n + r.normal(0, .07), .84, -.17 - .07 * row, len_ * (1 + r.normal(0, .08)), .27, e, d, 1.1, cup=.4, outline=leafy, color=tone, nu=8, nv=16,
                               relief=lambda u, v: .02 * np.cos(u * np.pi * 3) * (1 - v)))
    back = lathe([(1.0, -.1), (.98, -.22), (.8, -.42), (.45, -.62), (.2, -.78), (.14, -.95)], 36, [lin(c) for c in ('#5a8a37', '#5a8a37', '#548433', '#4f7f31', '#5d8c39', '#6c9a43')])
    green.append(back)

    # ---- turn the head, then the stem and leaves under it
    H = 0 if head_only else stem
    top = np.array([0. if head_only else lean, 0, H])
    turn, pitch = face
    nod = D(pitch) * (.25 + .75 * float(smooth(.1, .8, b)))
    R = rot_z(turn) @ rot_x(nod)
    put = lambda p: move(p, R, top, size)
    rays, disc, green = put(join(rays)), put(disc), put(join(green))
    neck = top + R @ np.array([0, 0, -.8]) * size
    path = curve([(0, 0, -.4), (.04, .02, H * .3), (lean * .35, .05, H * .66), neck + np.array([0, .12, -.55]) * size, neck + np.array([0, .03, -.12]) * size, neck + R @ np.array([0, 0, .2]) * size], 60)
    t = np.linspace(0, 1, 60)
    stalk = tube(path, (.155 - .03 * t) * 1., 16, mix(lin('#4d7d30'), lin('#6f9c46'), t))
    leaves = []
    spots = [(.27, -.35, 2.3, 1), (.42, math.pi + .3, 2.2, 2), (.60, .5, 1.75, 3), (.76, math.pi - .4, 1.25, 4)]
    if seed % 3 == 1:
        spots = [(at, math.pi - az, L, sd) for at, az, L, sd in spots]
    heart = lambda v: np.where(v < .3, .42 + .58 * np.sin(np.clip(v / .3, 0, 1) * np.pi / 2) ** .75, (1 - np.clip((v - .3) / .7, 0, 1) ** 1.6) ** 1.05 + .004)
    for at, az, L, sd in spots:
        grow = 1.
        az += r.normal(0, .18)
        L *= grow * (1 + r.normal(0, .08))
        p = path[int(at * 59)]
        flat = np.array([math.cos(az), math.sin(az), 0])
        end = p + flat * L * .42 + np.array([0, 0, L * .2])
        leaves.append(tube(curve([p, p + flat * L * .16 + np.array([0, 0, L * .12]), end], 12), np.linspace(.055, .035, 12) * grow, 8, mix(lin('#7fa850'), lin('#a9c67c'), np.linspace(0, 1, 12))))
        # the blade tips towards the viewer, so its upper side shows
        x_axis = flat * .95 + np.array([0, 0, -.12])
        up = np.array([-flat[0] * .1, -.62, .78])
        lf = leaf(L, L * .40, 5, .035, 22, .10, .85 + r.normal(0, .2), .03 * L, .05, heart, ('#2c5a1e', '#447f2c', '#86b05a'), seed=seed * 10 + sd, twist=r.normal(0, .3), nu=72, nv=150, vein_angle=1.5, vein_width=.03)
        leaves.append(move(lf, frame(up, x_axis), end))
    hair = [fuzz(stalk, 9000, .045, 1, thick=.035), fuzz(green, 7000, .04 * size, 2, thick=.035)]

    if head_only:
        stalk, leaves, hair = None, [], [fuzz(green, 7000, .04 * size, 2, thick=.035)]
    petal_mat = surface('ray', .46, .5, .3, .15, (34, 2.2), .1, .2, 1.25)
    disc_mat = surface('disc', .12, .75, .2, .1, (8, 8), .1, .1)
    leaf_mat = surface('leaf', .34, .46, .42, .05, (26, 40), .13, .25, 1.5)
    stem_mat = surface('stem', .0, .55, .35, .1, (18, 60), .12, .15, subsurface=.15)
    hair_mat = surface('hair', .5, .6, .2, 0, (1, 1), 0, 0, 1.3)
    add('rays', rays, petal_mat)
    add('disc', disc, disc_mat)
    add('green', green, leaf_mat)
    if stalk is not None:
        add('stem', stalk, stem_mat)
    if leaves:
        add('leaves', join(leaves), leaf_mat)
    add('hair', join(hair), hair_mat, False)
    return dict(center=top, height=H)
