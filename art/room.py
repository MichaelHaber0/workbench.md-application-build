"""Renders the workshop that surrounds the bench, as seen from the work mat, for lighting and reflections.
Original scene, no outside files. Run after workbench.py:  .wbtools/blender/bin/python art/room.py [samples]
Writes art/room.blend and src/assets/room.hdr (1024 by 512, linear light, straight ahead is the back of the bench)."""
import bpy, math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'src', 'assets', 'room.hdr'); N = int(sys.argv[1]) if len(sys.argv) > 1 else 384
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'workbench.blend')); bpy.ops.preferences.addon_enable(module='cycles')
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.seed = 11; random.seed(4)
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.name.lower().startswith('floor'): bpy.data.objects.remove(o)
def mat(name, c, r=0.6, metal=0.0, e=0.0, ec=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal
    if e: b.inputs['Emission Color'].default_value = (*(ec or c), 1); b.inputs['Emission Strength'].default_value = e
    return m
def box(x0, x1, y0, y1, z0, z1, m, bevel=0.0, name='box'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); o.name = name; bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.append(m)
    if bevel: d = o.modifiers.new('b', 'BEVEL'); d.width = bevel; d.segments = 2
    return o
def cyl(x, y, z, r, h, m): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=(x, y, z + h / 2), vertices=32); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
FL, CE, X0, X1, Y0, Y1 = -0.9, 1.75, -2.5, 2.9, -3.1, 0.62
wall, back, ceil, floor = mat('Wall', (0.52, 0.50, 0.47), 0.9), mat('Back wall', (0.30, 0.33, 0.35), 0.9), mat('Ceiling', (0.72, 0.71, 0.69), 0.95), mat('Concrete', (0.20, 0.195, 0.19), 0.55)
peg, wood, dark, steel = mat('Pegboard', (0.36, 0.29, 0.21), 0.8), mat('Shelf wood', (0.40, 0.27, 0.16), 0.55), mat('Dark', (0.035, 0.037, 0.04), 0.5), mat('Tool steel', (0.55, 0.56, 0.58), 0.28, 1.0)
hues = [mat(f'Bin {i}', c, 0.45) for i, c in enumerate([(0.05, 0.16, 0.30), (0.42, 0.10, 0.05), (0.50, 0.33, 0.06), (0.10, 0.24, 0.15), (0.55, 0.54, 0.50)])]
box(X0, X1, Y0, Y1, FL - .1, FL, floor); box(X0, X1, Y0, Y1, CE, CE + .1, ceil); box(X0, X1, Y1, Y1 + .1, FL, CE, back); box(X0, X1, Y0 - .1, Y0, FL, CE, wall); box(X1, X1 + .1, Y0, Y1, FL, CE, wall)
# Left wall with a tall window: panes between bars give reflections a readable shape.
wy0, wy1, wz0, wz1 = -2.35, -0.25, -0.05, 1.5; box(X0 - .1, X0, Y0, wy0, FL, CE, wall); box(X0 - .1, X0, wy1, Y1, FL, CE, wall); box(X0 - .1, X0, wy0, wy1, FL, wz0, wall); box(X0 - .1, X0, wy0, wy1, wz1, CE, wall)
frame = mat('Window frame', (0.05, 0.055, 0.06), 0.4)
for i in range(4): y = wy0 + (wy1 - wy0) * i / 3; box(X0 - .07, X0 - .02, y - .022, y + .022, wz0, wz1, frame)
for i in range(3): z = wz0 + (wz1 - wz0) * i / 2; box(X0 - .07, X0 - .02, wy0, wy1, z - .022, z + .022, frame)
sky = mat('Sky', (0, 0, 0), 1, 0, 9.5, (0.80, 0.90, 1.0)); box(X0 - .32, X0 - .3, wy0 - .3, wy1 + .3, wz0 - .3, wz1 + .3, sky)
# Work light over the bench, a warm lamp to the right, and a soft ceiling panel behind the person.
box(-.62, .62, -.02, .10, .98, 1.03, dark, .006); box(-.60, .60, .0, .08, .975, .981, mat('Bench light', (0, 0, 0), 1, 0, 34, (1.0, 0.95, 0.88)))
box(-.7, .9, -2.0, -1.25, CE - .03, CE - .02, mat('Ceiling panel', (0, 0, 0), 1, 0, 7.5, (1.0, 0.97, 0.93)))
cyl(1.75, -.35, .34, .07, .14, mat('Lamp shade', (0, 0, 0), 1, 0, 16, (1.0, 0.72, 0.42))); cyl(1.75, -.35, FL, .02, 1.24, dark)
# Pegboard with hand tools, shelves with bins, cabinet and a stool.
box(-.95, .95, Y1 - .03, Y1, .12, .82, peg)
for i in range(15): x = -.86 + i * .122; h = random.uniform(.12, .30); box(x - .006, x + .006, Y1 - .055, Y1 - .035, .74 - h, .74, steel, .002); box(x - .013, x + .013, Y1 - .062, Y1 - .032, .74 - h * .42, .755, random.choice(hues + [dark]), .004)
for z in (1.0, 1.36):
    box(-1.5, 1.5, Y1 - .28, Y1, z, z + .025, wood, .003); x = -1.45
    while x < 1.3: w = random.uniform(.10, .24); box(x, x + w, Y1 - .25, Y1 - .04, z + .026, z + .026 + random.uniform(.09, .24), random.choice(hues), .006); x += w + random.uniform(.015, .07)
box(1.95, 2.85, -2.7, -1.6, FL, .35, mat('Cabinet', (0.09, 0.12, 0.14), 0.4), .01)
for i in range(4): box(1.935, 1.95, -2.66, -1.64, FL + .06 + i * .3, FL + .33 + i * .3, mat(f'Drawer {i}', (0.13, 0.17, 0.19), 0.35), .004); box(1.915, 1.935, -2.3, -2.0, FL + .27 + i * .3, FL + .285 + i * .3, steel)
cyl(.5, -1.15, -.24, .17, .05, dark); cyl(.5, -1.15, FL, .025, .66, steel)
box(-1.7, -.5, Y0, Y0 + .35, FL, 1.1, wood, .01)
for i in range(4): box(-1.66, -.54, Y0 + .3, Y0 + .36, FL + .1 + i * .48, FL + .5 + i * .48, random.choice(hues), .01)
W = S.world or bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = 0
bpy.ops.object.camera_add(location=(0, -.02, .16), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; S.camera = c; c.data.type = 'PANO'
try: c.data.panorama_type = 'EQUIRECTANGULAR'
except Exception: c.data.cycles.panorama_type = 'EQUIRECTANGULAR'
R = S.render; R.resolution_x, R.resolution_y, R.resolution_percentage = 1024, 512, 100; S.cycles.samples = N; S.cycles.use_denoising = True; S.cycles.max_bounces = 8; S.cycles.sample_clamp_indirect = 8; S.view_settings.view_transform = 'Raw'
R.image_settings.file_format = 'HDR'; R.image_settings.color_mode = 'RGB'; R.filepath = OUT; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'room.blend'), compress=True); bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(OUT); px = im.pixels[:]; n = len(px) // 4; lum = [0.2126 * px[4 * i] + 0.7152 * px[4 * i + 1] + 0.0722 * px[4 * i + 2] for i in range(n)]; print('ROOM', im.size[:], 'mean', sum(lum) / n, 'max', max(lum), os.path.getsize(OUT))
