"""Things in the way of the butterfly: thorny canes, hanging branches, dry stalks, a wasp.
python flight.py cane|branch|stalk|wasp|puff|body seed out.png [spp] [scale]"""
import sys, json, time
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *
from rose import spray

D = math.radians
UP = np.array([0, 0, 1.])
BARE = 'bare' in sys.argv            # canes without leaves: what the butterfly can hit


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def bark(path, radius, sides=40, seed=0, rough=.13, moss=.5, colors=('#2b1f18', '#6d5846', '#a08c74'), lichen=.25, knots=()):
    """A tube with ridges, cracks, lichen and moss on its upper side."""
    P = np.asarray(path, float)
    n = len(P)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    prev = np.array([1, 0, 0.]) if abs(T[0][0]) < .9 else np.array([0, 1, 0.])
    N = np.zeros_like(P)
    for i in range(n):
        x = prev - T[i] * prev.dot(T[i])
        x /= np.linalg.norm(x)
        N[i] = prev = x
    B = np.cross(T, N)
    a = np.linspace(0, TAU, sides + 1)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    rad = np.broadcast_to(np.asarray(radius, float), (n,)).copy()
    for at, size, wide in knots:
        rad = rad * (1 + size * np.exp(-((s / s[-1] - at) / wide) ** 2))
    A, S_ = np.meshgrid(a, s)
    cx, cy = np.cos(A), np.sin(A)
    big = value_noise(cx * 1.6 + seed, cy * 1.6 + S_ * .55, seed)
    ridge = 1 - np.abs(value_noise(cx * 3.4 + 7 + seed, cy * 3.4 + S_ * .9, seed + 1)) * 2
    fine = value_noise(cx * 8 + 3, cy * 8 + S_ * 4.2, seed + 2)
    disp = 1 + rough * (.55 * big + .60 * ridge + .22 * fine)
    nrm = cx[..., None] * N[:, None] + cy[..., None] * B[:, None]
    v = P[:, None] + (rad[:, None] * disp)[..., None] * nrm
    dark, mid, pale = (lin(c) for c in colors)
    t = np.clip(.5 + .42 * ridge + .22 * fine + .1 * big, 0, 1)
    c = mix(mix(dark, mid, smooth(.05, .62, t)), pale, smooth(.62, 1.05, t))
    li = smooth(.28, .62, value_noise(cx * 1.9 + 11, cy * 1.9 + S_ * 1.7, seed + 3) + .25 * fine) * lichen
    c = mix(c, lin('#a9b295'), li)
    if moss:
        m = smooth(.05, .55, nrm[..., 2] * .8 - nrm[..., 0] * .3 + .75 * value_noise(cx * 1.3 + 21, cy * 1.3 + S_ * .8, seed + 4)) * moss
        c = mix(c, mix(lin('#3f5a1c'), lin('#86a03a'), np.clip(.5 + .6 * fine, 0, 1)), m)
        v = v + nrm * (m * rad[:, None] * .10 * (1 + fine))[..., None]
    uv = np.stack([A / TAU, S_ / max(1e-6, s[-1])], -1)
    return dict(v=v.reshape(-1, 3), f=grid_faces(sides, n - 1), c=c.reshape(-1, 3), uv=uv.reshape(-1, 2))


def wood_mat():
    return surface('wood', 0, .82, .22, 0, (8, 120), .16, .34)


def leaf_set(colors, L, W, n=4, seed=0, serrate=.05, teeth=22, veins=8):
    oval = lambda v: np.sin(np.pi * np.clip(v, 0, 1) ** .80) ** .78 * .99 + .008
    return [leaf(L, W, veins, serrate, teeth, .12 + .05 * k, .35 + .25 * k, .025, .007 * L, oval, colors, seed=seed + k * 7, nu=22, nv=60, twist=(-.25, .2, .05, -.1)[k % 4], vein_angle=1.25, vein_width=.03) for k in range(n)]


# ---------- hanging branch ----------

