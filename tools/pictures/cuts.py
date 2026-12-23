"""python cuts.py name|all outdir [spp] [size]   Cut flowers without a garden: for the packet, the letter and the buttons."""
import sys, os
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *
import sunflower as sf, rose as ro, tulip as tu, lily as li, lavender as la, daisy as da, cherry as ch, hydrangea as hy

D = math.radians


def sunflower():
    sf.build(1., 0, face=(.10, 84), head_only=True)
    return dict(wide=4.9)


def rose():
    r = rng(500)
    p, g = ro.rose_head(1., r, 46)
    R = rot_z(.12) @ rot_x(D(60))
    leaves = [ro.spray(np.array([s * .3, .5, -.15]), [s * 1., -.05, z], 1.45, r, 7 + i * 9) for i, (s, z) in enumerate([(1, -.30), (-1, -.42), (1, .55)])]
    add('petals', move(p, R), surface('petal', .42, .58, .22, .30, (26, 2.6), .07, .16, 1.12, subsurface=.08))
    lm = surface('leaf', .24, .34, .5, .0, (30, 44), .12, .18, 1.5)
    add('green', join([move(g, R)] + leaves), lm)
    return dict(wide=3.75, cy=-.05)


def tulip():
    r = rng(700)
    P, I, S_ = [], [], []
    leaf_ = []
    for x, z, a, o, s, y in ((0, .25, .05, .95, 1., 0), (-.95, -.10, -.42, .82, .92, .5), (.95, -.18, .44, 1., .92, .4)):
        p, i = tu.tulip_head(o, r)
        R = rot_y(a) @ rot_x(D(16)) @ rot_z(.4 + r.random() * 2)
        base = np.array([x, y, z - .75])
        P.append(move(p, R, base, s)); I.append(move(i, R, base, s))
        S_.append(tube(curve([(x * .18, y + .2, -2.35), (x * .5, y + .1, -1.6), base + R @ np.array([0, 0, -.35]), base + R @ np.array([0, 0, .05])], 30), .085, 12, mix(lin('#6d9a52'), lin('#93b36a'), np.linspace(0, 1, 30))))
    lance = lambda v: np.where(v < .35, .55 + .45 * smooth(0, .35, v), (1 - ((v - .35) / .65) ** 1.7) ** .9 + .004)
    for k, (s, L) in enumerate(((1, 2.7), (-1, 2.9))):
        lf = leaf(L, .36, 2, 0, 1, .55, .9, .05, .004, lance, ('#3f7350', '#5b9168', '#8fb88f'), seed=k, nu=26, nv=60, twist=.3 * s, lift=.5, vein_width=.0001)
        lf['c'] = lf['c'] * (1 + .10 * np.cos((lf['uv'][:, 0] * 2 - 1) * 34))[:, None]
        leaf_.append(move(lf, frame([-s * .8, -.5, .35], [s * .42, 0, 1.]), (s * .12, .1, -2.25)))
    add('petals', join(P), surface('petal', .42, .42, .35, .2, (46, 1.6), .06, .12, 1.15))
    add('inner', join(I), surface('inner', 0, .6)); add('leaves', join(leaf_), surface('leaf', .30, .42, .4, .1, (60, 2), .07, .12, 1.4))
    add('stem', join(S_), surface('stem', 0, .45, .35, .1, (10, 40), .06, .08, subsurface=.18))
    return dict(wide=4.5, cy=-.35)


def lily():
    r = rng(903)
    p, i = li.lily_head(1., r)
    R = rot_z(.06) @ rot_x(D(80)) @ rot_z(.5)
    add('petals', move(p, R), surface('petal', .40, .48, .3, .1, (30, 2), .03, .10, 1.0))
    add('inner', move(i, R), surface('inner', .1, .6, .25, .2, (12, 6), .12, .1))
    return dict(wide=4.1, cy=.05)


def lavender():
    r = rng(1100)
    F, S_ = [], []
    for k, (x, h) in enumerate(((0, 0), (-.56, -.22), (.54, -.16), (-1.0, -.62), (.98, -.58), (.26, -.52), (-.28, -.66))):
        top = np.array([x * 1.05, (k % 3) * .16, h - .55])
        path = curve([(x * .10, .1, -2.7), (x * .42, .1, -1.7), top], 26)
        F.append(move(la.spike(1., r, 8), frame(path[-1] - path[-4]) @ rot_z(k), top, .92))
        S_.append(tube(path, .034, 7, lin('#7f9468')))
    add('flowers', join(F), surface('floret', .28, .62, .2, .3, (8, 6), .12, .1, 1.2))
    add('stems', join(S_), surface('leaf', .1, .6))
    return dict(wide=4.75, cy=-.45)


