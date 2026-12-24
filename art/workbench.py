"""Builds the Workbench scene in Blender. Original model, no outside files.
Run:  .wbtools/blender/bin/python art/workbench.py      (needs `pip install bpy==5.2.6` in that environment)
Writes art/workbench.blend, src/assets/workbench.glb and art/workbench-preview.png.
Real scale in metres. The origin is the centre of the work mat's top surface."""
import bpy, bmesh, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'src', 'assets', 'workbench.glb'); TMP = os.path.join(HERE, '..', '.wbtools', 'bench'); os.makedirs(TMP, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='cycles')
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.seed = 7; S.unit_settings.system = 'METRIC'
L, W, TOP, H = 1.70, 0.85, 0.042, 0.90            # bench length, depth, top thickness, working height
MAT = (1.06, 0.66, 0.003)                          # work mat
Z0 = -MAT[2]                                       # height of the wood surface; the mat top is z = 0

# ---------- textures, baked from procedural nodes ----------
def nodes(m): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return t
class G:
    """Small helper that keeps node graphs readable."""
    def __init__(s, t): s.t = t
    def n(s, k, **p):
        x = s.t.nodes.new(k)
        for a, v in p.items(): setattr(x, a, v)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def m(s, op, a, b=0.0, c=None):
        x = s.n('ShaderNodeMath', operation=op)
        for i, v in enumerate([a, b] + ([c] if c is not None else [])):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.l(v, x.inputs[i])
        return x.outputs[0]
    def xyz(s, a, b, c):
        x = s.n('ShaderNodeCombineXYZ')
        for i, v in enumerate((a, b, c)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.l(v, x.inputs[i])
        return x.outputs[0]
    def noise(s, v, scale=1.0, detail=4.0, rough=0.55):
        x = s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; s.l(v, x.inputs['Vector']); return x.outputs[0]
    def white(s, v): x = s.n('ShaderNodeTexWhiteNoise', noise_dimensions='3D'); s.l(v, x.inputs['Vector']); return x.outputs[0]
    def mix(s, f, a, b, kind='MIX'):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=kind); q = [i for i in x.inputs if i.type == 'RGBA']
        if isinstance(f, (int, float)): x.inputs[0].default_value = f
        else: s.l(f, x.inputs[0])
        for i, v in zip(q, (a, b)):
            if isinstance(v, tuple): i.default_value = (*v, 1)
            else: s.l(v, i)
        return [o for o in x.outputs if o.type == 'RGBA'][0]
def bake(name, wpx, hpx, sx, sy, build):
    """Render a flat sx by sy metre sample of a procedural surface into an image."""
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; m = bpy.data.materials.new(name); o.data.materials.append(m); t = nodes(m); g = G(t)
    uv = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeTexCoord').outputs['UV'], uv.inputs[0]); x, y = g.m('MULTIPLY', uv.outputs[0], sx), g.m('MULTIPLY', uv.outputs[1], sy)
    e = g.n('ShaderNodeEmission'); g.l(build(g, x, y), e.inputs[0]); g.l(e.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0])
    im = bpy.data.images.new(name, wpx, hpx); it = g.n('ShaderNodeTexImage', image=im); t.nodes.active = it; it.select = True
    S.cycles.samples = 8; S.render.bake.margin = 0; bpy.ops.object.bake(type='EMIT'); im.filepath_raw = os.path.join(TMP, name + '.png'); im.file_format = 'PNG'; im.save(); im.pack(); bpy.data.objects.remove(o); return im