def branch(seed):
    r = rng(900 + seed)
    wood, twigs = [], []
    nodes = []            # (position, direction) where leaves sit
    plan = [
        dict(main=[(-1.7, .3, 9.6), (-1.15, .2, 7.6), (-.30, .05, 5.9), (.12, 0, 4.2), (.02, -.05, 2.7), (.32, -.05, 1.35)], r=(.36, .055),
             subs=[(.30, 1, 1.9), (.42, -1, 1.7), (.54, 1, 1.8), (.66, -1, 1.5), (.76, 1, 1.35), (.86, -1, 1.1)]),
        dict(main=[(1.5, .3, 9.6), (.95, .2, 7.9), (.05, .1, 6.6), (-.42, 0, 5.0), (.02, -.05, 3.3), (-.25, -.05, 1.5)], r=(.40, .06),
             subs=[(.26, -1, 1.7), (.40, 1, 1.9), (.52, -1, 1.6), (.63, 1, 1.7), (.75, -1, 1.35), (.86, 1, 1.1)]),
        dict(main=[(.2, .3, 9.6), (.5, .2, 8.0), (.05, .1, 6.7), (.45, 0, 5.3), (-.10, -.05, 3.8), (.12, -.05, 1.6)], r=(.33, .055),
             subs=[(.22, 1, 1.5), (.34, -1, 1.9), (.48, 1, 1.75), (.60, -1, 1.7), (.72, 1, 1.4), (.84, -1, 1.2)]),
    ][seed % 3]
    main = curve(plan['main'], 260)
    k = np.linspace(0, 1, 260)
    wood.append(bark(main, plan['r'][0] * (1 - k) ** .85 + plan['r'][1], 48, seed * 9 + 1, .20, .75, ('#1f1510', '#665040', '#b3a088'), knots=[(.3, .22, .02), (.54, .2, .015)]))
    for q in np.linspace(.78, 1, 8):
        i = int(q * 259); nodes.append((main[i], unit(main[min(259, i + 3)] - main[max(0, i - 3)])))
    for j, (at, side, L) in enumerate(plan['subs']):
        i = int(at * 259)
        p, d = main[i], unit(main[min(259, i + 4)] - main[i - 4])
        L *= 1 + r.normal(0, .08)
        o = np.array([side * (.80 + r.normal(0, .1)), -.35 + r.normal(0, .25), .18 + r.normal(0, .12)])
        path = curve([p, p + unit(o + d * .35) * L * .34, p + unit(o + d * .7) * L * .66 + np.array([0, 0, -.10 * L]), p + unit(o + d * .8) * L * .92 + np.array([0, 0, -.42 * L])], 110)
        r0 = (.36 * (1 - at) ** .85 + .05) * .46
        wood.append(bark(path, np.linspace(r0, .028, 110), 24, seed * 9 + j + 2, .13, .5))
        for q in np.linspace(.20, 1, max(6, int(L * 6.4))):
            i2 = int(q * 109); nodes.append((path[i2], unit(path[min(109, i2 + 2)] - path[max(0, i2 - 2)])))
        for m in range(2):
            i2 = int((.42 + .26 * m) * 109); p2, d2 = path[i2], unit(path[i2 + 3] - path[i2 - 3])
            o2 = unit(d2 * .7 + np.array([r.normal(0, .5), -.3 + r.normal(0, .4), -.55 + r.normal(0, .4)]))
            l2 = L * (.42 + .1 * r.random())
            pp = curve([p2, p2 + o2 * l2 * .5 + np.array([0, 0, .03]), p2 + o2 * l2 + np.array([0, 0, -.18 * l2])], 40)
            twigs.append(bark(pp, np.linspace(.040, .018, 40), 12, seed * 9 + j * 3 + m + 40, .1, .1, ('#33251b', '#6a5038', '#8d7354')))
            for q in np.linspace(.12, 1, 8):
                i3 = int(q * 39); nodes.append((pp[i3], unit(pp[min(39, i3 + 2)] - pp[max(0, i3 - 2)])))
    base = leaf_set(('#34661f', '#548f2f', '#7daa48'), .80, .235, 4, 3 + seed, .07, 20, 7)
    out = [[] for _ in base]
    stalk = []
    for i, (p, d) in enumerate(nodes):
        for s in ((1, -1) if r.random() < .55 else (r.choice([1, -1]),)):
            across = unit(np.cross(d, [0, -1, 0]) + 1e-6)
            ax = unit(d * .55 + across * s * .70 + np.array([0, -.25, -.25]) + r.normal(0, .30, 3))
            n = unit(np.array([-.25, -.70, .62]) + r.normal(0, .46, 3))
            size = .62 + .46 * r.random()
            q0 = p + ax * .14
            stalk.append(tube(np.array([p, p + ax * .08 + np.array([0, 0, .01]), q0]), .011, 5, lin('#8a8a45')))
            g = 1 + r.normal(0, .12)
            t = np.array([1.0 + .25 * r.random(), 1.0, .85]) * g
            if r.random() < .10: t = np.array([1.7, 1.25, .55]) * g            # a leaf turning yellow
            out[i % 4].append((frame(n, ax), q0, size, t))
    leaves = join([copies(b, o) for b, o in zip(base, out) if o])
    add('wood', join(wood + twigs), wood_mat())
    add('leaves', join([leaves] + stalk), surface('leaf', .42, .42, .42, 0, (30, 44), .10, .14, 1.75))


