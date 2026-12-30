"""Everything in town that is not ground, a building or a person. Origin = the point it is sorted by, y goes north."""
from common import *

def grain(name, a, b, scale=(3, 40, 3), rough=0.6, spec=0.3, bump=0.0):
    """two-tone noise material; stretched noise reads as wood, even noise as plaster, stone or leaves"""
    m = flat(name, a, rough, spec=spec); t = m.node_tree; n, l = t.nodes, t.links; p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; no = n.new('ShaderNodeTexNoise'); no.inputs['Detail'].default_value = 3
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.32; r.color_ramp.elements[1].position = 0.68; r.color_ramp.elements[0].color = (*lin(a), 1); r.color_ramp.elements[1].color = (*lin(b), 1)
    l.new(g.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], no.inputs['Vector']); l.new(no.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color']); return m

NAMES = []
def palette():
    """name -> slot; every model shares one material list"""
    P = {}
    def add(k, m): P[k] = len(NAMES_M); NAMES_M.append(m)
    NAMES_M = []
    add('wood', grain('wood', '#8a5a32', '#a9723f', (5, 5, 30))); add('woodx', grain('woodx', '#8a5a32', '#b07a45', (2, 30, 30))); add('dark', grain('dark', '#4c2f1c', '#653f25', (2, 30, 30))); add('pale', grain('pale', '#b98a56', '#cfa26c', (2, 30, 30)))
    add('log', grain('log', '#7b4a27', '#9c6537', (1.5, 25, 25))); add('logend', grain('logend', '#b98a56', '#d1a872', (20, 20, 20)))
    for k, c in dict(iron='#2b2f3a', steel='#aab0ba', white='#ece8dc', red='#a83228', green='#2e6b45', blue='#2f5fa8', yellow='#d9a63a', black='#17161a', cream='#e6d9b8', clay='#a5573a', soil='#3a2618', brass='#b98a3a', orange='#d9772b', gray='#83868c', paper='#d9d2bf').items(): add(k, flat(k, c, 0.35 if k in ('steel', 'brass') else 0.7, 0.6 if k in ('steel', 'brass') else 0))
    for k, c in dict(navy='#24405e', coal='#26292d', plaster='#ddd6c6', oak='#c89a62', teal='#3f6478').items(): add(k, flat(k, c, 0.7))
    add('stone', grain('stone', '#8f9094', '#b3b3b2', (6, 6, 6))); add('stone2', grain('stone2', '#6f7278', '#8b8d92', (6, 6, 6))); add('bronze', grain('bronze', '#4c5a44', '#6f8264', (8, 8, 8), 0.5))
    add('bark', grain('bark', '#4a3423', '#6d5038', (18, 18, 4))); add('glass', flat('glass', '#243646', 0.15, spec=0.8)); add('lamp', flat('lamp', '#ffdf9a', emit=1.6)); add('screen', flat('screen', '#ffc85a', emit=1.2))
    for i, (a, b) in enumerate([('#2f6b2c', '#5f9a3b'), ('#2a6236', '#569052'), ('#4d7a26', '#86a83f'), ('#25604a', '#4f8d62')]): add(f'leaf{i}', grain(f'leaf{i}', a, b, (1.6, 1.6, 1.6), 0.8)); add(f'leafd{i}', flat(f'leafd{i}', a, 0.9))
    add('pine0', grain('pine0', '#1f4a30', '#3a7048', (3, 3, 3))); add('pine1', grain('pine1', '#234f45', '#447a66', (3, 3, 3)))
    for i, c in enumerate(['#a83028', '#dcd9cf', '#2f5a9c', '#262a33', '#c98f22', '#3c7549']): add(f'car{i}', flat(f'car{i}', c, 0.25, 0.2, spec=0.6))
    for i, c in enumerate(['#e8c53c', '#d95f45', '#f0ece0', '#c569b5']): add(f'bloom{i}', flat(f'bloom{i}', c))
    add('water', flat('water', '#5fa8c9', 0.1, spec=0.8)); add('tyre', flat('tyre', '#15151a', 0.9)); add('hub', flat('hub', '#8f949c', 0.4, 0.5)); add('tail', flat('tail', '#c2271c', emit=0.3))
    return P, NAMES_M

def leaves(M, rs, c, r, n, m, size=0.11, down=0.35):
    """a cloud of small leaf cards on the skin of an ellipsoid"""
    d = rs.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d = d[d[:, 2] > -down]; n = len(d)
    p = np.asarray(c) + d * np.asarray(r) * rs.uniform(0.86, 1.06, (n, 1)); nn = d + rs.normal(size=(n, 3)) * 0.45; nn /= np.linalg.norm(nn, axis=1)[:, None]
    a = np.cross(nn, rs.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(nn, a); s = size * rs.uniform(0.7, 1.4, (n, 1))
    v = np.stack([p - a * s, p - b * s * 0.6, p + a * s, p + b * s * 0.6], 1).reshape(-1, 3); M.add(v, [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(n)], m, False)

FONT = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
def text(M, s, x, y, z, w, h, m):
    """upright letters facing south, centred on x, standing on z, no wider than w and no higher than h"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(FONT, check_existing=True); c.extrude = 0.02; c.resolution_u = 2; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q = np.array([v.co[:] for v in e.vertices]); f = [tuple(p.vertices) for p in e.polygons]
    lo, hi = q.min(0), q.max(0); k = min(w / (hi[0] - lo[0]), h / (hi[1] - lo[1])); kx = min(k * 1.25, w / (hi[0] - lo[0]))
    M.add(np.stack([x + (q[:, 0] - (lo[0] + hi[0]) / 2) * kx, y - q[:, 2] - 0.02, z + (q[:, 1] - lo[1]) * k + (h - (hi[1] - lo[1]) * k) / 2], 1), f, m, False); bpy.data.objects.remove(o)
def signs(P, mats, S):
    for i, g in enumerate(S):
        for k in ('bg', 'fg'): P[f'sign{i}{k}'] = len(mats); mats.append(flat(f'sign{i}{k}', g[k], 0.6, emit=0.12 if k == 'fg' else 0))
def board(M, P, S, i, x, y, z):
    g = S[i]; w = g['w'] / 2; h = 0.95 if g.get('stand') else min(1.35, 0.55 + g['w'] * 0.09)
    M.box((x - w, y - 0.10, z), (x + w, y, z + h), P[f'sign{i}bg'], 0, 0.02); text(M, g['text'], x, y - 0.10, z + h * 0.18, g['w'] - 0.4, h * 0.64, P[f'sign{i}fg'])
SIGNS = []

def build(M, P, kind, v=0, w=3):
    B = lambda x0, y0, z0, x1, y1, z1, m, bevel=0.012: M.box((x0, y0, z0), (x1, y1, z1), P[m], 0, bevel)
    C = lambda x, y, z, r, h, m, r2=None, n=14: M.cyl((x, y, z), r, h, P[m], r2, n)
    E = lambda x, y, z, rx, ry, rz, m: M.ellipsoid((x, y, z), (rx, ry, rz), P[m])
    L = lambda p, q, r0, r1, m: M.limb(p, q, r0, r1, P[m])
    rs = np.random.RandomState(31 + v)
    if kind == 'tree':
        y = 0.35; L((0, y, 0), (0.05, y, 1.5), 0.19, 0.13, 'bark')
        for a in (0.4, 2.2, 4.1): L((0.03, y, 1.2), (math.cos(a) * 0.8, y + math.sin(a) * 0.7, 2.3), 0.09, 0.05, 'bark')
        for a in range(5): L((0, y, 0.08), (math.cos(a * 1.26) * 0.34, y + math.sin(a * 1.26) * 0.3, 0.0), 0.07, 0.03, 'bark')
        for _ in range(9):
            a, q, z = rs.uniform(0, 6.28), rs.uniform(0.3, 1.0), rs.uniform(1.9, 3.5); s = rs.uniform(0.62, 0.92); q *= 1.0 - 0.35 * (z - 1.9) / 1.6
            c = (math.cos(a) * q, y + math.sin(a) * q * 0.9, z); r = (s, s, s * 0.78); E(*c, *(k * 0.86 for k in r), f'leafd{v}'); leaves(M, rs, c, r, 420, P[f'leaf{v}'])
        c = (0, y, 2.8); E(*c, 0.95, 0.9, 0.8, f'leafd{v}'); leaves(M, rs, c, (1.05, 1.0, 1.0), 600, P[f'leaf{v}'])
    elif kind == 'pine':
        y = 0.35; L((0, y, 0), (0, y, 4.4), 0.14, 0.03, 'bark'); m = P[f'pine{v % 2}']
        for k in range(11):
            z = 0.7 + k * 0.36; r = 1.12 * (1 - k / 11.8) ** 0.85; n = int(12 + r * 14)
            for i in range(n):
                a = 6.283 * (i + rs.uniform(-.3, .3)) / n; q = r * rs.uniform(0.82, 1.08); d = V(math.cos(a), math.sin(a), 0); t = V(-math.sin(a), math.cos(a), 0); o = V(0, y, z)
                M.add([o + UPZ * 0.30, o + d * q * 0.6 + t * 0.15 + UPZ * 0.06, o + d * q - UPZ * 0.18, o + d * q * 0.6 - t * 0.15 + UPZ * 0.02], [(0, 1, 2, 3)], m, False)
    elif kind == 'bush':
        for x, yy, s in [(-0.26, 0.28, 0.30), (0.22, 0.30, 0.33), (0.0, 0.42, 0.38), (0.02, 0.18, 0.26)]:
            E(x, yy, s * 0.75, s * 0.9, s * 0.85, s * 0.78, 'leafd1'); leaves(M, rs, (x, yy, s * 0.75), (s, s, s * 0.9), 220, P['leaf1'], 0.055, 0.6)
        for _ in range(26):
            d = unit(rs.normal(size=3) + V(0, -0.5, 1.1)); E(d[0] * 0.5, 0.30 + d[1] * 0.38, 0.30 + max(-0.05, d[2]) * 0.32, 0.038, 0.038, 0.034, f'bloom{v}')
    elif kind == 'bench':
        for x in (-0.62, 0.62): B(x - 0.03, 0.05, 0, x + 0.03, 0.12, 0.42, 'iron'); B(x - 0.03, 0.42, 0, x + 0.03, 0.49, 0.86, 'iron'); B(x - 0.03, 0.05, 0.36, x + 0.03, 0.49, 0.41, 'iron')
        for i in range(4): B(-0.82, 0.04 + i * 0.115, 0.42, 0.82, 0.13 + i * 0.115, 0.46, 'woodx')
        for i in range(3): B(-0.82, 0.44, 0.55 + i * 0.12, 0.82, 0.48, 0.64 + i * 0.12, 'woodx')
    elif kind == 'lamp':
        y = 0.18; q = [(0, 0), (-0.02, 1.4), (0, 2.1), (0.16, 2.6), (0.42, 2.9), (0.75, 3.0), (1.05, 3.0)]   # bent steel with a flat head
        B(-0.12, y - 0.12, 0, 0.12, y + 0.12, 0.04, 'iron')
        for (a, b), (c, d) in zip(q, q[1:]): L((a, y, b), (c, y, d), 0.06, 0.055, 'iron')
        B(0.95, y - 0.1, 2.97, 1.45, y + 0.1, 3.05, 'iron'); B(1.0, y - 0.09, 2.93, 1.4, y + 0.09, 2.97, 'lamp')
    elif kind == 'bin':
        C(0, 0.24, 0, 0.19, 0.58, 'green', 0.22); C(0, 0.24, 0.58, 0.24, 0.05, 'iron'); C(0, 0.24, 0.63, 0.15, 0.01, 'black')
        for a in range(12): L((math.cos(a * .5236) * 0.195, 0.24 + math.sin(a * .5236) * 0.195, 0.05), (math.cos(a * .5236) * 0.225, 0.24 + math.sin(a * .5236) * 0.225, 0.55), 0.013, 0.013, 'iron')
    elif kind == 'monument':
        B(-1.1, 0.3, 0, 1.1, 1.75, 1.3, 'stone'); B(-0.85, 0.5, 1.3, 0.85, 1.55, 2.0, 'white', 0.04); B(-0.6, 0.27, 0.55, 0.6, 0.31, 0.9, 'stone2')
        P = dict(P, bronze=P['white'])    # white stone
        y = 1.0
        for s in (-1, 1): L((s * 0.13, y, 2.05), (s * 0.12, y, 2.7), 0.13, 0.13, 'bronze'); E(s * 0.13, y - 0.1, 2.06, 0.11, 0.2, 0.08, 'bronze')
        M.tube([(V(0, y, z), V(a, 0, 0), V(0, b, 0)) for z, a, b in ((2.25, 0.29, 0.21), (2.75, 0.25, 0.18), (3.15, 0.33, 0.21), (3.32, 0.24, 0.17), (3.40, 0.09, 0.09))], P['bronze']); L((-0.32, y, 3.2), (-0.44, y - 0.08, 2.75), 0.10, 0.08, 'bronze'); L((-0.44, y - 0.08, 2.75), (-0.2, y - 0.26, 2.85), 0.08, 0.06, 'bronze'); L((0.32, y, 3.2), (0.44, y - 0.02, 2.55), 0.10, 0.07, 'bronze')
        E(0, y, 3.62, 0.17, 0.19, 0.22, 'bronze'); E(0, y + 0.02, 3.72, 0.185, 0.2, 0.16, 'bronze'); E(0, y - 0.18, 3.53, 0.10, 0.05, 0.05, 'bronze')
    elif kind == 'swing':
        m = 'blue' if v else 'red'
        for x in (-1.3, 1.3):
            for yy in (0.05, 0.95): L((x, yy, 0), (x, 0.5, 2.1), 0.045, 0.045, m)
        L((-1.36, 0.5, 2.1), (1.36, 0.5, 2.1), 0.05, 0.05, m)
        for x, d in ((-0.6, 0.12), (0.55, -0.05)):
            for s in (-0.2, 0.2): L((x + s, 0.5, 2.08), (x + s, 0.5 + d, 0.52), 0.012, 0.012, 'steel')
            B(x - 0.25, 0.40 + d, 0.48, x + 0.25, 0.60 + d, 0.52, 'yellow')
    elif kind == 'slide':
        for x in (-0.85, -0.4):
            for yy in (0.15, 0.75): L((x, yy, 0), (x, yy, 2.0), 0.04, 0.04, 'blue')
        for i in range(5): L((-0.88, 0.15, 0.25 + i * 0.25), (-0.88, 0.75, 0.25 + i * 0.25), 0.028, 0.028, 'yellow')
        B(-0.9, 0.1, 1.42, -0.35, 0.8, 1.5, 'yellow'); L((-0.9, 0.15, 2.0), (-0.35, 0.15, 2.0), 0.03, 0.03, 'red'); L((-0.9, 0.75, 2.0), (-0.35, 0.75, 2.0), 0.03, 0.03, 'red')
        pts = [(-0.36, 1.47), (0.1, 1.05), (0.6, 0.5), (0.95, 0.24), (1.3, 0.2)]
        for (x, z), (x2, z2) in zip(pts, pts[1:]):
            M.beam((x, 0.45, z), (x2, 0.45, z2), 0.5, 0.05, P['steel'])
            for yy in (0.18, 0.72): M.beam((x, yy, z + 0.08), (x2, yy, z2 + 0.08), 0.05, 0.2, P['red'])
    elif kind == 'car':
        m = f'car{v}'; W2, LL = 0.86, 4.1      # nose to the north
        prof = [(0.0, 0.36, 0.62, 0.74), (0.12, 0.30, 0.80, 0.84), (0.55, 0.28, 0.88, 0.86), (3.3, 0.28, 0.84, 0.86), (3.85, 0.30, 0.72, 0.80), (4.1, 0.36, 0.58, 0.66)]
        v0 = []
        for yy, lo, hi, ww in prof: v0 += [[-ww, yy, lo], [ww, yy, lo], [ww, yy, hi - 0.08], [ww - 0.09, yy, hi], [-ww + 0.09, yy, hi], [-ww, yy, hi - 0.08]]
        f = [(5, 4, 3, 2, 1, 0), tuple(30 + i for i in range(6))] + [(j * 6 + i, j * 6 + (i + 1) % 6, j * 6 + 6 + (i + 1) % 6, j * 6 + 6 + i) for j in range(5) for i in range(6)]; M.add(v0, f, P[m], False)
        def cab(y0, y1, y2, y3, z0, z1, a, b, mm):
            q = [[-a, y0, z0], [a, y0, z0], [a, y3, z0], [-a, y3, z0], [-b, y1, z1], [b, y1, z1], [b, y2, z1], [-b, y2, z1]]; M.add(q, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], P[mm], False)
        cab(0.42, 0.78, 2.15, 2.85, 0.84, 1.34, 0.78, 0.64, 'glass'); cab(0.72, 0.80, 2.12, 2.2, 1.325, 1.37, 0.665, 0.63, m)
        for s in (-1, 1):
            for a, b in (((0.78, 0.42, 0.86), (0.64, 0.78, 1.35)), ((0.78, 2.85, 0.86), (0.64, 2.15, 1.35)), ((0.785, 1.55, 0.86), (0.65, 1.5, 1.35))): L((s * a[0], a[1], a[2]), (s * b[0], b[1], b[2]), 0.03, 0.03, m)
            for yy in (0.75, 3.2): M.tube([(V(s * 0.70, yy, 0.31), V(0, 0.31, 0), V(0, 0, 0.31)), (V(s * 0.88, yy, 0.31), V(0, 0.31, 0), V(0, 0, 0.31))], P['tyre']); M.tube([(V(s * 0.87, yy, 0.31), V(0, 0.17, 0), V(0, 0, 0.17)), (V(s * 0.895, yy, 0.31), V(0, 0.17, 0), V(0, 0, 0.17))], P['hub'])
            B(s * 0.62 - 0.12, -0.02, 0.55, s * 0.62 + 0.12, 0.05, 0.68, 'tail'); B(s * 0.62 - 0.13, 4.02, 0.48, s * 0.62 + 0.13, 4.12, 0.60, 'white'); B(s * 0.90 - 0.07, 2.45, 0.86, s * 0.90 + 0.07, 2.58, 0.98, m)
        B(-0.26, -0.03, 0.44, 0.26, 0.02, 0.55, 'white'); B(-0.8, -0.05, 0.30, 0.8, 0.06, 0.42, 'black')
    elif kind == 'kiosk':
        B(-1.85, 0.1, 0, 1.85, 2.6, 0.15, 'stone2'); B(-1.8, 0.35, 0.15, 1.8, 2.5, 2.3, 'log' if v else 'dark'); B(-1.45, 0.30, 1.0, 0.55, 0.37, 1.95, 'black'); B(-1.35, 0.32, 1.72, 0.45, 0.36, 1.9, 'screen'); B(-1.55, 0.05, 0.93, 0.65, 0.40, 1.0, 'pale'); B(0.9, 0.29, 0.15, 1.5, 0.36, 2.0, 'dark'); B(1.0, 0.27, 1.2, 1.4, 0.30, 1.8, 'screen')
        for i in range(7): B(-1.8, 0.32, 0.25 + i * 0.28, 1.8, 0.352, 0.27 + i * 0.28, 'dark', 0)
        for i in range(9): x = -1.89 + i * 0.42; M.add([(x, 0.4, 2.35), (x, -0.35, 2.0), (x + 0.42, -0.35, 2.0), (x + 0.42, 0.4, 2.35), (x, -0.35, 1.88), (x + 0.42, -0.35, 1.88)], [(0, 1, 2, 3), (1, 4, 5, 2)], P[('red' if v else 'dark') if i % 2 else 'white'], False)
        B(-1.95, 0.3, 2.3, 1.95, 2.6, 2.42, 'dark')
        if v == 1:                      # the pizzeria
            B(-1.75, 0.45, 2.42, 1.75, 0.55, 3.12, 'red', 0.02); text(M, 'LA CUCINA', 0, 0.45, 2.54, 3.2, 0.46, P['white']); B(0.9, 1.6, 2.42, 1.4, 2.1, 3.3, 'stone'); C(1.15, 1.85, 3.3, 0.13, 0.25, 'clay'); C(-0.7, 0.2, 1.0, 0.17, 0.02, 'white'); C(-0.7, 0.2, 1.02, 0.14, 0.015, 'yellow'); return
        C(-0.4, 0.2, 1.0, 0.05, 0.12, 'white'); C(-0.2, 0.2, 1.0, 0.05, 0.12, 'white'); B(-1.2, 0.42, 1.0, -0.7, 0.7, 1.35, 'steel')
        C(0, 1.3, 2.42, 0.34, 0.62, 'white', 0.42, 20); C(0, 1.3, 3.02, 0.44, 0.08, 'dark', 0.42, 20); M.ellipsoid((0, 0.9, 2.72), (0.13, 0.05, 0.17), P['dark'])
    elif kind == 'counter':
        B(-0.5, 0.12, 0, 0.5, 0.62, 0.98, 'dark', 0); B(-0.5, 0.0, 0.98, 0.5, 0.72, 1.05, 'pale', 0.01)
        for i in range(3): B(-0.5 + i / 3 + 0.03, 0.09, 0.14, -0.5 + (i + 1) / 3 - 0.03, 0.13, 0.86, 'woodx', 0.01)
        L((-0.5, 0.05, 0.16), (0.5, 0.05, 0.16), 0.02, 0.02, 'brass')
        if v == 3:
            C(0, 0.38, 1.05, 0.04, 0.42, 'brass'); L((-0.22, 0.38, 1.46), (0.22, 0.38, 1.46), 0.05, 0.05, 'brass')
            for x, m in ((-0.16, 'red'), (0.0, 'black'), (0.16, 'green')): L((x, 0.36, 1.44), (x, 0.24, 1.36), 0.02, 0.016, 'steel'); C(x, 0.38, 1.5, 0.022, 0.15, m, 0.03)
            B(-0.25, 0.1, 1.05, 0.25, 0.42, 1.07, 'steel')
        if v == 4:
            B(-0.42, 0.16, 1.05, 0.42, 0.6, 1.08, 'steel'); B(-0.40, 0.18, 1.38, 0.40, 0.58, 1.40, 'white')
            for x in (-0.41, 0.41):
                for y in (0.17, 0.59): L((x, y, 1.05), (x, y, 1.41), 0.012, 0.012, 'steel')
            for x, m in ((-0.26, 'orange'), (-0.09, 'yellow'), (0.09, 'dark'), (0.26, 'orange')): E(x, 0.28, 1.12, 0.075, 0.07, 0.045, m); E(x, 0.45, 1.12, 0.075, 0.07, 0.045, 'yellow')
        if v == 5:
            for i in range(6): C(0.12 + (i % 3) * 0.13, 0.35 + (i // 3) * 0.14, 1.05, 0.045, 0.07, 'white', 0.055, 10)
        if v == 1: B(-0.2, 0.2, 1.05, 0.2, 0.5, 1.12, 'black'); M.beam((0, 0.42, 1.2), (0, 0.5, 1.45), 0.36, 0.03, P['black']); M.beam((0, 0.405, 1.215), (0, 0.48, 1.435), 0.30, 0.02, P['screen'])
        if v == 6:
            for i in range(9): x = -0.36 + (i % 5) * 0.18 + (i // 5) * 0.09; y = 0.24 + (i // 5) * 0.22; m = ['green', 'brass', 'white', 'red', 'orange', 'blue', 'green', 'cream', 'brass'][i]; C(x, y, 1.05, 0.042, 0.2, m); C(x, y, 1.25, 0.017, 0.09, m)
    elif kind == 'side':                # a metre of the long counter, seen from its end; things on it by v
        B(-0.30, -0.05, 0, 0.30, 0.95, 0.98, 'dark', 0); B(-0.40, -0.05, 0.98, 0.40, 0.95, 1.05, 'pale', 0.0)
        for s in (-1, 1): L((s * 0.36, -0.05, 0.16), (s * 0.36, 0.95, 0.16), 0.02, 0.02, 'brass')
        if v == 1:
            for i in range(6): C(-0.13 + (i % 2) * 0.17, 0.2 + (i // 2) * 0.2, 1.05, 0.05, 0.07, 'white', 0.06, 10)
        if v == 2:
            for i in range(8): x = -0.2 + (i % 2) * 0.24; y = 0.06 + (i // 2) * 0.24; m = ['green', 'brass', 'white', 'red', 'orange', 'blue', 'green', 'cream'][i]; C(x, y, 1.05, 0.045, 0.2, m); C(x, y, 1.25, 0.018, 0.09, m)
        if v == 3: B(-0.2, 0.25, 1.05, 0.2, 0.6, 1.12, 'black'); M.beam((0, 0.42, 1.2), (0, 0.5, 1.45), 0.36, 0.03, P['black']); M.beam((0, 0.405, 1.215), (0, 0.48, 1.435), 0.30, 0.02, P['screen'])
        if v == 4:
            B(-0.3, 0.1, 1.05, 0.3, 0.85, 1.08, 'steel'); B(-0.3, 0.1, 1.38, 0.3, 0.85, 1.40, 'white')
            for x in (-0.29, 0.29):
                for y in (0.11, 0.84): L((x, y, 1.05), (x, y, 1.41), 0.012, 0.012, 'steel')
            for i, m in enumerate(('orange', 'yellow', 'dark', 'orange', 'yellow', 'orange')): E(-0.14 + (i % 2) * 0.28, 0.24 + (i // 2) * 0.23, 1.12, 0.08, 0.07, 0.05, m)
        if v == 5:
            for i in range(8): C(-0.16 + (i % 3) * 0.15, 0.2 + (i // 3) * 0.2, 1.05, 0.035, 0.12, 'steel', 0.045, 10)
    elif kind == 'wall':                # inside wall, cut low; v says which sides of the tile it runs to
        y = 0.45; h = 1.25
        def run(x0, y0, x1, y1): B(x0, y0, 0, x1, y1, h, 'cream', 0); B(x0, y0, 0, x1, y1 + 0.001, 0.14, 'dark', 0); B(x0 - 0.02, y0 - 0.02, h, x1 + 0.02, y1 + 0.02, h + 0.06, 'dark', 0)
        if v & 1: run(-0.5, y - 0.1, 0.1, y + 0.1)
        if v & 2: run(-0.1, y - 0.1, 0.5, y + 0.1)
        if v & 4: run(-0.1, y - 0.1, 0.1, 0.95)
        if v & 8: run(-0.1, -0.05, 0.1, y + 0.1)
        if v & 3: B(-0.5 if v & 1 else -0.1, y - 0.12, 0, 0.5 if v & 2 else 0.1, y - 0.1, 0.14, 'dark', 0)
        if v == 4: B(-0.13, y - 0.15, 0, 0.13, y - 0.08, h + 0.08, 'pale', 0.01)
        if v & 16: B(-0.36, y - 0.14, 0.45, 0.36, y - 0.1, 1.05, 'blue', 0.01); text(M, 'WC', 0, y - 0.14, 0.55, 0.56, 0.4, P['white'])
    elif kind == 'toilet':
        B(-0.26, 0.62, 0.35, 0.26, 0.85, 0.85, 'white', 0.03); B(-0.05, 0.66, 0.85, 0.05, 0.74, 0.88, 'steel')
        C(0, 0.35, 0, 0.15, 0.36, 'white', 0.22, 20); M.ellipsoid((0, 0.35, 0.38), (0.25, 0.31, 0.06), P['white']); M.ellipsoid((0, 0.35, 0.42), (0.16, 0.21, 0.03), P['water'])
        C(0.42, 0.75, 0, 0.09, 0.2, 'steel'); C(-0.42, 0.72, 0.55, 0.08, 0.14, 'paper')
    elif kind == 'sink':
        C(0, 0.6, 0, 0.09, 0.75, 'white'); B(-0.34, 0.35, 0.72, 0.34, 0.85, 0.88, 'white', 0.04); M.ellipsoid((0, 0.56, 0.88), (0.24, 0.16, 0.02), P['water']); L((0, 0.78, 0.88), (0, 0.78, 1.06), 0.025, 0.025, 'steel'); L((0, 0.78, 1.06), (0, 0.62, 1.04), 0.025, 0.02, 'steel')
        B(-0.3, 0.88, 1.15, 0.3, 0.91, 1.75, 'dark'); B(-0.26, 0.87, 1.19, 0.26, 0.885, 1.71, 'glass')
    elif kind == 'sign':
        g = SIGNS[v]
        for x in (-g['w'] / 2 + 0.2, g['w'] / 2 - 0.2): B(x - 0.05, 0, 0, x + 0.05, 0.1, g['z'] + 0.1, 'iron')
        board(M, P, SIGNS, v, 0, 0.05, g['z'])
    elif kind == 'stall':               # a wooden hut of the Christmas market, open to the south; v: what it sells
        roof, label, ink = [('red', 'ВАРЕНО ВИНО', 'red'), ('green', 'КОЛАЧИ', 'green'), ('white', 'ПОДАРОЦИ', 'red'), ('blue', 'КОСТЕНИ', 'blue')][v]
        B(-1.5, 0.0, 0, 1.5, 2.0, 0.12, 'dark', 0)
        B(-1.5, 1.8, 0.12, 1.5, 2.0, 2.3, 'log', 0); B(-1.5, 0.1, 0.12, -1.38, 2.0, 2.3, 'log', 0); B(1.38, 0.1, 0.12, 1.5, 2.0, 2.3, 'log', 0)
        for i in range(6): B(-1.5, 1.78, 0.3 + i * 0.35, 1.5, 1.8, 0.32 + i * 0.35, 'dark', 0)
        B(-1.42, 0.1, 0.12, 1.42, 0.5, 0.98, 'log', 0); B(-1.55, -0.05, 0.98, 1.55, 0.55, 1.05, 'pale', 0.01)
        for x in (-1.45, 1.45): B(x - 0.07, -0.35, 0.12, x + 0.07, -0.21, 2.3, 'log', 0)
        for z0, z1, y0, y1 in ((2.3, 3.05, -0.55, 1.0), (3.05, 2.3, 1.0, 2.25)):
            M.add([(-1.7, y0, z0), (1.7, y0, z0), (1.7, y1, z1), (-1.7, y1, z1)], [(0, 1, 2, 3)], P[roof], False)
            M.add([(-1.7, y0, z0 + 0.06), (1.7, y0, z0 + 0.06), (1.7, y1, z1 + 0.06), (-1.7, y1, z1 + 0.06)], [(0, 1, 2, 3)], P[roof], False)
        M.add([(-1.7, 0.75, 2.96), (1.7, 0.75, 2.96), (1.7, 1.25, 2.96), (-1.7, 1.25, 2.96)], [(0, 1, 2, 3)], P['white'], False)   # snow on the ridge
        for x in (-1.5, 1.5): M.add([(x, -0.3, 2.3), (x, 1.0, 3.0), (x, 2.0, 2.3)], [(0, 1, 2)], P['log'], False)
        B(-1.3, -0.66, 1.62, 1.3, -0.54, 2.12, 'cream', 0.01); text(M, label, 0, -0.66, 1.68, 2.4, 0.38, P[ink])
        for x in (-1.1, 1.1): B(x - 0.02, -0.62, 2.12, x + 0.02, -0.58, 2.3, 'iron', 0)
        for i in range(13): x = -1.6 + i * 0.267; E(x, -0.6, 2.28 - 0.05 * math.sin(i * 1.3) ** 2, 0.045, 0.045, 0.045, 'lamp')
        goods = [('red', 'white', 'red'), ('brass', 'cream', 'orange'), ('red', 'green', 'yellow'), ('soil', 'clay', 'soil')][v]
        for i in range(8):
            x = -1.2 + i * 0.34; m = goods[i % 3]
            if v == 0: C(x, 0.2, 1.05, 0.06, 0.14, m, 0.07, 10)
            elif v == 3: E(x, 0.22, 1.1, 0.12, 0.1, 0.06, m)
            else: E(x, 0.22, 1.11, 0.09, 0.09, 0.07, m)
        if v == 0: C(0.9, 1.3, 1.05, 0.28, 0.5, 'steel', 0.3)
        if v == 2:
            for i in range(5): E(-0.9 + i * 0.45, 1.75, 1.7, 0.08, 0.06, 0.08, ['red', 'yellow', 'blue', 'green', 'white'][i])
        if v == 3: C(-0.8, 1.2, 1.05, 0.3, 0.35, 'iron', 0.32); C(-0.8, 1.2, 1.4, 0.26, 0.03, 'orange')
    elif kind == 'xmas':                # the town's Christmas tree, with lights and a star
        y = 0.4; B(-0.55, y - 0.55, 0, 0.55, y + 0.55, 0.45, 'red', 0.03); L((0, y, 0.4), (0, y, 5.0), 0.16, 0.04, 'bark'); m = P['pine0']
        for k in range(13):
            z = 0.75 + k * 0.33; r = 1.35 * (1 - k / 13.5) ** 0.85; n = int(14 + r * 16)
            for i in range(n):
                a = 6.283 * (i + rs.uniform(-.3, .3)) / n; q = r * rs.uniform(0.85, 1.08); d = V(math.cos(a), math.sin(a), 0); t = V(-math.sin(a), math.cos(a), 0); o = V(0, y, z)
                M.add([o + UPZ * 0.30, o + d * q * 0.6 + t * 0.16 + UPZ * 0.06, o + d * q - UPZ * 0.18, o + d * q * 0.6 - t * 0.16 + UPZ * 0.02], [(0, 1, 2, 3)], m, False)
        for i in range(90):
            k = rs.uniform(0, 12.5); z = 0.65 + k * 0.33; r = 1.35 * (1 - k / 13.5) ** 0.85 * 0.92; a = rs.uniform(0, 6.283)
            E(math.cos(a) * r, y + math.sin(a) * r, z, 0.07 if i % 3 else 0.05, 0.07 if i % 3 else 0.05, 0.07 if i % 3 else 0.05, ['red', 'brass', 'lamp', 'blue', 'lamp', 'white'][i % 6])
        for a in range(5):
            t = a * 1.2566 + 1.5708; L((0, y - 0.05, 5.15), (math.cos(t) * 0.32, y - 0.05, 5.15 + math.sin(t) * 0.32), 0.07, 0.02, 'lamp')
    elif kind == 'postbox':
        for x in (-0.18, 0.18): B(x - 0.03, 0.22, 0, x + 0.03, 0.28, 0.6, 'iron')
        B(-0.30, 0.08, 0.55, 0.30, 0.42, 1.25, 'yellow', 0.05); B(-0.2, 0.06, 1.04, 0.2, 0.10, 1.09, 'black', 0); B(-0.16, 0.06, 0.70, 0.16, 0.09, 0.92, 'white', 0); B(-0.12, 0.05, 0.79, 0.12, 0.07, 0.83, 'blue', 0)
    elif kind == 'ashtray':             # origin: on the table top
        C(0, 0, 0, 0.09, 0.03, 'glass', 0.10); C(0, 0, 0.031, 0.075, 0.004, 'gray'); L((0.02, 0.0, 0.045), (0.13, 0.03, 0.06), 0.013, 0.013, 'white')
    elif kind == 'tall':                # a high table: one square top on one leg, top at 1.05
        C(0, 0, 0, 0.27, 0.04, 'iron'); C(0, 0, 0.04, 0.045, 0.94, 'iron'); B(-0.44, -0.40, 0.99, 0.44, 0.40, 1.05, 'woodx', 0.03)
        for i in range(1, 4): B(-0.43, -0.40 + i * 0.2 - 0.004, 1.0495, 0.43, -0.40 + i * 0.2 + 0.004, 1.052, 'dark', 0)
    elif kind == 'long':                # Prolet's tables that run towards the window; origin: middle of the southern tile. v 0 low, 1 high, 2 the shelf between the pillars
        if v == 2:
            B(-1.15, -0.12, 0.99, 1.15, 0.45, 1.05, 'coal', 0.02)
            for x in (-1.08, 1.03):
                for y in (-0.06, 0.36): B(x, y, 0, x + 0.05, y + 0.05, 0.99, 'iron', 0)
            B(-1.08, 0.36, 0.24, 1.08, 0.41, 0.29, 'iron', 0); C(0.0, 0.12, 1.05, 0.11, 0.05, 'brass', 0.06); C(0.0, 0.12, 1.1, 0.05, 0.09, 'brass'); L((-0.11, 0.12, 1.24), (0.11, 0.12, 1.24), 0.035, 0.035, 'brass'); C(0.8, 0.15, 1.05, 0.08, 0.16, 'red', 0.04); C(0.8, 0.15, 1.21, 0.045, 0.05, 'white'); C(0.8, 0.15, 1.26, 0.045, 0.1, 'red', 0.005)
        else:
            t = 1.05 if v else 0.75; B(-0.46, -0.44, t - 0.05, 0.46, 1.44, t, 'oak', 0.015)
            for i in range(1, 5): B(-0.46 + i * 0.184 - 0.003, -0.43, t - 0.0005, -0.46 + i * 0.184 + 0.003, 1.43, t + 0.002, 'pale', 0)
            for y in (-0.3, 1.2):
                for x in (-1, 1): L((x * (0.36 if v else 0.12), y, t - 0.05), (x * 0.36, y, 0), 0.03, 0.03, 'iron')
            B(0.04, 0.75, t, 0.18, 0.86, t + 0.13, 'white'); B(-0.2, 0.4, t, -0.08, 0.56, t + 0.01, 'paper', 0)
    elif kind == 'stool':
        C(0, 0, 0.66, 0.17, 0.06, 'dark', 0.18); C(0, 0, 0.715, 0.15, 0.01, 'woodx')
        for a in range(4): t = a * math.pi / 2 + math.pi / 4; L((math.cos(t) * 0.12, math.sin(t) * 0.12, 0.66), (math.cos(t) * 0.2, math.sin(t) * 0.2, 0), 0.02, 0.018, 'wood')
        for a in range(4): t = a * math.pi / 2 + math.pi / 4; u = t + math.pi / 2; L((math.cos(t) * 0.175, math.sin(t) * 0.175, 0.24), (math.cos(u) * 0.175, math.sin(u) * 0.175, 0.24), 0.012, 0.012, 'brass')
    elif kind == 'espresso':
        z = 1.05
        for x in (-0.36, 0.36):
            for y in (0.14, 0.56): C(x, y, z, 0.03, 0.05, 'black')
        B(-0.43, 0.10, z + 0.05, 0.43, 0.62, z + 0.12, 'steel', 0.02); B(-0.40, 0.10, z + 0.12, 0.40, 0.42, z + 0.42, 'red', 0.03); B(-0.43, 0.08, z + 0.38, 0.43, 0.64, z + 0.50, 'steel', 0.03); B(-0.28, 0.085, z + 0.2, 0.28, 0.11, z + 0.32, 'brass')
        for i in range(8): C(-0.33 + (i % 4) * 0.22, 0.22 + (i // 4) * 0.24, z + 0.50, 0.05, 0.08, 'white', 0.06, 10)
        for x in (-0.18, 0.18): C(x, 0.5, z + 0.27, 0.05, 0.1, 'black'); L((x, 0.5, z + 0.27), (x, 0.66, z + 0.25), 0.02, 0.025, 'black')
        if v: M.v = [q * [1, -1, 1] + [0, 0.74, 0] for q in M.v]      # she works from the south side
    elif kind == 'plant':
        C(0, 0.24, 0, 0.17, 0.36, 'clay', 0.23); C(0, 0.24, 0.33, 0.25, 0.06, 'clay'); C(0, 0.24, 0.385, 0.21, 0.01, 'soil')
        for i in range(26):
            a = rs.uniform(0, 6.28); r = rs.uniform(0.18, 0.42); h = rs.uniform(0.45, 0.95) * (1.25 - r); d = V(math.cos(a), math.sin(a), 0); t = V(-math.sin(a), math.cos(a), 0) * rs.uniform(0.035, 0.06); b = V(0, 0.24, 0.38)
            q = [b + d * r * k + UPZ * h * math.sin(k * 1.9) for k in (0, 0.4, 0.75, 1.0)]; M.add([q[0] - t * .3, q[0] + t * .3, q[1] - t, q[1] + t, q[2] - t, q[2] + t, q[3]], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 6)], P['leaf3' if v else 'leaf0'], False)
    elif kind == 'jukebox':
        B(-0.42, 0.05, 0, 0.42, 0.55, 1.05, 'dark', 0.03); M.tube([(V(0, 0.05, 1.02), V(0.42, 0, 0), V(0, 0, 0.42)), (V(0, 0.55, 1.02), V(0.42, 0, 0), V(0, 0, 0.42))], P['red'], n=24); M.tube([(V(0, 0.03, 1.02), V(0.31, 0, 0), V(0, 0, 0.31)), (V(0, 0.06, 1.02), V(0.31, 0, 0), V(0, 0, 0.31))], P['screen'], n=24)
        for s in (-1, 1): L((s * 0.37, 0.04, 0.08), (s * 0.37, 0.04, 1.02), 0.035, 0.035, 'screen')
        for i in range(12): a = math.pi * i / 11; b = math.pi * (i + 1) / 11; (i < 11) and L((math.cos(a) * 0.37, 0.03, 1.02 + math.sin(a) * 0.37), (math.cos(b) * 0.37, 0.03, 1.02 + math.sin(b) * 0.37), 0.032, 0.032, 'brass')
        B(-0.28, 0.02, 0.62, 0.28, 0.06, 0.72, 'steel'); B(-0.28, 0.02, 0.12, 0.28, 0.06, 0.55, 'black')
        for i in range(5): B(-0.26, 0.0, 0.16 + i * 0.08, 0.26, 0.03, 0.18 + i * 0.08, 'brass', 0)
        for i in range(5): B(-0.24 + i * 0.1, -0.01, 0.64, -0.17 + i * 0.1, 0.03, 0.70, ['red', 'yellow', 'white', 'blue', 'green'][i])
    elif kind == 'board':
        M.beam((0, 0.05, 0.05), (0, 0.25, 0.95), 0.66, 0.04, P['woodx']); M.beam((0, 0.025, 0.14), (0, 0.205, 0.88), 0.54, 0.03, P['black'])
        for i, (w2, m) in enumerate(((0.36, 'white'), (0.26, 'yellow'), (0.34, 'white'), (0.22, 'white'), (0.3, 'white'))): t = 0.80 - i * 0.13; M.beam((-0.02, 0.00 + 0.18 * t, 0.14 + 0.74 * t), (-0.02, 0.008 + 0.18 * t, 0.17 + 0.74 * t), w2, 0.02, P[m])
        for x in (-0.28, 0.28): L((x, 0.5, 0), (x, 0.24, 0.9), 0.025, 0.02, 'dark')
    elif kind == 'fountain':
        y = 0.3; C(0, y, 0, 0.62, 0.32, 'stone', 0.55, 20); C(0, y, 0.32, 0.17, 0.75, 'stone', 0.13); C(0, y, 1.05, 0.22, 0.14, 'stone', 0.72, 24); C(0, y, 1.19, 0.72, 0.05, 'stone2', 0.72, 24); C(0, y, 1.235, 0.64, 0.01, 'water', None, 24); C(0, y, 1.24, 0.08, 0.4, 'stone', 0.05); C(0, y, 1.62, 0.1, 0.08, 'stone', 0.28, 18); C(0, y, 1.70, 0.24, 0.01, 'water')
    elif kind == 'table':               # origin: middle of its tile row, top at 0.75
        h = w / 2; B(-h + 0.06, -0.40, 0.70, h - 0.06, 0.40, 0.75, 'woodx', 0.02); B(-h + 0.2, -0.3, 0.62, h - 0.2, 0.3, 0.70, 'dark', 0)
        for x in (-h + 0.18, h - 0.18):
            for y in (-0.3, 0.3): B(x - 0.045, y - 0.045, 0, x + 0.045, y + 0.045, 0.70, 'wood')
        for i in range(1, 5): B(-h + 0.08, -0.40 + i * 0.16 - 0.004, 0.7495, h - 0.08, -0.40 + i * 0.16 + 0.004, 0.752, 'dark', 0)
        C(0.0, 0.0, 0.75, 0.045, 0.07, 'white'); B(-0.13, -0.05, 0.75, -0.06, 0.03, 0.83, 'paper')
    elif kind in ('seat', 'back'):      # origin: middle of the chair; v = where the sitter looks
        a = {0: 0, 2: math.pi / 2, 3: math.pi, 1: -math.pi / 2}[v]; R = lambda x, y: (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)); bx = lambda x0, y0, z0, x1, y1, z1, m: M.box((min(R(x0, y0)[0], R(x1, y1)[0]), min(R(x0, y0)[1], R(x1, y1)[1]), z0), (max(R(x0, y0)[0], R(x1, y1)[0]), max(R(x0, y0)[1], R(x1, y1)[1]), z1), P[m], 0, 0.008)
        if kind == 'seat':
            bx(-0.21, -0.21, 0.40, 0.21, 0.21, 0.45, 'woodx')
            for x in (-0.18, 0.18): bx(x - 0.02, -0.20, 0, x + 0.02, -0.16, 0.41, 'wood'); bx(x - 0.02, 0.16, 0, x + 0.02, 0.20, 0.41, 'wood')
        else:
            for x in (-0.18, 0.18): bx(x - 0.022, 0.17, 0.42, x + 0.022, 0.21, 0.92, 'wood')
            for z in (0.56, 0.70, 0.84): bx(-0.18, 0.175, z, 0.18, 0.205, z + 0.09, 'woodx')
    elif kind in ('laptop', 'lapshut'):  # origin: middle of its base; v = where the owner looks; lapshut = lid half way
        a = {0: 0, 2: math.pi / 2, 3: math.pi, 1: -math.pi / 2}[v]; R = lambda x, y, z: V(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z)
        M.beam(R(0, 0.15, 0.014), R(0, -0.15, 0.014), 0.44, 0.028, P['steel']); M.beam(R(0, 0.02, 0.030), R(0, -0.12, 0.030), 0.37, 0.006, P['black']); M.beam(R(0, 0.125, 0.030), R(0, 0.055, 0.030), 0.12, 0.005, P['gray'])
        h = R(0, -0.15, 0.03); t = R(0, -0.24, 0.29) if kind == 'laptop' else R(0, 0.06, 0.20); d = unit(t - h); n = np.cross(d, R(1, 0, 0) - R(0, 0, 0)); n = n if n @ (R(0, 1, 0) - R(0, 0, 0)) > 0 or kind == 'lapshut' and n[2] < 0 else -n
        M.beam(h, t, 0.44, 0.022, P['steel']); M.beam(h + d * 0.025 + n * 0.012, t - d * 0.02 + n * 0.012, 0.39, 0.004, P['laplit']); M.beam(h + d * 0.12 - n * 0.012, h + d * 0.165 - n * 0.012, 0.05, 0.004, P['white'])
    else: raise Exception(kind)
UPZ = V(0, 0, 1)