def oak(g, x, y):
    stave = g.m('FLOOR', g.m('DIVIDE', y, 0.0425)); off = g.white(g.xyz(stave, 3.1, 0.0)); run = g.m('DIVIDE', g.m('ADD', x, g.m('MULTIPLY', off, 0.6)), 0.62); board = g.m('FLOOR', run)
    idv = g.white(g.xyz(stave, board, 1.7)); id2 = g.white(g.xyz(board, stave, 9.3)); shift = g.m('MULTIPLY', idv, 37.0)
    broad = g.noise(g.xyz(g.m('MULTIPLY', x, 2.2), g.m('MULTIPLY', y, 46.0), shift), 1.0, 5.0, 0.6); fine = g.noise(g.xyz(g.m('MULTIPLY', x, 9.0), g.m('MULTIPLY', y, 420.0), shift), 1.0, 3.0, 0.6); pore = g.noise(g.xyz(g.m('MULTIPLY', x, 34.0), g.m('MULTIPLY', y, 900.0), shift), 1.0, 2.0, 0.5)
    c = g.mix(idv, (0.42, 0.268, 0.142), (0.545, 0.375, 0.215)); c = g.mix(g.m('MULTIPLY', id2, 0.35), c, (0.60, 0.45, 0.29))
    c = g.mix(g.m('MULTIPLY', g.m('SMOOTH_MIN', g.m('MULTIPLY', g.m('MAXIMUM', g.m('SUBTRACT', broad, 0.47), 0.0), 3.2), 1.0, 0.1), 0.55), c, (0.27, 0.155, 0.075)); c = g.mix(g.m('MULTIPLY', fine, 0.26), c, (0.30, 0.18, 0.09)); c = g.mix(g.m('MULTIPLY', g.m('GREATER_THAN', pore, 0.63), 0.28), c, (0.17, 0.095, 0.045))
    fy = g.m('FRACT', g.m('DIVIDE', y, 0.0425)); fx = g.m('FRACT', run); ey = g.m('MINIMUM', fy, g.m('SUBTRACT', 1.0, fy)); ex = g.m('MINIMUM', fx, g.m('SUBTRACT', 1.0, fx))
    seam = g.m('MAXIMUM', g.m('LESS_THAN', ey, 0.012), g.m('LESS_THAN', ex, 0.0009)); return g.mix(g.m('MULTIPLY', seam, 0.55), c, (0.12, 0.065, 0.03))
def mat(g, x, y):
    base = g.mix(g.noise(g.xyz(g.m('MULTIPLY', x, 700.0), g.m('MULTIPLY', y, 700.0), 0.0), 1.0, 3.0, 0.6), (0.026, 0.029, 0.033), (0.040, 0.044, 0.049))
    def line(p, w): a, b = (g.m('FRACT', g.m('DIVIDE', q, p)) for q in (x, y)); da, db = (g.m('MINIMUM', q, g.m('SUBTRACT', 1.0, q)) for q in (a, b)); return g.m('LESS_THAN', g.m('MINIMUM', da, db), w / p / 2)
    c = g.mix(g.m('MULTIPLY', line(0.01, 0.00028), 0.24), base, (0.17, 0.19, 0.205)); return g.mix(g.m('MULTIPLY', line(0.05, 0.00055), 0.5), c, (0.20, 0.225, 0.245))
OAK = bake('oak', 2048, 1024, L, W, oak); GRID = bake('mat', 512, 512, 0.1, 0.1, mat)