# ---------- thorny canes ----------

def cane(seed):
    r = rng(300 + seed)
    canes = [
        [dict(p=[(-.35, .1, -.6), (-.62, 0, 1.6), (-.20, -.1, 3.6), (.36, -.05, 5.4), (.30, 0, 6.9), (-.35, .05, 7.7)], r=.135),
         dict(p=[(.38, 0, -.6), (.66, -.1, 1.4), (.30, -.15, 3.0), (-.42, -.1, 4.7), (-.66, 0, 6.0), (-.30, .1, 6.9)], r=.115),
         dict(p=[(.05, .2, -.6), (.12, .25, 1.6), (.52, .2, 3.4), (.86, .1, 4.7), (1.18, .05, 5.5)], r=.085),
         dict(p=[(-.12, -.2, -.6), (-.42, -.3, 1.2), (-.92, -.25, 2.7), (-1.02, -.2, 3.9), (-.62, -.1, 4.9)], r=.075),
         dict(p=[(.22, -.3, -.6), (-.10, -.35, 1.5), (.28, -.3, 3.4), (.02, -.25, 5.0), (.12, -.2, 6.4)], r=.085)],
        [dict(p=[(.30, .1, -.6), (.55, 0, 1.8), (.10, -.1, 3.9), (-.34, -.05, 5.6), (.05, 0, 7.0), (.75, .05, 7.6)], r=.14),
         dict(p=[(-.35, 0, -.6), (-.58, -.1, 1.5), (-.10, -.15, 3.2), (.48, -.1, 4.8), (.40, 0, 6.3), (-.18, .1, 7.2)], r=.11),
         dict(p=[(-.05, .2, -.6), (-.40, .25, 1.4), (-.86, .2, 3.0), (-.96, .1, 4.4), (-.55, .05, 5.5)], r=.08),
         dict(p=[(.15, -.2, -.6), (.60, -.3, 1.3), (1.0, -.25, 2.5), (1.02, -.2, 3.5)], r=.07),
         dict(p=[(-.15, -.3, -.6), (.12, -.35, 1.7), (-.20, -.3, 3.3), (.10, -.25, 5.0), (-.05, -.2, 6.6)], r=.085)],
        [dict(p=[(0, .1, -.6), (-.35, 0, 1.6), (.22, -.1, 3.4), (-.12, -.05, 5.3), (-.62, 0, 6.7), (-1.15, .05, 7.1)], r=.14),
         dict(p=[(.25, 0, -.6), (.52, -.1, 1.8), (-.10, -.15, 3.5), (.36, -.1, 5.2), (.72, 0, 6.6), (.52, .1, 7.7)], r=.12),
         dict(p=[(-.3, .2, -.6), (-.62, .25, 1.2), (-.70, .2, 2.6), (-.98, .1, 3.8), (-1.22, .05, 4.5)], r=.075),
         dict(p=[(.42, .2, -.6), (.95, .2, 1.4), (.92, .15, 2.9), (1.22, .1, 4.2)], r=.07),
         dict(p=[(-.05, -.3, -.6), (.20, -.35, 1.6), (-.32, -.3, 3.2), (.02, -.25, 4.8), (.22, -.2, 6.2)], r=.085)],
    ][seed % 3]
    stems, thorns, leaves, tips = [], [], [], []
    thorn = lathe([(.115, -.02), (.088, .03), (.055, .09), (.028, .17), (.010, .25), (0, .30)], 10, [lin('#6b4a34'), lin('#7f4a3a'), lin('#96463c'), lin('#8d3a38'), lin('#5e2a2a'), lin('#3a1c1c')])
    tv = thorn['v']; tv[:, 0] *= .55; tv[:, 0] -= 1.5 * tv[:, 2] ** 2                 # flat and hooked
    for ci, c in enumerate(canes):
        P = curve(c['p'], 260)
        k = np.linspace(0, 1, 260)
        rad = c['r'] * 1.22 * (1 - .62 * k ** 1.2) * (1 - .86 * smooth(.90, 1, k))
        body = bark(P, rad, 26, seed * 11 + ci, .05, 0, ('#3c2620', '#754a3b', '#a2705a'), 0)
        young = mix(lin('#6f4a3c'), lin('#7f8a48'), smooth(.45, 1, k))
        body['c'] = (body['c'].reshape(260, 27, 3) * (.45 + .55 * (young / lin('#754a3b'))[:, None])).reshape(-1, 3)
        stems.append(body)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
        places, at, a = [], .5, r.random() * 6
        while at < s[-1] * .90:
            i = int(np.searchsorted(s, at)); a += 2.4 + r.normal(0, .35)
            side = unit(np.cross(T[i], [0, 1, 0])); back = np.cross(T[i], side)
            n = unit(side * math.cos(a) + back * math.sin(a) * .7)
            z = unit(n - T[i] * .12)
            places.append((frame(z, T[i]), P[i] + n * rad[i] * .86, (.62 + .5 * r.random()) * (.62 + 3.0 * c['r']) * (1 - .25 * k[i]), np.ones(3) * (1 + r.normal(0, .08))))
            at += .20 + .17 * r.random()
        thorns.append(copies(thorn, places))
        n_l = 3 if ci < 2 else 1
        for j in range(n_l):
            i = int((.30 + .62 * (j + r.random() * .5) / n_l) * 259)
            sgn = 1 if (j + ci) % 2 else -1
            leaves.append(spray(P[i], [sgn * .9, -.35 + r.normal(0, .2), .30 + r.normal(0, .15)], .98 + .30 * r.random(), r, seed * 50 + ci * 9 + j))
    lv = join(leaves)
    lv['c'] = lv['c'] * np.array([.95, .92, .85])
    red = smooth(.2, .7, value_noise(lv['v'][:, 0] * 1.3 + 5, lv['v'][:, 2] * 1.3, 4))[:, None]
    lv['c'] = lv['c'] * (1 - red * .75) + np.array([.20, .035, .03]) * red * .75
    add('stem', join(stems), surface('cane', 0, .46, .4, 0, (12, 60), .14, .16, subsurface=.06))
    add('thorns', join(thorns), surface('thorn', 0, .34, .55, 0, (6, 6), .06, .05, coat=.2, subsurface=.10))
    if not BARE: add('leaves', lv, surface('leaf', .26, .34, .5, 0, (30, 44), .12, .18, 1.5))


