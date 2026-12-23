from kit import *

D = math.radians


def mop(b, r, n=190, hue=0.):
    """A round head of four-petalled florets, radius about 1.5."""
    petals, eyes = [], []
    o = float(smooth(.2, 1., b))
    shape = lambda v: np.where(v < .55, .24 + .76 * np.sin(np.clip(v / .55, 0, 1) * np.pi / 2) ** 1.1, np.sqrt(np.clip(1 - ((v - .55) / .455) ** 2.6, 0, 1)) * .985 + .015)
    tones = [ramp([(0, '#dfe8c8'), (.18, a), (.6, m), (1, e)], np.linspace(0, 1, 12)) for a, m, e in (('#c3d0f6', '#9db4ee', '#b9c9f7'), ('#cfcdf7', '#aeaaee', '#c9c5f8'), ('#cfe2fa', '#a6c8f4', '#c4dcfa'), ('#e0d6fa', '#c3b2f0', '#dccff9'))]
    for i in range(n):
        q = (i + .5) / n
        z = 1 - 1.52 * q
        a = i * GOLDEN
        s = math.sqrt(max(0, 1 - z * z))
        d = np.array([math.cos(a) * s, math.sin(a) * s, z]) + r.normal(0, .035, 3)
        d /= np.linalg.norm(d)
        late = float(np.clip(smooth(.1 + .25 * q, .75 + .25 * q, b), 0, 1))
        size = (.262 + .035 * r.random()) * (.28 + .72 * late)
        R = frame(d + r.normal(0, .10, 3)) @ rot_z(r.random() * TAU)
        pos = d * np.array([1.22, 1.22, 1.02]) * (.62 + .38 * o) * (1 + r.normal(0, .02))
        patch = .5 + .5 * value_noise(d[0] * 1.4 + 3, d[2] * 1.4 + d[1], 7)
        t = tones[int(np.clip(patch * 4 + r.normal(0, .7), 0, 3))]
        fl = []
        for k in range(4):
            sd, ph = int(r.integers(1e6)), r.random() * 6
            col = lambda u, v, t=t, sd=sd, g=1 + r.normal(0, .06): np.stack([np.interp(v, np.linspace(0, 1, 12), t[:, c]) for c in range(3)], -1) * (g * (1 - .10 * (1 - np.abs(np.sin(u * 6 + value_noise(u * 2, v * 3, sd)))) ** 2))[..., None]
            fl.append(petal(TAU * k / 4 + r.normal(0, .06), .02, .0, 1.0 * (1 + r.normal(0, .08)), .60, D(13 + r.normal(0, 6)) * late + D(62) * (1 - late), D(-20 + r.normal(0, 8)), 1.2, cup=.16, outline=shape,
                            relief=lambda u, v, ph=ph, sd=sd: .045 * np.sin(v * 5 + u * 3 + ph) * np.abs(u) + .03 * value_noise(u * 2 + ph, v * 3, sd) - .02 * np.exp(-(u / .12) ** 2), color=col, nu=8, nv=9, twist=r.normal(0, .15)))
        f = join(fl)
        f['c'] = mix(lin('#b7cc8a') * np.ones_like(f['c']), f['c'], .15 + .85 * late)
        petals.append(move(f, R, pos, size))
        eyes.append((R, pos + R @ np.array([0, 0, .02]) * size, size, np.ones(3)))
    eye = lathe([(.09, -.02), (.12, .03), (.10, .09), (0, .13)], 8, [lin('#9fb4e6'), lin('#d8e0f6'), lin('#eef2fb'), lin('#f7f4d8')])
    petals.append(copies(eye, eyes))
    core = lathe([(0, .72), (.6, .5), (.9, 0), (.7, -.4), (.1, -.62)], 20, [lin('#33502f')] * 5)
    return join(petals), move(core, None, (0, 0, 0), .62 + .38 * o)


def build(b=1., seed=0, stem=6.0, lean=.1):
    r = rng(1500 + seed)
    heads = [dict(x=-.1, h=.86, s=1.12, f=(.05, 40), n=290), dict(x=-1.25, h=.52, s=.70, f=(-.5, 46), n=230)]
    if seed % 3 == 1:
        heads = [dict(x=.15, h=.82, s=1.1, f=(.2, 52), n=290), dict(x=1.3, h=.50, s=.66, f=(.6, 40), n=230)]
    if seed % 3 == 2:
        heads = [dict(x=0, h=.90, s=1.05, f=(-.2, 34), n=290)]
    petals, cores, stems, leaves = [], [], [], []
    for hi, hd in enumerate(heads):
        bb = float(np.clip(b * 1.08 - .06 * hi, 0, 1))
        p, c = mop(bb, r, hd['n'])
        H = stem * hd['h']
        size = hd['s'] * (.42 + .58 * float(smooth(0, .85, b)))
        top = np.array([hd['x'], -.35 * hi, H])
        turn, pitch = hd['f']
        R = rot_z(turn) @ rot_x(D(pitch))
        petals.append(move(p, R, top, size)); cores.append(move(c, R, top, size))
        path = curve([(hd['x'] * .3, .15, -.4), (hd['x'] * .62, .15, H * .4), (hd['x'] * .95, .2, H * .78), top + R @ np.array([0, 0, -.6]) * size], 44)
        stems.append(tube(path, np.linspace(.10, .075, 44), 11, mix(lin('#6a5a35'), lin('#7f9a4a'), smooth(0, .4, np.linspace(0, 1, 44)))))
        spots = [(.42, -.25, 2.5), (.44, math.pi + .3, 2.4), (.70, .3, 2.2), (.72, math.pi - .35, 2.1)] if hi == 0 else [(.6, math.pi + .1 if hd['x'] < 0 else -.1, 1.6)]
        egg = lambda v: np.sin(np.pi * np.clip(v, 0, 1) ** .78) ** .72 * .992 + .006
        for i, (at, az, L) in enumerate(spots):
            g = 1.
            az += r.normal(0, .15)
            flat = np.array([math.cos(az), math.sin(az) * .4, 0])
            L *= .3 + .7 * g
            p0 = path[int(at * 43)]
            end = p0 + flat * .30 + np.array([0, -.05, .14])
            leaves.append(tube([p0, (p0 + end) / 2 + np.array([0, 0, .04]), end], [.05, .045, .035], 7, lin('#86a052')))
            lf = leaf(L, L * .33, 7, .05, 26, .14, .8 + r.normal(0, .2), .02 * L, .045, egg, ('#2a5f28', '#3f8236', '#86b566'), seed=seed * 12 + i + hi * 5, nu=72, nv=150, twist=r.normal(0, .3), vein_angle=1.7, vein_width=.035, lift=.25)
            leaves.append(move(lf, frame([-flat[0] * .12, -.62, .78], flat * .95 + np.array([0, -.15, .05])), end))
    add('petals', join(petals), surface('petal', .42, .6, .2, .15, (10, 2), .04, .08, 1.05))
    add('cores', join(cores), surface('core', 0, .9))
    add('leaves', join(leaves), surface('leaf', .28, .42, .42, 0, (30, 50), .12, .2, 1.4))
    add('stem', join(stems), surface('stem', 0, .55, .3, 0, (10, 50), .14, .2, subsurface=.1))
    return dict(height=stem)