def daisy():
    p, d, g = da.flower(1., rng(300))
    R = rot_z(-.08) @ rot_x(D(78))
    add('petals', move(p, R), surface('white', .42, .55, .25, .12, (22, 2), .035, .14, 1.0))
    add('disc', move(d, R), surface('disc', .1, .7, .2, .1, (6, 6), .08, .1, subsurface=.1))
    add('green', move(g, R), surface('leaf', .3, .45))
    return dict(wide=3.75)


def cherry():
    r = rng(41)
    P, I, L = [], [], []
    spots = [((0, -.1, .05), (0, 72), .95), ((-.86, .0, .30), (-.5, 60), .82), ((.84, .05, .22), (.55, 64), .84), ((.36, -.05, .86), (.2, 40), .74), ((-.44, .05, -.72), (-.3, 92), .80), ((.52, .1, -.66), (.4, 96), .74), ((-.42, .2, 1.02), (-.35, 34), .62)]
    for (x, y, z), (t, pt), s in spots:
        p, i = ch.blossom(1., r)
        R = rot_z(t) @ rot_x(D(pt)) @ rot_z(r.random() * 6)
        P.append(move(p, R, (x, y, z), s * 1.32)); I.append(move(i, R, (x, y, z), s * 1.32))
    for k, (x, z, a, s) in enumerate(((-1.25, .9, 2.5, 1.), (1.2, .95, .62, 1.), (1.15, -.62, -.7, .9), (-1.2, -.55, 3.7, .85))):
        lf = leaf(1.0 * s, .26 * s, 8, .06, 22, .30, .5, .02, .02, lambda v: np.sin(np.pi * np.clip(v, 0, 1) ** .85) ** .8 * .99 + .008, ('#6a7a2a', '#8f9a42', '#c2b46a'), seed=k, nu=30, nv=80)
        L.append(move(lf, frame([0, -.8, .5], [math.cos(a), 0, math.sin(a)]), (x * .55, .35, z * .55)))
    wood = tube(curve([(-1.55, .45, -1.05), (-.5, .42, -.35), (.4, .42, .25), (1.35, .45, 1.25)], 40), np.linspace(.075, .03, 40), 11)
    n = value_noise(wood['uv'][:, 0] * 5, wood['uv'][:, 1] * 30, 1)
    wood['c'] = mix(lin('#3d2620'), lin('#7a5548'), .5 + .5 * n)
    add('petals', join(P), surface('petal', .46, .55, .2, .1, (16, 2), .03, .06, 1.05)); add('inner', join(I), surface('inner', .15, .6, .2))
    add('leaves', join(L), surface('leaf', .35, .4, .4, 0, (20, 30), .1, .1, 1.4)); add('wood', wood, surface('bark', 0, .8, .2, 0, (12, 60), .3, .8))
    return dict(wide=3.45, cy=.10)


def hydrangea():
    r = rng(1500)
    p, c = hy.mop(1., r, 290)
    R = rot_x(D(44))
    add('petals', move(p, R), surface('petal', .42, .6, .2, .15, (10, 2), .04, .08, 1.05)); add('core', move(c, R), surface('core', 0, .9))
    egg = lambda v: np.sin(np.pi * np.clip(v, 0, 1) ** .78) ** .72 * .992 + .006
    L = []
    for k, (s, z, u) in enumerate(((1, -.55, .10), (-1, -.62, .05), (1, .35, .75))):
        lf = leaf(1.62, .60, 7, .05, 26, .14, .6, .03, .045, egg, ('#2a5f28', '#3f8236', '#86b566'), seed=k + 2, nu=72, nv=150, vein_angle=1.7, vein_width=.035)
        L.append(move(lf, frame([-s * .1, -.62, .78], [s, 0, u - .25]), (s * .45, .55, z)))
    add('leaves', join(L), surface('leaf', .28, .42, .42, 0, (30, 50), .12, .2, 1.4))
    return dict(wide=4.3, cy=-.05)


ALL = ['sunflower', 'rose', 'tulip', 'lily', 'lavender', 'daisy', 'cherry', 'hydrangea']
which, out = sys.argv[1], sys.argv[2]
spp = int(sys.argv[3]) if len(sys.argv) > 3 else 48
size = int(sys.argv[4]) if len(sys.argv) > 4 else 560
os.makedirs(out, exist_ok=True)
for k in (ALL if which == 'all' else which.split(',')):
    reset()
    o = globals()[k]()
    studio(size, size, o['wide'], (o.get('cx', 0), 0, o.get('cy', 0)), spp, view='Standard')
    shoot(f'{out}/{k}.png')
    print('CUT', k, flush=True)
