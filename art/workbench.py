"""Builds the Workbench scene in Blender. Original model, no outside files.
Run:  .wbtools/blender/bin/python art/workbench.py      (needs `pip install bpy==5.2.6` in that environment)
Add --preview for art/workbench-preview.png. Shapes shared with room.py are in shapes.py.
Writes art/workbench.blend, src/assets/workbench.glb and art/workbench-preview.png.
Real scale in metres. The origin is the centre of the work mat's top surface.
Things stand only on the wood around the mat and on the shelf below, never on the mat itself."""
import bpy, bmesh, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True; import shapes; from shapes import at
OUT = os.path.join(HERE, '..', 'src', 'assets', 'workbench.glb'); TMP = os.path.join(HERE, '..', '.wbtools', 'bench'); os.makedirs(TMP, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='cycles')
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.seed = 7; S.unit_settings.system = 'METRIC'
L, W, TOP, H = 1.70, 0.85, 0.042, 0.90            # bench length, depth, top thickness, working height
MAT = (1.06, 0.66, 0.003)                          # work mat
Z0 = -MAT[2]                                       # height of the wood surface; the mat top is z = 0

# ---------- textures, drawn from numbers ----------
RNG = np.random.default_rng(7)
def lattice(x, y, seed, wx=None, wy=None):
    """Smooth random values between 0 and 1 on a grid of whole numbers. wx and wy make it repeat."""
    t = np.random.default_rng(seed).random((257, 257)).astype(np.float32); xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); fx, fy = (x - xi).astype(np.float32), (y - yi).astype(np.float32); fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = (xi % (wx or 257), (xi + 1) % (wx or 257)), (yi % (wy or 257), (yi + 1) % (wy or 257)); return (t[a[0], b[0]] * (1 - fx) + t[a[1], b[0]] * fx) * (1 - fy) + (t[a[0], b[1]] * (1 - fx) + t[a[1], b[1]] * fx) * fy
def clouds(x, y, seed, n=4, wx=None, wy=None): return sum(lattice(x * 2 ** k, y * 2 ** k, seed + k, wx and wx * 2 ** k, wy and wy * 2 ** k) * 0.5 ** k for k in range(n)) / sum(0.5 ** k for k in range(n))
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blend(c, to, f): return c + (np.array(to, np.float32) - c) * np.asarray(f, np.float32)[..., None]
def grid(w, h, sx, sy): return np.meshgrid((np.arange(w, dtype=np.float32) + 0.5) / w * sx, (np.arange(h, dtype=np.float32) + 0.5) / h * sy)
def strokes(w, h, sx, sy, n, length, width, seed, angle=None, wrap=False):
    """Thin scratches as an image between 0 and 1. Lengths and widths in metres, as (least, most)."""
    out, r = np.zeros((h, w), np.float32), np.random.default_rng(seed); px = sx / w
    for _ in range(n):
        L_, a, x0, y0, wd, dep, bend = r.uniform(*length), (r.uniform(0, math.pi) if angle is None else r.normal(*angle)), r.uniform(0, sx), r.uniform(0, sy), r.uniform(*width), r.uniform(0.3, 1), r.normal(0, 0.05); k = max(2, int(L_ / px * 1.5)); t = np.linspace(0, 1, k); g = a + bend * t; X, Y = (x0 + np.cumsum(np.cos(g)) * L_ / k) / px - 0.5, (y0 + np.cumsum(np.sin(g)) * L_ / k) / (sy / h) - 0.5; amp = dep * np.minimum(1, np.minimum(t, 1 - t) * 8) * min(1, wd / px)
        for dx in (0, 1):
            for dy in (0, 1):
                i, j = np.floor(X).astype(int) + dx, np.floor(Y).astype(int) + dy; f = (1 - np.abs(X - i)) * (1 - np.abs(Y - j)) * amp
                if wrap: i, j = i % w, j % h; ok = slice(None)
                else: ok = (i >= 0) & (i < w) & (j >= 0) & (j < h)
                np.maximum.at(out, (j[ok], i[ok]), f[ok])
    return out
def image(name, c, colour=True, quality=82):
    c = np.clip(c, 0, 1); c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055) if colour else c; h, w = c.shape[:2]; im = bpy.data.images.new(name, w, h, is_data=not colour); q = np.ones((h, w, 4), np.float32); q[..., :3] = c; im.pixels.foreach_set(q.ravel()); f = os.path.join(TMP, name + '.jpg'); im.filepath_raw = f; im.file_format = 'JPEG'; im.save(quality=quality); bpy.data.images.remove(im)
    im = bpy.data.images.load(f); im.name = name; im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'; im.pack(); im.filepath_raw = '//' + name + '.jpg'; return im          # packed once as JPEG: the same bytes go into the .blend and the app
