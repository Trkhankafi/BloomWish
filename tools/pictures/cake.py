"""python cake.py out.png [spp] [scale]   A white cream cake on a stand; the flowers are added by the page."""
import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *
from icons import solid

D = math.radians
spp = int(sys.argv[2]) if len(sys.argv) > 2 else 48
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.
reset()
r = rng(8)
CREAM = lin('#fff6ea')
cream = solid('cream', .52, sub=.28, spec=.35, bump=.06, scale=26)

# the wall: combed cream, slightly uneven like a real one
R, H = 2.0, 1.72
n, m = 360, 150
a = np.linspace(0, TAU, n + 1)
z = np.linspace(0, 1, m + 1)
A, Z = np.meshgrid(a, z)
around = lambda k, z, seed: value_noise(np.cos(A) * k + 9, np.sin(A) * k + z, seed)          # closes on itself, so there is no seam
comb = .016 * np.abs(np.sin(Z * math.pi * 15)) ** .6 + .010 * around(7, Z * 18, 3) + .012 * around(2.2, Z * 3, 4)
top_round = -.10 * smooth(.95, 1., Z) ** 2
rad = R + comb + top_round
wall = dict(v=np.stack([rad * np.cos(A), rad * np.sin(A), Z * H], -1).reshape(-1, 3), f=grid_faces(n, m), c=np.tile(CREAM, ((n + 1) * (m + 1), 1)), uv=np.zeros(((n + 1) * (m + 1), 2)))
add('wall', wall, cream)
q = np.linspace(0, 1, 40)
Q, A2 = np.meshgrid(q, a, indexing='ij')
rt = Q * (R - .08)
zt = H + .012 * np.sin(Q * 40 + A2 * 1.0) * (Q > .06) + .008 * value_noise(rt * 3 * np.cos(A2), rt * 3 * np.sin(A2), 9)
add('top', dict(v=np.stack([rt * np.cos(A2), rt * np.sin(A2), zt], -1).reshape(-1, 3), f=grid_faces(n, 39), c=np.tile(CREAM, (Q.size, 1)), uv=np.zeros((Q.size, 2))), cream)


def rosette(size, turns=2.2, points=6):
    """Cream squeezed through a star nozzle: a ridged swirl ending in a tip."""
    z = np.linspace(0, 1, 26); a = np.linspace(0, TAU, 73)
    A, Z = np.meshgrid(a, z)
    prof = np.interp(z, [0, .10, .30, .55, .80, 1], [.62, .92, 1.0, .72, .36, .02])
    rad = prof[:, None] * (1 + .15 * np.cos(points * A + Z * turns * TAU * .55)) * .5
    v = np.stack([rad * np.cos(A), rad * np.sin(A), Z * .78], -1) * size
    return dict(v=v.reshape(-1, 3), f=grid_faces(72, 25), c=np.tile(CREAM, (A.size, 1)), uv=np.zeros((A.size, 2)))


one, two = rosette(.50), rosette(.34, 1.6, 7)
k = 22
crown = [(t, (rot_z(r.random() * 6), np.array([math.cos(t) * (R - .25), math.sin(t) * (R - .25), H - .02]), 1 + r.normal(0, .03), np.ones(3))) for t in (np.arange(k) + .5) * TAU / k]
add('crown_back', copies(one, [c for t, c in crown if math.sin(t) >= -.1]), cream)
add('crown_front', copies(one, [c for t, c in crown if math.sin(t) < -.1]), cream)
k = 38
add('foot', copies(two, [(rot_z(r.random() * 6), np.array([math.cos(t) * (R + .06), math.sin(t) * (R + .06), .0]), 1 + r.normal(0, .04), np.ones(3)) for t in np.arange(k) * TAU / k]), cream)

# porcelain stand
por = solid('china', .10, coat=.8, sub=.08)
W_, G = lin('#fdfbf8'), lin('#e6b75a')
stand = lathe([(0, 0), (2.45, .0), (2.60, .03), (2.66, .09), (2.64, .115), (2.55, .09), (2.45, .05), (0, .05)], 180, [W_, W_, W_, G, G, W_, W_, W_])
add('plate', move(stand, None, (0, 0, -.06)), por)
stem = lathe([(.62, -.05), (.40, -.18), (.24, -.42), (.22, -.62), (.36, -.80), (.80, -.92), (1.10, -.97), (1.12, -1.0), (0, -1.0)], 96, [W_] * 6 + [G, G, W_])
add('stem', stem, por)

# view: 560 x 400 drawing, one unit = 100
W, HH = 5.6, 4.0
studio(round(200 * W * scale), round(200 * HH * scale), W, (0, 0, .92), spp, view='Standard', pitch=-D(9.6), sun=2.15, sun_dir=(-.66, -.42, .62), rim=1.0, sky=.72, floor=(.50, .42, .40))
shoot(sys.argv[1])
# the front edge once more on its own, so the candles can stand behind it
for ob in bpy.context.scene.objects:
    if ob.type == 'MESH' and ob.name != 'crown_front': ob.visible_camera = False
shoot(sys.argv[1].replace('.png', '-front.png'))
print('CAKE')
