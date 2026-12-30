"""The ten badges of the levels, each from better stuff than the one before: wood, clay, copper, iron, bronze, silver, wings, gold, emerald, diamond.
blender -b --python-exit-code 1 -P art/medals.py -- [levels, like 1,2,3] [frames] [pixels]
Leaves .art/medal/<level>-<frame>.png: the badge turning a little from left to right. art/medals.ts makes the pictures of the game from them."""
import bpy, math, os, sys, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, '.art', 'medal'); os.makedirs(OUT, exist_ok=True)
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WHICH = [int(n) for n in ARG[0].split(',')] if ARG else list(range(1, 11)); FRAMES = int(ARG[1]) if len(ARG) > 1 else 16; SIZE = int(ARG[2]) if len(ARG) > 2 else 256
TAU = math.tau

# ---- what they are made of ----
def lin(h): return tuple(((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in (int(h[i:i + 2], 16) for i in (1, 3, 5))) + (1,)
def mat(name, color, metal=0.0, rough=0.4, other=None, scale=6, stretch=(1, 1, 1), bump=0.0, bumps=30, coat=0.0, glow=0.0, glass=0.0, ior=1.5, spread=(0.35, 0.65)):
    """color goes over into other in clouds of this scale; bump: how rough to the touch"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; S = b.inputs
    S['Base Color'].default_value = lin(color); S['Metallic'].default_value = metal; S['Roughness'].default_value = rough; S['Coat Weight'].default_value = coat; S['Coat Roughness'].default_value = 0.05; S['Transmission Weight'].default_value = glass; S['IOR'].default_value = ior
    if glow: S['Emission Color'].default_value = lin(color); S['Emission Strength'].default_value = glow
    at = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; t.links.new(at.outputs['Object'], mp.inputs[0])
    if other:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; n.inputs['Distortion'].default_value = 0.6; r = t.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].color = lin(color); r.color_ramp.elements[1].color = lin(other); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = spread
        t.links.new(mp.outputs[0], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], S['Base Color'])
    if bump:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bumps; n.inputs['Detail'].default_value = 4; k = t.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = 0.03
        t.links.new(mp.outputs[0], n.inputs['Vector']); t.links.new(n.outputs[0], k.inputs['Height']); t.links.new(k.outputs[0], S['Normal'])
    return m
def hammered(m, scale=9, strength=0.5):
    """Little hollows from a hammer."""
    t = m.node_tree; v = t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale; at = t.nodes.new('ShaderNodeTexCoord'); k = t.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = strength; k.inputs['Distance'].default_value = 0.05
    t.links.new(at.outputs['Object'], v.inputs['Vector']); t.links.new(v.outputs[0], k.inputs['Height']); t.links.new(k.outputs[0], t.nodes['Principled BSDF'].inputs['Normal']); return m

# ---- shapes, all lying flat and looking up ----
parts = []
def keep(o, m, smooth=True):
    o.data.materials.append(m); parts.append(o)
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o
def plate(shapes, z, thick, m, bevel=0.03, at=(0, 0), turn=0.0, size=1.0, steps=3, inset=True):
    """A flat piece with these outlines (the ones inside others are holes), from z up, with round edges."""
    c = bpy.data.curves.new('plate', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(0.001, thick / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = steps; c.offset = -bevel if inset else 0
    for pts in shapes:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, (x, y) in zip(s.points, pts): p.co = (x * size, y * size, 0, 1)
    o = bpy.data.objects.new('plate', c); bpy.context.collection.objects.link(o); o.location = (at[0], at[1], z + thick / 2); o.rotation_euler = (0, 0, turn); return keep(o, m)
def ring(r, thick, z, m, flat=1.0, at=(0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=128, minor_segments=20, location=(at[0], at[1], z)); o = bpy.context.object; o.scale.z = flat; return keep(o, m)
def ball(x, y, z, r, m, scale=(1, 1, 1), turn=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=16, location=(x, y, z)); o = bpy.context.object; o.scale = scale; o.rotation_euler = (0, 0, turn); return keep(o, m)
def gem(x, y, z, r, m, sides=8, high=0.55, turn=0.0, long=1.0):
    """Cut like a stone: a flat table, two rows of facets, a girdle."""
    v, f = [], []; rows = [(0.55, high), (0.86, high * 0.55), (1.0, 0.0), (0.95, -0.08)]
    for j, (k, h) in enumerate(rows):
        for i in range(sides): a = TAU * (i + (j % 2) * 0.5) / sides; v.append((math.cos(a) * r * k, math.sin(a) * r * k * long, h * r))
    f.append(tuple(range(sides)))
    for j in range(3):
        for i in range(sides):
            a, b, c, d = j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + i, (j + 1) * sides + (i + 1) % sides
            if j % 2 == 0: f += [(a, c, b), (b, c, d)]
            else: f += [(a, c, d), (a, d, b)]
    me = bpy.data.meshes.new('gem'); me.from_pydata(v, [], f); o = bpy.data.objects.new('gem', me); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (0, 0, turn); me.update()
    import bmesh; k = bmesh.new(); k.from_mesh(me); bmesh.ops.recalc_face_normals(k, faces=k.faces); k.to_mesh(me); k.free()
    if isinstance(m, list):  # light falls differently into every facet
        for q in m[1:]: me.materials.append(q)
        keep(o, m[0], False); me.materials.clear(); [me.materials.append(q) for q in m]
        for p in me.polygons: p.material_index = (p.index * 5 + p.index // 3) % len(m)
        me.polygons[0].material_index = 0; return o
    return keep(o, m, False)

# ---- outlines ----
circle = lambda r, n=96, x=0, y=0: [(x + math.cos(TAU * i / n) * r, y + math.sin(TAU * i / n) * r) for i in range(n)]
star = lambda n, big, small, turn=math.pi / 2: [((big if i % 2 == 0 else small) * math.cos(turn + math.pi * i / n), (big if i % 2 == 0 else small) * math.sin(turn + math.pi * i / n)) for i in range(2 * n)]
wavy = lambda n, r, deep, m=240: [((r + deep * abs(math.sin(n * math.pi * i / m)) - deep) * math.cos(TAU * i / m), (r + deep * abs(math.sin(n * math.pi * i / m)) - deep) * math.sin(TAU * i / m)) for i in range(m)]
def cog(n, r, deep):
    out = []
    for i in range(n):
        for u, k in ((0.0, 0), (0.12, 1), (0.42, 1), (0.54, 0)): a = TAU * (i + u) / n; out.append(((r - deep + deep * k) * math.cos(a), (r - deep + deep * k) * math.sin(a)))
    return out
poly = lambda n, r, turn=0.0: [(r * math.cos(turn + TAU * i / n), r * math.sin(turn + TAU * i / n)) for i in range(n)]
def shield(w, h, n=24):
    right = [(w, h * 0.72)] + [(w * math.cos(u * math.pi / 2) ** 0.8 if u < 1 else 0, h * 0.1 - h * 1.1 * math.sin(u * math.pi / 2)) for u in (i / n for i in range(n + 1))]
    top = [(w * (1 - 2 * i / n), h * (0.72 + 0.2 * (1 - abs(1 - 2 * i / n)) ** 1.3)) for i in range(1, n)]
    return [(x, y) for x, y in right] + [(-x, y) for x, y in right[::-1][1:]] + top[::-1]
def leaf(long, wide, n=20, sharp=0.75):
    side = [(wide * math.sin(math.pi * (i / n) ** sharp), long * i / n) for i in range(n + 1)]; return side + [(-x, y) for x, y in side[::-1][1:-1]]
def heart(s, n=72): return [(s * 0.0625 * 16 * math.sin(a) ** 3, s * 0.0625 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in (TAU * i / n for i in range(n)) if abs(math.sin(a)) > 0.28]
def band(pts, w):
    """A line of this width as an outline."""
    a, b = [], []
    for i, (x, y) in enumerate(pts):
        p, q = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; dx, dy = q[0] - p[0], q[1] - p[1]; d = math.hypot(dx, dy) or 1; a.append((x - dy / d * w / 2, y + dx / d * w / 2)); b.append((x + dy / d * w / 2, y - dx / d * w / 2))
    return a + b[::-1]
def crown(w, h): return [(-w * 0.8, 0), (w * 0.8, 0), (w, h * 0.8), (w * 0.5, h * 0.42), (0, h), (-w * 0.5, h * 0.42), (-w, h * 0.8)]

def wreath(r, m, n=9, size=0.2, z=0.12, gap=0.5, grains=None):
    """Two branches from the bottom up; with grains they are ears of rice."""
    for s in (-1, 1):
        plate([band([(s * r * math.sin(gap * 0.2 + u * 2.55), -r * math.cos(gap * 0.2 + u * 2.55)) for u in (i / 30 for i in range(31))], 0.035)], z - 0.02, 0.05, m, 0.012)
        for i in range(n):
            a = 0.25 + (i / (n - 1)) * 2.3; x, y = s * r * math.sin(a), -r * math.cos(a); along = a if s > 0 else math.pi - a
            for side in (-1, 1):
                t = along + (0 if s > 0 else 0) + side * 0.55
                if grains: ball(x + math.cos(t) * size * 0.45, y + math.sin(t) * size * 0.45, z + 0.04, size * 0.5, grains, (1, 0.42, 0.42), t)
                else: plate([leaf(size * 1.15, size * 0.28)], z, 0.05, m, 0.015, (x, y), t - math.pi / 2)
def wings(m, z, size=1.0, y=0.0, rows=((7, 1.0), (6, 0.72), (4, 0.46)), x=0.5, edge=None):
    for s in (-1, 1):
        for k, (n, long) in enumerate(rows):
            for i in range(n):
                u = i / (n - 1); a = math.radians(62 - 98 * u); q = long * size * (1.0 - 0.45 * u); t = a - math.pi / 2 if s > 0 else math.pi / 2 - a
                plate([leaf(q, q * 0.13 + 0.035, sharp=1.5)], z + k * 0.05 + i * 0.008, 0.06, edge if edge and k == len(rows) - 1 else m, 0.018, (s * x, y - u * 0.16 * size), t)

# ---- the ten ----
def one():  # wood: a slice of a branch, a cup burnt into it
    bark = mat('bark', '#4a2f1c', rough=0.95, other='#2a190e', scale=9, bump=1.0, bumps=9); wood = mat('wood', '#c99058', rough=0.7, other='#8f5a2e', scale=3.2, stretch=(1, 7, 1), bump=0.35, bumps=14); burnt = mat('burnt', '#3a2010', rough=0.8, other='#23120a', bump=0.3)
    rng = random.Random(4); wob = [rng.random() * TAU for _ in range(3)]; edge = lambda r: [(r * (1 + 0.025 * math.sin(3 * a + wob[0]) + 0.014 * math.sin(7 * a + wob[1])) * math.cos(a), r * (1 + 0.025 * math.sin(3 * a + wob[0]) + 0.014 * math.sin(7 * a + wob[1])) * math.sin(a)) for a in (TAU * i / 140 for i in range(140))]
    plate([edge(1.0)], 0, 0.3, bark, 0.06); plate([edge(0.9)], 0.05, 0.3, wood, 0.02)
    for r in (0.8,): plate([edge(r), edge(r - 0.025)], 0.34, 0.03, burnt, 0.005)
    cup(0.34, burnt, burnt)
def cup(z, m, steam):
    body = [(-0.36, 0.12), (0.3, 0.12)] + [(0.3 - 0.13 * u ** 2.2, 0.12 - 0.42 * u) for u in (i / 10 for i in range(1, 11))] + [(-0.23 + 0.0 * u, -0.3) for u in (1,)] + [(-0.36 + 0.13 * (1 - u) ** 2.2, -0.3 + 0.42 * u) for u in (i / 10 for i in range(1, 10))]
    plate([body], z, 0.07, m, 0.02); plate([circle(0.17, 40, 0.34, -0.05), circle(0.1, 40, 0.34, -0.05)], z - 0.005, 0.06, m, 0.018); plate([[(-0.46, -0.38), (0.4, -0.38), (0.3, -0.45), (-0.36, -0.45)]], z, 0.06, m, 0.015)
    for k in (-0.2, -0.03, 0.14): plate([band([(k + 0.05 * math.sin(u * TAU), 0.22 + 0.34 * u) for u in (i / 24 for i in range(25))], 0.055)], z, 0.05, steam, 0.014)
def two():  # clay: a tile with a wavy edge, a glazed plane leaf
    clay = mat('clay', '#c2623a', rough=0.85, other='#9c4526', scale=5, bump=0.55, bumps=22); glaze = mat('glaze', '#1f8a86', rough=0.12, other='#0f5f6a', scale=3, coat=1); cream = mat('cream', '#f3e3c0', rough=0.25, other='#e2c894', scale=6, coat=0.8)
    plate([wavy(14, 1.0, 0.09)], 0, 0.24, clay, 0.07); plate([circle(0.8), circle(0.74)], 0.2, 0.09, cream, 0.03); plate([circle(0.72)], 0.14, 0.13, glaze, 0.03)
    for i in range(14): a = TAU * (i + 0.5) / 14; ball(0.885 * math.cos(a), 0.885 * math.sin(a), 0.23, 0.04, cream, (1, 1, 0.6))
    for k, (a, q) in enumerate(((1.75, 0.33), (-1.75, 0.33), (0.85, 0.5), (-0.85, 0.5), (0, 0.62))): plate([leaf(q, q * 0.27)], 0.25 + k * 0.006, 0.07, cream, 0.025, (0, -0.18), a)
    plate([band([(0, -0.16), (0.02, -0.4), (0.09, -0.56)], 0.06)], 0.26, 0.06, cream, 0.02)
    for a, q in ((0, 0.46), (0.85, 0.36), (-0.85, 0.36)): plate([band([(0, 0), (0, q)], 0.022)], 0.33, 0.03, glaze, 0.006, (0, -0.16), a)
def three():  # copper: a cog, a coffee bean
    cu = hammered(mat('copper', '#d9764a', 1, 0.28, other='#b5532c', scale=4)); dark = mat('patina', '#3f8f7c', 0.4, 0.6, other='#25453f', scale=6, bump=0.4); shine = mat('shine', '#f09a68', 1, 0.16); bean = mat('bean', '#4a2413', 0.25, 0.3, other='#6d3a1e', scale=5, coat=0.7)
    plate([cog(16, 1.0, 0.13)], 0, 0.22, cu, 0.03); ring(0.78, 0.055, 0.23, shine); plate([circle(0.75)], 0.14, 0.09, dark, 0.02)
    for i in range(16): a = TAU * (i + 0.27) / 16; ball(0.9 * math.cos(a), 0.9 * math.sin(a), 0.215, 0.028, shine)
    for x, y, t in ((-0.17, 0.05, 0.45), (0.27, -0.12, -0.5)):
        ball(x, y, 0.27, 0.43, bean, (0.68, 1, 0.42), t); c, s = math.cos(t), math.sin(t); pts = [(0.05 * math.sin(u * TAU), -0.36 + 0.72 * u) for u in (i / 24 for i in range(25))]
        for (u, v) in pts: h = math.sqrt(max(0, 1 - (u / 0.29) ** 2 - (v / 0.43) ** 2)) * 0.18; ball(x + u * c - v * s, y + u * s + v * c, 0.265 + h, 0.034, shine)
def four():  # iron: a shield with rivets, the mountain and the river
    iron = mat('iron', '#7d8790', 1, 0.42, other='#565f69', scale=5, bump=0.35, bumps=26); edge = mat('steel', '#b9c2ca', 1, 0.24, other='#98a2ac', scale=8); blue = mat('blue', '#1c5fae', rough=0.12, other='#154a8c', coat=1); sky = mat('sky', '#26303c', 0.6, 0.45, bump=0.3); snow = mat('snow', '#dfe8ef', 0.6, 0.3)
    plate([shield(0.88, 1.0)], 0, 0.2, edge, 0.06); plate([shield(0.76, 0.87)], 0.12, 0.12, sky, 0.02)
    plate([[(-0.7, -0.05), (-0.36, 0.42), (-0.2, 0.24), (0.08, 0.6), (0.42, 0.12), (0.52, 0.22), (0.7, -0.05)]], 0.22, 0.09, iron, 0.03); plate([[(-0.07, 0.4), (0.08, 0.61), (0.23, 0.4), (0.13, 0.44), (0.07, 0.36), (0.0, 0.45)]], 0.3, 0.035, snow, 0.012); plate([[(-0.45, 0.29), (-0.36, 0.42), (-0.27, 0.32), (-0.36, 0.34)]], 0.3, 0.03, snow, 0.01)
    for k, w in ((-0.16, 0.62), (-0.36, 0.54), (-0.56, 0.38)): plate([band([(-w + 2 * w * u, k + 0.045 * math.sin(u * TAU * 2)) for u in (i / 40 for i in range(41))], 0.115)], 0.23, 0.07, blue, 0.03)
    for x, y in ((0.79, 0.66), (0.79, 0.12), (0.6, -0.5), (0.0, -0.94), (0.0, 0.9)):
        for s in ((1, -1) if x else (1,)): ball(s * x, y, 0.2, 0.06, edge, (1, 1, 0.8))
def five():  # bronze: six sides, ears of rice
    br = hammered(mat('bronze', '#b9813a', 1, 0.27, other='#8e5a22', scale=4), 12, 0.25); hi = mat('gilt', '#e8b45c', 1, 0.18); green = mat('green', '#1d6b3c', rough=0.1, other='#124d2a', scale=3, coat=1); rice = mat('rice', '#f6dd94', 0.55, 0.28)
    plate([poly(6, 1.02, math.pi / 6)], 0, 0.22, br, 0.06); plate([poly(6, 0.86, math.pi / 6), poly(6, 0.8, math.pi / 6)], 0.2, 0.08, hi, 0.025); plate([circle(0.68)], 0.18, 0.06, green, 0.02); ring(0.69, 0.035, 0.24, hi); wreath(0.55, hi, 8, 0.17, 0.25, grains=rice)
    plate([star(5, 0.27, 0.115)], 0.25, 0.1, hi, 0.03, (0, 0.02))
    for i in range(6): a = TAU * i / 6 + math.pi / 6; ball(0.88 * math.cos(a), 0.88 * math.sin(a), 0.235, 0.05, hi)
def six():  # silver: a star of eight points over blue
    si = mat('silver', '#e6ebf0', 1, 0.16, other='#c3ccd6', scale=5); dull = hammered(mat('dull', '#aab4c0', 1, 0.33), 16, 0.35); blue = mat('royal', '#1b3fb0', rough=0.08, other='#0f2570', scale=3, coat=1); sap = mat('sapphire', '#2a6cff', 0.2, 0.04, coat=1, glow=0.12)
    plate([star(8, 1.05, 0.72)], 0, 0.12, dull, 0.03); plate([star(8, 1.0, 0.7, math.pi / 2 + math.pi / 8)], 0.07, 0.12, si, 0.035); plate([circle(0.7)], 0.15, 0.09, blue, 0.02); ring(0.7, 0.05, 0.23, si)
    for i in range(24): a = TAU * i / 24; ball(0.6 * math.cos(a), 0.6 * math.sin(a), 0.245, 0.02, si)
    for i in range(5):
        for s in (-1, 1): a = math.pi / 2 + TAU * i / 5; b = a + s * math.pi / 5; facet((0, 0, 0.42), (0.52 * math.cos(a), 0.52 * math.sin(a), 0.25), (0.215 * math.cos(b), 0.215 * math.sin(b), 0.25), si)
    gem(0, 0, 0.37, 0.13, sap, 8, 0.5)
def facet(a, b, c, m):
    me = bpy.data.meshes.new('facet'); me.from_pydata([a, b, c], [], [(0, 1, 2)]); o = bpy.data.objects.new('facet', me); bpy.context.collection.objects.link(o); return keep(o, m, False)
def seven():  # silver wings and a heart of red enamel in gold
    si = mat('silver', '#eef2f6', 1, 0.17, other='#c5ced8', scale=6); gold = mat('gold', '#ffc64a', 1, 0.17); red = mat('red', '#c4132a', rough=0.07, other='#8d0a1c', scale=2.5, coat=1); black = mat('night', '#1d1a2e', 0.3, 0.2, coat=1)
    wings(si, 0.0, 0.92, 0.16, x=0.32); plate([circle(0.6)], 0.12, 0.2, gold, 0.05); plate([circle(0.5)], 0.27, 0.08, black, 0.02); ring(0.51, 0.035, 0.34, gold)
    plate([heart(0.37)], 0.33, 0.08, gold, 0.025, (0, 0.03), inset=False); plate([heart(0.28)], 0.37, 0.12, red, 0.045, (0, 0.03), inset=False)
    for i in range(3): plate([leaf(0.42 - 0.08 * abs(i - 1), 0.09)], 0.05, 0.06, gold, 0.02, ((i - 1) * 0.2, -0.45), math.pi - (i - 1) * -0.4)
    plate([star(5, 0.17, 0.07)], 0.3, 0.1, gold, 0.03, (0, 0.62))
def sun(m, z, r0, r1, n=8, deep=0.09, turn=0.0, wide=0.36):
    """Rays that get broader outwards, each with a ridge."""
    for i in range(n):
        a = turn + TAU * i / n; w = wide * math.pi / n; p = lambda r, d, h: (r * math.cos(a + d), r * math.sin(a + d), h)
        q, A, B, C, D = p(r0, 0, z + deep), p(r0, -w * 0.6, z), p(r1, -w, z), p(r1, w, z), p(r0, w * 0.6, z); T = p(r1, 0, z + deep)
        for t in ((A, B, T), (A, T, q), (q, T, C), (q, C, D), (B, C, T)): facet(*t, m)
def eight():  # gold: the sun on red
    gold = mat('gold', '#ffbe35', 1, 0.15, other='#f0a21e', scale=4); deep = hammered(mat('old gold', '#d98f1f', 1, 0.28), 14, 0.35); red = mat('red', '#c9101f', rough=0.07, other='#93081a', scale=2.4, coat=1); ruby = mat('ruby', '#ff1f3d', 0.2, 0.04, coat=1, glow=0.15)
    plate([star(16, 1.05, 0.9)], 0, 0.16, deep, 0.035); plate([circle(0.9)], 0.1, 0.14, gold, 0.05); plate([circle(0.79)], 0.2, 0.07, red, 0.02); ring(0.8, 0.04, 0.27, gold)
    sun(gold, 0.275, 0.3, 0.75); ball(0, 0, 0.28, 0.25, gold, (1, 1, 0.55)); ring(0.26, 0.025, 0.3, deep)
    for i in range(8): a = TAU * (i + 0.5) / 8; gem(0.66 * math.cos(a), 0.66 * math.sin(a), 0.28, 0.055, ruby, 6)
def nine():  # emerald in platinum and gold, with a crown
    pt = mat('platinum', '#eef0f4', 1, 0.12, other='#cfd5de', scale=5); gold = mat('gold', '#ffc545', 1, 0.14); em = mat('emerald', '#05b565', 0.35, 0.05, other='#027a45', scale=1.6, coat=1, glow=0.1); dark = mat('deep', '#0a3324', 0.3, 0.2, coat=1)
    wreath(0.86, gold, 11, 0.22, 0.02); plate([poly(8, 0.78, math.pi / 8)], 0.02, 0.2, pt, 0.06); plate([poly(8, 0.64, math.pi / 8)], 0.18, 0.07, dark, 0.02); plate([poly(8, 0.67, math.pi / 8), poly(8, 0.6, math.pi / 8)], 0.2, 0.09, gold, 0.025)
    gem(0, 0, 0.27, 0.53, em, 8, 0.42, math.pi / 8)
    for i in range(8): a = TAU * i / 8; gem(0.665 * math.cos(a), 0.665 * math.sin(a), 0.23, 0.05, em, 6)
    crowned(gold, em, 0.7, 0.42, 0.34, 0.16)
def crowned(gold, stone, y, w, h, z):
    plate([crown(w, h)], z, 0.12, gold, 0.03, (0, y)); plate([[(-w * 0.84, 0), (w * 0.84, 0), (w * 0.84, h * 0.22), (-w * 0.84, h * 0.22)]], z + 0.05, 0.12, gold, 0.03, (0, y - 0.02))
    for x, k in ((-w, 0.8), (0, 1), (w, 0.8)): ball(x, y + h * k + 0.02, z + 0.07, 0.05, gold)
    for x in (-0.55, 0, 0.55): gem(x * w, y + h * 0.1, z + 0.165, 0.045, stone, 6)
def ten():  # everything: a diamond on violet, golden rays, wings and a crown
    gold = mat('gold', '#ffc233', 1, 0.12, other='#ffab1a', scale=4); pt = mat('white gold', '#fff3dc', 1, 0.12); violet = mat('violet', '#5a1fc4', rough=0.06, other='#2b0a78', scale=2.2, coat=1); ruby = mat('ruby', '#ff1746', 0.2, 0.04, coat=1, glow=0.25)
    ice = mat('diamond', '#f2fbff', 1, 0.02, other='#a5e2ff', scale=1.6, coat=1, glow=0.16); cut = [mat(f'cut{i}', c, 0.55, 0.03, coat=1, glow=g) for i, (c, g) in enumerate((('#c9f1ff', 0.3), ('#ffffff', 0.55), ('#5cc3f5', 0.2), ('#a9e4ff', 0.35), ('#2f8fd8', 0.15)))]
    sun(gold, -0.02, 0.5, 1.04, 16, 0.08, math.pi / 16, 0.6); wings(pt, 0.06, 0.86, 0.1, x=0.36, edge=gold); plate([wavy(16, 0.66, 0.05)], 0.16, 0.17, gold, 0.045); plate([circle(0.55)], 0.28, 0.07, violet, 0.02); ring(0.56, 0.035, 0.35, pt)
    sun(gold, 0.345, 0.3, 0.53, 8, 0.04, math.pi / 8, 0.22); ring(0.37, 0.035, 0.39, gold); gem(0, 0, 0.39, 0.36, cut, 8, 0.6, math.pi / 8)
    for i in range(16): a = TAU * i / 16; gem(0.615 * math.cos(a), 0.615 * math.sin(a), 0.33, 0.035, ruby if i % 2 else ice, 6)
    crowned(gold, ruby, 0.62, 0.36, 0.34, 0.24); gem(0, -0.74, 0.2, 0.13, ruby, 6, 0.55, 0, 1.3)

# ---- the room where they are photographed ----
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = True; S.cycles.max_bounces = 6
try:
    P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'METAL'; P.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in P.devices]; S.cycles.device = 'GPU'
except Exception as e: print('no GPU', e)
S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = SIZE; S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True
W = bpy.data.worlds.new('room'); S.world = W; W.use_nodes = True; t = W.node_tree; bg = t.nodes['Background']; g = t.nodes.new('ShaderNodeTexGradient'); at = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.pi / 2); r = t.nodes.new('ShaderNodeValToRGB')
r.color_ramp.elements[0].color = (0.05, 0.055, 0.09, 1); r.color_ramp.elements[1].color = (0.85, 0.9, 1, 1); mp.inputs['Location'].default_value = (0.4, 0, 0); mp.inputs['Scale'].default_value = (0.7, 0.7, 0.7)
t.links.new(at.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 0.55
def lamp(x, y, z, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new('lamp', 'AREA'); l.size = size; l.energy = power; l.color = color; o = bpy.data.objects.new('lamp', l); bpy.context.collection.objects.link(o); o.location = (x, y, z)
    from mathutils import Vector; o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()
lamp(-2.6, 3.2, 3.4, 1.6, 170, (1, 0.96, 0.88)); lamp(3.4, 0.6, 2.6, 0.8, 60, (0.8, 0.88, 1)); lamp(0.4, -3.2, 2.4, 1.2, 35, (1, 0.85, 0.7))
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 2.42; co = bpy.data.objects.new('cam', cam); bpy.context.collection.objects.link(co); co.location = (0, 0.03, 6); S.camera = co

for n in WHICH:
    for o in parts: bpy.data.objects.remove(o, do_unlink=True)
    parts.clear(); [one, two, three, four, five, six, seven, eight, nine, ten][n - 1]()
    e = bpy.data.objects.new('turn', None); bpy.context.collection.objects.link(e)
    if n >= 7: e.scale = [(0.98, 0.98, 1), (1, 1, 1), (0.98, 0.98, 1), (1.0, 1.0, 1)][n - 7]
    for o in parts: o.parent = e
    for f in range(FRAMES):
        u = f / (FRAMES - 1) if FRAMES > 1 else 0.36; e.rotation_euler = (math.radians(-9), math.radians(-46 + 92 * u), 0); S.render.filepath = os.path.join(OUT, f'{n}-{f}.png'); bpy.ops.render.render(write_still=True)