def oak():
    """Staves of oiled oak. Each board is cut from its own place in a round log, so rings run as arches or as straight lines. Then years of use."""
    w, h = 3072, 1536; x, y = grid(w, h, L, W); row = np.minimum((y / 0.0425).astype(int), 19); c = np.zeros((h, w, 3), np.float32); rough = np.zeros((h, w), np.float32); r = np.random.default_rng(21)
    for s in range(20):
        ys = np.where(row[:, 0] == s)[0]; a, b = ys[0], ys[-1] + 1; at = -r.uniform(0, 0.5); k = 0
        while at < L:
            n = r.uniform(0.38, 0.78); i, j = max(0, int(at / L * w)), min(w, int((at + n) / L * w)); at += n; k += 1
            if j <= i: continue
            X, Y = x[a:b, i:j], y[a:b, i:j] - (s + 0.5) * 0.0425; seed = 1000 + s * 40 + k; cy, cz, tilt, ringw = r.normal(0, 0.03), r.uniform(0.004, 0.075), r.normal(0, 0.035), r.uniform(0.0024, 0.0046); sway = (clouds(X * 3.1, Y * 9 + 5, seed, 3) - 0.5) * 0.022
            d = np.sqrt((Y - cy + sway) ** 2 + (cz + tilt * (X - X.mean()) + sway * 0.6) ** 2) / ringw; d = d + (clouds(X * 14, Y * 60 + 9, seed + 7, 2) - 0.5) * 0.5; ph = d - np.floor(d); yr = np.random.default_rng(seed).random(400)[np.floor(d).astype(int) % 400]
            early = 1 - step(0.0, 0.42, ph); late = step(0.45, 0.95, ph) * (1 - step(0.965, 1.0, ph)); fibre = clouds(X * 26, Y * 1300 + 3, seed + 11, 2); pore = step(0.60, 0.74, lattice(X * 210, Y * 2300, seed + 13)) * (0.25 + 0.75 * early)
            tone = r.uniform(0, 1); base = np.array([0.455, 0.298, 0.163], np.float32) * (1 - tone) + np.array([0.605, 0.430, 0.258], np.float32) * tone; base = base * np.array([1, r.uniform(0.985, 1.015), r.uniform(0.95, 1.04)], np.float32); q = np.broadcast_to(base, X.shape + (3,)).copy()
            q = blend(q, base * [0.70, 0.62, 0.53], late * (0.42 + 0.4 * yr)); q = blend(q, base * [1.12, 1.13, 1.12], early * 0.30); q = blend(q, base * [0.62, 0.53, 0.44], (fibre - 0.35).clip(0) * 0.75); q = blend(q, [0.150, 0.082, 0.038], pore * 0.50)
            if cz < 0.018 or abs(cy) > 0.04: fleck = step(0.70, 0.80, clouds(X * 55 + Y * 260, Y * 330 - X * 14, seed + 17, 2)); q = blend(q, base * [1.22, 1.24, 1.26], fleck * 0.45)
            c[a:b, i:j] = q; rough[a:b, i:j] = 0.47 + 0.09 * pore + 0.05 * (fibre - 0.5) + r.uniform(-0.02, 0.02); e = min(j - 1, i + 1)
            if i: c[a:b, i:e] *= 0.42
        c[a] *= 0.55; c[b - 1] *= 0.70
    # Use: hands and sleeves polish the front edge, oil darkens it a little, tools leave dents and scratches, and one cup left its mark.
    X, Y = x - L / 2, y - W / 2; hand = step(-0.30, -0.42, Y) * (0.55 + 0.45 * np.exp(-(X / 0.45) ** 2)); soil = clouds(x * 5, y * 7, 91, 4); c = blend(c, c * [0.80, 0.74, 0.67], hand * step(0.35, 0.7, soil) * 0.75); rough -= 0.10 * hand
    c = blend(c, c * [0.86, 0.83, 0.79], step(0.52, 0.74, clouds(x * 3.2, y * 4.1, 57, 5)) * 0.55); under = (np.abs(X) < MAT[0] / 2) & (np.abs(Y) < MAT[1] / 2); sc = strokes(w, h, L, W, 420, (0.01, 0.16), (0.00015, 0.0006), 5, (0.2, 0.8)); sc[under] *= 0.3; c = blend(c, c * 1.30 + 0.02, sc * 0.42); dk = strokes(w, h, L, W, 110, (0.004, 0.05), (0.0003, 0.0011), 8); c = blend(c, [0.10, 0.058, 0.030], dk * 0.50); rough += 0.12 * sc
    for _ in range(90): dx, dy, dr = RNG.uniform(-L / 2, L / 2), RNG.uniform(-W / 2, W / 2), RNG.uniform(0.0008, 0.0026); i, j = int((dx + L / 2) / L * w), int((dy + W / 2) / W * h); m = int(dr / L * w) + 3; q = np.s_[max(0, j - m):j + m, max(0, i - m):i + m]; dist = np.hypot(X[q] - dx, (Y[q] - dy) * RNG.uniform(1, 2.2)); c[q] = blend(c[q], c[q] * 0.52, step(dr, dr * 0.4, dist) * RNG.uniform(0.3, 0.9))
    for cx, cy, f in ((0.612, -0.315, 0.55), (0.640, -0.292, 0.28)): d = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx); ring = np.exp(-((d - 0.0385) / 0.0013) ** 2) * (0.35 + 0.65 * step(0.35, 0.65, clouds(a * 1.4 + 9, d * 0 + 3, 33, 3))) + 0.10 * step(0.0385, 0.030, d); c = blend(c, [0.135, 0.072, 0.032], ring * f); rough += 0.10 * ring * f
    im = image('oak', c); k = 3; R_ = rough[: h // k * k, : w // k * k].reshape(h // k, k, w // k, k).mean((1, 3)).clip(0.22, 0.75); return im, image('oak-roughness', np.stack([np.ones_like(R_), R_, np.zeros_like(R_)], -1), False), c.mean((0, 1))
TILE = 0.4                                         # one square of the mat picture, a whole number of 50 mm fields
def mat():
    n = 2000; x, y = grid(n, n, TILE, TILE); v = clouds(x / TILE * 32, y / TILE * 32, 71, 3, 32, 32); f = np.random.default_rng(3).random((n, n)).astype(np.float32); f = (f + np.roll(f, 1, 0) + np.roll(f, 1, 1) + np.roll(f, (1, 1), (0, 1))) / 4
    c = np.ones((n, n, 3), np.float32) * np.array([0.0325, 0.0360, 0.0405], np.float32) * (1 + 0.20 * (v - 0.5) + 0.34 * (f - 0.5))[..., None]
    def line(p, wd): px = TILE / n; q = lambda u: np.clip((wd / 2 + px / 2 - np.abs((u + p / 2) % p - p / 2)) / px, 0, 1); return np.maximum(q(x), q(y))
    worn = 0.72 + 0.56 * clouds(x / TILE * 12, y / TILE * 12, 77, 3, 12, 12); c = blend(c, [0.17, 0.19, 0.205], line(0.01, 0.00028) * 0.26 * worn); c = blend(c, [0.21, 0.235, 0.255], line(0.05, 0.00055) * 0.52 * worn)
    cutl = strokes(n, n, TILE, TILE, 46, (0.02, 0.15), (0.00012, 0.00030), 15, None, True); c = blend(c, [0.012, 0.013, 0.015], cutl * 0.65); c = blend(c, [0.13, 0.14, 0.15], np.roll(cutl, (1, 1), (0, 1)) * 0.22); rub = strokes(n, n, TILE, TILE, 170, (0.004, 0.045), (0.0002, 0.0007), 19, None, True); return image('mat', blend(c, [0.105, 0.112, 0.120], rub * 0.13)), c.mean((0, 1))
(OAK, OAKR, m1), (GRID, m2) = oak(), mat(); print('mean colour, oak', m1.round(3), 'mat', m2.round(4))

# ---------- materials ----------
class G:
    """Small helper that keeps node graphs readable."""
    def __init__(s, t): s.t = t
    def n(s, k, **p):
        x = s.t.nodes.new(k)
        for a, v in p.items(): setattr(x, a, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
def nodes(m): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return t
def pbr(name, col=None, rough=0.5, metal=0.0, img=None, rimg=None, tint=False):
    m = bpy.data.materials.new(name); t = nodes(m); g = G(t); b = g.n('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; g.l(b.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0])
    if img: i = g.n('ShaderNodeTexImage', image=img); g.l(i.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*col, 1)
    if rimg: i = g.n('ShaderNodeTexImage', image=rimg); q = g.n('ShaderNodeSeparateColor'); g.l(i.outputs[0], q.inputs[0]); g.l(q.outputs[1], b.inputs['Roughness'])
    if tint: g.l(g.n('ShaderNodeVertexColor', layer_name='Tint').outputs[0], b.inputs['Base Color'])
    return m
M = {'oak': pbr('Oak, oiled', rough=0.46, img=OAK, rimg=OAKR), 'mat': pbr('Work mat', rough=0.86, img=GRID), 'steel': pbr('Powder-coated steel', (0.035, 0.039, 0.044), 0.55, 0.25), 'unit': pbr('Drawer enamel', (0.40, 0.40, 0.385), 0.5), 'alu': pbr('Brushed aluminium', (0.60, 0.61, 0.62), 0.32, 1.0), 'rubber': pbr('Rubber foot', (0.02, 0.02, 0.021), 0.9), 'floor': pbr('Floor', (0.060, 0.064, 0.069), 0.85), 'soft': pbr('Tool plastics', (1, 1, 1), 0.48, tint=True), 'hard': pbr('Tool metal', (1, 1, 1), 0.30, 1.0, tint=True)}

# ---------- geometry ----------
objs = []
def finish(bm, name, mk, cut):
    if cut:                                        # even spacing gives the baked shade enough points to look smooth
        for ax in range(3):
            c = [v.co[ax] for v in bm.verts]; lo, hi = min(c), max(c); k = int((hi - lo) / cut)
            for i in range(1, k + 1):
                n = Vector((0, 0, 0)); n[ax] = 1; p = Vector((0, 0, 0)); p[ax] = lo + (hi - lo) * i / (k + 1); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); me.materials.append(M[mk])
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40)); objs.append(o); return o
def box(name, s, at, mk, r=0.002, seg=2, cut=0.09, corner=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector(v.co[i] * s[i] + at[i] for i in range(3))
    if corner: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-6], offset=corner, segments=6, profile=0.5, affect='EDGES')
    if r: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 0.6], offset=r, segments=seg, profile=0.5, affect='EDGES')
    return finish(bm, name, mk, cut)