# ---------- materials ----------
def pbr(name, col=None, rough=0.5, metal=0.0, img=None):
    m = bpy.data.materials.new(name); t = nodes(m); g = G(t); b = g.n('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; g.l(b.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0])
    if img: i = g.n('ShaderNodeTexImage', image=img); g.l(i.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*col, 1)
    return m
M = {'oak': pbr('Oak, oiled', rough=0.46, img=OAK), 'mat': pbr('Work mat', rough=0.86, img=GRID), 'steel': pbr('Powder-coated steel', (0.035, 0.039, 0.044), 0.55, 0.25), 'unit': pbr('Drawer enamel', (0.40, 0.40, 0.385), 0.5), 'alu': pbr('Brushed aluminium', (0.60, 0.61, 0.62), 0.32, 1.0), 'rubber': pbr('Rubber foot', (0.02, 0.02, 0.021), 0.9), 'floor': pbr('Floor', (0.060, 0.064, 0.069), 0.85)}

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

# ---------- texture coordinates in real size, so one oak image serves every wooden face ----------
for o in objs:
    me = o.data; uv = me.uv_layers.new(name='UVMap'); mk = me.materials[0].name; sx, sy = (0.1, 0.1) if mk == 'Work mat' else (L, W); dz = 0.31 if o.name == 'Shelf' else 0.0
    for p in me.polygons:
        n = p.normal; a = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; u, v = (c.x, c.y) if a == 2 else (c.x, c.z * 1.0 + 0.2) if a == 1 else (c.y + 0.4, c.z * 1.0 + 0.2); uv.data[li].uv = ((u + dz) / sx + (0.5 if sx == L else 0), (v + dz) / sy + (0.5 if sx == L else 0))
# ---------- baked shade ----------
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, floor)); FL = bpy.context.object; FL.name = 'Floor'; FL.data.materials.append(M['floor']); S.world = bpy.data.worlds.new('W'); S.world.light_settings.distance = 0.7
S.cycles.samples = 96; S.render.bake.target = 'VERTEX_COLORS'
for o in objs:
    a = o.data.color_attributes.new('Shade', 'BYTE_COLOR', 'CORNER'); o.data.color_attributes.active_color = a; o.data.color_attributes.render_color_index = 0; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    for d in a.data: k = max(0.0, min(1.0, d.color[0])) ** 1.25; k = 0.10 + 0.90 * k; d.color = (k, k, k, 1)
S.render.bake.target = 'IMAGE_TEXTURES'; fi = bpy.data.images.new('floor', 512, 512); t = M['floor'].node_tree; fn = t.nodes.new('ShaderNodeTexImage'); fn.image = fi; t.nodes.active = fn; bpy.ops.object.select_all(action='DESELECT'); FL.select_set(True); bpy.context.view_layer.objects.active = FL; S.cycles.samples = 256; S.render.bake.margin = 0; bpy.ops.object.bake(type='AO')
px = list(fi.pixels)
for i in range(0, len(px), 4): k = px[i]; px[i], px[i + 1], px[i + 2] = 0.075 * k, 0.080 * k, 0.086 * k
fi.pixels = px; fi.filepath_raw = os.path.join(TMP, 'floor.png'); fi.file_format = 'PNG'; fi.save(); fi.pack(); t.links.new(fn.outputs[0], [n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'][0].inputs['Base Color'])

# ---------- join by material: one draw call each ----------
by = {}
for o in objs: by.setdefault(o.data.materials[0].name, []).append(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'workbench.blend'), compress=True)
if '--preview' in sys.argv:
    def area(p, s, e, c=(1, 1, 1)): d = bpy.data.lights.new('A', 'AREA'); d.energy = e; d.size = s; d.color = c; o = bpy.data.objects.new('A', d); o.location = p; o.rotation_euler = (Vector((0, 0, -0.2)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    area((-1.4, -1.8, 2.2), 1.6, 95, (1, 0.96, 0.9)); area((2.2, 1.4, 1.6), 1.2, 38, (0.88, 0.94, 1)); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (0.09, 0.1, 0.11, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = 1.2
    cd = bpy.data.cameras.new('C'); cd.lens = 42; cam = bpy.data.objects.new('C', cd); cam.location = (-2.05, -2.75, 1.15); cam.rotation_euler = (Vector((0.02, 0, -0.42)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(cam); S.camera = cam; S.render.resolution_x, S.render.resolution_y = 1280, 760; S.cycles.samples = 64; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.render.filepath = os.path.join(HERE, 'workbench-preview.png'); bpy.ops.render.render(write_still=True)
for n, l in by.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in l: o.select_set(True)
    bpy.context.view_layer.objects.active = l[0]; bpy.ops.object.join(); l[0].name = n
bpy.ops.object.select_all(action='DESELECT')
for o in [l[0] for l in by.values()] + [FL]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_image_quality=84, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_animations=False, export_cameras=False, export_lights=False)
print('triangles', sum(sum(len(p.vertices) - 2 for p in l[0].data.polygons) for l in by.values()), 'materials', len(by) + 1, 'bytes', os.path.getsize(OUT))
