"""python grass.py strip|turf out.png [spp] [scale]"""
import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *

GREENS = ['#3c7a1f', '#4f9229', '#68a834', '#86bb45', '#a5cc5c', '#2f6a1d']


def blades(x, y, height, lean, bend, width, tone, z=0., seg=7):
    """Many blades at once. lean: direction (n,2) they fall towards; bend: how far."""
    n = len(x)
    t = np.linspace(0, 1, seg + 1)
    r = rng(5)
    d = np.stack([np.cos(lean), np.sin(lean)], -1)
    side = np.stack([-d[:, 1], d[:, 0]], -1)
    turn = r.normal(0, .5, n)
    side = side * np.cos(turn)[:, None] + d * np.sin(turn)[:, None]
    out = (bend * height)[:, None] * t[None] ** 2.1                     # horizontal reach
    up = height[:, None] * (t[None] - .30 * np.minimum(bend, 1.2)[:, None] * t[None] ** 2.6)
    w = width[:, None] * np.clip(1 - t[None] ** 2.2, .02, 1) * (.75 + .5 * np.sin(np.pi * np.clip(t[None] * 1.1, 0, 1)))
    P = np.stack([x[:, None] + d[:, :1] * out, y[:, None] + d[:, 1:] * out, z + up], -1)
    L, R = P.copy(), P.copy()
    L[..., :2] -= side[:, None] * w[..., None]
    R[..., :2] += side[:, None] * w[..., None]
    M = P.copy()
    M[..., 2] -= w * .35                                              # a crease down the middle
    V = np.stack([L, M, R], 2)                                        # n, seg+1, 3, 3
    k = seg + 1
    base = np.arange(n)[:, None, None] * k * 3
    a = (np.arange(seg)[:, None] * 3 + np.arange(2)[None])[None] + base
    a = a.ravel()
    f = np.stack([a, a + 1, a + 4, a + 3], 1)
    pal = np.array([lin(c) for c in GREENS])
    c0 = pal[tone]
    shade = (.32 + .84 * t ** .8)[None, :, None]
    col = c0[:, None] * shade + lin('#d7dd7a') * (np.clip(t - .82, 0, 1)[None, :, None] * 1.0)
    dry = (r.random(n) < .035)[:, None, None]
    col = np.where(dry, lin('#c9b26a') * shade, col)
    C = np.repeat(col[:, :, None], 3, 2) * np.array([1, .84, 1])[None, None, :, None]
    uv = np.stack(np.broadcast_arrays(np.array([0, .5, 1])[None, None, :], t[None, :, None] * np.ones((n, 1, 1))), -1)
    return dict(v=V.reshape(-1, 3), f=f, c=C.reshape(-1, 3), uv=uv.reshape(-1, 2))


def strip(out, spp, scale, W=13., H=2.15):
    r = rng(21)
    n = 5200
    x, y = r.random(n) * W, r.random(n) ** 1.0 * 2.4 - 1.0
    h = .45 + 1.0 * r.beta(2.0, 2.6, n) + .18 * np.sin(x / W * TAU * 3 + 1)
    p = blades(x, y, h, r.random(n) * TAU, np.abs(r.normal(.35, .28, n)), .020 + .018 * r.random(n), r.choice(len(GREENS), n, p=[.2, .26, .24, .14, .07, .09]))
    # a few taller seed heads
    m = 15
    sx, sy, sh = r.random(m) * W, r.random(m) * 1.4 - .6, 1.35 + .55 * r.random(m)
    stalk = []
    for i in range(m):
        lean = r.normal(0, .22)
        path = curve([(sx[i], sy[i], 0), (sx[i] + lean * .4, sy[i], sh[i] * .6), (sx[i] + lean, sy[i], sh[i])], 14)
        stalk.append(tube(path, np.linspace(.011, .007, 14), 5, mix(lin('#6d8f3a'), lin('#c9b778'), np.linspace(0, 1, 14))))
        for q in range(16):
            at = path[-1] * 1.0 - np.array([lean * .25, 0, .42]) * (q / 16)
            stalk.append(move(lathe([(0, 0), (.017, .03), (.013, .07), (0, .10)], 5, [lin('#b49a5c'), lin('#cdb67a'), lin('#dccb95'), lin('#e6d9ae')]), frame([math.cos(q * 2.4) * .8, math.sin(q * 2.4) * .8, .9]), at))
    p = join([p] + stalk)
    whole = join([p, move(p, None, (W, 0, 0)), move(p, None, (-W, 0, 0))])
    keep = whole
    add('grass', keep, surface('grass', .42, .42, .4, .05, (8, 30), .06, .06, 1.35))
    ground = grid(-W * .2, W * 1.2, -1.4, 1.8)
    add('soil', ground, surface('soil', 0, .95, .1))
    ppu = 92 * scale
    studio(round(W * ppu), round(H * ppu), W, (W / 2, 0, H / 2 - .02), spp, view='Standard', pitch=0)
    shoot(out)


def grid(x0, x1, y0, y1):
    v = np.array([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], float)
    return dict(v=v, f=np.array([[0, 1, 2, 3]]), c=np.tile(lin('#22380f'), (4, 1)), uv=np.zeros((4, 2)))


def turf(out, spp, scale, W=7.):
    r = rng(33)
    n = 15000
    x, y = r.random(n) * W, r.random(n) * W
    h = .34 + .32 * r.random(n)
    lean = r.normal(1.1, 1.5, n)
    p = blades(x, y, h, lean, np.abs(r.normal(.9, .35, n)), .020 + .014 * r.random(n), r.choice(len(GREENS), n, p=[.18, .26, .26, .16, .07, .07]), seg=5)
    tiles = [move(p, None, (i * W, j * W, 0)) for i in (-1, 0, 1) for j in (-1, 0, 1)]
    keep = []
    for q in tiles:                       # only blades near the picture
        c = q['v'].reshape(n, -1, 3)[:, 0]
        ok = (c[:, 0] > -.9) & (c[:, 0] < W + .9) & (c[:, 1] > -.9) & (c[:, 1] < W + .9)
        k = q['v'].reshape(n, -1, 3).shape[1]
        idx = np.flatnonzero(ok)
        if not len(idx):
            continue
        remap = -np.ones(n, int); remap[idx] = np.arange(len(idx))
        owner = q['f'][:, 0] // k
        fk = q['f'][ok[owner]]
        keep.append(dict(v=q['v'].reshape(n, k, 3)[idx].reshape(-1, 3), c=q['c'].reshape(n, k, 3)[idx].reshape(-1, 3), uv=q['uv'].reshape(n, k, 2)[idx].reshape(-1, 2), f=fk - (fk[:, :1] // k) * k + remap[fk[:, :1] // k] * k))
    add('turf', join(keep), surface('grass', .34, .42, .4, .05, (8, 30), .06, .06, 1.3))
    add('soil', grid(-2, W + 2, -2, W + 2), surface('soil', 0, .95, .1))
    size = round(96 * W * scale)
    sc = studio(size, size, W, (W / 2, W / 2, 0), spp, view='Standard', sun_dir=(-.55, .45, .62), rim=0)
    cam = sc.camera
    cam.location = (W / 2, W / 2, 30)
    cam.rotation_euler = (0, 0, 0)
    sc.render.film_transparent = False
    shoot(out)


reset()
kind, path = sys.argv[1:3]
{'strip': strip, 'turf': turf}[kind](path, int(sys.argv[3]) if len(sys.argv) > 3 else 48, float(sys.argv[4]) if len(sys.argv) > 4 else 1.)
print('DONE', kind)