# ---------- dry stalks that hold the webs ----------

def stalk(seed):
    r = rng(70 + seed)
    H = 10.6
    lean = (.35, -.30)[seed % 2]
    P = curve([(0, 0, -.4), (lean * .25, 0, H * .3), (lean * .2, .02, H * .62), (lean, 0, H * .9), (lean * 1.7, 0, H)], 260)
    k = np.linspace(0, 1, 260)
    body = bark(P, .075 * (1 - .62 * k), 16, 5 + seed, .05, 0, ('#6b5638', '#b39a6b', '#d8c698'), 0, knots=[(q, .55, .004) for q in (.12, .27, .41, .54, .66, .77)])
    parts = [body]
    for q in (.27, .41, .54, .66):                                      # dry leaves
        i = int(q * 259); sg = r.choice([-1, 1]); L = 1.5 + r.random() * .7
        pp = [P[i], P[i] + np.array([sg * .28 * L, -.1, .30 * L]), P[i] + np.array([sg * .62 * L, -.1, .16 * L]), P[i] + np.array([sg * .80 * L, -.1, -.28 * L])]
        c_ = curve(pp, 40); t = np.linspace(0, 1, 40)
        w = .055 * (1 - t ** 2.2) + .004
        side = np.array([0, .55, .83])
        L_, R_ = c_ - side * w[:, None], c_ + side * w[:, None]
        v = np.stack([L_, c_ + np.array([0, 0, -.02]), R_], 1).reshape(-1, 3)
        cc = np.repeat(mix(lin('#a58a55'), lin('#d9c58d'), t)[:, None], 3, 1).reshape(-1, 3)
        parts.append(dict(v=v, f=grid_faces(2, 39), c=cc, uv=np.zeros((120, 2))))
    head = lathe([(0, 0), (.030, .05), (.024, .13), (0, .20)], 6, [lin('#a58450'), lin('#c4a56a'), lin('#dcc28c'), lin('#eedcae')])
    places = []
    for q in range(64):                                                # seed head
        f = q / 64; i = int((.86 + .14 * f) * 259); a = q * 2.4
        n = unit([math.cos(a) * .8, math.sin(a) * .8, 1.1])
        places.append((frame(n), P[i] + n * .03, 1.35 - .6 * f, np.ones(3) * (1 + r.normal(0, .1))))
    parts.append(copies(head, places))
    add('stalk', join(parts), surface('straw', .15, .6, .3, 0, (6, 90), .12, .10))


