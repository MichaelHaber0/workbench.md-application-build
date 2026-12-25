"""Small shape builders shared by workbench.py and room.py. Each returns a mesh in metres, standing on z = 0. Original code, no outside files."""
import bpy, bmesh, math
from mathutils import Matrix, Vector
def at(x, y, z=0.0, rz=0.0, ry=0.0, rx=0.0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X')
def soften(bm, r, seg=1, ang=0.7):
    if r: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > ang], offset=r, segments=seg, profile=0.5, affect='EDGES')
    return bm
def rbox(s, r=0.002, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], (v.co.z + 0.5) * s[2]))
    return soften(bm, r, seg)
def lathe(prof, n=16):
    """Turns a line of (radius, height) points round the z axis."""
    bm = bmesh.new(); rings = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] if r > 1e-6 else [bm.verts.new((0, 0, z))] for r, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            q = [a[i % len(a)], a[(i + 1) % len(a)], b[(i + 1) % len(b)], b[i % len(b)]]; q = [v for k, v in enumerate(q) if v not in q[:k]]
            if len(q) > 2: bm.faces.new(q)
    for r in (rings[0], rings[-1]):
        if len(r) > 1: bm.faces.new(r)
    return bm
def plate(pts, h, r=0.0006):
    """A flat outline with thickness h."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in e['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, h)); return soften(bm, r)
def curve(pts, k=8):
    """A smooth line through the points, k steps between two of them."""
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for i in range(k): t = i / k; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]
def tube(pts, r, n=8, k=8, bend=0.0):
    """A round cable along the points. r is a radius, or a function of the way along from 0 to 1. k = 0 keeps the points as they are. bend, in degrees, leaves out rings where the cable runs straight."""
    C = curve(pts, k) if k else [Vector(p) for p in pts]
    if bend:
        K = [C[0]]
        for a, b in zip(C[1:-1], C[2:]):
            if (a - K[-1]).length > 1e-6 and (len(K) == 1 or (a - K[-1]).angle(b - a, 0) > math.radians(bend) or (a - K[-1]).angle(K[-1] - K[-2], 0) > math.radians(bend)): K.append(a)
        C = K + [C[-1]]
    bm = bmesh.new(); up = Vector((0, 0, 1)); rings = []
    for i, p in enumerate(C):
        t = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized(); up = up - t * up.dot(t); up = (up if up.length > 1e-4 else t.orthogonal()).normalized(); w = t.cross(up); q = r(i / (len(C) - 1)) if callable(r) else r; rings.append([bm.verts.new(p + (up * math.cos(2 * math.pi * j / n) + w * math.sin(2 * math.pi * j / n)) * q) for j in range(n)])
    for a, b in zip(rings, rings[1:]):
        for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); return bm
def tray(w, d, h, t, lip=1.0, taper=0.0):
    """An open box with real wall thickness. lip lowers the front wall, taper narrows the foot."""
    bm = bmesh.new(); o = lambda z, i: [bm.verts.new((sx * (w / 2 - i - taper * (1 - z / h)), sy * (d / 2 - i - taper * (1 - z / h)), z if sy > 0 or z < h * 0.5 else z * lip)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; a, b, c, e = o(0, 0), o(h, 0), o(h, t), o(t, t); q = lambda u, v: [bm.faces.new((u[i], u[(i + 1) % 4], v[(i + 1) % 4], v[i])) for i in range(4)]; bm.faces.new(a); q(a, b); q(b, c); q(c, e); bm.faces.new(e); return soften(bm, min(0.0012, t * 0.4))
def save(f):
    """Saves the scene without any folder path of this computer: no window state, no picture paths, no notes in rendered pictures. The project is public."""
    for i in bpy.data.images:
        for q in i.packed_files: q.filepath = '_' * 1000; q.filepath = '//' + i.name          # the long line first: Blender keeps the end of an older, longer path
        if i.packed_file: i.filepath_raw = '_' * 1000; i.filepath_raw = '//' + i.name
    for s in bpy.data.scenes:
        s.render.filepath = '//'
        for k in dir(s.render):
            if k.startswith('use_stamp'): setattr(s.render, k, False)
    bpy.data.libraries.write(f, set(bpy.data.scenes), path_remap='NONE', fake_user=False, compress=True)
