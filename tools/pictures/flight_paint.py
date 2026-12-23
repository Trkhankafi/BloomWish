"""Painted parts of the butterfly flight: the web with dew on it, and the wing of the wasp."""
import math, os
import numpy as np, cv2
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
TAU = math.tau


def save(rgba, name, size=None):
    im = Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(f'{OUT}/{name}.png'); print(name, im.size)


def web(seed, name):
    """An orb web with dew on it, drawn 3 times larger and shrunk."""
    S = 3; N = 620 * S
    r = np.random.default_rng(seed)
    thread = np.zeros((N, N), np.float32)
    drops = []
    c = np.array([N * .5, N * .47])
    n = 27
    ang = np.sort(np.linspace(0, TAU, n, endpoint=False) + r.normal(0, .055, n))
    ell = np.array([.90, 1.0])
    R = N * .425
    reach = R * (1 + .05 * np.sin(ang * 3 + 1) + r.normal(0, .02, n))
    at = lambda a, d: c + np.stack([np.cos(a), np.sin(a)], -1) * ell * np.asarray(d)[..., None]
    def line(P, w, a):
        layer = np.zeros((N, N), np.uint8)
        cv2.polylines(layer, [np.round(np.asarray(P) * 8).astype(np.int32)], False, 255, max(1, int(round(w * S))), cv2.LINE_AA, 3)
        x0, y0 = np.floor(np.min(P, 0)).astype(int) - 12; x1, y1 = np.ceil(np.max(P, 0)).astype(int) + 12
        x0, y0 = max(0, x0), max(0, y0)
        thread[y0:y1, x0:x1] = np.maximum(thread[y0:y1, x0:x1], layer[y0:y1, x0:x1].astype(np.float32) / 255 * a)
    # the frame: a few long threads that the rest hangs on
    k = 8
    fa = np.sort(np.linspace(0, TAU, k, endpoint=False) + r.normal(0, .12, k) + .2)
    fp = at(fa, np.full(k, N * .492))
    for i in range(k):
        a, b = fp[i], fp[(i + 1) % k]
        m = (a + b) / 2 + (c - (a + b) / 2) * .10
        t = np.linspace(0, 1, 30)[:, None]
        P = (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t ** 2 * b
        line(P, 1.15, .95)
        for q in np.arange(0, 1, .021): drops.append((*P[int(q * 29)] + r.normal(0, .8, 2), r.uniform(.5, 1.5)))
        a0 = math.atan2((fp[i] - c)[1] / ell[1], (fp[i] - c)[0] / ell[0])
    ends = []
    for a, d in zip(ang, reach):                       # radials, out to the frame
        far = at(np.array([a]), np.array([N * .492]))[0]
        q = np.linspace(0, 1, 60)[:, None]
        # stop at the frame thread
        P = c + (far - c) * q
        keep = 60
        for i in range(k):
            A, B = fp[i], fp[(i + 1) % k]
            d1, d2 = far - c, B - A
            den = d1[0] * d2[1] - d1[1] * d2[0]
            if abs(den) < 1e-6: continue
            t = ((A - c)[0] * d2[1] - (A - c)[1] * d2[0]) / den; u = ((A - c)[0] * d1[1] - (A - c)[1] * d1[0]) / den
            if 0 < t < 1 and 0 <= u <= 1: keep = min(keep, int(t * 60 * .975))
        line(P[:keep], .95, .85)
        ends.append(np.linalg.norm((P[keep - 1] - c) / ell))
    ends = np.array(ends)
    turns, r0, gap = 19, R * .15, R * .0455
    for j in range(turns * n):                          # the sticky spiral, sagging a little between the radials
        i = j % n; i2 = (j + 1) % n
        lap = j / n
        if r.random() < .018: continue
        d1 = r0 + gap * lap * (1 + .025 * math.sin(lap)) + r.normal(0, gap * .06); d2 = r0 + gap * (lap + 1 / n) * (1 + .025 * math.sin(lap)) + r.normal(0, gap * .06)
        if d1 > ends[i] * .97 or d2 > ends[i2] * .97: continue
        a = at(np.array([ang[i]]), np.array([d1]))[0]; b = at(np.array([ang[i2]]), np.array([d2]))[0]
        m = (a + b) / 2; m = m + (c - m) * .055 + np.array([0, gap * .10])
        t = np.linspace(0, 1, 9)[:, None]
        P = (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t ** 2 * b
        line(P, .80, .70)
        L = np.linalg.norm(b - a); cnt = max(1, int(L / (S * 7.6)))
        for q in range(cnt):
            f = (q + .5) / cnt; pt = (1 - f) ** 2 * a + 2 * f * (1 - f) * m + f ** 2 * b
            drops.append((*pt, r.uniform(.55, 1.35) * (1.45 if r.random() < .10 else 1)))
        if r.random() < .16: drops.append((*a, r.uniform(1.6, 2.5)))
    for j in range(5 * n):                              # hub
        i = j % n; d = R * .018 + R * .010 * j / n
        a = at(np.array([ang[i], ang[(i + 1) % n]]), np.array([d, d])); line(a, .8, .7)
    # dew: each drop a tiny lens, bright below, light point above
    rgb = np.ones((N, N, 3), np.float32) * np.array([.93, .97, 1.0]); al = thread * .80
    glow = np.zeros((N, N), np.float32)
    for x, y, q in drops:
        rad = q * S * 1.62
        x0, x1, y0, y1 = int(x - rad - 3), int(x + rad + 4), int(y - rad - 3), int(y + rad + 4)
        if x0 < 0 or y0 < 0 or x1 >= N or y1 >= N: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        u, v = (xx - x) / rad, (yy - y) / rad
        d = np.hypot(u, v); m = np.clip((1 - d) * rad + .5, 0, 1)
        body = .46 + .50 * np.clip(v * .8 + .35, 0, 1) - .34 * np.clip((d - .62) / .38, 0, 1) * (v < .3)
        hi = np.exp(-(((u + .32) / .30) ** 2 + ((v + .36) / .30) ** 2)) * 1.1 + .55 * np.exp(-(((u - .25) / .42) ** 2 + ((v - .52) / .26) ** 2))
        col = np.clip(np.stack([body * .92, body * .98, body * 1.04], -1) + hi[..., None], 0, 1)
        am = m * np.clip(.62 + hi, 0, 1)
        rgb[y0:y1, x0:x1] = rgb[y0:y1, x0:x1] * (1 - m[..., None]) + col * m[..., None]
        al[y0:y1, x0:x1] = np.maximum(al[y0:y1, x0:x1] * (1 - m), am)
        glow[y0:y1, x0:x1] += m * q * .5
    soft = cv2.GaussianBlur(glow, (0, 0), S * 2.6)
    al = np.clip(al + soft * .16 * (1 - al), 0, 1)
    pre = np.dstack([rgb * al[..., None], al])
    pre = cv2.resize(pre, (N // S, N // S), interpolation=cv2.INTER_AREA)
    a = pre[..., 3:]
    save(np.dstack([pre[..., :3] / np.maximum(a, 1e-4), a]), name)


def wing(name='waspwing'):
    """One long amber wing with veins, root at the left."""
    S = 3; W, H = 330 * S, 130 * S
    x = np.linspace(0, 1, 400)
    top = -.05 - .24 * np.sin(np.pi * x ** .62) ** .8 * (1 - .25 * x); low = .02 + .62 * np.sin(np.pi * np.clip(x, 0, 1) ** 1.35) ** .85 * .55
    P = np.concatenate([np.stack([x, top], 1), np.stack([x[::-1], low[::-1]], 1)])
    px = lambda p: np.stack([(.03 + .94 * p[..., 0]) * W, (.46 + p[..., 1] * 1.05) * H], -1)
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(px(P) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
    m = m.astype(np.float32) / 255
    v = np.zeros((H, W), np.uint8)
    def vein(pts, w):
        from numpy import interp
        pts = np.asarray(pts, float); t = np.linspace(0, 1, 60); k = np.linspace(0, 1, len(pts))
        q = np.stack([np.interp(t, k, pts[:, 0]), np.interp(t, k, pts[:, 1])], 1)
        q = cv2.GaussianBlur(q.astype(np.float32), (1, 15), 0)
        cv2.polylines(v, [np.round(px(q) * 8).astype(np.int32)], False, 255, int(w * S), cv2.LINE_AA, 3)
    vein(np.stack([x[4:330], top[4:330] + .015], 1)[::30], 3.4); vein([(0, 0), (.25, -.09), (.55, -.10), (.80, -.07)], 2.2)
    vein([(0, .01), (.22, .02), (.45, .04), (.70, .02), (.90, .03)], 1.7); vein([(0, .02), (.20, .10), (.42, .20), (.60, .24)], 1.5)
    for a, b in (((.25, -.09), (.30, .03)), ((.45, .04), (.42, .20)), ((.55, -.10), (.58, .03)), ((.70, .02), (.66, .20)), ((.58, .03), (.60, .24))): vein([a, ((a[0] + b[0]) / 2 + .01, (a[1] + b[1]) / 2), b], 1.2)
    v = v.astype(np.float32) / 255 * m
    gx = np.linspace(0, 1, W)[None]; gy = np.linspace(0, 1, H)[:, None]
    film = np.stack([.86 + .10 * np.sin(gx * 9 + gy * 4), .74 + .10 * np.sin(gx * 9 + gy * 4 + 1.4), .46 + .20 * np.sin(gx * 9 + gy * 4 + 3)], -1)
    edge = np.clip(cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / (7 * S), 0, 1)
    a = m * (.30 + .16 * (1 - edge)); col = film
    a = np.maximum(a, v * .86); col = col * (1 - v[..., None]) + np.array([.30, .17, .06]) * v[..., None]
    pre = cv2.resize(np.dstack([col * a[..., None], a]).astype(np.float32), (W // S, H // S), interpolation=cv2.INTER_AREA)
    save(np.dstack([pre[..., :3] / np.maximum(pre[..., 3:], 1e-4), pre[..., 3:]]), name)


if __name__ == '__main__':
    web(4, 'web0'); wing()