# ---------- small creatures and seeds ----------

def egg(c, r, col, n=28, m=20, R=None):
    """An ellipsoid. col is a colour or a function of (x, y, z) on the unit ball."""
    th, ph = np.meshgrid(np.linspace(0, TAU, n + 1), np.linspace(0, math.pi, m + 1))
    p = np.stack([np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph)], -1).reshape(-1, 3)
    c_ = col(p) if callable(col) else np.broadcast_to(lin(col), p.shape)
    piece = dict(v=p * np.asarray(r, float), f=grid_faces(n, m)[:, ::-1], c=np.array(c_, float), uv=np.stack([th / TAU, ph / math.pi], -1).reshape(-1, 2))
    return move(piece, R, c)


def spin(path, radii, col, sides=26):
    """A soft body along a path; col(s, a, points) gives its colour."""
    P = np.asarray(path, float); n = len(P)
    t = tube(P, radii, sides)
    s = np.repeat(np.linspace(0, 1, n)[:, None], sides + 1, 1).ravel()
    a = np.tile(np.linspace(0, TAU, sides + 1), n)
    t['c'] = col(s, a, t['v'])
    return t


def wasp(seed=0):
    r = rng(5)
    yellow, black, orange = lin('#f0b310'), lin('#17100b'), lin('#c8701a')
    hard, fuzzy, eyes, legs = [], [], [], []
    def thorax_c(p):
        k = smooth(.30, .42, np.abs(p[:, 1]) + .5 * p[:, 2] * 0) * (np.abs(p[:, 0] + .15) < .22) * (p[:, 2] > .35)
        return mix(np.broadcast_to(black, p.shape), yellow, np.clip(k + (p[:, 0] < -.72) * .9, 0, 1))
    th = egg((0, 0, 0), (.62, .47, .50), thorax_c); hard.append(th)
    fuzzy.append(fuzz(th, 9000, .15, 3, (.25, 0, 0), .030, '#9c7a3c'))
    fuzzy.append(fuzz(th, 2200, .20, 9, (.25, 0, .1), .024, '#c9a255', where=lambda p: (p[:, 2] > .10).astype(float)))
    # abdomen: rings of yellow and black, bent down, with a sting
    P = curve([(.60, 0, -.05), (.80, 0, -.06), (1.25, 0, -.10), (1.85, 0, -.34), (2.36, 0, -.78), (2.62, 0, -1.12)], 150)
    k = np.linspace(0, 1, 150)
    rad = np.interp(k, [0, .05, .11, .22, .40, .60, .80, .94, 1], [.10, .07, .16, .43, .53, .47, .31, .11, .02])
    rings = 6.2
    rad = rad * (1 - .035 * np.exp(-(((k * rings) % 1 - .02) / .06) ** 2))
    def ab(s, a, v):
        q = s * rings
        f = q % 1 + .10 * np.cos(a * 4 + 1.2) * (q > .8)
        y = smooth(.36, .46, f) * (1 - smooth(.92, .98, f))
        spot = np.exp(-(((q % 1 - .60) / .11) ** 2 + ((np.abs(np.sin(a - .5)) - .80) / .12) ** 2))
        y = y * (1 - .95 * np.clip(spot * 1.4, 0, 1))
        c = mix(np.broadcast_to(black, v.shape), yellow, np.clip(y, 0, 1))
        return mix(c, orange, smooth(.0, .5, .3 - np.abs(f - .42)) * .22)
    belly = spin(P, rad, ab, 40); hard.append(belly)
    fuzzy.append(fuzz(belly, 5200, .055, 11, (.6, 0, 0), .05, '#8a6b30'))
    hard.append(tube(curve([P[-1], P[-1] + np.array([.10, 0, -.14]), P[-1] + np.array([.13, 0, -.30])], 10), np.linspace(.022, .004, 10), 8, black))
    # head
    def head_c(p):
        face = smooth(-.35, -.62, p[:, 0]) * (np.abs(p[:, 1]) < .62)
        return mix(np.broadcast_to(black, p.shape), yellow, np.clip(face * .95, 0, 1))
    hd = egg((-.86, 0, -.06), (.30, .40, .40), head_c); hard.append(hd)
    fuzzy.append(fuzz(hd, 1800, .08, 4, (0, 0, .1), .04, '#a98540'))
    for s in (-1, 1):
        eyes.append(egg((-.93, s * .30, .02), (.17, .13, .27), lambda p: mix(np.broadcast_to(lin('#2a1208'), p.shape), lin('#6b3414'), .5 + .5 * p[:, 2]), R=rot_y(-.25)))
        A = curve([(-1.06, s * .12, .16), (-1.30, s * .20, .36), (-1.62, s * .30, .28), (-1.86, s * .38, .02)], 30)
        legs.append(tube(A, np.interp(np.linspace(0, 1, 30), [0, .25, 1], [.034, .030, .042]), 8, mix(orange, black, smooth(.15, .4, np.linspace(0, 1, 30)))))
        hard.append(egg((-1.10, s * .10, -.30), (.12, .09, .07), '#d99a18'))
        for j, (x, a1, a2, L) in enumerate([(-.34, -.55, -.20, .62), (.02, .10, .28, .78), (.30, .62, .75, 1.0)]):
            h = np.array([x, s * .26, -.34])
            kn = h + np.array([a1 * .55 * L, s * .34, -.18 * L + .10])
            an = kn + np.array([a2 * .55 * L, s * .06, -.70 * L])
            to = an + np.array([(.10 + .10 * j) * L, 0, -.42 * L])
            legs.append(tube(curve([h, kn], 12), np.interp(np.linspace(0, 1, 12), [0, .4, 1], [.05, .065, .040]), 8, mix(black, orange, smooth(.2, .8, np.linspace(0, 1, 12)))))
            legs.append(tube(curve([kn, (kn + an) / 2 + np.array([.03, 0, 0]), an], 14), np.linspace(.042, .026, 14), 8, lin('#d9931c')))
            legs.append(tube(curve([an, (an + to) / 2 + np.array([-.03, 0, 0]), to], 12), np.linspace(.024, .013, 12), 7, lin('#b8741a')))
    add('hard', join(hard), surface('shell', 0, .36, .45, 0, (70, 70), .14, .22, coat=.08))
    add('eyes', join(eyes), surface('eye', 0, .16, .7, 0, (1, 1), 0, 0, coat=.6))
    add('legs', join(legs), surface('legs', 0, .38, .5, 0, (6, 30), .08, .05))
    add('fuzz', join(fuzzy), surface('hair', .3, .6, .3, 0, (1, 1), 0, 0))


