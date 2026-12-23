"""A long row of trees and bushes for the horizon, 216 metres of it. It repeats sideways.
python treeline.py seed out.png [spp] [scale]"""
import sys, time
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *

LONG, HIGH = 216., 16.
KINDS = dict(                        # width and height of the crown, how many clumps, size of a clump, colours (dark, light), share of leaves
    oak=(.52, .40, 30, .150, '#3c5f20', '#7f9f42', 1.), ash=(.42, .42, 26, .145, '#476a26', '#93ae4c', .9), birch=(.27, .44, 22, .115, '#5b7a2c', '#b0bd58', .7),
    lime=(.40, .46, 28, .150, '#345a22', '#6f963c', 1.), poplar=(.15, .47, 20, .105, '#4a6a30', '#8fa656', .8), willow=(.50, .38, 26, .145, '#64803a', '#b3bf70', .8), bush=(.80, .50, 16, .260, '#48692a', '#8da648', .55))


def crown(r, x, y, z, H, kind):
    """Leaves of one tree: centres, outward directions, sizes and colours. And where its clumps are."""
    w, h, n, size, dark, light, much = KINDS[kind]
    g = r.normal(size=(n, 3)); g /= np.linalg.norm(g, axis=1)[:, None]
    g[:, 2] = np.where(g[:, 2] < -.55, -g[:, 2] * .6, g[:, 2])
    mid = z + H * (.52 if kind == 'bush' else .60)
    lean = r.normal(0, .05, 2) * H
    C = np.stack([x + g[:, 0] * w * H * (.45 + .55 * r.random(n)) + lean[0] * (g[:, 2] + 1), y + g[:, 1] * w * H * .8 * (.45 + .55 * r.random(n)) + lean[1], mid + g[:, 2] * h * H * (.45 + .50 * r.random(n))], 1)
    R = size * H * (.72 + .62 * r.random(n)) * (1.12 - .32 * np.clip((C[:, 2] - mid) / (h * H), -1, 1))
    m = int(290 * much)
    d = r.normal(size=(n, m, 3)); d /= np.linalg.norm(d, axis=2)[..., None]
    d[..., 2] = np.where((d[..., 2] < -.3) & (r.random((n, m)) < .6), -d[..., 2], d[..., 2])
    # sprigs: leaves sit together in little groups, with holes in between
    twig = np.repeat(r.normal(size=(n, m // 10 + 1, 3)), 10, axis=1)[:, :m] * .16
    P = C[:, None] + d * (R[:, None] * (.62 + .46 * r.random((n, m)) ** .6))[..., None] * np.array([1.1, 1, .82]) + twig * R[:, None, None]
    tone = np.clip(.42 + .30 * d[..., 2] + r.normal(0, .20, (n, m)) + r.normal(0, .14, (n, 1)), 0, 1)
    col = mix(lin(dark), lin(light), tone[..., None]) * (1 + r.normal(0, .07)) * np.array([1 + r.normal(0, .07), 1, 1 + r.normal(0, .08)])
    return P.reshape(-1, 3), d.reshape(-1, 3), (.17 + .16 * r.random(n * m)) * (H / 10) ** .5, col.reshape(-1, 3), C


def cards(P, N, S, C, r):
    """A small bent leaf spray at every place: two triangles are enough at this distance."""
    n = N + r.normal(0, .55, N.shape); n /= np.linalg.norm(n, axis=1)[:, None]
    a = np.cross(n, r.normal(size=N.shape)); a /= np.linalg.norm(a, axis=1)[:, None]
    b = np.cross(n, a); L = S[:, None]
    v = np.stack([P - a * L, P - b * L * .52 + n * L * .12, P + a * L, P + b * L * .52 + n * L * .12], 1).reshape(-1, 3)
    k = len(P)
    return dict(v=v, f=np.arange(k * 4).reshape(-1, 4), c=np.repeat(C, 4, 0), uv=np.zeros((k * 4, 2)))


def row(seed):
    r = rng(seed)
    wave = lambda x, s: sum(math.sin(TAU * (x / LONG * f + (s * q) % 1)) / f ** .5 for f, q in ((1, .37), (2, .71), (3, .13), (5, .59), (8, .91))) / 2.6
    P, N, S, C, wood = [], [], [], [], []

    def grow(x, y, H, kind):
        for turn in (-1, 0, 1):                                          # what sticks out at one end comes back at the other
            X = x + turn * LONG
            if -9 < X < LONG + 9:
                q = rng(int(seed * 1000 + x * 97 + y * 13)); p, n, s, c, mids = crown(q, X, y, -.4 if H > 0 else -2.2, abs(H), kind)
                P.append(p); N.append(n); S.append(s); C.append(c)
                if kind == 'bush': continue
                foot = np.array([X, y, -.6]); top = np.array([X, y, H * .72]); bark = lin('#5a4a3a') if kind != 'birch' else lin('#c9c4b6')
                wood.append(tube(curve([foot, (foot + top) / 2 + q.normal(0, .14, 3) * [1, 1, 0], top], 14), np.linspace(.030, .008, 14) * H, 8, bark))
                for m in mids[::2]:
                    at = foot + (top - foot) * float(np.clip((m[2] - H * .22) / (H * .72), .25, .92)); wood.append(tube(curve([at, (at + m) / 2 + [0, 0, .05 * H], m], 8), np.linspace(.011, .003, 8) * H, 6, bark))
    x = 0.
    while x < LONG - 3:                                                  # the wood itself, taller in some places
        tall = 8.8 + 4.2 * wave(x, seed)
        kind = r.choice(['oak', 'oak', 'ash', 'ash', 'lime', 'lime', 'birch', 'poplar', 'willow'])
        H = float(np.clip(tall * (1.15 if kind == 'poplar' else 1) * (1 + r.normal(0, .13)), 5., 14.6))
        if r.random() > .07: grow(x + r.normal(0, .8), 5 + 5 * r.random(), H, kind)
        x += H * KINDS[kind][0] * (1.05 + .55 * r.random()) + .6
    x = 0.
    while x < LONG - 1.5:                                                # bushes at its foot
        H = 2.7 + 1.9 * r.random() + .7 * wave(x, seed + 3); grow(x, 1 + 1.5 * r.random(), H, 'bush'); grow(x + 1, -.5, -H * .62, 'bush'); x += H * (.62 + .5 * r.random())
    add('leaves', cards(*[np.concatenate(a) for a in (P, N, S, C)], r), surface('leaf', .40, .55, .25, 0, (1, 1), 0, 0, 1.6))
    add('wood', join(wood), surface('bark', 0, .9, .1, 0, (1, 1), 0, 0))
    print('leaves', sum(len(p) for p in P), flush=True)


if __name__ == '__main__':
    seed, out = int(sys.argv[1]), sys.argv[2]
    spp = int(sys.argv[3]) if len(sys.argv) > 3 else 24
    ppm = 14.8148 * (float(sys.argv[4]) if len(sys.argv) > 4 else 1)
    t0 = time.time(); reset(); row(seed)
    W, H = round(LONG * ppm), 2 * round(HIGH * ppm / 2)
    studio(W, H, LONG, (LONG / 2, 0, HIGH / 2 - .1), spp, view='Standard', rim=2.4)
    shoot(out); print('DONE', W, H, '%.0fs' % (time.time() - t0), flush=True)
