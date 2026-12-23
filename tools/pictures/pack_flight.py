"""Turns the raw pieces of the butterfly flight into img/flight and adds their sizes to js/pictures.js.
Far things are put out of focus here, as in a photo taken from close up."""
import json, os
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
RAW, SITE = os.path.join(HERE, 'raw'), os.path.dirname(os.path.dirname(HERE))
os.makedirs(f'{SITE}/img/flight', exist_ok=True)
total = 0


def save(im, name, q, aq=88):
    global total
    p = f'{SITE}/img/flight/{name}.webp'
    im.save(p, 'WEBP', quality=q, method=6, alpha_quality=aq)
    total += os.path.getsize(p); print(f'{name:14s} {im.size} {os.path.getsize(p) / 1024:.0f} KB')


def box(im, floor=6, even=False):
    a = np.asarray(im)[..., 3] > floor
    ys, xs = np.flatnonzero(a.any(1)), np.flatnonzero(a.any(0))
    x0, x1, y0, y1 = max(0, xs[0] - 3), min(im.width, xs[-1] + 4), max(0, ys[0] - 3), min(im.height, ys[-1] + 4)
    if even: d = min(x0, im.width - x1); x0, x1 = d, im.width - d
    return x0, y0, x1, y1


def solid(mask, n, hang):
    """For each of n columns: how far down (0 to 1) the solid part starts, or ends when it hangs. -1 where there is nothing."""
    h, w = mask.shape; out = []
    for i in range(n):
        ys = np.flatnonzero(mask[:, int(i * w / n):int((i + 1) * w / n) + 1].any(1))
        out.append(-1 if not len(ys) else round(float((ys[-1] if hang else ys[0]) / h), 3))
    return out


def defocus(im, radius, spark=2.2):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    A = a[..., 3:]; c = a[..., :3] ** 2.2 * A                                  # light adds up, not the numbers in a file
    n = int(np.ceil(radius)) + 1; y, x = np.mgrid[-n:n + 1, -n:n + 1]; d = np.hypot(x, y)
    k = np.clip(radius + .5 - d, 0, 1) * (1 + .35 * (d / radius) ** 3); k = (k / k.sum()).astype(np.float32)   # a little brighter at the rim
    l = c.max(2, keepdims=True); c = c * (1 + spark * np.clip((l - .10) / .25, 0, 1))
    wrap = lambda m: np.concatenate([m[:, -n:], m, m[:, :n]], 1)
    c = cv2.filter2D(wrap(c), -1, k, borderType=cv2.BORDER_CONSTANT)[:, n:-n]; A = cv2.filter2D(wrap(A), -1, k, borderType=cv2.BORDER_REPLICATE)[:, n:-n]
    A = A[..., None] if A.ndim == 2 else A
    t = np.clip((A.shape[0] - 1 - np.arange(A.shape[0])) / (A.shape[0] * .17), 0, 1)[:, None, None]
    return np.dstack([np.clip(c / np.maximum(A, 1e-3), 0, 1) ** (1 / 2.2), A * t * t * (3 - 2 * t)])      # the foot melts into the meadow


