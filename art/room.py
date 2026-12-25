"""Renders the workshop that surrounds the bench, as seen from the work mat, for lighting and reflections.
Original scene, no outside files. Run after workbench.py:  .wbtools/blender/bin/python art/room.py [samples]   or   blender -b -P art/room.py -- [samples]
Add --gpu to draw on the graphics card, --test for a trial picture in .wbtools/, --no-render to write only the .blend.
Writes art/room.blend and src/assets/room.hdr (1024 by 512, linear light, straight ahead is the back of the bench).
The lamps, the window and the wall brightness set how bright the app looks. Changing them means checking the app's exposure again."""
import bpy, math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True; import shapes; from shapes import at
OUT = os.path.join(HERE, '..', 'src', 'assets', 'room.hdr'); num = [a for a in sys.argv[1:] if a.isdigit()]; N = int(num[-1]) if num else 1024
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'workbench.blend')); bpy.ops.preferences.addon_enable(module='cycles')
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.seed = 11; rnd = random.Random(4)
if '--gpu' in sys.argv:                            # a graphics card gives the same picture sooner
    P = bpy.context.preferences.addons['cycles'].preferences
    for k in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try: P.compute_device_type = k; P.get_devices(); ok = [d for d in P.devices if d.type == k]
        except Exception: continue
        if ok:
            for d in P.devices: d.use = d.type == k
            S.cycles.device = 'GPU'; print('drawn on', k); break
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.name.lower().startswith('floor'): bpy.data.objects.remove(o)