def cyl(name, d, h, at, mk, ax='z', r=0.001, n=20):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=d / 2, radius2=d / 2, depth=h)
    if r: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 0.9], offset=r, segments=2, profile=0.5, affect='EDGES')
    for v in bm.verts: c = v.co.copy(); v.co = Vector((c.z, c.y, -c.x) if ax == 'x' else (c.x, c.z, -c.y) if ax == 'y' else c) + Vector(at)
    return finish(bm, name, mk, 0)
ztop, under, floor = Z0, Z0 - TOP, -H
box('Mat', MAT, (0, 0, -MAT[2] / 2), 'mat', 0.0008, 2, 0.13, 0.014); box('Top', (L, W, TOP), (0, 0, ztop - TOP / 2), 'oak', 0.004, 3, 0.085, 0.012)
leg, inx, iny = 0.05, 0.07, 0.06; X, Y = L / 2 - inx - leg / 2, W / 2 - iny - leg / 2; foot = 0.035; lh = under - floor - foot
for i, x in enumerate((-X, X)):
    for j, y in enumerate((-Y, Y)):
        n = i * 2 + j + 1; box(f'Leg {n}', (leg, leg, lh), (x, y, floor + foot + lh / 2), 'steel', 0.004, 2, 0.08); cyl(f'Foot stem {n}', 0.012, foot, (x, y, floor + foot / 2 + 0.004), 'alu'); cyl(f'Foot {n}', 0.044, 0.012, (x, y, floor + 0.006), 'rubber', r=0.003)