def body(seed=0):
    """The butterfly without its wings, flying to the right."""
    r = rng(8)
    dark, brown = lin('#120d0b'), lin('#3a2a20')
    hard, hair, white, thin = [], [], [], []
    P = curve([(-.10, 0, .02), (-.55, 0, -.02), (-1.15, 0, -.13), (-1.72, 0, -.32), (-1.98, 0, -.44)], 130)
    k = np.linspace(0, 1, 130)
    rad = np.interp(k, [0, .10, .35, .70, .93, 1], [.125, .145, .150, .118, .062, .015]) * (1 + .05 * np.cos(k * TAU * 9))
    def ab(s, a, v):
        ring = smooth(.72, .95, np.cos(s * TAU * 9 + math.pi))
        c = mix(np.broadcast_to(dark, v.shape), brown, .35 + .4 * smooth(0, 1, np.sin(a)))
        return mix(c, lin('#8d7a62'), ring * .45)
    ab_ = spin(P, rad, ab, 30); hard.append(ab_)
    hair.append(fuzz(ab_, 9000, .036, 1, (-.9, 0, 0), .06, '#4c3a2c'))
    th = egg((.18, 0, .06), (.40, .255, .27), lambda p: mix(np.broadcast_to(dark, p.shape), brown, .5 + .5 * p[:, 2]), R=rot_y(-.10)); hard.append(th)
    hair.append(fuzz(th, 11000, .085, 2, (-.35, 0, .10), .036, '#6a5441'))
    hair.append(fuzz(th, 2600, .115, 5, (-.35, 0, .20), .030, '#a58a68', where=lambda p: (p[:, 2] > .16).astype(float)))
    hd = egg((.66, 0, .10), (.155, .17, .16), lambda p: np.broadcast_to(dark, p.shape)); hard.append(hd)
    hair.append(fuzz(hd, 1500, .085, 6, (-.1, 0, .1), .04, '#5b4736'))
    for s in (-1, 1):
        white.append(egg((.71, s * .115, .11), (.098, .075, .108), lambda p: mix(np.broadcast_to(lin('#0a0706'), p.shape), lin('#3b2a22'), .5 + .5 * p[:, 2])))
        A = curve([(.76, s * .06, .22), (1.05, s * .20, .60), (1.36, s * .36, .98), (1.62, s * .50, 1.22)], 60)
        q = np.linspace(0, 1, 60)
        thin.append(tube(A, np.interp(q, [0, .84, .92, .98, 1], [.014, .012, .034, .034, .012]), 9, mix(np.broadcast_to(dark, (60, 3)), lin('#4a3524'), smooth(.8, 1, q))))
        for j, (x, d) in enumerate([(.40, .30), (.20, -.02), (.02, -.34)]):      # legs folded under it
            h = np.array([x, s * .13, -.12]); kn = h + np.array([d * .4 + .06, s * .10, -.17]); to = kn + np.array([d * .3 - .26, -s * .03, -.05])
            thin.append(tube(curve([h, kn, to], 24), np.linspace(.024, .010, 24), 7, lin('#1c1410')))
    coil = np.array([(.80 + .055 * (1 - t) * math.cos(t * 13), 0, -.02 + .055 * (1 - t) * math.sin(t * 13)) for t in np.linspace(0, .8, 70)])
    thin.append(tube(coil, .011, 7, lin('#1a120d')))
    for x, y, z in [(.60, -.16, .02), (.45, -.24, .10), (.30, -.255, .02), (.10, -.24, .08), (.40, -.20, -.08)]:
        white.append(egg((x, y, z), .020, '#efe7da', 10, 8))
    add('hard', join(hard), surface('body', 0, .62, .3, .25, (30, 30), .1, .1))
    add('hair', join(hair), surface('hair', .35, .55, .35, 0, (1, 1), 0, 0))
    add('white', join(white), surface('eye', 0, .14, .7, 0, (1, 1), 0, 0, coat=.6))
    add('thin', join(thin), surface('thin', 0, .4, .4, 0, (1, 1), 0, 0))