# ---------- materials ----------
def mat(name, c, r=0.6, metal=0.0, e=0.0, ec=None, spot=0.0, size=6.0, bump=0.0):
    """spot is how uneven the colour is, bump how uneven the surface is."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal
    if e: b.inputs['Emission Color'].default_value = (*(ec or c), 1); b.inputs['Emission Strength'].default_value = e
    if spot or bump:
        g = t.nodes.new('ShaderNodeNewGeometry'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = size; n.inputs['Detail'].default_value = 6; t.links.new(g.outputs['Position'], n.inputs['Vector']); q = t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value, q.inputs[2].default_value, q.inputs[3].default_value, q.inputs[4].default_value = 0.3, 0.7, 1 - spot, 1 + spot; t.links.new(n.outputs[0], q.inputs[0]); x = t.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = c; t.links.new(q.outputs[0], x.inputs['Scale']); t.links.new(x.outputs[0], b.inputs['Base Color'])
        if bump: u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = 0.01; t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def put(bm, m, M=None, smooth=True):
    if M is not None: bm.transform(M)
    import bmesh; bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('thing', me); S.collection.objects.link(o); me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(35))
    return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0.0): return put(shapes.rbox((x1 - x0, y1 - y0, z1 - z0), bevel, 2), m, at((x0 + x1) / 2, (y0 + y1) / 2, z0))
def cyl(x, y, z, r, h, m, M=None): return put(shapes.lathe([(r, 0), (r, h)], 32), m, M or at(x, y, z))
FL, CE, X0, X1, Y0, Y1 = -0.9, 1.75, -2.5, 2.9, -3.1, 0.62
wall, ceil, floor = mat('Wall', (0.52, 0.50, 0.47), 0.9, spot=.05, size=2.2, bump=.15), mat('Ceiling', (0.72, 0.71, 0.69), 0.95, spot=.03, size=1.5), mat('Concrete', (0.20, 0.195, 0.19), 0.55, spot=.28, size=2.6, bump=.12)
wood, dark, steel, black = mat('Shelf wood', (0.40, 0.27, 0.16), 0.55, spot=.18, size=9), mat('Dark', (0.035, 0.037, 0.04), 0.5), mat('Bright steel', (0.55, 0.56, 0.58), 0.28, 1.0), mat('Black rubber', (0.015, 0.015, 0.016), 0.65)
hues = [mat(f'Bin {i}', c, 0.45) for i, c in enumerate([(0.05, 0.16, 0.30), (0.42, 0.10, 0.05), (0.50, 0.33, 0.06), (0.10, 0.24, 0.15), (0.55, 0.54, 0.50)])]; blue, red, yellow, green, pale = hues; card = mat('Card', (0.62, 0.59, 0.52), 0.8); kraft = mat('Carton', (0.36, 0.25, 0.15), 0.85, spot=.1, size=14); glass = mat('Jar', (0.55, 0.60, 0.60), 0.08)
# Painted brick at the back, and a board with a hole every 25 mm.
back = mat('Painted brick', (0.30, 0.33, 0.35), 0.85); t = back.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); g = t.nodes.new('ShaderNodeNewGeometry'); r = t.nodes.new('ShaderNodeMapping'); r.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); k = t.nodes.new('ShaderNodeTexBrick'); t.links.new(g.outputs['Position'], r.inputs[0]); t.links.new(r.outputs[0], k.inputs['Vector'])
for i, v in (('Color1', (0.285, 0.315, 0.335, 1)), ('Color2', (0.335, 0.365, 0.385, 1)), ('Mortar', (0.235, 0.260, 0.275, 1)), ('Scale', 1.0), ('Mortar Size', 0.0055), ('Mortar Smooth', 0.4), ('Brick Width', 0.215), ('Row Height', 0.072)): k.inputs[i].default_value = v
u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 0.5; u.inputs['Distance'].default_value = 0.004; u.invert = True; t.links.new(k.outputs['Color'], b.inputs['Base Color']); t.links.new(k.outputs[1], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
peg = mat('Pegboard', (0.36, 0.29, 0.21), 0.8); t = peg.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); g = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; v.inputs['Scale'].default_value = 40; f = t.nodes.new('ShaderNodeVectorMath'); f.operation = 'FRACTION'; d = t.nodes.new('ShaderNodeVectorMath'); d.operation = 'SUBTRACT'; d.inputs[1].default_value = (.5, .5, .5); m = t.nodes.new('ShaderNodeVectorMath'); m.operation = 'MULTIPLY'; m.inputs[1].default_value = (1, 0, 1); e = t.nodes.new('ShaderNodeVectorMath'); e.operation = 'LENGTH'; c = t.nodes.new('ShaderNodeMath'); c.operation = 'GREATER_THAN'; c.inputs[1].default_value = 0.115; q = t.nodes.new('ShaderNodeMix'); q.data_type = 'RGBA'; rg = [i for i in q.inputs if i.type == 'RGBA']; rg[0].default_value = (0.03, 0.025, 0.02, 1); rg[1].default_value = (0.36, 0.29, 0.21, 1)
for a, z in ((g.outputs['Position'], v.inputs[0]), (v.outputs[0], f.inputs[0]), (f.outputs[0], d.inputs[0]), (d.outputs[0], m.inputs[0]), (m.outputs[0], e.inputs[0]), (e.outputs['Value'], c.inputs[0]), (c.outputs[0], q.inputs[0]), ([o for o in q.outputs if o.type == 'RGBA'][0], b.inputs['Base Color'])): t.links.new(a, z)

# ---------- the room ----------
box(X0, X1, Y0, Y1, FL - .1, FL, floor); box(X0, X1, Y0, Y1, CE, CE + .1, ceil); box(X0, X1, Y1, Y1 + .1, FL, CE, back); box(X0, X1, Y0 - .1, Y0, FL, CE, wall); box(X1, X1 + .1, Y0, Y1, FL, CE, wall)
# Left wall with a tall window: panes between bars give reflections a readable shape.
wy0, wy1, wz0, wz1 = -2.35, -0.25, -0.05, 1.5; box(X0 - .1, X0, Y0, wy0, FL, CE, wall); box(X0 - .1, X0, wy1, Y1, FL, CE, wall); box(X0 - .1, X0, wy0, wy1, FL, wz0, wall); box(X0 - .1, X0, wy0, wy1, wz1, CE, wall)
frame = mat('Window frame', (0.05, 0.055, 0.06), 0.4)
for i in range(4): y = wy0 + (wy1 - wy0) * i / 3; box(X0 - .07, X0 - .02, y - .022, y + .022, wz0, wz1, frame, .003)
for i in range(3): z = wz0 + (wz1 - wz0) * i / 2; box(X0 - .07, X0 - .02, wy0, wy1, z - .022, z + .022, frame, .003)
box(X0 - .02, X0 + .13, wy0 - .05, wy1 + .05, wz0 - .035, wz0, wood, .004)
sky = mat('Sky', (0, 0, 0), 1, 0, 9.5, (0.80, 0.90, 1.0)); t = sky.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); g = t.nodes.new('ShaderNodeNewGeometry'); x = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0.0, (0.52, 0.58, 0.60, 1); r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = 1.0, (0.93, 1.05, 1.18, 1); n = r.color_ramp.elements.new(0.38); n.color = (0.80, 0.88, 0.94, 1); q = t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value, q.inputs[2].default_value = wz0 - .3, wz1 + .3
for a, z in ((g.outputs['Position'], x.inputs[0]), (x.outputs[2], q.inputs[0]), (q.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs['Emission Color'])): t.links.new(a, z)
box(X0 - .32, X0 - .3, wy0 - .3, wy1 + .3, wz0 - .3, wz1 + .3, sky)
# Work light over the bench, a warm lamp to the right, and a soft ceiling panel behind the person.
box(-.62, .62, -.02, .10, .98, 1.03, dark, .006); box(-.60, .60, .0, .08, .975, .981, mat('Bench light', (0, 0, 0), 1, 0, 34, (1.0, 0.95, 0.88)))
for x in (-.5, .5): put(shapes.tube([(x, .04, 1.03), (x, .04, CE)], .0015, 6, 0), steel)
put(shapes.tube([(.60, .06, 1.02), (.70, .10, 1.10), (.74, .30, 1.42), (.74, .575, 1.62), (.74, .595, 1.70)], .004, 8, 8), black)
box(-.72, .92, -2.02, -1.23, CE - .028, CE, frame, .003); box(-.7, .9, -2.0, -1.25, CE - .03, CE - .02, mat('Ceiling panel', (0, 0, 0), 1, 0, 7.5, (1.0, 0.97, 0.93)))
put(shapes.lathe([(.07, 0), (.055, .14)], 40), mat('Lamp shade', (0, 0, 0), 1, 0, 16, (1.0, 0.72, 0.42)), at(1.75, -.35, .34)); cyl(1.75, -.35, FL, .012, 1.24, dark); put(shapes.lathe([(0, 0), (.13, 0), (.13, .012), (.02, .025), (.012, .04)], 40), dark, at(1.75, -.35, FL))
# A pipe and a socket line on the wall.
put(shapes.tube([(-1.62, Y1 - .02, CE), (-1.62, Y1 - .02, .12)], .011, 12, 0), steel); put(shapes.tube([(-1.62, Y1 - .02, .92), (X0 + .4, Y1 - .02, .92)], .011, 12, 0), steel); box(-1.67, -1.57, Y1 - .055, Y1, .02, .13, pale, .006); box(1.05, 1.13, Y1 - .035, Y1, .30, .42, pale, .006); put(shapes.tube([(1.09, Y1 - .02, .42), (1.09, Y1 - .02, CE)], .009, 12, 0), steel)

# ---------- hand tools on the board, each hung from a hook ----------
box(-.95, .95, Y1 - .03, Y1, .12, .82, peg, .002); YB = Y1 - .034; rack = lambda x, z, rz=0: at(x, YB, z, 0, 0, 90) @ at(0, 0, 0, rz)          # x to the right, y up, z towards the person
def hook(x, z): put(shapes.tube([(x, Y1 - .03, z), (x, Y1 - .062, z - .004), (x, Y1 - .066, z + .010)], .0022, 6, 4), steel)
def spanner(x, L_, w):                             # open end above, ring below
    M = rack(x, .74 - L_); a = [(-w * .28, .035), (w * .28, .035), (w * .30, L_ - w * 1.1), (w * .95, L_ - w * .4), (w * .85, L_ + w * .55), (w * .42, L_ + w * .75), (w * .40, L_ + w * .02), (-w * .40, L_ + w * .02), (-w * .42, L_ + w * .75), (-w * .85, L_ + w * .55), (-w * .95, L_ - w * .4), (-w * .30, L_ - w * 1.1)]; put(shapes.plate(a, .005, .001), steel, M); put(shapes.lathe([(w * .45, 0), (w * .85, 0), (w * .85, .007), (w * .45, .007), (w * .45, 0.0001)], 20), steel, M @ at(0, .022, -.001)); hook(x, .752)
for i in range(7): spanner(-.885 + i * .052, .105 + i * .0155, .0085 + i * .0012)
def driver(x, L_, m, r=.013): M = rack(x, .735) @ at(0, 0, .016, 0, 0, 90); put(shapes.lathe([(0, -.002), (r * .8, 0), (r, .012), (r, .075), (r * .72, .088), (r * .95, .100), (r * .5, .106)], 14), m, M); put(shapes.lathe([(r * .30, .104), (r * .30, L_), (r * .22, L_ + .006), (0, L_ + .006)], 10), steel, M); hook(x + .018, .70)
for i, (l, m) in enumerate(((.20, red), (.24, red), (.17, yellow), (.28, blue), (.22, dark))): driver(-.475 + i * .05, l, m)
def grips(x, m, nose):
    M = rack(x, .56)
    for q in (1, -1): put(shapes.plate([(0, q * .001), (nose * .35 * q * 0 + q * .012, .010), (q * .013, .030), (q * .004, .030 + nose), (0, .030 + nose)][::q], .010, .001), dark, M); put(shapes.tube([(-q * .004, 0, .005), (-q * .014, -.03, .005), (-q * .022, -.07, .005), (-q * .018, -.12, .005)], lambda t: .0055 + .002 * math.sin(math.pi * t), 10, 6), m, M)
    put(shapes.lathe([(.007, 0), (.007, .013), (0, .014)], 14), steel, M @ at(0, .012, 0)); hook(x - .016, .55); hook(x + .016, .55)
grips(-.180, red, .050); grips(-.105, blue, .028); grips(-.030, yellow, .070)
M = rack(.075, .42); put(shapes.tube([(0, .0, .012), (0, .10, .012), (0, .24, .012)], lambda t: .0135 - .003 * math.sin(math.pi * t), 12, 6), wood, M); put(shapes.rbox((.030, .026, .026), .004, 2), dark, M @ at(-.012, .255, -.001)); put(shapes.lathe([(.0145, 0), (.0145, .030), (.011, .034), (0, .034)], 20), steel, M @ at(.004, .268, .012, 0, 90)); put(shapes.plate([(-.026, .245), (-.026, .262), (-.075, .243), (-.072, .238)], .014, .002), steel, M @ at(0, .006, .005)); hook(.058, .655); hook(.092, .655)          # hammer
M = rack(.300, .60); put(shapes.plate([(-.14, 0), (.17, .030), (.17, .072), (-.14, .098)], .0012, 0), steel, M); put(shapes.plate([(-.235, .015), (-.215, -.012), (-.150, -.004), (-.128, .04), (-.135, .105), (-.205, .112), (-.232, .085)], .020, .005), wood, M @ at(0, 0, -.009)); hook(.12, .665)          # hand saw
M = rack(.560, .50); put(shapes.plate([(0, 0), (.022, 0), (.022, .20), (0, .20)], .012, .002), wood, M); put(shapes.plate([(.022, .160), (.190, .160), (.190, .195), (.022, .195)], .002, .0003), steel, M @ at(0, 0, .005)); hook(.571, .705)          # try square
M = rack(.840, .67); put(shapes.lathe([(.026, 0), (.055, 0), (.055, .024), (.026, .024), (.026, .0001)], 32), blue, M); put(shapes.lathe([(.026, 0), (.048, 0), (.048, .018), (.026, .018), (.026, .0001)], 32), black, M @ at(0, -.115, 0)); hook(.840, .692); hook(.840, .577)          # tape
for k, (x, m) in enumerate(((.660, black), (.745, red), (-.80, yellow), (-.68, blue))):          # loops of test lead
    z = .40 if k > 1 else .36; hook(x, z + .005); put(shapes.tube([(x + (.020 + .010 * math.sin(i * .9)) * math.sin(i * .5236), YB - .012 - .0016 * (i // 12), z - .085 + .085 * math.cos(i * .5236) - .010 * math.sin(i * .7) ** 2) for i in range(49)], .0024, 6, 3), m)
M = rack(-.42, .20); put(shapes.rbox((.090, .185, .040), .010, 3), yellow, M @ at(0, .09, 0)); put(shapes.rbox((.070, .050, .002), .002, 1), mat('Meter glass', (.18, .22, .17), .15), M @ at(0, .145, .040)); put(shapes.lathe([(.024, 0), (.022, .009), (0, .009)], 28), dark, M @ at(0, .075, .040)); hook(-.42, .39)          # meter
for i, r in enumerate((.034, .040, .030, .036)): x = -.24 + i * .095; put(shapes.lathe([(r, 0), (r, .004), (.012, .004), (.012, .040), (r, .040), (r, .044), (0, .044)], 28), pale if i % 2 else dark, rack(x, .235)); put(shapes.lathe([(.012, .0045), (r * .82, .0045), (r * .82, .0395), (.012, .0395)], 28), (red, green, blue, yellow)[i], rack(x, .235))          # reels of wire

# ---------- two shelves over the board ----------
def bin_(x, y, z, w, d, h, m, full=True):
    put(shapes.tray(w, d, h, .003, .5, .004), m, at(x, y, z)); box(x - w * .28, x + w * .28, y - d / 2 - .0012, y - d / 2 + .0015, z + h * .10, z + h * .34, card)
    if full:
        for _ in range(5): a, s = rnd.uniform(0, 90), rnd.uniform(.012, .03); put(shapes.rbox((s, s * 1.3, s * .7), .001, 1), rnd.choice([steel, dark, pale, kraft]), at(x + rnd.uniform(-w * .3, w * .3), y + rnd.uniform(-d * .25, d * .3), z + h * .38, a, rnd.uniform(-25, 25)))
for z in (1.0, 1.36):
    box(-1.5, 1.5, Y1 - .28, Y1, z, z + .025, wood, .003)
    for x in (-1.40, -.47, .47, 1.40): box(x - .012, x + .012, Y1 - .25, Y1 - .002, z - .012, z, dark, .002); box(x - .012, x + .012, Y1 - .012, Y1 - .002, z - .19, z, dark, .002); put(shapes.tube([(x, Y1 - .235, z - .010), (x, Y1 - .012, z - .18)], .006, 8, 0), dark)
    x, zt = -1.44, z + .026
    while x < 1.34:
        k = rnd.random(); w = rnd.uniform(.10, .13)
        if k < .52:
            m = rnd.choice(hues); n = rnd.choice((1, 2, 3))
            for i in range(n):
                if x + w > 1.47: break
                bin_(x + w / 2, Y1 - .15, zt, w - .004, .20, .085, m); bin_(x + w / 2, Y1 - .15, zt + .087, w - .004, .20, .085, m) if rnd.random() < .7 else None; x += w
        elif k < .74: w = rnd.uniform(.16, .26); h = rnd.uniform(.11, .20); put(shapes.rbox((w, .20, h), .002, 1), kraft, at(x + w / 2, Y1 - .145, zt, rnd.uniform(-3, 3))); box(x + w / 2 - .02, x + w / 2 + .02, Y1 - .252, Y1 - .2495, zt + h * .25, zt + h * .6, card); x += w
        elif k < .90:
            for i in range(rnd.choice((2, 3))): r = .036; h = rnd.uniform(.09, .13); put(shapes.lathe([(0, 0), (r, 0), (r, h), (r * .8, h + .010)], 24), glass, at(x + r, Y1 - .17, zt)); put(shapes.lathe([(r * .86, 0), (r * .86, .016), (0, .016)], 24), rnd.choice((red, steel, dark)), at(x + r, Y1 - .17, zt + h + .006)); x += r * 2 + .008
        else:
            for i in range(4): w = rnd.uniform(.022, .042); box(x, x + w - .001, Y1 - .235, Y1 - .035, zt, zt + rnd.uniform(.19, .25), rnd.choice(hues + [dark]), .002); x += w
        x += rnd.uniform(.012, .05)

# ---------- behind the person: drawers, a stool, a rack, a door, a clock ----------
box(1.95, 2.85, -2.7, -1.6, FL, .35, mat('Cabinet', (0.09, 0.12, 0.14), 0.4), .01); box(1.93, 2.87, -2.72, -1.58, .35, .375, wood, .004); front = mat('Drawer front', (0.13, 0.17, 0.19), 0.35)
for i in range(4): box(1.932, 1.952, -2.66, -1.64, FL + .06 + i * .3, FL + .33 + i * .3, front, .005); put(shapes.tube([(1.935, -2.32, FL + .28 + i * .3), (1.905, -2.31, FL + .28 + i * .3), (1.905, -1.99, FL + .28 + i * .3), (1.935, -1.98, FL + .28 + i * .3)], .006, 10, 0), steel); box(1.929, 1.933, -1.86, -1.74, FL + .24 + i * .3, FL + .30 + i * .3, card)
put(shapes.rbox((.34, .22, .20), .012, 3), green, at(2.35, -2.35, .375, 78)); put(shapes.tube([(2.32, -2.44, .575), (2.32, -2.42, .62), (2.38, -2.28, .62), (2.38, -2.26, .575)], .008, 10, 5), dark); put(shapes.lathe([(0, 0), (.055, 0), (.050, .13), (.052, .135), (.046, .135), (.048, .01), (0, .01)], 28), pale, at(2.12, -1.85, .375))
put(shapes.lathe([(0, 0), (.15, 0), (.172, .012), (.172, .035), (.160, .050), (0, .052)], 40), wood, at(.5, -1.15, -.24)); cyl(.5, -1.15, FL + .30, .024, .36, steel); put(shapes.lathe([(.115, 0), (.125, 0), (.125, .012), (.115, .012), (.115, .0001)], 40), steel, at(.5, -1.15, FL + .26))
for a in range(5): q = a * 72 + 18; c, s = math.cos(math.radians(q)), math.sin(math.radians(q)); put(shapes.tube([(.5, -1.15, FL + .33), (.5 + c * .12, -1.15 + s * .12, FL + .28), (.5 + c * .25, -1.15 + s * .25, FL + .012)], .012, 10, 5), dark)
rk = mat('Rack', (0.16, 0.17, 0.18), 0.45, .3)
for x in (-1.7, -.5):
    for y in (Y0 + .03, Y0 + .40): box(x - .018, x + .018, y - .018, y + .018, FL, 1.15, rk, .002)
for i in range(5):
    z = FL + .10 + i * .46; box(-1.72, -.48, Y0 + .01, Y0 + .42, z, z + .03, rk, .002); x = -1.64
    while x < -.72 and i < 4: w = rnd.uniform(.22, .34); w = min(w, -.54 - x); m = rnd.choice([blue, green, kraft, pale, kraft]); h = rnd.uniform(.18, .32); put(shapes.rbox((w - .015, .34, h), .008, 2), m, at(x + w / 2, Y0 + .22, z + .03)); box(x + w * .3, x + w * .6, Y0 + .388, Y0 + .3915, z + .03 + h * .3, z + .03 + h * .55, card); x += w + .02
door = mat('Door', (0.16, 0.21, 0.23), 0.5); box(.75, 1.60, Y0, Y0 + .035, FL, 1.12, door, .004); box(.70, .75, Y0, Y0 + .05, FL, 1.17, pale, .003); box(1.60, 1.65, Y0, Y0 + .05, FL, 1.17, pale, .003); box(.70, 1.65, Y0, Y0 + .05, 1.12, 1.17, pale, .003); put(shapes.tube([(.84, Y0 + .035, .10), (.84, Y0 + .085, .10), (.95, Y0 + .085, .10)], .009, 10, 0), steel)
put(shapes.lathe([(0, 0), (.13, 0), (.13, .03), (.122, .034), (.120, .012), (0, .012)], 48), dark, at(.15, Y0, 1.25, 0, 0, -90)); put(shapes.lathe([(.119, 0), (.119, .002), (0, .002)], 48), card, at(.15, Y0 + .012, 1.25, 0, 0, -90)); box(.146, .154, Y0 + .015, Y0 + .018, 1.25, 1.335, black); put(shapes.rbox((.007, .003, .060), 0, 1), black, at(.15, Y0 + .019, 1.25, 0, 118))
box(2.2, 2.75, Y1 - .5, Y1 - .05, FL, -.2, kraft, .004); box(2.25, 2.70, Y1 - .46, Y1 - .08, -.2, .12, kraft, .004)

# ---------- picture ----------
W = S.world or bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = 0
bpy.ops.object.camera_add(location=(0, -.02, .16), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; S.camera = c; c.data.type = 'PANO'
try: c.data.panorama_type = 'EQUIRECTANGULAR'
except Exception: c.data.cycles.panorama_type = 'EQUIRECTANGULAR'
R = S.render; R.resolution_x, R.resolution_y, R.resolution_percentage = 1024, 512, 100; S.cycles.samples = N; S.cycles.adaptive_threshold = 0.004; S.cycles.use_denoising = True; S.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; S.cycles.max_bounces = 10; S.cycles.diffuse_bounces = 6; S.cycles.sample_clamp_indirect = 8; S.view_settings.view_transform = 'Raw'
R.image_settings.file_format = 'HDR'; R.image_settings.color_mode = 'RGB'
if '--test' in sys.argv: OUT = os.path.join(HERE, '..', '.wbtools', 'bench', 'room-test.hdr')
else: shapes.save(os.path.join(HERE, 'room.blend'))
if '--no-render' in sys.argv: sys.exit()
R.filepath = OUT; bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(OUT); px = im.pixels[:]; n = len(px) // 4; lum = [0.2126 * px[4 * i] + 0.7152 * px[4 * i + 1] + 0.0722 * px[4 * i + 2] for i in range(n)]; print('ROOM', im.size[:], 'mean', sum(lum) / n, 'max', max(lum), os.path.getsize(OUT))