for y, k in ((-Y, 'front'), (Y, 'rear')): box(f'Apron {k}', (2 * X - leg, 0.025, 0.055), (0, y, under - 0.0275), 'steel', 0.003); box(f'Stretcher {k}', (2 * X - leg, 0.025, 0.035), (0, y, floor + 0.20), 'steel', 0.003)
for x, k in ((-X, 'left'), (X, 'right')): box(f'Apron {k}', (0.025, 2 * Y - leg, 0.055), (x, 0, under - 0.0275), 'steel', 0.003); box(f'Stretcher {k}', (0.025, 2 * Y - leg, 0.035), (x, 0, floor + 0.20), 'steel', 0.003)
box('Shelf', (2 * X - leg - 0.004, 2 * Y - 0.03, 0.022), (0, 0, floor + 0.2175 + 0.011), 'oak', 0.002, 2, 0.085)
uw, ud, uh = 0.42, 0.56, 0.36; ux, uy, uz = X - leg / 2 - uw / 2 - 0.02, -Y + leg / 2 + ud / 2 - 0.03, under - 0.057 - uh / 2; box('Drawer unit', (uw, ud, uh), (ux, uy, uz), 'unit', 0.004, 2, 0.08)
z = uz + uh / 2 - 0.012
for k, dh in enumerate((0.075, 0.105, 0.156)):
    fz = z - dh / 2; fy = uy - ud / 2 - 0.009; box(f'Drawer {k + 1}', (uw - 0.016, 0.018, dh - 0.004), (ux, fy, fz), 'unit', 0.0025, 2, 0.08); hz = fz + dh / 2 - 0.028
    cyl(f'Handle {k + 1}', 0.010, 0.16, (ux, fy - 0.029, hz), 'alu', 'x', 0.002, 16)
    for q in (-0.06, 0.06): cyl(f'Handle post {k + 1}{"a" if q < 0 else "b"}', 0.008, 0.022, (ux + q, fy - 0.019, hz), 'alu', 'y', 0, 12)
    z -= dh + 0.0025
box('Rear rail', (L - 0.024, 0.016, 0.062), (0, W / 2 - 0.014, ztop + 0.031), 'alu', 0.003, 2, 0.12)

