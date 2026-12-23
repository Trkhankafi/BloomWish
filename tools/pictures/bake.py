"""Renders one flower: 3 open plants, and the opening of each as small frames.
python bake.py rose 0,1,2"""
import sys, importlib, json, os, time
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *

PPU = 92                       # pixels per model unit in the open plant; the opening uses half
STEPS = [.08, .20, .28, .34, .40, .45, .50, .55, .60, .65, .71, .78, .86, .94]
STATIC = {'stem', 'stems', 'leaves', 'wood', 'hair'}
name = sys.argv[1]
seeds = [int(x) for x in sys.argv[2].split(',')]
only = sys.argv[3] if len(sys.argv) > 3 else 'all'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
os.makedirs(OUT, exist_ok=True)
m = importlib.import_module(name)


def box(names=None):
    lo, hi = np.full(2, 1e9), np.full(2, -1e9)
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH' or (names and ob.name not in names):
            continue
        n = len(ob.data.vertices)
        co = np.empty(n * 3, np.float32)
        ob.data.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)[:, [0, 2]]
        lo, hi = np.minimum(lo, co.min(0)), np.maximum(hi, co.max(0))
    return lo, hi


for seed in seeds:
    t0 = time.time()
    alo, ahi = np.full(2, 1e9), np.full(2, -1e9)
    dlo, dhi = alo.copy(), ahi.copy()
    for b in (.08, .35, .55, .75, 1.):
        reset(); m.build(b, seed)
        lo, hi = box(); alo, ahi = np.minimum(alo, lo), np.maximum(ahi, hi)
        moving = {o.name for o in bpy.context.scene.objects if o.type == 'MESH'} - STATIC
        lo, hi = box(moving); dlo, dhi = np.minimum(dlo, lo), np.maximum(dhi, hi)
    x0, x1, z1 = alo[0] - .06, ahi[0] + .06, ahi[1] + .06
    W, H = 2 * math.ceil((x1 - x0) * PPU / 2), 2 * math.ceil(z1 * PPU / 2)
    x1, z1 = x0 + W / PPU, H / PPU
    # the part that changes while the flower opens (even numbers, so half size stays exact)
    even = lambda v: int(2 * round(v / 2))
    wx0, wx1 = max(0, even((dlo[0] - .12 - x0) * PPU)), min(W, even((dhi[0] + .12 - x0) * PPU))
    wy0, wy1 = max(0, even((z1 - dhi[1] - .12) * PPU)), min(H, even((z1 - dlo[1] + .70) * PPU))
    info = dict(w=W, h=H, x=round(-x0 * PPU), win=[wx0, wy0, wx1 - wx0, wy1 - wy0], ppu=PPU, frames=len(STEPS))
    cx, cz = (x0 + x1) / 2, z1 / 2
    if only in ('all', 'open'):
        reset(); m.build(1., seed)
        studio(W, H, W / PPU, (cx, 0, cz), 72, view='Standard')
        shoot(f'{OUT}/{name}-{seed}.png')
    if only in ('all', 'bloom'):
        for k, b in enumerate(STEPS):
            reset(); m.build(b, seed)
            sc = studio(W // 2, H // 2, W / PPU, (cx, 0, cz), 24, view='Standard')
            sc.render.use_border = sc.render.use_crop_to_border = True
            sc.render.border_min_x, sc.render.border_max_x = wx0 / W, wx1 / W
            sc.render.border_min_y, sc.render.border_max_y = 1 - wy1 / H, 1 - wy0 / H
            shoot(f'{OUT}/{name}-{seed}-b{k:02d}.png')
    json.dump(info, open(f'{OUT}/{name}-{seed}.json', 'w'))
    print('BAKED', name, seed, info, '%.0fs' % (time.time() - t0), flush=True)