def small(a, size):
    pre = np.dstack([a[..., :3] * a[..., 3:], a[..., 3]]); pre = cv2.resize(pre, size, interpolation=cv2.INTER_AREA)
    rgb = pre[..., :3] / np.maximum(pre[..., 3:], 1e-3)
    return Image.fromarray((np.clip(np.dstack([rgb, pre[..., 3]]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')


def sky(path, blur=2.2):
    """The sky of panorama.c. It holds light, not colour. Red: light of a high sun, green: light of the open
    sky, blue: light of a low sun, see-through: no cloud. The page gives it the colours of the hour."""
    W, H, LAP = 1980, 432, 184
    a = np.fromfile(path, np.float32).reshape(H, W, 5)[..., :4].copy()
    t = np.linspace(0, 1, LAP, dtype=np.float32)[None, :, None]; t = t * t * (3 - 2 * t)
    a[:, :LAP] = a[:, :LAP] * t + a[:, -LAP:] * (1 - t); a = a[:, :-LAP]          # the end fades into the start
    r = int(np.ceil(blur)); y, x = np.mgrid[-r:r + 1, -r:r + 1]; k = np.clip(blur + .5 - np.hypot(x, y), 0, 1).astype(np.float32); k /= k.sum()
    p = np.concatenate([a[:, -r * 2:], a, a[:, :r * 2]], 1)
    a = np.dstack([cv2.filter2D(p[..., :3], -1, k, borderType=cv2.BORDER_REPLICATE), cv2.filter2D(p[..., 3], -1, k, borderType=cv2.BORDER_REPLICATE)])[:, r * 2:-r * 2]
    A = np.clip(a[..., 3:], 0, 1); c = a[..., :3] / np.maximum(A, .004)
    w = np.repeat(np.clip(A * 6, 0, 1), 3, 2)                                      # where there is no cloud: something smooth, so the file stays small
    c = c * w + cv2.GaussianBlur(c * w, (0, 0), 18) / np.maximum(cv2.GaussianBlur(w, (0, 0), 18), .001) * (1 - w)
    im = cv2.resize(np.dstack([np.clip(c, 0, 1), A]), (1024, 256), interpolation=cv2.INTER_AREA)
    return Image.fromarray((im * 255 + .5).astype(np.uint8), 'RGBA')


meta = {'scale': .88, 'cane': [], 'branch': [], 'web': []}
for i in range(3):
    im, bare = Image.open(f'{RAW}/cane{i}.png').convert('RGBA'), Image.open(f'{RAW}/cane{i}-bare.png').convert('RGBA')
    b = box(im, even=True); im, bare = im.crop((b[0], b[1], b[2], im.height)), bare.crop((b[0], b[1], b[2], bare.height))
    m = cv2.erode((np.asarray(bare)[..., 3] > 120).astype(np.uint8), np.ones((5, 5), np.uint8))
    save(im, f'cane-{i + 1}', 80); meta['cane'].append(dict(w=im.width, h=im.height, solid=solid(m, 26, False)))
for i in range(3):
    im = Image.open(f'{RAW}/branch{i}.png').convert('RGBA'); b = box(im, even=True); im = im.crop((b[0], 0, b[2], b[3]))
    m = cv2.erode((np.asarray(im)[..., 3] > 150).astype(np.uint8), np.ones((13, 13), np.uint8))
    save(im, f'branch-{i + 1}', 80); meta['branch'].append(dict(w=im.width, h=im.height, solid=solid(m, 26, True)))
for i in range(1):
    im = Image.open(f'{RAW}/web{i}.png').convert('RGBA').resize((500, 500), Image.LANCZOS); save(im, f'web-{i + 1}', 40, 62); meta['web'].append(dict(w=im.width, h=im.height))
im = Image.open(f'{RAW}/stalk0.png').convert('RGBA'); b = box(im, even=True); im = im.crop((b[0], b[1], b[2], im.height)); save(im, 'stalk', 80); meta['stalk'] = dict(w=im.width, h=im.height)
im = Image.open(f'{RAW}/wasp0.png').convert('RGBA'); b = box(im); im = im.crop(b).resize((round((b[2] - b[0]) * .62), round((b[3] - b[1]) * .62)), Image.LANCZOS); save(im, 'wasp', 88, 92)
meta['wasp'] = dict(w=im.width, h=im.height, wing=[round((262 - b[0]) * .62), round((52 - b[1]) * .62)])
im = Image.open(f'{RAW}/waspwing.png').convert('RGBA'); save(im, 'wasp-wing', 80, 90)
im = Image.open(f'{RAW}/body0.png').convert('RGBA'); b = box(im); im = im.crop(b).resize((round((b[2] - b[0]) * .5), round((b[3] - b[1]) * .5)), Image.LANCZOS); save(im, 'body', 88, 92)
meta['body'] = dict(w=im.width, h=im.height, hinge=[round((462 - b[0]) * .5), round((272 - b[1]) * .5)], wing=440)
im = Image.open(f'{RAW}/puff0.png').convert('RGBA'); b = box(im, even=True); im = im.crop((b[0], b[1], b[2], im.height - 6)); im = im.resize((round(im.width * .72), round(im.height * .72)), Image.LANCZOS); save(im, 'puff', 80, 84); meta['puff'] = dict(w=im.width, h=im.height)
im = Image.open(f'{RAW}/floater0.png').convert('RGBA'); im = im.crop(box(im)); im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS); save(im, 'seed', 86, 92); meta['seed'] = dict(w=im.width, h=im.height)
near, far = Image.open(f'{RAW}/treeline1.png'), Image.open(f'{RAW}/treeline2.png')
save(small(defocus(near, 7.5), (1600, 119)), 'trees', 66, 80)
two = Image.new('RGBA', (far.width * 2, far.height)); two.paste(far, (0, 0)); two.paste(far.transpose(Image.FLIP_LEFT_RIGHT), (far.width, 0))
save(small(defocus(two, 13), (1600, 60)), 'trees-far', 60, 80)
save(sky(f'{RAW}/sky.raw'), 'sky', 60, 94)

S, X0, Y0 = 1000, -.12, 1.55
meta['wings'] = {}
for k in ('monarch', 'morpho', 'violet', 'magenta'):
    z = np.load(f'{RAW}/close-{k}.npz'); scale, parts = 300, []
    for key, name in (('fore0', 'fore'), ('hind0', 'hind'), ('fore1', 'foreUnder'), ('hind1', 'hindUnder')):
        a = z[key]; ys, xs = np.where(a[..., 3] > 2); x0, x1, y0, y1 = max(0, xs.min() - 4), xs.max() + 5, max(0, ys.min() - 4), ys.max() + 5
        f = a[y0:y1, x0:x1].astype(np.float32) / 255; pre = np.dstack([f[..., :3] * f[..., 3:], f[..., 3]])
        pre = cv2.resize(pre, (round((x1 - x0) / S * scale), round((y1 - y0) / S * scale)), interpolation=cv2.INTER_AREA)
        rgb = np.where(pre[..., 3:] > 1e-3, pre[..., :3] / np.maximum(pre[..., 3:], 1e-3), 0)
        parts.append((name, Image.fromarray((np.clip(np.dstack([rgb, pre[..., 3]]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'), [round(X0 + x0 / S, 4), round(Y0 - y0 / S, 4), round((x1 - x0) / S, 4), round((y1 - y0) / S, 4)]))
    left = max(parts[0][1].width, parts[2][1].width) + 6; row = max(parts[0][1].height, parts[1][1].height) + 6
    sheet = Image.new('RGBA', (left + max(parts[1][1].width, parts[3][1].width), row + max(parts[2][1].height, parts[3][1].height)), (0, 0, 0, 0))
    places = {}
    for (name, im, at), (x, y) in zip(parts, ((0, 0), (left, 0), (0, row), (left, row))):
        sheet.paste(im, (x, y)); places[name] = [x, y, im.width, im.height, *at]
    save(sheet, f'wings-{k}', 86, 92); meta['wings'][k] = places

js = open(f'{SITE}/js/pictures.js').read(); at = js.index('window.BloomPictures = ')
data = json.loads(js[at + 23:].strip().rstrip(';')); data['flight'] = meta
head = js[:at]
if 'flight:' not in head: head = head.replace(' */\n', ' * flight: the butterfly game. solid: how far down each column of a cane starts, or a branch ends.\n */\n')
open(f'{SITE}/js/pictures.js', 'w').write(head + 'window.BloomPictures = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('all', total // 1024, 'KB; pictures.js', os.path.getsize(f'{SITE}/js/pictures.js'))