# ---------- things on the wood and on the shelf. Original shapes, colours carried by the points, two materials in all ----------
rnd = random.Random(12); things = []; HZ = Z0                      # HZ is the wood surface that small things stand on
STEEL, DARKM, BRASS, BLACK, GREY, PALE, RED, BLUE, YELLOW, GREEN, ORANGE, CREAM = (0.62, 0.63, 0.65), (0.20, 0.205, 0.215), (0.70, 0.50, 0.22), (0.020, 0.021, 0.023), (0.115, 0.120, 0.128), (0.50, 0.50, 0.48), (0.36, 0.030, 0.022), (0.022, 0.085, 0.220), (0.56, 0.32, 0.030), (0.040, 0.145, 0.075), (0.55, 0.135, 0.020), (0.62, 0.58, 0.48)
def put(bm, name, col, M=None, mk='soft', sharp=35):
    if M is not None: bm.transform(M)
    o = finish(bm, name, mk, 0); o.data.set_sharp_from_angle(angle=math.radians(sharp)); a = o.data.color_attributes.new('Tint', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', [*col, 1.0] * len(a.data)); objs.pop(); things.append(o); return o
def rbox(name, s, col, M, r=0.002, seg=2, mk='soft'): return put(shapes.rbox(s, r, seg), name, col, M, mk)
def lathe(name, prof, col, M, n=16, mk='soft'): return put(shapes.lathe(prof, n), name, col, M, mk)
def plate(name, pts, h, col, M, r=0.0006, mk='hard'): return put(shapes.plate(pts, h, r), name, col, M, mk)
def tube(name, pts, r, col, M=None, n=8, k=8, mk='soft'): return put(shapes.tube(pts, r, n, k, 9.0 if k else 0.0), name, col, M, mk)
def tray(name, w, d, h, t, col, M, lip=1.0, taper=0.0): return put(shapes.tray(w, d, h, t, lip, taper), name, col, M)
def screwdriver(k, M, col, L1=0.055, L2=0.075, r=0.0062):
    lathe(f'Driver {k} shaft', [(0.0, -L2), (r * 0.30, -L2 + 0.002), (r * 0.33, -0.004), (r * 0.62, -0.002), (r * 0.62, 0.004)], STEEL, M, 10, 'hard'); lathe(f'Driver {k} grip', [(r * 0.62, 0.0), (r * 0.95, 0.004), (r * 0.72, 0.012), (r, 0.020), (r, L1 - 0.012), (r * 0.8, L1 - 0.008)], col, M, 12); lathe(f'Driver {k} cap', [(r * 0.8, L1 - 0.008), (r * 0.92, L1 - 0.006), (r * 0.92, L1), (0, L1 + 0.001)], BLACK, M, 12)
# rear left: a block of small screwdrivers, a tin with pens
bx, by = -0.690, 0.362; box('Driver block', (0.200, 0.046, 0.040), (bx, by, HZ + 0.020), 'oak', 0.003, 2, 0.05)
for i in range(7): screwdriver(i, at(bx - 0.081 + i * 0.027, by + rnd.uniform(-.004, .004), HZ + 0.046, 0, rnd.uniform(-2, 2), rnd.uniform(-2, 2)), (RED, BLUE, GREY, YELLOW, GREEN, BLUE, RED)[i], 0.050 + 0.004 * (i % 3), 0.040, 0.0064)
lathe('Tin', [(0.0300, 0), (0.0312, 0.0015), (0.0312, 0.093), (0.0320, 0.0945), (0.0305, 0.095), (0.0298, 0.090), (0.0298, 0.004), (0, 0.004)], (0.46, 0.47, 0.48), at(-0.795, 0.255, HZ), 22, 'hard')
for i, (a, c, l) in enumerate(((20, YELLOW, .150), (100, BLUE, .142), (170, BLACK, .138), (250, GREY, .165), (310, RED, .146))): lathe(f'Pen {i}', [(0.0004, 0), (0.0030, 0.010), (0.0036, 0.012), (0.0036, l - 0.010), (0.0030, l), (0, l)], c, at(-0.795, 0.255, HZ + 0.005, a, 9.5) @ Matrix.Translation((0.004, 0, 0)), 8)
# left: pliers and cutters on the wood, tweezers, notebook with a pencil
def pliers(k, M, col, nose, wide):
    for q in (1, -1): plate(f'Pliers {k} jaw {q}', [(0.000, q * 0.0004), (nose, q * 0.0006), (nose, q * (0.0022 if nose > .04 else .004)), (nose * 0.35, q * wide), (0.000, q * wide * 1.1), (-0.016, q * wide * 0.8), (-0.020, q * 0.001)], 0.0085, (0.30, 0.305, 0.31), M @ Matrix.Translation((0, 0, 0.002)), 0.0008); tube(f'Pliers {k} grip {q}', [(-0.012, -q * 0.004, 0.0068), (-0.035, -q * 0.0115, 0.0068), (-0.070, -q * 0.0185, 0.0068), (-0.105, -q * 0.0165, 0.0068), (-0.122, -q * 0.0150, 0.0068)], lambda t: 0.0046 + 0.0018 * math.sin(math.pi * min(1, t * 1.05)), col, M, 10, 6)
    lathe(f'Pliers {k} pin', [(0.0055, 0), (0.0055, 0.0118), (0.0046, 0.0126), (0, 0.0126)], STEEL, M @ Matrix.Translation((-0.004, 0, 0.0004)), 16, 'hard')
pliers(1, at(-0.640, 0.150, HZ, 172), RED, 0.052, 0.0088); pliers(2, at(-0.655, 0.082, HZ, 187), BLUE, 0.022, 0.0125)
for q in (1, -1): plate(f'Tweezers {q}', [(0, -0.0045), (0.075, -0.0050), (0.112, -0.0008), (0.112, 0.0008), (0.075, 0.0050), (0, 0.0045)], 0.0010, STEEL, at(-0.735, 0.020, HZ + 0.0050, 8) @ Matrix.Rotation(math.radians(q * 1.9), 4, 'Y') @ Matrix.Translation((0, 0, q * 0.0030)), 0.0002)
rbox('Pages', (0.136, 0.198, 0.0095), CREAM, at(-0.692, -0.165, HZ + 0.0016, 6), 0.0004, 1); rbox('Cover below', (0.142, 0.206, 0.0016), GREY, at(-0.692, -0.165, HZ, 6), 0.0005, 1); rbox('Cover', (0.142, 0.206, 0.0016), (0.030, 0.050, 0.060), at(-0.692, -0.165, HZ + 0.0111, 6), 0.0005, 1); rbox('Band', (0.0055, 0.2064, 0.0128), RED, at(-0.692, -0.165, HZ, 6) @ Matrix.Translation((0.052, 0, 0.0004)), 0.0003, 1)
lathe('Pencil', [(0.0002, 0), (0.0036, 0.018), (0.0036, 0.158), (0.0030, 0.160), (0.0030, 0.168), (0, 0.169)], YELLOW, at(-0.735, -0.235, HZ + 0.0163, 74, 90), 6)
# right: soldering station, iron in its stand, solder, a caliper, three bins of small parts
sx, sy = 0.765, 0.085; rbox('Station', (0.112, 0.140, 0.088), GREY, at(sx, sy, HZ + 0.004), 0.006, 3); rbox('Station face', (0.100, 0.004, 0.074), BLACK, at(sx, sy - 0.0705, HZ + 0.011), 0.0015, 1); rbox('Station display', (0.046, 0.0016, 0.020), (0.030, 0.060, 0.052), at(sx - 0.018, sy - 0.0730, HZ + 0.054), 0.0004, 1); lathe('Station knob', [(0.0125, 0), (0.0125, 0.010), (0.0112, 0.012), (0, 0.012)], PALE, at(sx + 0.026, sy - 0.0722, HZ + 0.032, 0, 0, 90), 20); lathe('Station socket', [(0.0085, 0), (0.0085, 0.006), (0.0055, 0.006), (0.0055, 0.002), (0, 0.002)], STEEL, at(sx - 0.028, sy - 0.0722, HZ + 0.028, 0, 0, 90), 16, 'hard')
for i in (-1, 1):
    for j in (-1, 1): lathe(f'Station foot {i}{j}', [(0.007, 0), (0.007, 0.005), (0, 0.005)], BLACK, at(sx + i * 0.042, sy + j * 0.055, HZ), 12)
for i in range(6): rbox(f'Station vent {i}', (0.060, 0.0030, 0.0008), BLACK, at(sx, sy + 0.005 + i * 0.009, HZ + 0.0918), 0, 1)
hx, hy = 0.630, 0.105; rbox('Stand base', (0.080, 0.135, 0.012), GREY, at(hx, hy, HZ), 0.004, 2); lathe('Sponge tin', [(0.024, 0), (0.025, 0.010), (0.0235, 0.010), (0.0230, 0.004), (0, 0.004)], STEEL, at(hx, hy - 0.038, HZ + 0.012), 24, 'hard'); rbox('Sponge', (0.032, 0.026, 0.007), (0.52, 0.36, 0.10), at(hx, hy - 0.038, HZ + 0.016, 12), 0.002, 1)
A = at(hx, hy + 0.028, HZ + 0.052, 90, 0) @ Matrix.Rotation(math.radians(-58), 4, 'Y'); tube('Stand coil', [(0.0125 * math.cos(a * 0.7854), 0.0125 * math.sin(a * 0.7854), -0.030 + a * 0.0011) for a in range(56)], 0.0011, STEEL, A, 6, 0, 'hard'); tube('Stand arm', [(hx, hy + 0.060, HZ + 0.010), (hx, hy + 0.060, HZ + 0.040), (hx, hy + 0.044, HZ + 0.062)], 0.0026, STEEL, None, 8, 5, 'hard')
lathe('Iron tip', [(0.0004, -0.052), (0.0022, -0.044), (0.0030, -0.034), (0.0046, -0.030), (0.0046, 0.018), (0.0080, 0.022), (0.0080, 0.026)], (0.50, 0.46, 0.42), A, 14, 'hard'); lathe('Iron grip', [(0.0080, 0.024), (0.0118, 0.028), (0.0104, 0.046), (0.0092, 0.075), (0.0100, 0.120), (0.0062, 0.128), (0.0040, 0.146), (0.0028, 0.148)], BLUE, A, 16)
e = A @ Vector((0, 0, 0.147)); d = (A.to_3x3() @ Vector((0, 0, 1))).normalized(); tube('Iron cable', [e, e + d * 0.035, (hx + 0.010, hy + 0.172, HZ + 0.115), (hx + 0.050, hy + 0.165, HZ + 0.0035), (hx + 0.054, hy + 0.060, HZ + 0.0026), (hx + 0.066, hy - 0.055, HZ + 0.0026), (hx + 0.090, hy - 0.128, HZ + 0.0040), (sx - 0.028, sy - 0.112, HZ + 0.022), (sx - 0.028, sy - 0.074, HZ + 0.028)], 0.0025, BLACK, None, 6, 8)
q = at(0.600, -0.030, HZ); lathe('Solder flange', [(0.026, 0), (0.026, 0.003), (0.010, 0.003), (0.010, 0.033), (0.026, 0.033), (0.026, 0.036), (0.006, 0.036), (0.006, 0.030), (0, 0.030)], GREEN, q, 20); lathe('Solder wire', [(0.010, 0.0032)] + [(0.0205 + 0.0006 * (i % 2), 0.0036 + i * 0.0012) for i in range(25)] + [(0.010, 0.0328)], (0.58, 0.59, 0.60), q, 28, 'hard')
C = at(0.690, -0.115, HZ + 0.0020, -14); plate('Caliper beam', [(-0.110, -0.008), (0.120, -0.008), (0.120, 0.008), (-0.110, 0.008)], 0.0034, STEEL, C, 0.0004); plate('Caliper jaw', [(-0.110, -0.008), (-0.0905, -0.008), (-0.0905, -0.046), (-0.0935, -0.046), (-0.1040, -0.018), (-0.110, -0.014)], 0.0034, STEEL, C, 0.0004); plate('Caliper upper jaw', [(-0.108, 0.008), (-0.0905, 0.008), (-0.0925, 0.023), (-0.0945, 0.023)], 0.0030, STEEL, C, 0.0003)
J = C @ Matrix.Translation((0.021, 0, 0)); plate('Caliper slide jaw', [(-0.0900, -0.008), (-0.0700, -0.008), (-0.0700, -0.014), (-0.0765, -0.018), (-0.0870, -0.046), (-0.0900, -0.046)], 0.0034, STEEL, J, 0.0004); rbox('Caliper head', (0.066, 0.031, 0.0078), GREY, J @ Matrix.Translation((-0.052, 0.001, -0.0012)), 0.0014, 2); rbox('Caliper display', (0.036, 0.0145, 0.0006), (0.21, 0.24, 0.20), J @ Matrix.Translation((-0.055, 0.004, 0.0064)), 0.0002, 1); lathe('Caliper wheel', [(0.0052, 0), (0.0052, 0.004), (0, 0.004)], STEEL, J @ at(-0.026, -0.0125, 0.0010), 16, 'hard')
for k, (x, col) in enumerate(((0.606, BLUE), (0.706, YELLOW), (0.806, BLUE))):
    if k == 2: x = 0.802
    M_ = at(x, 0.318, HZ); tray(f'Bin {k}', 0.092, 0.140, 0.062, 0.0024, col, M_, 0.52, 0.004); rbox(f'Bin label {k}', (0.040, 0.0008, 0.014), CREAM, M_ @ Matrix.Translation((0, -0.0692, 0.008)), 0, 1)
    for i in range(20):
        T = M_ @ at(rnd.uniform(-.033, .033), rnd.uniform(-.055, .055), 0.005 + 0.010 * rnd.random(), rnd.uniform(0, 360), rnd.choice((0, 90, 78)), rnd.uniform(-20, 20))
        if k == 0: lathe(f'Nut {i}', [(0.0022, 0), (0.0050, 0), (0.0050, 0.0040), (0.0022, 0.0040), (0.0022, 0.0002)], STEEL if i % 5 else BRASS, T, 6, 'hard')
        elif k == 1: lathe(f'Standoff {i}', [(0, 0), (0.0030, 0), (0.0030, 0.012), (0, 0.012)], BRASS, T, 6, 'hard')
        else: lathe(f'Screw {i}', [(0, 0), (0.0036, 0.0002), (0.0036, 0.0022), (0.0016, 0.0024), (0.0016, 0.0135), (0, 0.0140)], DARKM if i % 3 else STEEL, T, 8, 'hard')
# rear: a socket strip in front of the rail, its cable over the left edge to the floor
px_, py_ = 0.02, 0.3755; rbox('Strip', (0.430, 0.046, 0.034), PALE, at(px_, py_, HZ), 0.004, 2); rbox('Strip switch', (0.022, 0.015, 0.0040), RED, at(px_ + 0.192, py_, HZ + 0.0325), 0.0012, 1)
for i in range(6): lathe(f'Socket {i}', [(0.0195, 0), (0.0195, 0.0016), (0.0180, 0.0022), (0.0172, 0.0006), (0, 0.0004)], GREY, at(px_ - 0.180 + i * 0.062, py_, HZ + 0.0338), 18)
for i in (1, 4): P_ = at(px_ - 0.180 + i * 0.062, py_, HZ + 0.034); lathe(f'Plug {i}', [(0.0165, 0), (0.0165, 0.016), (0.0120, 0.024), (0.0050, 0.027), (0.0040, 0.040), (0, 0.040)], BLACK, P_, 14)
tube('Strip cable', [(px_ - 0.214, py_, HZ + 0.015), (px_ - 0.265, py_ + 0.002, HZ + 0.0042), (-0.42, 0.392, HZ + 0.0036), (-0.70, 0.3945, HZ + 0.0036), (-0.835, 0.392, HZ + 0.0036), (-0.8545, 0.390, HZ - 0.004), (-0.857, 0.388, HZ - 0.060), (-0.858, 0.386, -0.45), (-0.862, 0.390, -0.80), (-0.868, 0.396, -0.872), (-0.892, 0.416, -H + 0.005), (-0.940, 0.455, -H + 0.004), (-1.10, 0.56, -H + 0.004), (-1.32, 0.61, -H + 0.004)], 0.0036, GREY, None, 6, 6)
p1 = Vector((px_ - 0.180 + 0.062, py_, HZ + 0.074)); p4 = Vector((px_ - 0.180 + 4 * 0.062, py_, HZ + 0.074)); tube('Station cable', [p4, p4 + Vector((0.012, 0, 0.018)), p4 + Vector((0.050, 0.006, -0.030)), (0.360, 0.390, HZ + 0.003), (0.520, 0.395, HZ + 0.003), (0.553, 0.330, HZ + 0.003), (0.560, 0.215, HZ + 0.003), (0.690, 0.215, HZ + 0.003), (0.755, 0.200, HZ + 0.010), (0.765, 0.155, HZ + 0.026)], 0.0030, BLACK, None, 6, 6); tube('Lamp cable', [p1, p1 + Vector((-0.010, 0.002, 0.018)), (-0.185, 0.392, HZ + 0.075), (-0.205, 0.424, HZ + 0.064), (-0.215, 0.436, HZ + 0.010), (-0.220, 0.440, -0.12), (-0.225, 0.446, -0.50), (-0.228, 0.450, -0.80), (-0.232, 0.456, -0.876), (-0.244, 0.474, -H + 0.004), (-0.275, 0.515, -H + 0.003), (-0.42, 0.66, -H + 0.003)], 0.0028, BLACK, None, 6, 6)
# drawers: a small frame with a card on each
z = uz + uh / 2 - 0.012
for k, dh in enumerate((0.075, 0.105, 0.156)): fz = z - dh / 2; rbox(f'Card frame {k}', (0.052, 0.0022, 0.019), STEEL, at(ux - 0.150, uy - ud / 2 - 0.0190, fz + dh / 2 - 0.038), 0.0006, 1, 'hard'); rbox(f'Card {k}', (0.046, 0.0012, 0.0135), CREAM, at(ux - 0.150, uy - ud / 2 - 0.0198, fz + dh / 2 - 0.0352), 0, 1); z -= dh + 0.0025
# shelf: two storage boxes, one holds a coil of cable; a steel tool case; a carton
SH = floor + 0.2175 + 0.022
tray('Crate 1', 0.300, 0.400, 0.170, 0.004, (0.075, 0.105, 0.130), at(-0.535, 0.010, SH, 1.5), 1.0, 0.012); tray('Crate 2', 0.300, 0.400, 0.170, 0.004, PALE, at(-0.195, 0.025, SH, -2), 1.0, 0.012)
for k, y in ((1, -0.535), (2, -0.195)): rbox(f'Crate card {k}', (0.090, 0.0010, 0.045), CREAM, at(y, (-0.1905 if k == 1 else -0.1745), SH + 0.070, 1.5 if k == 1 else -2, 0, -4), 0, 1)
tube('Coil', [((0.088 + 0.020 * math.sin(a * 0.31)) * math.cos(a * 0.3927), (0.108 + 0.020 * math.sin(a * 0.31)) * math.sin(a * 0.3927), 0.030 + 0.0078 * a / 16 + 0.0035 * math.sin(a * 0.9)) for a in range(100)], 0.0042, ORANGE, at(-0.535, 0.010, SH + 0.075), 5, 0)
for i in range(5): rbox(f'Pack {i}', (rnd.uniform(.05, .10), rnd.uniform(.10, .16), rnd.uniform(.10, .15)), (BLUE, CREAM, (0.36, 0.25, 0.15), GREY, RED)[i], at(-0.295 + i * 0.050, 0.03 + rnd.uniform(-.07, .07), SH + 0.006, rnd.uniform(-9, 9), rnd.uniform(-5, 5)), 0.0012, 1)
T = at(0.235, -0.020, SH, 3); rbox('Case', (0.400, 0.190, 0.115), RED, T, 0.004, 2); rbox('Case lid', (0.406, 0.196, 0.046), (0.33, 0.028, 0.020), T @ Matrix.Translation((0, 0, 0.1165)), 0.008, 3)
for i in (-1, 1): rbox(f'Case latch {i}', (0.030, 0.0050, 0.036), STEEL, T @ Matrix.Translation((i * 0.120, -0.0985, 0.098)), 0.0012, 1, 'hard'); lathe(f'Handle foot {i}', [(0.0075, 0), (0.0075, 0.008), (0, 0.008)], STEEL, T @ at(i * 0.062, 0, 0.162), 12, 'hard')
tube('Case handle', [(-0.062, 0, 0.166), (-0.060, 0, 0.180), (-0.045, 0, 0.186), (0.045, 0, 0.186), (0.060, 0, 0.180), (0.062, 0, 0.166)], 0.0055, BLACK, T, 10, 5)
rbox('Carton', (0.210, 0.270, 0.130), (0.36, 0.25, 0.15), at(0.565, 0.040, SH, -4), 0.0015, 1); rbox('Carton tape', (0.046, 0.2706, 0.1304), (0.44, 0.34, 0.21), at(0.565, 0.040, SH, -4), 0.0015, 1)
if '--count' in sys.argv:
    for n_, o in sorted(((sum(len(q.vertices) - 2 for q in o.data.polygons), o.name) for o in things + objs), reverse=True)[:24]: print('COUNT', n_, o)
def join(name, L_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L_: o.select_set(True)
    bpy.context.view_layer.objects.active = L_[0]; bpy.ops.object.join(); L_[0].name = name; return L_[0]
P_, M_ = [o for o in things if o.data.materials[0] == M['soft']], [o for o in things if o.data.materials[0] == M['hard']]; soft, hard = join('Things, plastic', P_), join('Things, metal', M_)
# a finer skin on the wood around the mat, so that the shade under each thing has a shape
T_ = next(o for o in objs if o.name == 'Top'); bm = bmesh.new(); bm.from_mesh(T_.data); up = lambda: [f for f in bm.faces if f.normal.z > 0.99]
for ax, lo, hi, st in ((0, -0.84, -0.54, 0.023), (0, 0.55, 0.84, 0.023), (1, 0.335, 0.402, 0.023)):
    k = lo
    while k <= hi:
        F = [f for f in up() if min(v.co[ax] for v in f.verts) < k - 1e-5 and max(v.co[ax] for v in f.verts) > k + 1e-5]; g = list({x for f in F for x in [f, *f.edges, *f.verts]}); n = Vector((0, 0, 0)); n[ax] = 1; p = Vector((0, 0, 0)); p[ax] = k; bmesh.ops.bisect_plane(bm, geom=g, plane_co=p, plane_no=n, dist=1e-6); k += st
for k in [i * 0.023 for i in range(-18, 15)]:
    F = [f for f in up() if abs(f.calc_center_median().x) > 0.53 and min(v.co.y for v in f.verts) < k - 1e-5 and max(v.co.y for v in f.verts) > k + 1e-5]; g = list({x for f in F for x in [f, *f.edges, *f.verts]}); bmesh.ops.bisect_plane(bm, geom=g, plane_co=(0, k, 0), plane_no=(0, 1, 0), dist=1e-6)
bm.to_mesh(T_.data); bm.free()

# ---------- texture coordinates in real size, so one oak image serves every wooden face ----------
for o in objs:
    me = o.data; uv = me.uv_layers.new(name='UVMap'); mk = me.materials[0].name; sx, sy = (TILE, TILE) if mk == 'Work mat' else (L, W); dz = 0.31 if o.name == 'Shelf' else 0.0
    for p in me.polygons:
        n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; u, v = (c.x, c.y) if a == 2 else (c.x, c.z * 1.0 + 0.2) if a == 1 else (c.y + 0.4, c.z * 1.0 + 0.2); uv.data[li].uv = ((u + dz) / sx + (0.5 if sx == L else 0), (v + dz) / sy + (0.5 if sx == L else 0))
# ---------- baked shade ----------
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, floor)); FL = bpy.context.object; FL.name = 'Floor'; FL.data.materials.append(M['floor']); S.world = bpy.data.worlds.new('W'); S.world.light_settings.distance = 0.7
S.cycles.samples = 96; S.render.bake.target = 'VERTEX_COLORS'
objs += [soft, hard]; tint = {}
for o in (soft, hard):
    t = np.empty(len(o.data.loops) * 4, np.float32); o.data.color_attributes['Tint'].data.foreach_get('color', t); tint[o.name] = t.reshape(-1, 4)
