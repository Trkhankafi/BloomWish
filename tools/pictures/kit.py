"""Small modelling kit for realistic flowers: numpy builds the meshes, Cycles lights them.

World axes: +Z is up, the camera looks along +Y (it stands at -Y).
A flower head is modelled facing +Z, then turned towards the camera.
"""
import math
import bpy
import numpy as np

TAU = math.pi * 2
GOLDEN = math.radians(137.50776)


# ---------- numbers ----------

def rng(seed):
    return np.random.default_rng(seed)


def lin(hexa):
    """#rrggbb to linear RGB."""
    n = int(hexa.lstrip('#'), 16)
    c = np.array([(n >> 16) & 255, (n >> 8) & 255, n & 255], float) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def mix(a, b, t):
    t = np.asarray(t, float)
    if t.ndim:
        t = t[..., None]
    return a * (1 - t) + b * t


def smooth(lo, hi, x):
    t = np.clip((np.asarray(x, float) - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(stops, x):
    """stops: [(pos, '#hex'), ...]"""
    x = np.asarray(x, float)
    pos = np.array([p for p, _ in stops])
    col = np.array([lin(c) for _, c in stops])
    return np.stack([np.interp(x, pos, col[:, k]) for k in range(3)], -1)


def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def frame(z_axis, x_hint=(1, 0, 0)):
    """Rotation whose third column is z_axis."""
    z = np.asarray(z_axis, float)
    z = z / np.linalg.norm(z)
    x = np.asarray(x_hint, float)
    x = x - z * x.dot(z)
    if np.linalg.norm(x) < 1e-6:
        x = np.array([0, 1, 0.]) - z * z[1]
    x /= np.linalg.norm(x)
    return np.stack([x, np.cross(z, x), z], 1)


def value_noise(x, y, seed=0):
    """Smooth 2D noise in -1..1."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    xf, yf = x - xi, y - yi

    def h(a, b):
        n = (a * 374761393 + b * 668265263 + (int(seed) % 100003) * 982451653) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v


# ---------- mesh pieces ----------
# A piece is a dict: v (n,3), f (m,4 or list), c (n,3) colour, uv (n,2)

def grid_faces(nu, nv, start=0):
    a = np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)[None, :]
    a = a.ravel() + start
    return np.stack([a, a + 1, a + nu + 2, a + nu + 1], 1)


def join(pieces):
    pieces = [p for p in pieces if p is not None and len(p['v'])]
    out = {k: np.concatenate([p[k] for p in pieces]) for k in ('v', 'c', 'uv')}
    off, faces = 0, []
    for p in pieces:
        faces.append(p['f'] + off)
        off += len(p['v'])
    quads = [f for f in faces if f.shape[1] == 4]
    tris = [f for f in faces if f.shape[1] == 3]
    if tris:  # keep one array: a triangle is a quad with a repeated corner, split on build
        quads += [np.concatenate([t, -np.ones((len(t), 1), int)], 1) for t in tris]
    out['f'] = np.concatenate(quads)
    return out


def move(piece, R=None, t=(0, 0, 0), s=1):
    v = piece['v'] * s
    if R is not None:
        v = v @ np.asarray(R).T
    return {**piece, 'v': v + np.asarray(t, float)}


def tint(piece, mul):
    return {**piece, 'c': piece['c'] * np.asarray(mul)}


def petal(phi=0., r0=0., z0=0., L=1., W=.3, e0=0., de=0., epow=1.2, wrap=0., rho=.0, cup=0., twist=0., lap=0.,
          outline=None, relief=None, color=None, nu=14, nv=26, side=0., elev=None):
    """One petal of a head that faces +Z.

    phi: where it sits round the axis. e0/de: elevation of the midrib at the base and
    how it changes to the tip (0 lies flat, pi/2 stands up). wrap: hugs the axis.
    outline(v), relief(u, v), color(u, v) shape it.
    """
    u = np.linspace(-1, 1, nu + 1)
    t_ = np.linspace(0, 1, nv + 1)
    v = 1 - (1 - t_) ** 1.45          # closer rows near the tip, so edges stay round
    e = elev(v) if elev else e0 + de * v ** epow
    dv = np.diff(v)
    ec = (e[1:] + e[:-1]) / 2
    r = r0 + np.concatenate([[0], np.cumsum(np.cos(ec) * L * dv)])
    z = z0 + np.concatenate([[0], np.cumsum(np.sin(ec) * L * dv)])
    w = W * outline(v)
    U, V = np.meshgrid(u, v)
    R_, Z_, E_, W_ = (np.repeat(a[:, None], nu + 1, 1) for a in (r, z, e, w))
    s = U * W_ + side * V ** 2 * L
    n_off = cup * U ** 2 * W_ + (relief(U, V) if relief else 0)
    tw = twist * V
    s2 = s * np.cos(tw) - n_off * np.sin(tw)
    n2 = s * np.sin(tw) + n_off * np.cos(tw)
    Rr = R_ - np.sin(E_) * n2 + lap * U
    Zz = Z_ + np.cos(E_) * n2
    flat = np.stack([Rr * math.cos(phi) - s2 * math.sin(phi), Rr * math.sin(phi) + s2 * math.cos(phi), Zz], -1)
    P = flat
    if wrap:
        rad = np.maximum(np.abs(R_), rho if rho else 1e-3)
        psi = s2 / rad
        round_ = np.stack([Rr * np.cos(phi + psi), Rr * np.sin(phi + psi), Zz], -1)
        P = flat * (1 - wrap) + round_ * wrap
    c = color(U, V) if color else np.ones(U.shape + (3,))
    return dict(v=P.reshape(-1, 3), f=grid_faces(nu, nv), c=np.broadcast_to(c, U.shape + (3,)).reshape(-1, 3),
                uv=np.stack([(U * .5 + .5), V], -1).reshape(-1, 2))


def lathe(profile, sides=8, colors=None, close=True):
    """profile: [(radius, z), ...] turned round Z."""
    p = np.asarray(profile, float)
    a = np.linspace(0, TAU, sides + 1)
    v = np.stack([np.outer(p[:, 0], np.cos(a)), np.outer(p[:, 0], np.sin(a)), np.repeat(p[:, 1:2], sides + 1, 1)], -1)
    n = len(p)
    c = np.ones((n, 3)) if colors is None else np.asarray(colors, float)
    C = np.repeat(c[:, None, :], sides + 1, 1)
    uv = np.stack(np.meshgrid(np.linspace(0, 1, sides + 1), np.linspace(0, 1, n)), -1)
    return dict(v=v.reshape(-1, 3), f=grid_faces(sides, n - 1), c=C.reshape(-1, 3), uv=uv.reshape(-1, 2))


def tube(path, radius, sides=10, color=None):
    """A stem along a path. radius and color may vary along it."""
    P = np.asarray(path, float)
    n = len(P)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    ref = np.array([1, 0, 0.]) if abs(T[0][0]) < .9 else np.array([0, 1, 0.])
    N = np.zeros_like(P)
    prev = ref
    for i in range(n):
        x = prev - T[i] * prev.dot(T[i])
        x /= np.linalg.norm(x)
        N[i] = x
        prev = x
    B = np.cross(T, N)
    a = np.linspace(0, TAU, sides + 1)
    rad = np.broadcast_to(np.asarray(radius, float), (n,))
    v = P[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * N[:, None] + np.sin(a)[None, :, None] * B[:, None])
    c = np.broadcast_to(lin('#5c8f3a') if color is None else np.asarray(color, float), (n, 3))
    uv = np.stack(np.meshgrid(np.linspace(0, 1, sides + 1), np.linspace(0, 1, n)), -1)
    return dict(v=v.reshape(-1, 3), f=grid_faces(sides, n - 1), c=np.repeat(c[:, None], sides + 1, 1).reshape(-1, 3), uv=uv.reshape(-1, 2))


def curve(points, n=40):
    """Smooth path through points (Catmull-Rom)."""
    P = np.asarray(points, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    segs = len(P) - 3
    for t in np.linspace(0, segs - 1e-6, n):
        i = int(t)
        f = t - i
        a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)


def copies(piece, places):
    """Many copies of a small piece. places: list of (R, t, s, tint)."""
    n, m = len(places), len(piece['v'])
    R = np.array([p[0] for p in places])
    t = np.array([p[1] for p in places])
    s = np.array([np.broadcast_to(p[2], 3) for p in places], float)
    k = np.array([p[3] for p in places], float)
    v = np.einsum('nij,nmj->nmi', R, piece['v'][None] * s[:, None]) + t[:, None]
    c = piece['c'][None] * k[:, None]
    f = piece['f'][None] + (np.arange(n) * m)[:, None, None]
    uv = np.broadcast_to(piece['uv'], (n, m, 2))
    return dict(v=v.reshape(-1, 3), f=f.reshape(-1, f.shape[-1]), c=c.reshape(-1, 3), uv=uv.reshape(-1, 2))


def fuzz(piece, count, length, seed=0, lean=(0, 0, 0), thick=.012, color='#e9f2d8', where=None):
    """Fine hairs standing on a surface; they catch the light round the edges."""
    r = rng(seed)
    f = piece['f']
    f = f[f[:, 3] >= 0] if f.shape[1] == 4 else f
    a, b, c_ = piece['v'][f[:, 0]], piece['v'][f[:, 1]], piece['v'][f[:, 2]]
    d = piece['v'][f[:, 3]] if f.shape[1] == 4 else c_
    nrm = np.cross(c_ - a, d - b)
    area = np.linalg.norm(nrm, axis=1)
    if where is not None:
        area = area * where((a + c_) / 2)
    ok = area > 1e-12
    pick = r.choice(np.flatnonzero(ok), count, p=area[ok] / area[ok].sum())
    s, t = r.random((2, count, 1))
    p = (a[pick] * (1 - s) + b[pick] * s) * (1 - t) + (d[pick] * (1 - s) + c_[pick] * s) * t
    n = nrm[pick] / np.linalg.norm(nrm[pick], axis=1)[:, None]
    n = n * r.choice([1, 1], (count, 1)) + r.normal(0, .35, (count, 3)) + np.asarray(lean)
    n /= np.linalg.norm(n, axis=1)[:, None]
    side = np.cross(n, r.normal(0, 1, (count, 3)))
    side /= np.linalg.norm(side, axis=1)[:, None]
    ln = length * (.5 + r.random((count, 1)))
    v = np.stack([p - side * thick * length, p + side * thick * length, p + n * ln], 1).reshape(-1, 3)
    faces = np.arange(count * 3).reshape(-1, 3)
    return dict(v=v, f=faces, c=np.broadcast_to(lin(color), (count * 3, 3)).copy(), uv=np.zeros((count * 3, 2)))


def leaf(L=2., W=.8, veins=7, serrate=.0, teeth=16, fold=.25, droop=.6, wave=.05, puff=.03, outline=None, colors=('#2f6a24', '#4f8f35', '#a9cf7a'),
         nu=36, nv=60, seed=0, twist=0., vein_angle=1.0, vein_width=.045, lift=.0):
    """A leaf lying along +X from the origin, top side up (+Z), with veins pressed into it."""
    r = rng(seed)
    u = np.linspace(-1, 1, nu + 1)
    v = np.linspace(0, 1, nv + 1)
    U, V = np.meshgrid(u, v)
    out = outline or (lambda t: np.sin(np.pi * np.clip(t, 0, 1) ** .72) ** .9)
    w = W * out(v)
    if serrate:
        saw = 1 - ((v * teeth) % 1)
        w = w * (1 - serrate * (1 - saw) * (np.sin(np.pi * v) ** .4))
    Wg = np.repeat(w[:, None], nu + 1, 1)
    # Side veins leave the midrib and curve towards the tip.
    a = np.abs(U)
    along = V - vein_angle * .16 * a ** 1.35 * (.6 + .8 * out(V) / max(1e-6, float(np.max(out(v)))))
    phase = along * (veins + 1)
    near = np.abs(phase - np.round(phase)) / (veins + 1)
    side_vein = np.exp(-(near / (.012 + .006 * (1 - a))) ** 2) * smooth(-.02, .06, along) * (1 - smooth(.9, 1.0, along)) * (1 - a ** 4 * .8)
    mid_vein = np.exp(-(a * Wg / (W * vein_width * (1.15 - V * .8) + 1e-6)) ** 2)
    vein = np.clip(side_vein * .8 + mid_vein, 0, 1)
    quilt = np.cos(np.clip((phase - np.round(phase)) * 2, -1, 1) * np.pi / 2) ** .5
    ang = -droop * V ** 1.3 + lift
    x = np.concatenate([[0], np.cumsum(np.cos((ang[1:, 0] + ang[:-1, 0]) / 2) * L / nv)])
    z = np.concatenate([[0], np.cumsum(np.sin((ang[1:, 0] + ang[:-1, 0]) / 2) * L / nv)])
    n_off = fold * a ** 1.25 * Wg + puff * (1 - quilt) * -1 * (a ** .5) - puff * .8 * vein
    n_off = n_off + wave * a ** 2 * np.sin(V * 9 + r.random() * 6 + U * 1.3) + .012 * value_noise(U * 3 + seed, V * 9, seed)
    s = U * Wg * np.cos(fold * .8 * a)
    tw = twist * V
    s2, n2 = s * np.cos(tw) - n_off * np.sin(tw), s * np.sin(tw) + n_off * np.cos(tw)
    X = x[:, None] - np.sin(ang) * n2
    Z = z[:, None] + np.cos(ang) * n2
    P = np.stack([X, s2, Z], -1)
    dark, mid, pale = (lin(c) for c in colors)
    tone = .5 + .5 * value_noise(U * 2.3 + seed * 3.1, V * 6, seed + 5)
    c = mix(dark, mid, tone * .7 + .3 * a)
    c = mix(c, pale, vein * .75)
    return dict(v=P.reshape(-1, 3), f=grid_faces(nu, nv), c=c.reshape(-1, 3), uv=np.stack([U * .5 + .5, V], -1).reshape(-1, 2))


# ---------- Blender ----------

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _new_tree(mat):
    try:
        mat.use_nodes = True
    except Exception:
        pass
    mat.node_tree.nodes.clear()
    return mat.node_tree


def surface(name, translucent=.4, rough=.5, spec=.35, sheen=0., fibre=(60, 3), fibre_mix=.16, bump=.15, glow=1.15, subsurface=0., coat=0.):
    """Leaf and petal material: colour from the mesh, fine fibres, light coming through."""
    mat = bpy.data.materials.new(name)
    t = _new_tree(mat)
    n, l = t.nodes, t.links
    out = n.new('ShaderNodeOutputMaterial')
    attr = n.new('ShaderNodeAttribute')
    attr.attribute_name = 'Col'
    uv = n.new('ShaderNodeUVMap')
    mapping = n.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = (fibre[0], fibre[1], 1)
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1
    noise.inputs['Detail'].default_value = 3
    l.new(uv.outputs['UV'], mapping.inputs['Vector'])
    l.new(mapping.outputs['Vector'], noise.inputs['Vector'])
    rng_ = n.new('ShaderNodeMapRange')
    rng_.inputs['From Min'].default_value = .3
    rng_.inputs['From Max'].default_value = .7
    rng_.inputs['To Min'].default_value = 1 - fibre_mix
    rng_.inputs['To Max'].default_value = 1 + fibre_mix
    fac = noise.outputs['Fac'] if 'Fac' in noise.outputs else noise.outputs[0]
    l.new(fac, rng_.inputs['Value'])
    tone = n.new('ShaderNodeVectorMath')
    tone.operation = 'SCALE'
    l.new(attr.outputs['Color'], tone.inputs[0])
    l.new(rng_.outputs['Result'], tone.inputs['Scale'])
    bmp = n.new('ShaderNodeBump')
    bmp.inputs['Strength'].default_value = bump
    bmp.inputs['Distance'].default_value = .02
    l.new(fac, bmp.inputs['Height'])
    pr = n.new('ShaderNodeBsdfPrincipled')
    l.new(tone.outputs['Vector'], pr.inputs['Base Color'])
    pr.inputs['Roughness'].default_value = rough
    for key, val in (('Specular IOR Level', spec), ('Sheen Weight', sheen), ('Subsurface Weight', subsurface), ('Coat Weight', coat)):
        if key in pr.inputs:
            pr.inputs[key].default_value = val
    if 'Subsurface Radius' in pr.inputs:
        pr.inputs['Subsurface Radius'].default_value = (.12, .06, .03)
    l.new(bmp.outputs['Normal'], pr.inputs['Normal'])
    last = pr.outputs[0]
    if translucent:
        tr = n.new('ShaderNodeBsdfTranslucent')
        g = n.new('ShaderNodeVectorMath')
        g.operation = 'SCALE'
        g.inputs['Scale'].default_value = glow
        l.new(tone.outputs['Vector'], g.inputs[0])
        l.new(g.outputs['Vector'], tr.inputs['Color'])
        mx = n.new('ShaderNodeMixShader')
        mx.inputs[0].default_value = translucent
        l.new(pr.outputs[0], mx.inputs[1])
        l.new(tr.outputs[0], mx.inputs[2])
        last = mx.outputs[0]
    l.new(last, out.inputs['Surface'])
    return mat


def add(name, piece, mat, smooth_=True):
    f = piece['f']
    quads = f[f[:, 3] >= 0] if f.shape[1] == 4 else f[:0]
    tris = (f[f[:, 3] < 0][:, :3] if f.shape[1] == 4 else f)
    loops = np.concatenate([quads.ravel(), tris.ravel()]) if len(tris) else quads.ravel()
    sizes = np.concatenate([np.full(len(quads), 4), np.full(len(tris), 3)]).astype(np.int32)
    starts = np.concatenate([[0], np.cumsum(sizes)[:-1]]).astype(np.int32)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(piece['v']))
    me.vertices.foreach_set('co', piece['v'].astype(np.float32).ravel())
    me.loops.add(len(loops))
    me.loops.foreach_set('vertex_index', loops.astype(np.int32))
    me.polygons.add(len(sizes))
    me.polygons.foreach_set('loop_start', starts)
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    col.data.foreach_set('color', np.concatenate([np.clip(piece['c'], 0, 4), np.ones((len(piece['c']), 1))], 1).astype(np.float32).ravel())
    uvl = me.uv_layers.new(name='UVMap')
    uvl.data.foreach_set('uv', piece['uv'][loops].astype(np.float32).ravel())
    me.update(calc_edges=True)
    me.validate()
    if smooth_:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def studio(width, height, cam_width, cam_center=(0, 0, 0), samples=64, sun=4.2, sun_dir=(-.62, -.32, .74), rim=3.2, rim_dir=(.55, .72, .42),
           sky=.85, ortho=True, look='None', view='AgX', exposure=0., pitch=0., sun_angle=3., floor=None):
    """Late-morning light: warm sun from the upper left, soft sky, light through the petals from behind."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = .02
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
        sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except Exception:
        pass
    sc.cycles.max_bounces = 8
    sc.cycles.diffuse_bounces = 4
    sc.cycles.transmission_bounces = 6
    sc.cycles.transparent_max_bounces = 8
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.compression = 15
    sc.view_settings.view_transform = view
    sc.view_settings.look = look
    sc.view_settings.exposure = exposure
    sc.render.threads_mode = 'AUTO'
    sc.render.use_persistent_data = False

    cam = bpy.data.cameras.new('cam')
    ob = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(ob)
    sc.camera = ob
    c = np.asarray(cam_center, float)
    dist = 40
    ob.location = c + np.array([0, -dist * math.cos(pitch), -dist * math.sin(pitch)])
    ob.rotation_euler = (math.pi / 2 + pitch, 0, 0)
    if ortho:
        cam.type = 'ORTHO'
        cam.ortho_scale = cam_width if width >= height else cam_width * height / width
    cam.clip_end = 200

    def lamp(name, direction, strength, color, angle):
        d = bpy.data.lights.new(name, 'SUN')
        d.energy = strength
        d.color = color
        d.angle = math.radians(angle)
        o = bpy.data.objects.new(name, d)
        sc.collection.objects.link(o)
        from mathutils import Vector
        o.rotation_mode = 'QUATERNION'
        o.rotation_quaternion = Vector(direction).to_track_quat('Z', 'Y')
        return o
    lamp('sun', sun_dir, sun, (1, .93, .81), sun_angle)
    if rim:
        lamp('rim', rim_dir, rim, (1, .95, .86), 6)

    world = bpy.data.worlds.new('sky')
    sc.world = world
    t = _new_tree(world)
    n, l = t.nodes, t.links
    geo = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ')
    l.new(geo.outputs['Generated'], sep.inputs[0])
    mr = n.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    mr.inputs['From Max'].default_value = 1
    l.new(sep.outputs['Z'], mr.inputs['Value'])
    cr = n.new('ShaderNodeValToRGB')
    l.new(mr.outputs['Result'], cr.inputs[0])
    e = cr.color_ramp.elements
    e[0].position, e[0].color = 0, (.10, .16, .05, 1)
    e[1].position, e[1].color = 1, (.42, .62, 1, 1)
    if floor is not None:                        # objects shot indoors: a plain floor instead of grass
        e[0].color = (*floor, 1)
        e[1].color = (.9, .95, 1, 1)
    for pos, color in ((.46, (.16, .24, .08, 1) if floor is None else (*[c * 1.15 for c in floor], 1)), (.53, (.92, .95, 1, 1)), (.75, (.7, .84, 1, 1) if floor is None else (.95, .97, 1, 1))):
        k = e.new(pos)
        k.color = color
    bg = n.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = sky
    l.new(cr.outputs['Color'], bg.inputs['Color'])
    o = n.new('ShaderNodeOutputWorld')
    l.new(bg.outputs[0], o.inputs[0])
    return sc


def shoot(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