def parachute(r, L=1., hairs=30, spread=1.15, width=.0052):
    """One dandelion seed along +Z: seed, stalk, umbrella."""
    out = [lathe([(0, -.02), (.020, .05), (.024, .12), (.012, .19), (.004, .22)], 7, [lin('#5d4327'), lin('#7a5a35'), lin('#8f6b3f'), lin('#9c7a4c'), lin('#b79a70')]),
           tube(np.array([[0, 0, .20], [0, 0, .5], [0, 0, .78]]) * [1, 1, L], .0042, 5, lin('#efe9dc'))]
    top = np.array([0, 0, .78 * L]); v, f = [], []
    for i in range(hairs):
        a = i * GOLDEN; el = spread * (.80 + .30 * r.random()); ln = .40 * (.85 + .2 * r.random())
        d = np.array([math.cos(a) * math.sin(el), math.sin(a) * math.sin(el), math.cos(el)])
        side = unit(np.cross(d, [math.sin(a * 3), .3, .8]))
        b = len(v)
        for q, w in ((0, 1), (.55, .85), (1, .2)):
            p = top + d * ln * q + UP * .05 * q * q
            v += [p - side * width * w, p + side * width * w]
        f += [[b, b + 1, b + 3, b + 2], [b + 2, b + 3, b + 5, b + 4]]
    v = np.array(v)
    out.append(dict(v=v, f=np.array(f), c=np.broadcast_to(lin('#fbfaf6'), v.shape).copy(), uv=np.zeros((len(v), 2))))
    return join(out)