for o in objs:
    a = o.data.color_attributes.new('Shade', 'BYTE_COLOR', 'CORNER'); o.data.color_attributes.active_color = a; o.data.color_attributes.render_color_index = 0; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    v = np.empty(len(a.data) * 4, np.float32); a.data.foreach_get('color', v); k = 0.10 + 0.90 * np.clip(v[::4], 0, 1) ** 1.25; v = np.stack([k, k, k, np.ones_like(k)], -1); a.data.foreach_set('color', (v * tint[o.name] if o.name in tint else v).astype(np.float32).ravel())
S.render.bake.target = 'IMAGE_TEXTURES'; fi = bpy.data.images.new('floor', 512, 512); t = M['floor'].node_tree; fn = t.nodes.new('ShaderNodeTexImage'); fn.image = fi; t.nodes.active = fn; bpy.ops.object.select_all(action='DESELECT'); FL.select_set(True); bpy.context.view_layer.objects.active = FL; S.cycles.samples = 256; S.render.bake.margin = 0; bpy.ops.object.bake(type='AO')
px = list(fi.pixels)
for i in range(0, len(px), 4): k = px[i]; px[i], px[i + 1], px[i + 2] = 0.075 * k, 0.080 * k, 0.086 * k
fi.pixels = px; fi.filepath_raw = os.path.join(TMP, 'floor.png'); fi.file_format = 'PNG'; fi.save(); fi.pack(); t.links.new(fn.outputs[0], [n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'][0].inputs['Base Color'])

# ---------- join by material: one draw call each ----------
for m in ('soft', 'hard'): t = M[m].node_tree; q = t.nodes['Color Attribute'] if 'Color Attribute' in t.nodes else next(n for n in t.nodes if n.type == 'VERTEX_COLOR'); M[m]['tint'] = q.name
by = {}
for o in objs: by.setdefault(o.data.materials[0].name, []).append(o)
shapes.save(os.path.join(HERE, 'workbench.blend'))
if '--preview' in sys.argv:
    def area(p, s, e, c=(1, 1, 1)): d = bpy.data.lights.new('A', 'AREA'); d.energy = e; d.size = s; d.color = c; o = bpy.data.objects.new('A', d); o.location = p; o.rotation_euler = (Vector((0, 0, -0.2)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    area((-1.4, -1.8, 2.2), 1.6, 95, (1, 0.96, 0.9)); area((2.2, 1.4, 1.6), 1.2, 38, (0.88, 0.94, 1)); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (0.09, 0.1, 0.11, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = 1.2
    cd = bpy.data.cameras.new('C'); cd.lens = 42; cam = bpy.data.objects.new('C', cd); cam.location = (-2.05, -2.75, 1.15); cam.rotation_euler = (Vector((0.02, 0, -0.42)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(cam); S.camera = cam; S.render.resolution_x, S.render.resolution_y = 1280, 760; S.cycles.samples = 64; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.render.filepath = os.path.join(HERE, 'workbench-preview.png'); bpy.ops.render.render(write_still=True)
for m in ('soft', 'hard'): t = M[m].node_tree; t.nodes.remove(t.nodes[M[m]['tint']])       # in the app the points carry colour and shade together
for n, l in by.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in l: o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); l[0].name = n
bpy.ops.object.select_all(action='DESELECT')
for o in [l[0] for l in by.values()] + [FL]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_image_quality=80, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_animations=False, export_cameras=False, export_lights=False)
print('triangles', sum(sum(len(p.vertices) - 2 for p in l[0].data.polygons) for l in by.values()), 'materials', len(by) + 1, 'bytes', os.path.getsize(OUT))
