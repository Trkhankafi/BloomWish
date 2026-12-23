"""python icons.py name|all outdir [spp] [size]"""
import sys, os, importlib
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kit import *

D = math.radians


def solid(name, rough=.35, metal=0., coat=0., spec=.5, sub=0., emit=0., glass=0., bump=0., scale=40):
    mat = bpy.data.materials.new(name)
    try: mat.use_nodes = True
    except Exception: pass
    t = mat.node_tree; t.nodes.clear()
    n, l = t.nodes, t.links
    at = n.new('ShaderNodeAttribute'); at.attribute_name = 'Col'
    p = n.new('ShaderNodeBsdfPrincipled')
    l.new(at.outputs['Color'], p.inputs['Base Color'])
    for k, v in (('Roughness', rough), ('Metallic', metal), ('Coat Weight', coat), ('Specular IOR Level', spec), ('Subsurface Weight', sub), ('Transmission Weight', glass)):
        if k in p.inputs: p.inputs[k].default_value = v
    if 'Subsurface Radius' in p.inputs: p.inputs['Subsurface Radius'].default_value = (.2, .12, .08)
    if glass and 'IOR' in p.inputs: p.inputs['IOR'].default_value = 1.9
    if emit:
        l.new(at.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = emit
    if bump:
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .02
        l.new(nz.outputs[0], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    o = n.new('ShaderNodeOutputMaterial'); l.new(p.outputs[0], o.inputs['Surface'])
    return mat


def ball(r=1., color='#ffffff', n=28, sq=(1, 1, 1)):
    a = np.linspace(-math.pi / 2, math.pi / 2, n // 2 + 1)
    q = lathe(np.stack([np.cos(a) * r, np.sin(a) * r], 1), n, np.tile(lin(color), (len(a), 1)))
    q['v'] = q['v'] * np.asarray(sq)
    return q


def ring(R, r, color, n=72, m=16, R_=None):
    a = np.linspace(0, TAU, n + 1)
    b = np.linspace(0, TAU, m + 1)
    A, B = np.meshgrid(a, b, indexing='ij')
    v = np.stack([(R + r * np.cos(B)) * np.cos(A), (R + r * np.cos(B)) * np.sin(A), r * np.sin(B)], -1)
    p = dict(v=v.reshape(-1, 3), f=grid_faces(m, n), c=np.tile(lin(color), ((n + 1) * (m + 1), 1)), uv=np.stack([B / TAU, A / TAU], -1).reshape(-1, 2))
    return p if R_ is None else move(p, R_)


def shape(points, depth=.1, bevel=.06, color='#ffffff', mat=None, name='shape', R=None, t=(0, 0, 0), res=8, s=1.):
    """A flat outline with rounded edges."""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = res
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    sp.points.foreach_set('co', np.concatenate([np.asarray(points, float) * s, np.zeros((len(points), 1)), np.ones((len(points), 1))], 1).ravel())
    sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    n = len(me.vertices)
    co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    if R is not None: co = co @ np.asarray(R).T
    co = co + np.asarray(t, float)
    me.vertices.foreach_set('co', co.ravel())
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c = np.ones((n, 4)); c[:, :3] = lin(color)
    col.data.foreach_set('color', c.astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    try: me.set_sharp_from_angle(angle=D(50))
    except Exception: pass
    return ob


def heart2d(n=120):
    t = np.linspace(0, TAU, n, endpoint=False)
    return np.stack([16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)], 1) / 17


def star2d(n=5, r=.45, soft=0):
    a = np.arange(n * 2) * math.pi / n + math.pi / 2
    R = np.where(np.arange(n * 2) % 2 == 0, 1, r)
    return np.stack([np.cos(a) * R, np.sin(a) * R], 1)


def puff_heart(color, mat, s=1., R=None, t=(0, 0, 0), name='heart', thick=.42):
    """A balloon-like heart: the outline shrinks towards the middle while it bulges."""
    h = heart2d(140)
    tt = np.linspace(0, TAU, 140, endpoint=False)
    lay = []
    k = 16
    for i in range(-k, k + 1):
        q = i / k
        sc = math.sqrt(max(0, 1 - abs(q) ** 2.4))
        round_ = np.stack([np.sin(tt) * .78, np.cos(tt) * .70 - .08], 1)
        body_ = h * sc ** .35 + round_ * (1 - sc ** .35)
        lay.append(np.concatenate([body_ * (sc * .98 + .02) + np.array([0, .02 * (1 - sc)]), np.full((len(h), 1), q * thick)], 1))
    v = np.array(lay)
    v = np.concatenate([v, v[:, :1]], 1)
    p = dict(v=v.reshape(-1, 3), f=grid_faces(len(h), 2 * k), c=np.tile(lin(color), (v.shape[0] * v.shape[1], 1)), uv=np.zeros((v.shape[0] * v.shape[1], 2)))
    p = move(p, R, t, s)
    return add(name, p, mat)


UP = rot_x(math.pi / 2)          # turns a drawing (x, y) to stand and face the camera


def birthday():
    cream, paper = solid('cream', .45, sub=.2), solid('paper', .6)
    a = np.linspace(0, TAU, 145)
    z = np.linspace(0, 1, 9)
    r = (.50 + .20 * z)[:, None] * (1 + .045 * np.sign(np.sin(a * 24)) * np.abs(np.sin(a * 24)) ** .5)
    v = np.stack([r * np.cos(a), r * np.sin(a), np.repeat((z * .72 - .95)[:, None], 145, 1)], -1)
    stripe = (np.floor(a / TAU * 12) % 2)[None, :] * np.ones((9, 1))
    add('case', dict(v=v.reshape(-1, 3), f=grid_faces(144, 8), c=mix(lin('#ff7aa8'), lin('#fff4f0'), stripe).reshape(-1, 3), uv=np.zeros((9 * 145, 2))), paper)
    for i, (R, zz, w) in enumerate([(.52, -.20, .24), (.36, .06, .21), (.18, .30, .17)]):
        b = np.linspace(0, TAU * 1.04, 100)
        path = np.stack([np.cos(b) * (R - .035 * b / TAU), np.sin(b) * (R - .035 * b / TAU), zz + .14 * b / TAU], 1)
        t = tube(path, w * np.concatenate([np.linspace(.4, 1, 10), np.ones(80), np.linspace(1, .5, 10)]), 26, lin('#ffd9e2'))
        g = np.tile(np.linspace(0, TAU, 27), 100)
        c = np.repeat(path, 27, 0)
        t['v'] = c + (t['v'] - c) * (1 + .10 * np.cos(g * 6))[:, None]
        add(f'swirl{i}', t, cream)
    add('top', move(lathe([(.17, 0), (.15, .10), (.07, .20), (0, .26)], 24, [lin('#ffd9e2')] * 4), None, (0, 0, .40)), cream)
    r_ = rng(4)
    for k in range(60):
        q = r_.random() * TAU; h = r_.random()
        R = .80 - .50 * h
        p = np.array([math.cos(q) * R, math.sin(q) * R, -.08 + .60 * h])
        add(f's{k}', move(ball(1, ['#ff4d7d', '#ffc21a', '#36b6e8', '#5bc46a', '#9a6bf0'][k % 5], 8, (.026, .026, .08)), frame(r_.normal(0, 1, 3)), p), solid(f'sp{k}', .3))
    cand = tube([(0, 0, .5), (0, 0, 1.0)], .052, 16, lin('#7fd0f5'))
    cand['c'] = mix(lin('#4fb8ec'), lin('#ffffff'), (np.sin(cand['uv'][:, 1] * 26 + cand['uv'][:, 0] * TAU) > 0).astype(float))
    add('candle', cand, solid('wax', .3, sub=.2))
    fl = lathe([(0, 0), (.05, .05), (.075, .12), (.055, .22), (.02, .32), (0, .37)], 20, [lin(c) for c in ('#ff7a18', '#ff9a1f', '#ffc53d', '#ffe27a', '#fff3b8', '#fff3b8')])
    add('flame', move(fl, None, (0, 0, 1.03)), solid('fire', .5, emit=1.6))
    return dict(wide=2.62, cy=.20, pitch=-14)


def anniversary():
    g = solid('balloon', .12, coat=1., spec=.6, sub=.05)
    for i, (x, z, s, c, a) in enumerate([(-.36, .30, .62, '#e01f45', .22), (.42, .05, .50, '#ff7fa6', -.26)]):
        puff_heart(c, g, s, rot_y(a) @ UP, (x, i * .35, z), f'b{i}')
        add(f'knot{i}', move(lathe([(.012, .07), (.03, .02), (.055, -.03), (.0, -.03)], 12, [lin(c)] * 4), None, (x - .62 * s * math.sin(a) * 1.0 - 0, i * .35, z - .70 * s - .03)), g)
        p0 = np.array([x - .55 * s * math.sin(a), i * .35, z - .74 * s])
        add(f'str{i}', tube(curve([p0, p0 + np.array([.06, 0, -.22]), (.0 + .05 * i, .1, -.80), (.03, .1, -1.15)], 30), .011, 6, lin('#f7f0ea')), solid(f'st{i}', .6))
    return dict(wide=2.25, cy=-.05, pitch=0)


def wedding():
    au = solid('gold', .16, 1.)
    A = rot_z(.35) @ rot_x(D(78)) @ rot_y(0)
    add('r1', move(ring(.60, .085, '#ffc861'), A, (-.32, .05, .04)), au)
    add('r2', move(ring(.60, .085, '#ffd98a'), rot_z(-.65) @ rot_x(D(66)), (.36, -.10, -.06)), au)
    for k in range(7):
        a = -.6 + k * .2
        p = rot_z(-.65) @ rot_x(D(66)) @ np.array([math.cos(a + 1.35) * .675, math.sin(a + 1.35) * .675, 0]) + np.array([.36, -.10, -.06])
        add(f'd{k}', move(ball(.034, '#ffffff', 8), None, p), solid(f'dia{k}', .02, glass=.6))
    return dict(wide=2.2, cy=0, pitch=-6, sun=5.2)


def engagement():
    au = solid('gold', .15, 1.)
    A = rot_z(.42) @ rot_x(D(86))
    add('band', move(ring(.62, .07, '#ffd07a'), A, (0, 0, -.30)), au)
    n = 8
    a = np.arange(n) * TAU / n
    top = np.stack([np.cos(a) * .26, np.sin(a) * .26, np.full(n, .16)], 1)
    gir = np.stack([np.cos(a + TAU / 16) * .43, np.sin(a + TAU / 16) * .43, np.zeros(n)], 1)
    v = np.vstack([[0, 0, .16], top, gir, [0, 0, -.42]])
    f = []
    for i in range(n):
        j = (i + 1) % n
        f += [(0, 1 + i, 1 + j), (1 + i, 9 + i, 1 + j), (1 + j, 9 + i, 9 + j), (9 + i, 17, 9 + j)]
    stone = dict(v=v, f=np.array(f), c=np.tile(lin('#eaf6ff'), (len(v), 1)), uv=np.zeros((len(v), 2)))
    T = rot_x(D(14)) @ rot_z(.2)
    add('stone', move(stone, T, (0, 0, .70)), solid('diamond', .0, glass=.94, spec=1., coat=1.), False)
    for k in range(4):
        q = k * TAU / 4 + .5
        d = np.array([math.cos(q), math.sin(q), 0])
        add(f'claw{k}', tube([T @ (d * .10 + np.array([0, 0, -.42])) + [0, 0, .70], T @ (d * .36 + np.array([0, 0, -.10])) + [0, 0, .70], T @ (d * .38 + np.array([0, 0, .06])) + [0, 0, .70]], .035, 8, lin('#ffe0a0')), au)
    return dict(wide=2.35, cy=.05, pitch=-8, sun=5.2)


def valentines():
    puff_heart('#dd1238', solid('heart', .10, coat=1., spec=.6, sub=.08), .92, rot_y(.10) @ rot_x(D(82)), (0, 0, .02), thick=.52)
    return dict(wide=2.2, cy=0, pitch=0)


def graduation():
    felt, gold = solid('felt', .75, bump=.1, scale=160), solid('gold', .35, sub=.1)
    T = rot_x(D(-6)) @ rot_z(D(43))
    sq = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * .80
    shape(sq, .022, .02, '#1b2348', felt, 'board', T, (0, 0, .30))
    add('cap', move(lathe([(.54, .28), (.56, .0), (.545, -.26), (.52, -.27), (.50, 0)], 48, [lin('#141a38')] * 5), None, (0, 0, .02)), felt)
    add('button', move(ball(.05, '#ffcf4a', 16, (1, 1, .6)), None, (0, 0, .355)), gold)
    edge = T @ np.array([.80, -.80, 0]) + np.array([0, 0, .345])
    end = edge + np.array([.05, -.06, -.52])
    add('cord', tube(curve([(0, 0, .37), (edge[0] * .5, edge[1] * .5, .36), edge, edge + np.array([.045, -.05, -.14]), end], 40), .020, 8, lin('#ffc83a')), gold)
    r = rng(1)
    for k in range(40):
        a = r.random() * TAU; q = .055 * math.sqrt(r.random())
        p = end + np.array([math.cos(a) * q, math.sin(a) * q, 0])
        add(f't{k}', tube([p, p + np.array([math.cos(a) * q * .7, math.sin(a) * q * .7, -.36 - .03 * r.random()])], .010, 5, lin('#ffcf4a') * (.75 + .4 * r.random())), gold)
    add('wrap', move(lathe([(.04, .06), (.065, .0), (.06, -.05)], 14, [lin('#e9a820')] * 3), None, end), gold)
    return dict(wide=2.35, cy=.02, pitch=-24)


def friendship():
    cols = ['#ff5d73', '#ffb12b', '#ffe14d', '#59c97a', '#3fb6ea', '#8d6bf0', '#ff8ac0']
    n = 23
    m = [solid(f'bead{k}', .14, coat=.8) for k in range(len(cols))]
    T = rot_x(D(28)) @ rot_z(.2)
    for k in range(n):
        a = TAU * k / n
        p = np.array([math.cos(a) * .80, math.sin(a) * .80, .05 * math.sin(a * 3)])
        if k == 17:
            puff_heart('#ffffff', solid('pearl', .15, coat=1.), .17, rot_x(D(70)), T @ p + np.array([0, -.03, .02]), 'charm', .5)
            continue
        add(f'b{k}', move(ball(.105, cols[k % 7], 20), T, T @ p), m[k % 7])
    add('thread', move(ring(.80, .018, '#f6ead8'), T), solid('thread', .8))
    return dict(wide=2.15, cy=0, pitch=-18)


def mothers_day():
    por, tea = solid('china', .10, coat=.8, sub=.1), solid('tea', .05, spec=.8)
    prof = [(.0, -.42), (.24, -.42), (.27, -.36), (.25, -.33), (.42, -.22), (.56, .0), (.62, .22), (.64, .30), (.61, .30), (.59, .22), (.53, .0), (.38, -.20), (0, -.27)]
    cup = lathe(prof, 64, [lin('#ffd3df')] * 7 + [lin('#e9b24a')] + [lin('#fff8f4')] * 5)
    add('cup', move(cup, None, (0, 0, .10)), por)
    add('tea', move(lathe([(.0, 0), (.585, 0)], 48, [lin('#a4531a'), lin('#c06a24')]), None, (0, 0, .30)), tea)
    add('handle', tube(curve([(.55, 0, .30), (.80, 0, .33), (.88, 0, .12), (.72, 0, -.08), (.46, 0, -.08)], 40), np.linspace(.05, .04, 40), 14, lin('#ffd3df')), por)
    add('saucer', move(lathe([(0, 0), (.30, .0), (.62, .05), (.98, .16), (1.0, .175), (.97, .185), (.60, .08), (.3, .03), (0, .03)], 72, [lin('#fff8f4')] * 3 + [lin('#ffd3df')] + [lin('#e9b24a')] * 2 + [lin('#fff8f4')] * 3), None, (0, 0, -.42)), por)
    import daisy
    p, d, g = daisy.flower(1., rng(3))
    R = rot_z(-.4) @ rot_x(D(38))
    at = (-.55, -.62, -.12)
    p['c'] = p['c'] * lin('#ffb3cc') * 1.25
    add('petals', move(p, R, at, .24), surface('white', .4, .5)); add('disc', move(d, R, at, .24), surface('disc', .1, .7))
    return dict(wide=2.35, cy=-.10, pitch=-22)


def fathers_day():
    silk = solid('silk', .42, spec=.5, bump=.12, scale=220)
    def stripes(u, v, k=1.):
        s = (v * 7.2 * k + u * .55) % 1
        c = np.where((s < .16)[..., None], lin('#ffd98a'), np.where(((s > .30) & (s < .42))[..., None], lin('#7fb2ea'), lin('#173e7d')))
        return c
    blade = lambda v: np.where(v < .86, .40 + .60 * smooth(0, .86, v), 1 - (v - .86) / .14 * .985)
    t = petal(0, 0, 0, 1.62, .33, 0, 0, outline=blade, relief=lambda u, v: .10 * (1 - np.abs(u) ** 2.2) - .02 * np.sin(v * 7), color=stripes, nu=26, nv=130)
    R = np.array([[0, 1, 0], [0, 0, -1], [-1, 0, 0.]])      # hang it down, facing the camera
    add('blade', move(t, R, (0, 0, .58)), silk)
    knot = lambda v: 1 - .42 * v
    k = petal(0, 0, 0, .36, .235, 0, 0, outline=knot, relief=lambda u, v: .17 * (1 - np.abs(u) ** 2.4) * (.75 + .25 * np.sin(v * math.pi)), color=lambda u, v: stripes(-u, v, .30), nu=26, nv=40)
    add('knot', move(k, R, (0, -.02, .90)), silk)
    for s in (-1, 1):
        col = tube(curve([(s * .10, -.02, .88), (s * .42, .10, 1.02), (s * .60, .5, 1.0)], 24), .085, 14, lin('#173e7d'))
        col['v'][:, 2] = .95 + (col['v'][:, 2] - .95) * 1.0
        add(f'c{s}', col, silk)
    return dict(wide=2.3, cy=.02, pitch=0)


def new_baby():
    a, b, c = solid('mint', .16, coat=.7), solid('soft', .22, sub=.35), solid('ringm', .16, coat=.7)
    T = rot_z(.95) @ rot_x(D(74))
    e = np.linspace(0, TAU, 90, endpoint=False)
    sh = np.stack([np.cos(e) * .74 * (1 - .10 * np.cos(e * 2)), np.sin(e) * .50 * (1 + .06 * np.cos(e * 2))], 1)
    shape(sh, .03, .055, '#8fdcc4', a, 'shield', T, (0, 0, .08))
    add('knob', move(ball(.24, '#ffffff', 32, (1, 1, .55)), T, T @ np.array([0, 0, .10]) + [0, 0, .08]), c)
    add('handle', move(ring(.33, .058, '#ffb3cf'), T @ rot_x(D(62)), T @ np.array([0, -.20, .30]) + [0, 0, .08]), c)
    nip = lathe([(.17, 0), (.14, .12), (.13, .24), (.20, .38), (.215, .50), (.15, .62), (0, .66)], 32, [lin('#ffe3bd')] * 7)
    add('teat', move(nip, T @ rot_x(math.pi), T @ np.array([0, 0, -.05]) + [0, 0, .08]), b)
    return dict(wide=1.85, cy=.07, pitch=-6)


def congratulations():
    au = solid('gold', .17, 1.)
    cup = lathe([(0, -.05), (.07, -.05), (.09, .02), (.30, .12), (.50, .36), (.56, .70), (.585, .98), (.60, 1.0), (.565, 1.0), (.53, .70), (.46, .38), (.2, .16), (0, .14)], 64, [lin('#ffc23d')] * 13)
    add('cup', move(cup, None, (0, 0, -.10)), au)
    add('stem', move(lathe([(.07, 0), (.10, .06), (.06, .12), (.09, .22), (.26, .32), (.30, .34), (.30, .40)], 48, [lin('#ffc23d')] * 7), rot_x(math.pi), (0, 0, -.12)), au)
    add('base', move(lathe([(0, .30), (.36, .30), (.38, .27), (.42, .02), (.40, 0), (0, 0)], 48, [lin('#2a1c18')] * 6), None, (0, 0, -.82)), solid('wood', .25, coat=.6))
    for s in (-1, 1):
        add(f'h{s}', tube(curve([(s * .53, 0, .74), (s * .86, 0, .76), (s * .90, 0, .42), (s * .62, 0, .22), (s * .40, 0, .14)], 44), np.linspace(.05, .035, 44), 14, lin('#ffcf5e')), au)
    shape(star2d(5, .45) * .20, .012, .018, '#fff0b8', solid('starm', .25, .9), 'star', rot_x(D(82)), (0, -.565, .42))
    return dict(wide=2.4, cy=.05, pitch=-10)


def thank_you():
    pap, wax = solid('paper', .7, bump=.05, scale=90), solid('wax', .22, coat=.4, sub=.1)
    T = rot_z(.16) @ rot_y(D(-8)) @ rot_x(D(76))
    rect = lambda w, h, r=.03: np.array([[x * (w - r) + r * math.cos(a), y * (h - r) + r * math.sin(a)] for x, y, q in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in np.linspace(q * math.pi / 2, (q + 1) * math.pi / 2, 6)])
    shape(rect(.92, .62), .020, .012, '#ffe9cf', pap, 'env', T, (0, 0, 0))
    f = lambda pts, z, c, nm: shape(np.array(pts, float), .004, .006, c, pap, nm, T, T @ np.array([0, 0, z]))
    f([(-.90, -.60), (0, .06), (-.90, .58)], .040, '#ffe3c2', 'left'); f([(.90, -.60), (.90, .58), (0, .06)], .040, '#ffe3c2', 'right')
    f([(-.90, -.60), (.90, -.60), (.05, .02), (-.05, .02)], .052, '#ffeed8', 'low'); f([(-.90, .60), (-.06, -.12), (.0, -.15), (.06, -.12), (.90, .60)], .068, '#fff3e2', 'flap')
    puff_heart('#d5203f', wax, .19, T, T @ np.array([0, -.10, .10]), 'seal', .35)
    return dict(wide=2.25, cy=0, pitch=0)


def eid():
    au = solid('gold', .18, 1.)
    n = 70
    a0 = np.linspace(D(48), D(312), n)
    outer = np.stack([np.cos(a0), np.sin(a0)], 1) * .86
    end0, end1 = outer[-1], outer[0]
    c = np.array([.36, 0]); r = np.linalg.norm(end0 - c)
    b0, b1 = math.atan2(*(end0 - c)[::-1]) % TAU, math.atan2(*(end1 - c)[::-1]) % TAU
    b = np.linspace(b0, b1, n)[1:-1]
    inner = c + np.stack([np.cos(b), np.sin(b)], 1) * r
    T = rot_y(D(24)) @ rot_x(D(84))
    shape(np.vstack([outer, inner]), .05, .055, '#ffc64a', au, 'moon', T, (-.12, 0, .02))
    top = np.array([.34, -.02, .50])
    add('thread', tube([top + [0, 0, .0], top + [0, 0, -.38]], .009, 6, lin('#ffe3a0')), au)
    shape(star2d(8, .62) * .235, .022, .02, '#ffd976', au, 'star', rot_x(D(86)), (.34, -.02, -.10))
    return dict(wide=2.15, cy=0, pitch=0, sun=5.)


def new_year():
    au, face = solid('gold', .2, 1.), solid('face', .3, coat=.5)
    T = rot_z(.22) @ rot_x(D(86))
    add('body', move(lathe([(0, -.20), (.60, -.20), (.70, -.14), (.72, .0), (.70, .12), (.66, .16), (.62, .13), (.61, .08), (0, .08)], 64, [lin('#ffc64f')] * 9), T, (0, 0, -.06)), au)
    add('dial', move(lathe([(0, .092), (.61, .092)], 64, [lin('#fffdf5')] * 2), T, (0, 0, -.06)), face)
    ink = solid('ink', .4)
    for k in range(12):
        a = k * TAU / 12
        L, w = (.10, .022) if k % 3 == 0 else (.055, .013)
        p = np.array([math.sin(a), math.cos(a), 0])
        add(f'm{k}', move(tube([p * (.54 - L), p * .54], w, 6, lin('#26304d')), T, T @ np.array([0, 0, .10]) + [0, 0, -.06]), ink)
    for a, L, w, c in ((-.30, .30, .030, '#26304d'), (-.055, .45, .022, '#26304d')):
        p = np.array([math.sin(a), math.cos(a), 0])
        add(f'hand{L}', move(tube([p * -.06, p * L], [w, w * .55], 8, lin(c)), T, T @ np.array([0, 0, .13]) + [0, 0, -.06]), ink)
    add('pin', move(ball(.045, '#e5344e', 14), T, T @ np.array([0, 0, .14]) + [0, 0, -.06]), ink)
    for s in (-1, 1):
        d = np.array([s * .62, 0, .78]); d /= np.linalg.norm(d)
        add(f'bell{s}', move(lathe([(.25, 0), (.245, .07), (.17, .17), (.06, .215), (0, .22)], 32, [lin('#ffd879')] * 5), frame(d), d * .76 + [0, 0, -.06]), au)
        add(f'foot{s}', tube([(s * .42, 0, -.62), (s * .58, 0, -.90)], [.05, .035], 10, lin('#ffc64f')), au)
    add('hammer', tube([(0, 0, .66), (0, 0, .92)], [.022, .04], 8, lin('#ffd879')), au)
    return dict(wide=2.4, cy=.05, pitch=0)


def just_because():
    r = rng(5)
    heart = lambda v: np.where(v < .72, np.sin(np.clip(v / .72, 0, 1) * math.pi / 2) ** .85, np.sqrt(np.clip(1 - ((v - .72) / .30) ** 2, 0, 1)))
    for k in range(4):
        a = D(45 + 90 * k + r.normal(0, 5))
        lf = leaf(.80, .47, 6, .0, 1, .16, .25, .03, .012, heart, ('#1f7a2c', '#37a33c', '#a7dc7a'), seed=k, nu=44, nv=70, vein_width=.03)
        u, v = lf['uv'][:, 0] * 2 - 1, lf['uv'][:, 1]
        lf['v'][:, 0] -= np.exp(-(u / .20) ** 2) * smooth(.70, 1, v) * .13        # the dip in each leaflet
        band = np.exp(-((v - (.58 - .16 * u ** 2)) / .07) ** 2)
        lf['c'] = mix(lf['c'], lin('#d9f2ba') * np.ones(3), band * .55)
        T = np.array([[math.cos(a), -math.sin(a), 0], [0, 0, -1], [math.sin(a), math.cos(a), 0.]])
        add(f'l{k}', move(lf, T, (math.cos(a) * .03, -.02 * k, .14 + math.sin(a) * .03)), surface(f'clover{k}', .30, .42, .4, 0, (20, 30), .08, .1, 1.3))
    add('stalk', tube(curve([(0, 0, .12), (.03, .02, -.35), (.20, .02, -.95)], 24), np.linspace(.035, .045, 24), 10, lin('#5fae45')), surface('stalk', 0, .5))
    return dict(wide=2.15, cy=.06, pitch=0)


def custom():
    box, rib = solid('card', .5), solid('satin', .28, spec=.6)
    T = rot_z(D(34))
    sq = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]])
    shape(sq * .60, .40, .02, '#7a5cf0', box, 'box', T, (0, 0, -.42))
    shape(sq * .655, .11, .02, '#8a6cff', box, 'lid', T, (0, 0, .08))
    for ang in (0, math.pi / 2):
        R = T @ rot_z(ang)
        shape(np.array([[-.10, -.64], [.10, -.64], [.10, .64], [-.10, .64]]), .425, .004, '#ffcf4a', rib, f'r{ang}', R, (0, 0, -.42))
        shape(np.array([[-.105, -.69], [.105, -.69], [.105, .69], [-.105, .69]]), .135, .004, '#ffcf4a', rib, f'l{ang}', R, (0, 0, .08))
    for s in (-1, 1):
        t = np.linspace(0, 1, 40)
        loop = curve([(0, 0, .24), (s * .30, -.08, .52), (s * .62, -.10, .56), (s * .60, -.12, .32), (s * .28, -.08, .24), (0, 0, .24)], 44)
        w = tube(loop, 1., 2, lin('#ffd663'))
        g = np.gradient(loop, axis=0); g /= np.linalg.norm(g, axis=1)[:, None]
        side = np.array([0, 1, 0.]) * np.ones((44, 1))
        width = .11 * (.35 + .65 * np.sin(np.pi * np.linspace(0, 1, 44)) ** .5)[:, None]
        v = np.stack([loop - side * width, loop, loop + side * width], 1)
        add(f'bow{s}', move(dict(v=v.reshape(-1, 3), f=grid_faces(2, 43), c=np.tile(lin('#ffd663'), (132, 1)), uv=np.zeros((132, 2))), rot_z(D(6))), rib)
        tail = curve([(0, -.02, .24), (s * .24, -.34, .23), (s * .36, -.62, .20 - .02)], 24)
        v = np.stack([tail - np.array([.08, .03, 0]), tail, tail + np.array([.08, .03, 0])], 1)
        add(f'tail{s}', dict(v=v.reshape(-1, 3), f=grid_faces(2, 23), c=np.tile(lin('#ffcf4a'), (72, 1)), uv=np.zeros((72, 2))), rib)
    add('knot', move(ball(.11, '#ffd663', 20, (1, .9, .8)), None, (0, 0, .28)), rib)
    return dict(wide=2.45, cy=-.10, pitch=-20)


ALL = ['birthday', 'anniversary', 'wedding', 'engagement', 'valentines', 'graduation', 'friendship', 'mothers_day', 'fathers_day', 'new_baby', 'congratulations', 'thank_you', 'eid', 'new_year', 'just_because', 'custom']
if __name__ == '__main__':
    which, out = sys.argv[1], sys.argv[2]
    spp = int(sys.argv[3]) if len(sys.argv) > 3 else 32
    size = int(sys.argv[4]) if len(sys.argv) > 4 else 200
    os.makedirs(out, exist_ok=True)
    for k in (ALL if which == 'all' else which.split(',')):
        reset()
        o = globals()[k]()
        studio(size, size, o['wide'], (0, 0, o['cy']), spp, view='Standard', pitch=D(o.get('pitch', 0)), sun=o.get('sun', 3.6), rim=2.2, sky=.9, floor=(.62, .55, .48))
        shoot(f'{out}/{k}.png')
        print('ICON', k, flush=True)