def puff(seed=0):
    r = rng(12)
    seeds = [parachute(r) for _ in range(5)]
    places = [[] for _ in seeds]
    n = 190
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; a = i * GOLDEN
        d = np.array([math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z])
        if z < -.93: continue
        places[i % 5].append((frame(unit(d + r.normal(0, .035, 3)), r.normal(0, 1, 3)), d * .15, .98 + .06 * r.random(), np.ones(3)))
    add('seeds', join([copies(s, p) for s, p in zip(seeds, places)]), surface('silk', .55, .5, .3, 0, (1, 1), 0, 0, glow=1.5))
    add('heart', join([egg((0, 0, 0), (.16, .16, .15), '#d8cba4'), tube(curve([(0, 0, -.1), (.02, 0, -1.2), (-.03, 0, -2.4)], 30), .045, 10, mix(lin('#8fae5c'), lin('#a88f6a'), np.linspace(0, 1, 30)))]), surface('heart', .1, .6, .3, 0, (20, 20), .1, .1))


def floater(seed=0):
    r = rng(40 + seed)
    p = parachute(r, 1., 44, 1.12, .0062)
    add('seed', move(p, rot_y(.12) @ rot_x(.35)), surface('silk', .55, .5, .3, 0, (1, 1), 0, 0, glow=1.5))


if __name__ == '__main__':
    what, seed, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    spp = int(sys.argv[4]) if len(sys.argv) > 4 else 24
    scale = float(sys.argv[5]) if len(sys.argv) > 5 else 1
    t0 = time.time()
    reset(); globals()[what](seed)
    x0, x1, z0, z1, ppu, pitch = dict(branch=(-2.65, 2.65, .5, 9.3, 92, 0), cane=(-2.2, 2.2, 0, 8.4, 92, 0), stalk=(-1.6, 1.6, 0, 10.9, 92, 0),
                                      wasp=(-2.0, 2.9, -1.75, .85, 130, -D(14)), body=(-2.15, 1.85, -.80, 1.55, 200, -D(26)), puff=(-1.45, 1.45, -2.2, 1.45, 130, 0), floater=(-.55, .55, -.15, 1.25, 180, 0))[what]
    ppu *= scale
    W, H = 2 * round((x1 - x0) * ppu / 2), 2 * round((z1 - z0) * ppu / 2)
    studio(W, H, W / ppu, ((x0 + x1) / 2, 0, (z0 + z1) / 2), spp, view='Standard', pitch=pitch)
    shoot(out)
    print('DONE', what, seed, W, H, '%.0fs' % (time.time() - t0), flush=True)
