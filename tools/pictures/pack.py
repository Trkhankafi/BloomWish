"""Turns raw renders into the site's pictures and writes js/pictures.js."""
import json, os, sys, glob, math
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
SITE = os.path.dirname(os.path.dirname(HERE))
FL = ['sunflower', 'rose', 'tulip', 'lily', 'lavender', 'daisy', 'cherry', 'hydrangea']
os.makedirs(f'{SITE}/img/flowers', exist_ok=True)


def save(im, path, q, aq=88):
    im.save(path, 'WEBP', quality=q, method=6, alpha_quality=aq)
    return os.path.getsize(path)


def flowers():
    out, size = {}, 0
    for n in FL:
        rows = []
        for k in range(3):
            j = f'{RAW}/{n}-{k}.json'
            if not os.path.exists(j) or not os.path.exists(f'{RAW}/{n}-{k}-b13.png'):
                continue
            i = json.load(open(j))
            size += save(Image.open(f'{RAW}/{n}-{k}.png').convert('RGBA'), f'{SITE}/img/flowers/{n}-{k + 1}.webp', 82)
            fr = [Image.open(f'{RAW}/{n}-{k}-b{b:02d}.png').convert('RGBA') for b in range(i['frames'])]
            fw, fh = fr[0].size
            cols = max(1, min(len(fr), 2200 // fw))
            rowsn = math.ceil(len(fr) / cols)
            sheet = Image.new('RGBA', (cols * fw, rowsn * fh), (0, 0, 0, 0))
            for b, f in enumerate(fr):
                sheet.paste(f, ((b % cols) * fw, (b // cols) * fh))
            size += save(sheet, f'{SITE}/img/flowers/{n}-{k + 1}-open.webp', 74, 80)
            a = np.asarray(Image.open(f'{RAW}/{n}-{k}.png').convert('RGBA'))[..., 3] > 200
            ty = int(np.argmax(a.sum(1) >= 14)); xs = np.flatnonzero(a[ty])
            rows.append(dict(w=i['w'], h=i['h'], x=i['x'], top=[int(np.median(xs)), min(i['h'], ty + 6)], win=i['win'], cols=cols, fw=fw, fh=fh, frames=len(fr)))
        if rows:
            out[n] = rows
    print('flowers', {k: len(v) for k, v in out.items()}, f'{size / 1024:.0f} KB')
    return out


def wings():
    import wings as W
    out, total = {}, 0
    groups = [('butterflies', ['monarch', 'morpho', 'violet', 'magenta'], 165, 84), ('ink', ['ink'], 330, 84), ('flame', ['flame'], 230, 84), ('neon', ['pink', 'blue', 'gold'], 175, 82)]
    for file, kinds, scale, q in groups:
        parts = []
        for k in kinds:
            z = np.load(f'{RAW}/{k}.npz')
            for p in ('fore', 'hind', 'body'):
                img, place = W.crop(z[p].astype(np.float32) / 255, scale, X0=-.35 if p == 'body' else W.X0)
                parts.append((k, p, Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'), place))
        # rows, one butterfly each
        rows, y, wide = {}, 0, 0
        for k in kinds:
            x, tall = 0, 0
            for kk, p, im, place in parts:
                if kk != k: continue
                rows[(k, p)] = (x, y, im, place); x += im.width + 3; tall = max(tall, im.height)
            wide, y = max(wide, x), y + tall + 3
        sheet = Image.new('RGBA', (wide, y), (0, 0, 0, 0))
        for (k, p), (x, yy, im, place) in rows.items():
            sheet.paste(im, (x, yy))
            out.setdefault(k, dict(file=file))[p] = [x, yy, im.width, im.height, *place]
        total += save(sheet, f'{SITE}/img/{file}.webp', q, 90)
    print('wings', list(out), f'{total / 1024:.0f} KB')
    return out


def blur_disc(rgba, r):
    """Out of focus like a lens: a round blur in linear light, bright spots stay bright."""
    import cv2
    a = rgba[..., 3:].astype(np.float32) / 255
    rgb = (rgba[..., :3].astype(np.float32) / 255) ** 2.2
    rgb = rgb + 1.6 * np.clip(rgb.max(-1, keepdims=True) - .55, 0, 1) * rgb
    pre = np.dstack([rgb * a, a])
    k = np.zeros((2 * r + 1, 2 * r + 1), np.float32)
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]
    k[(xx ** 2 + yy ** 2) <= r * r] = 1; k /= k.sum()
    pad = np.pad(pre, ((r, r), (r, r), (0, 0)), 'wrap'); pad[:r] = pad[r:r + 1] * 0; pad[-r:] = pad[-r - 1:-r]
    out = np.dstack([cv2.filter2D(pad[..., c], -1, k) for c in range(4)])[r:-r, r:-r]
    al = np.clip(out[..., 3:], 0, 1)
    col = np.clip(out[..., :3] / np.maximum(al, 1e-3), 0, 1) ** (1 / 2.2)
    return np.dstack([col, al])


def field(name=None):
    """A wide strip of far meadow that repeats sideways: soft greens, and the flower as a blur of colour."""
    W, H = 2400, 900
    r = np.random.default_rng(3)
    grass = Image.open(f'{RAW}/grass.png').convert('RGBA')
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    def put(src, x, y):
        for dx in (-W, 0, W):
            if x + dx < W and x + dx + src.width > 0:
                im.alpha_composite(src, (max(0, x + dx), max(0, y)), (max(0, -(x + dx)), max(0, -y))) if y < H else None
    def tone(src, k, sat=1.):
        a = np.asarray(src).astype(np.float32)
        a[..., :3] = np.clip(a[..., :3] * k, 0, 255)
        return Image.fromarray(a.astype(np.uint8), 'RGBA')
    rows = np.linspace(0, 1, 15)
    plants = [Image.open(f'{RAW}/{name}-{k}.png').convert('RGBA') for k in range(3)] if name else []
    for q in rows:
        s = .20 + .62 * q
        y = int(150 + (H - 60) * q ** 1.15)
        g = grass.resize((max(1, round(grass.width * s)), max(1, round(grass.height * s * 1.1))), Image.LANCZOS)
        # an exact number of tiles keeps the strip seamless
        n = max(1, round(W / g.width)); g = g.resize((W // n, g.height)) if W % n == 0 else grass.resize((math.ceil(W / n), g.height), Image.LANCZOS)
        g = tone(g, np.array([1.22, 1.20, .92]) * (1.22 - .34 * q))
        off = int(r.random() * g.width)
        fill = Image.new('RGBA', (W, max(1, H - y)), tuple(int(v) for v in np.array([88, 128, 48]) * (1.12 - .42 * q)) + (255,))
        im.alpha_composite(fill, (0, y)) if y < H else None
        for i in range(n + 1): put(g, i * (W // n) - off, y - int(g.height * .86))
        if plants and q < .92:
            sc = s * .50
            step = np.mean([p.width for p in plants]) * sc * {'sunflower': .50, 'lily': .95, 'daisy': 1.05, 'cherry': .72, 'hydrangea': .70}.get(name, .62)
            m = int(W / step)
            for i in range(m):
                p = plants[int(r.integers(3))]
                k = sc * (.82 + .36 * r.random())
                t = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS)
                t = t.crop((0, 0, t.width, int(t.height * .72)))
                put(tone(t, 1.10 - .10 * q), int((i + r.random() * .7) * W / m), y - t.height + int(12 * s))
            for i in range(n + 1): put(g, i * (W // n) - off + 40, y + int(10 * s) - int(g.height * .55)) if q > .2 else None
    import cv2
    a = np.asarray(im).copy()
    x = np.arange(W) / W * 2 * np.pi
    def wave(seed, freqs, h=1.):
        q = np.random.default_rng(seed)
        return sum(np.sin(x * f + q.random() * 7) / f ** .7 for f in freqs) * h
    if not name:
        # soft tufts instead of rows: noise stretched sideways, wrapping round
        q = np.random.default_rng(9)
        g = np.zeros((H, W), np.float32)
        for sx, sy, amp in ((420, 60, .55), (170, 26, .40), (64, 14, .28), (26, 9, .18)):
            n = q.random((H, W)).astype(np.float32)
            n = np.fft.irfft2(np.fft.rfft2(n) * np.exp(-2 * (np.pi ** 2) * ((np.fft.fftfreq(H)[:, None] * sy) ** 2 + (np.fft.rfftfreq(W)[None] * sx * .4) ** 2)), s=(H, W))
            g += (n - n.mean()) / n.std() * amp
        t = np.clip((np.arange(H)[:, None] - 150) / (H - 150), 0, 1)
        far, near = np.array([168, 196, 104.]), np.array([70, 122, 40.])
        col = far * (1 - t[..., None] ** .7) + near * t[..., None] ** .7
        col = np.clip(col * (1 + .11 * g[..., None] * (.4 + .8 * t[..., None])), 0, 255)
        a = np.dstack([col, np.where(np.arange(H)[:, None] > 150, 255, 0) * np.ones((H, W))]).astype(np.uint8)
    near_, far_ = blur_disc(a, 15), blur_disc(a, 30)
    t = np.clip((np.arange(H) - 120) / 420, 0, 1)[:, None, None]
    soft = far_ * (1 - t) + near_ * t
    # rolling ground: every column moves up or down a little
    hills = wave(5, (1, 2, 3, 5), 22)
    yy = (np.arange(H)[:, None] - hills[None] * np.clip(1.15 - np.arange(H)[:, None] / H, 0, 1)).astype(np.float32)
    xx = np.tile(np.arange(W, dtype=np.float32), (H, 1))
    soft = cv2.remap(soft.astype(np.float32), xx, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # distance: paler, and melting into the sky at the top
    y = np.arange(H)[:, None, None] - hills[None, :, None]
    haze = np.clip(1 - (y - 120) / 330, 0, 1) ** 1.5 * .42
    soft[..., :3] = soft[..., :3] * (1 - haze) + np.array([.95, .97, .84]) * haze
    soft[..., 3:] *= np.clip((y - 96) / 95, 0, 1) ** 1.3
    out = Image.fromarray((np.clip(soft, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((1200, 450), Image.LANCZOS)
    p = f'{SITE}/img/' + (f'flowers/{name}-field.webp' if name else 'meadow.webp')
    return save(out, p, 62, 80)


ICONS = ['birthday', 'anniversary', 'wedding', 'engagement', 'valentines', 'graduation', 'friendship', 'mothers_day', 'fathers_day', 'new_baby', 'congratulations', 'thank_you', 'eid', 'new_year', 'just_because', 'custom']


def objects():
    raw = lambda p: f'{RAW}/{p}'
    n = 144
    sheet = Image.new('RGBA', (8 * n, 2 * n), (0, 0, 0, 0))
    for i, k in enumerate(ICONS):
        sheet.paste(Image.open(raw(f'icons/{k}.png')).convert('RGBA').resize((n, n), Image.LANCZOS), ((i % 8) * n, (i // 8) * n))
    print('occasions', save(sheet, f'{SITE}/img/occasions.webp', 84, 90))
    os.makedirs(f'{SITE}/img/occasions', exist_ok=True)
    print('large ones', sum(save(Image.open(raw(f'icons/{k}.png')).convert('RGBA').resize((460, 460), Image.LANCZOS), f'{SITE}/img/occasions/{k.replace("_", "-")}.webp', 82, 88) for k in ICONS if k != 'birthday'))
    t = 0
    for k in FL:
        c = Image.open(raw(f'cuts/{k}.png')).convert('RGBA')
        t += save(c.resize((560, 560), Image.LANCZOS), f'{SITE}/img/flowers/{k}.webp', 83)
        t += save(c.resize((140, 140), Image.LANCZOS), f'{SITE}/img/flowers/{k}-s.webp', 84)
    print('cuts', t)
    for k in ('cake', 'cake-front'):
        if os.path.exists(raw(f'{k}.png')):
            c = Image.open(raw(f'{k}.png')).convert('RGBA')
            print(k, save(c if c.width >= 1100 else c.resize((1120, 800), Image.LANCZOS), f'{SITE}/img/{k}.webp', 80))
    c = Image.open(raw('turf.png')).convert('RGB')
    print('turf', save(c.resize((640, 640), Image.LANCZOS), f'{SITE}/img/turf.webp', 48))
    s = Image.open(raw('cuts/sunflower.png')).convert('RGBA').resize((96, 96), Image.LANCZOS)
    s.save(f'{SITE}/img/icon.png', 'PNG')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'objects':
        objects(); sys.exit()
    if len(sys.argv) > 1 and sys.argv[1] == 'fields':
        g = Image.open(f'{RAW}/grass.png').convert('RGBA')
        print('grass', save(g, f'{SITE}/img/grass.webp', 70, 86), g.size, 'meadow', field())
        for n in FL:
            if os.path.exists(f'{RAW}/{n}-2.json'): print(n, field(n))
        sys.exit()
    meta = dict(flowers=flowers(), wings=wings())
    js = '/*\n * Sizes of the pictures in img/. Made by the drawing scripts; do not edit by hand.\n * flowers: w, h, x of the stem, the part that changes while it opens, and the opening frames.\n * wings: place in the picture, then place on the butterfly (one wing length = 1).\n */\nwindow.BloomPictures = ' + json.dumps(meta, separators=(',', ':')) + ';\n'
    open(f'{SITE}/js/pictures.js', 'w').write(js)
    print(len(js))
