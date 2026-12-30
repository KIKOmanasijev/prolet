"""The ground, houses and Prolet itself, with every shadow. Needs: npx tsx art/export.ts
blender -b --python art/town.py -- [x y w h]   (metres; a crop is written to .art/crop.png)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import models
from models import build, palette, grain, leaves, signs, board
import json, subprocess

T = json.load(open(f'{TMP}/town.json')); S, W, H, OX, OY = (T[k] for k in ('S', 'W', 'H', 'OX', 'OY'))
G = np.fromfile(f'{TMP}/ground.bin', np.uint8).reshape(H * S, W * S)
G = G.copy(); G[(OY - 5) * S:(OY + 1) * S, (OX - 6) * S:(OX - 4) * S] = 2   # no leftover path beside the wall
GRASS, GRAVEL, PAVER, CONCRETE, ROAD, WATER, BANK, BRIDGE, SAND, DECK, FLOOR, WALL, BUILDING, BASIN, PITCH, PLAZA, COURT = range(17)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
only = [tuple(map(int, a.split(','))) for a in ARGS if ',' in a]      # just these pieces of the ground, as in ground-6-11.webp: 6,11
crop = [float(a) for a in ARGS] if not only else []
sc = reset(); light(3.3, power=0.8); rs = np.random.RandomState(7)
P, mats = palette(); SG = T['signs']; models.SIGNS = SG; signs(P, mats, SG)
def add(k, m): P[k] = len(mats); mats.append(m)

# ---------------------------------------------------------------- ground material
def ground_material():
    m = bpy.data.materials.new('ground'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; p = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = 0.95; p.inputs['Specular IOR Level'].default_value = 0.1
    pos = N.new('ShaderNodeNewGeometry').outputs['Position']
    def noise(scale, detail=3, vec=None, col=False):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; L.new(vec or pos, n.inputs['Vector']); return n.outputs[1 if col else 0]
    def ramp(f, *stops):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(0.5)
        for q, (a, c) in zip(e, stops): q.position = a; q.color = (*lin(c), 1)
        L.new(f, r.inputs[0]); return r.outputs[0]
    def vec(scale, off=(0, 0, 0), rz=0):
        n = N.new('ShaderNodeMapping'); n.inputs['Scale'].default_value = scale; n.inputs['Location'].default_value = off; n.inputs['Rotation'].default_value = (0, 0, rz); L.new(pos, n.inputs[0]); return n.outputs[0]
    def brick(a, b, c, w, h, gap, offset=0.5, v=None):
        n = N.new('ShaderNodeTexBrick'); n.offset = offset; n.inputs['Scale'].default_value = 1; n.inputs['Brick Width'].default_value = w; n.inputs['Row Height'].default_value = h; n.inputs['Mortar Size'].default_value = gap; n.inputs['Bias'].default_value = 0
        for i, col in zip(('Color1', 'Color2', 'Mortar'), (a, b, c)): n.inputs[i].default_value = (*lin(col), 1)
        L.new(v or pos, n.inputs[0]); return n.outputs[0]
    def mix(a, b, f, mode='MIX'):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; i = [x for x in n.inputs if x.type == 'RGBA']; o = next(x for x in n.outputs if x.type == 'RGBA')
        if isinstance(f, float): n.inputs[0].default_value = f
        else: L.new(f, n.inputs[0])
        L.new(a, i[0]); L.new(b, i[1]); return o
    dirt = ramp(noise(0.35, 4), (0.3, '#8c8c8c'), (0.7, '#bdbdbd'))
    worn = lambda c, k=0.45: mix(c, dirt, k, 'OVERLAY')
    C = {
        GRASS: mix(ramp(noise(0.25, 4), (0.32, '#4d7a35'), (0.52, '#5f8c3e'), (0.72, '#7c9c48')), ramp(noise(9, 4), (0.35, '#7a7a7a'), (0.65, '#d0d0d0')), 0.40, 'OVERLAY'),
        GRAVEL: worn(ramp(noise(14, 4), (0.32, '#a08762'), (0.5, '#bfa67c'), (0.68, '#d3bf98'))),
        PAVER: worn(brick('#a8705a', '#bb8570', '#7d5747', 0.30, 0.15, 0.012)),
        CONCRETE: worn(brick('#a5a29b', '#b3b0a9', '#85827c', 0.8, 0.8, 0.012, 0.0)),
        ROAD: worn(ramp(noise(16, 4), (0.3, '#4a4c52'), (0.7, '#63656b'))),
        WATER: ramp(noise(1, 4, vec((1.1, 0.35, 1))), (0.3, '#2c5d6b'), (0.5, '#3f7c89'), (0.7, '#6ba3a8')),
        BANK: mix(ramp(noise(0.3, 4), (0.32, '#467a34'), (0.52, '#578a3c'), (0.72, '#6f9446')), ramp(noise(10, 4), (0.35, '#6a6a6a'), (0.65, '#cccccc')), 0.45, 'OVERLAY'),
        PLAZA: worn(brick('#cbbda6', '#d4c7b1', '#75777c', 7.4, 7.4, 0.5, 0.0, vec((1, 1, 1), (1.3, 0.6, 0), -0.1745))),
        COURT: worn(ramp(noise(12, 3), (0.35, '#9c4238'), (0.65, '#ad5144'))),
        SAND: ramp(noise(7, 5), (0.3, '#c8a96c'), (0.7, '#e3cb93')),
        BRIDGE: brick('#8f6238', '#a87a4a', '#54371f', 0.2, 3.2, 0.012, 0.0), DECK: brick('#9a6b40', '#b08050', '#5e3f25', 2.4, 0.16, 0.007),
        FLOOR: brick('#80502e', '#96623b', '#4e2f1a', 2.0, 0.15, 0.006), WALL: ramp(noise(3), (0, '#3a2a20'), (1, '#3a2a20')), BUILDING: ramp(noise(3), (0, '#55524e'), (1, '#6a665f'))}
    C[BASIN] = worn(brick('#8a4f3c', '#98604a', '#6a3a2c', 0.8, 0.8, 0.02, 0.0)); C[WALL] = C[CONCRETE]; C[PITCH] = worn(ramp(noise(12, 3), (0.35, '#2f7a4c'), (0.65, '#3c8c59')))
    im = bpy.data.images.new('types', W * S, H * S, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    a = np.ones((H * S, W * S, 4), np.float32); a[:, :, :3] = G[::-1, :, None] / 16.0; im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
    wob = N.new('ShaderNodeVectorMath'); wob.operation = 'MULTIPLY_ADD'; L.new(noise(2.5, 3, None, True), wob.inputs[0]); wob.inputs[1].default_value = (0.30, 0.30, 0); wob.inputs[2].default_value = (-0.15, -0.15 + H, 0)
    ad = N.new('ShaderNodeVectorMath'); L.new(wob.outputs[0], ad.inputs[0]); L.new(pos, ad.inputs[1]); dv = N.new('ShaderNodeVectorMath'); dv.operation = 'MULTIPLY'; dv.inputs[1].default_value = (1 / W, 1 / H, 0); L.new(ad.outputs[0], dv.inputs[0])
    tx = N.new('ShaderNodeTexImage'); tx.image = im; tx.interpolation = 'Closest'; tx.extension = 'EXTEND'; L.new(dv.outputs[0], tx.inputs[0]); sep = N.new('ShaderNodeSeparateColor'); L.new(tx.outputs[0], sep.inputs[0])
    out = C[GRASS]
    for k, c in C.items():
        if k == GRASS: continue
        q = N.new('ShaderNodeMath'); q.operation = 'COMPARE'; q.inputs[1].default_value = k / 16; q.inputs[2].default_value = 0.02; L.new(sep.outputs[0], q.inputs[0]); out = mix(out, c, q.outputs[0])
    L.new(out, p.inputs['Base Color']); return m

def ground():
    q = 4; ys, xs = np.mgrid[0:H * q + 1, 0:W * q + 1]; t = G[np.minimum(ys * S // q, H * S - 1), np.minimum(xs * S // q, W * S - 1)]
    z = np.select([t == WATER, t == BANK, t == ROAD, t == GRASS], [-1.25, -0.95, -0.10, 0.03], 0.0); z[t == GRASS] += 0.04 * np.sin(xs[t == GRASS] * 0.31) * np.cos(ys[t == GRASS] * 0.27)
    # banks slope down from the street to the stream
    k = 14; m = np.pad(((t == WATER) | (t == BANK)).astype(np.float32), k, mode='edge')
    for ax in (0, 1): c = np.cumsum(np.insert(m, 0, 0, axis=ax), axis=ax); n = 2 * k + 1; m = (np.take(c, range(n, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - n), axis=ax)) / n
    dip = -1.3 * np.clip((m - 0.5) * 2.4, 0, 1); r = t == BANK; z[r] = dip[r]; r = t == WATER; z[r] = np.minimum(dip[r], -1.3)
    v = np.stack([xs / q, -ys / q, z], 2).reshape(-1, 3).astype(np.float32); n = W * q + 1; i = (ys[:-1, :-1] * n + xs[:-1, :-1]).ravel()
    f = np.stack([i, i + n, i + n + 1, i + 1], 1).astype(np.int32); me = bpy.data.meshes.new('ground'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.update(calc_edges=True)
    me.materials.append(ground_material()); sc.collection.objects.link(bpy.data.objects.new('ground', me))

def grass():
    ys, xs = np.nonzero(G == GRASS); k = rs.choice(len(ys), min(len(ys), 230000), False); y, x = -(ys[k] + rs.rand(len(k))) / S, (xs[k] + rs.rand(len(k))) / S; o = np.stack([x, y, np.full(len(k), 0.02)], 1)
    keep = np.sin(x * 0.9 + 3) * np.cos(y * 0.7) + rs.rand(len(k)) * 1.4 > 0.35; o = o[keep]; n = len(o); a = rs.rand(n) * 6.28; h = rs.uniform(0.06, 0.17, n); w = 0.022
    M = Mesh()
    for j in range(3):
        b = a + j * 2.1; d = np.stack([np.cos(b), np.sin(b), 0 * b], 1); t = np.stack([-np.sin(b), np.cos(b), 0 * b], 1)
        v = np.stack([o - t * w, o + t * w, o + d * h[:, None] * 0.6 + [0, 0, 1] * h[:, None]], 1).reshape(-1, 3); M.add(v, [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(n)], j % 2, False)
    M.object('grass', [grain('g0', '#4f8236', '#7ba54a', (0.5, 0.5, 0.5), 0.9), grain('g1', '#5e9340', '#93b457', (0.5, 0.5, 0.5), 0.9)])
    k = rs.choice(len(ys), 6000, False); F = Mesh()
    for q in k: F.ellipsoid(((xs[q] + .5) / S, -(ys[q] + .5) / S, 0.10), (0.05, 0.05, 0.03), P[f'bloom{int(rs.randint(4))}'], tiny=True)
    F.object('flowers', mats)

# ---------------------------------------------------------------- houses
def area(q): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) / 2
def house(b, n):
    st, tone, h = b['style'], b['tone'], b['h']; c, r, tiled = b['wall'], b['tiles'], b['roof'] != 'flat'
    M = Mesh(); m = [grain(f'w{n}', c, c, (2, 2, 2), 0.9)] + mats; bs = next(x for x in m[0].node_tree.nodes if x.type == 'VALTORGB').color_ramp.elements; bs[0].color = [k * 0.86 for k in bs[0].color[:3]] + [1]
    m += [grain(f'r{n}', r, '#5c3226' if tiled else r, (9, 3, 3) if tiled else (1, 1, 1), 0.9), flat(f'trim{n}', b.get('trim') or '#e4ddcc'), flat(f'pane{n}', '#33495c', 0.12, spec=0.9), flat(f'base{n}', b.get('plinth') or '#77726a'), flat(f'curtain{n}', '#d8cdb4'), flat(f'low{n}', b['low']), flat(f'awn{n}', b.get('awning') or '#c9c3b6')]; RF, TR, PA, BS, CU, LO, AW = range(len(mats) + 1, len(mats) + 8); p = lambda k: P[k] + 1
    for poly in b['base']:
        q = [(x, -y) for x, y in poly]; q = q if area(q) > 0 else q[::-1]; k = len(q)
        M.add([(x, y, z) for z in (0, h) for x, y in q], [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], 0, False); top = [(x, y, h) for x, y in q]
        cx, cy = np.mean(q, 0)
        if tiled:
            rid = [(cx + (x - cx) * 0.45, cy + (y - cy) * 0.12, h + 1.1) for x, y in q]; eav = [(cx + (x - cx) * 1.03, cy + (y - cy) * 1.05, h - 0.05) for x, y in q]; M.add(eav + rid, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k, 2 * k))], RF, False)
            for t in np.linspace(0.08, 0.92, 9):
                a = [(e[0] + (g[0] - e[0]) * t, e[1] + (g[1] - e[1]) * t, e[2] + (g[2] - e[2]) * t + 0.02) for e, g in zip(eav, rid)]
                for i in range(k): M.beam(a[i], a[(i + 1) % k], 0.05, 0.03, p('tile2'))
            M.box((cx + 2, cy + 1, h), (cx + 2.7, cy + 1.6, h + 2.0), p('stone2'), 0, 0.02); M.box((cx + 1.9, cy + 0.9, h + 2.0), (cx + 2.8, cy + 1.7, h + 2.1), p('gray'))
        else:
            M.add(top, [tuple(range(k))], RF, False)
            for i in range(k): M.beam((*q[i], h + 0.12), (*q[(i + 1) % k], h + 0.12), 0.28, 0.35, TR)
            xs = [x for x, _ in q]; ys = [y for _, y in q]
            for _ in range(int(abs(area(q)) / 28)):
                for _try in range(20):
                    x, y = rs.uniform(min(xs) + 1, max(xs) - 1), rs.uniform(min(ys) + 1, max(ys) - 1)
                    if all(inside(q, x + a, y + c2) for a in (-0.9, 0.9) for c2 in (-0.9, 0.9)): break
                else: continue
                if rs.rand() < 0.5: M.box((x - 0.45, y - 0.3, h), (x + 0.45, y + 0.3, h + 0.7), p('white'), 0, 0.03); M.cyl((x, y - 0.33, h + 0.35), 0.01, 0.01, p('black')); M.box((x - 0.25, y - 0.33, h + 0.12), (x + 0.25, y - 0.29, h + 0.6), p('gray'))
                elif rs.rand() < 0.5: M.beam((x, y - 0.5, h + 0.3), (x, y + 0.5, h + 0.95), 1.2, 0.05, PA); M.limb((x - 0.6, y + 0.65, h + 1.05), (x + 0.6, y + 0.65, h + 1.05), 0.2, 0.2, p('white'))
                else: M.cyl((x, y, h), 0.14, 0.9, p('steel')); M.cyl((x, y, h + 0.9), 0.22, 0.12, p('gray'), 0.05)
        for i in range(k):
            a, c2 = np.array(q[i]), np.array(q[(i + 1) % k]); d = c2 - a; ln = np.linalg.norm(d); d = d / ln; nn = np.array([d[1], -d[0]])
            if nn[1] > -0.15 or ln < 1.6: continue
            at = lambda s, o, z: V(*(a + d * s + nn * o), z)
            def slab(s0, s1, z0, z1, o, th, mm): M.add([at(u, w, z) for z in (z0, z1) for u, w in ((s0, o + th / 2), (s1, o + th / 2), (s1, o - th / 2), (s0, o - th / 2))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], mm, False)
            slab(0, ln, 0, 0.45, 0.02, 0.08, BS); cnt = max(1, int((ln - 0.6) / 2.3)); gap = ln / cnt; fl = b['floors']; u1 = min(1, h / fl / 2.6); shop = b['shop'] and ln > 5
            if b['low'] != b['wall']: slab(0, ln, 0.4, h / fl, 0.01, 0.05, LO)
            for f in range(fl):
                z = f * h / fl
                if f and fl > 3: slab(0, ln, z - 0.06, z + 0.06, 0.02, 0.10, TR)
                for j in range(cnt):
                    s = gap * (j + 0.5)
                    if f == 0 and shop and j % 5 != 2:
                        slab(s - gap / 2 + 0.12, s + gap / 2 - 0.12, 0.45, 2.35 * u1, 0.03, 0.05, PA); slab(s - 0.03, s + 0.03, 0.45, 2.35 * u1, 0.05, 0.05, TR); slab(s - gap / 2, s + gap / 2, 2.38 * u1, 2.62 * u1, 0.25 if b.get('awning') else 0.10, 0.5 if b.get('awning') else 0.12, AW); continue
                    if f == 0 and j % 5 == 2: slab(s - 0.62, s + 0.62, 0, 2.2, 0.03, 0.06, TR); slab(s - 0.5, s + 0.5, 0.05, 2.1, 0.06, 0.06, p('dark')); slab(s - 0.35, s + 0.35, 1.2, 1.95, 0.08, 0.06, PA); slab(s - 0.85, s + 0.85, 2.3, 2.38, 0.4, 0.8, p('gray')); continue
                    slab(s - 0.62, s + 0.62, z + 0.85 * u1, z + 2.1 * u1, 0.02, 0.06, TR); slab(s - 0.54, s + 0.54, z + 0.93 * u1, z + 2.02 * u1, 0.04, 0.06, PA); slab(s - 0.02, s + 0.02, z + 0.93 * u1, z + 2.02 * u1, 0.06, 0.06, TR)
                    if rs.rand() < 0.55: slab(s - 0.52, s - 0.16, z + 0.93 * u1, z + 2.0 * u1, 0.05, 0.055, CU); slab(s + 0.16, s + 0.52, z + 0.93 * u1, z + 2.0 * u1, 0.05, 0.055, CU)
                    slab(s - 0.7, s + 0.7, z + 0.78 * u1, z + 0.86 * u1, 0.10, 0.2, TR)
                    if b['rail'] and f and (j + tone) % 2 == 0:
                        slab(s - 1.0, s + 1.0, z - 0.02, z + 0.10, 0.5, 1.0, TR); slab(s - 1.0, s + 1.0, z + 0.86, z + 0.93, 0.97, 0.06, p('iron'))
                        for u in np.linspace(s - 0.97, s + 0.97, 9): M.limb(at(u, 0.97, z + 0.1), at(u, 0.97, z + 0.88), 0.022, 0.022, p('iron'))
                        if rs.rand() < 0.6: slab(s - 0.6, s + 0.1, z + 0.12, z + 0.34, 0.85, 0.16, p('clay')); leaves(M, rs, at(s - 0.25, 0.85, z + 0.42), (0.38, 0.12, 0.13), 70, p('leaf0'), 0.05, 0.9)
                        elif rs.rand() < 0.6:
                            for u in range(4): slab(s - 0.7 + u * 0.36, s - 0.42 + u * 0.36, z + 0.4, z + 0.86, 1.02, 0.02, p(['white', 'blue', 'red', 'cream'][int(rs.randint(4))]))
    return M.object(f'house{n}', m)
def inside(q, x, y):
    hit = False
    for (a, b), (c, d) in zip(q, q[1:] + q[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a: hit = not hit
    return hit

# ---------------------------------------------------------------- Prolet
bx, by = lambda x: OX + x, lambda y: -(OY + y)
def logs(M, x0, y0, x1, y1, h, axis, r=0.13, m='log'):
    """stacked round logs along x or y, filling the box"""
    n = round(h / (2 * r * 0.92))
    for i in range(n):
        z = r + i * 2 * r * 0.92; c = [(x0 + x1) / 2, (y0 + y1) / 2]
        a, b = ((x0, c[1], z), (x1, c[1], z)) if axis == 'x' else ((c[0], y0, z), (c[0], y1, z)); t = (y1 - y0) / 2 if axis == 'x' else (x1 - x0) / 2
        A, B2 = (V(0, abs(t), 0), V(0, 0, r)) if axis == 'x' else (V(abs(t), 0, 0), V(0, 0, r)); M.tube([(a, A, B2), (b, A, B2)], P[m], True, True, 12)
def bar():
    M = Mesh(); B = lambda x0, y0, z0, x1, y1, z1, m, bev=0.012: M.box((bx(x0), by(y1), z0), (bx(x1), by(y0), z1), P[m], 0, bev)
    C = lambda x, y, z, r, h, m, r2=None: M.cyl((bx(x), by(y), z), r, h, P[m], r2)
    # floors as real planes, so their edges stay straight: stone tiles inside, boards in the dark room, terrazzo where people smoke
    plane = lambda x0, y0, x1, y1, z, m: M.add([(bx(x0), by(y1), z), (bx(x1), by(y1), z), (bx(x1), by(y0), z), (bx(x0), by(y0), z)], [(0, 1, 2, 3)], P[m], False)
    plane(3.4, -2.2, 22.4, 13.4, .012, 'slab'); plane(-3.4, -2.2, 3.4, 13.4, .012, 'smokefloor'); plane(14, -4, 16, -2, .014, 'slab'); plane(3.7, 8, 11, 13, .016, 'floor'); plane(16.6, -2, 22.2, 2, .016, 'smokefloor')
    # north wall in full with tall windows, the others cut low so you can look in
    for x0, x1 in ((3.3, 4), (8.6, 8.9), (13.7, 14), (16, 16.3), (21.8, 22.6)): B(x0, -2.4, 0, x1, -2.0, 2.4, 'navy')
    for x0, x1, n in ((4, 8.6, 3), (8.9, 13.7, 3), (16.3, 21.8, 4)):
        B(x0, -2.35, 0, x1, -2.03, 0.3, 'navy'); B(x0, -2.35, 2.2, x1, -2.03, 2.4, 'navy'); B(x0, -2.2, 0.3, x1, -2.12, 2.2, 'glass', 0)
        for i in range(n + 1): u = x0 + (x1 - x0) * i / n; B(u - 0.04, -2.25, 0.3, u + 0.04, -2.0, 2.2, 'coal', 0)
        for i in range(int((x1 - x0) / 0.1)): M.ellipsoid((bx(x0 + i * 0.1), by(-1.95), 2.18 - abs(math.sin(i * 0.35)) * 0.06), (0.08, 0.05, 0.06), P[f'leaf{i % 2}'], tiny=True); (i % 6 == 3) and M.ellipsoid((bx(x0 + i * 0.1), by(-1.9), 2.02), (0.07, 0.07, 0.07), P['brass'])
    for x in (13.98, 16.02): B(x - 0.06, -2.45, 0, x + 0.06, -1.95, 2.3, 'coal')
    # clear nylon between steel posts where people smoke
    for i in range(5): x = -3.3 + i * 1.65; B(x - 0.04, -2.34, 0, x + 0.04, -2.26, 2.4, 'coal', 0); B(x - 0.04, 13.2, 0, x + 0.04, 13.28, 0.8, 'coal', 0)
    for i in range(11): y = -2.3 + i * 1.55; B(-3.34, y - 0.04, 0, -3.26, y + 0.04, 1.0, 'coal', 0)
    B(-3.3, -2.34, 2.32, 3.3, -2.26, 2.4, 'coal', 0); B(-3.34, -2.3, 0.94, -3.26, 13.2, 1.0, 'coal', 0); B(-3.3, 13.2, 0.74, 3.3, 13.28, 0.8, 'coal', 0)
    # the walls inside, and the solid blocks: kitchen, storage
    for y0, y1 in ((-2.2, 0), (1.1, 13.3)): B(3.32, y0, 0, 3.68, y1, 1.0, 'navy')
    B(22, -2.2, 0, 22.4, 13.4, 1.0, 'navy'); B(3.3, 13, 0, 22.4, 13.4, 0.7, 'plaster')
    B(16, 2, 0, 22.1, 7, 1.0, 'plaster'); B(19, 7, 0, 22.1, 13.1, 1.0, 'plaster'); B(16, 11, 0, 19, 13.1, 1.0, 'plaster'); B(16, 7, 0, 17, 8, 1.0, 'plaster'); B(17, 7.96, 0, 18, 8.04, 1.0, 'plaster'); B(16, 8, 0, 16.06, 9, 1.0, 'plaster'); B(16, 10, 0, 16.06, 11, 1.0, 'plaster'); plane(17, 7, 18.1, 8, .02, 'smokefloor'); B(16.06, 8.8, 0, 16.92, 8.9, .9, 'oak'); B(16.06, 8.2, .4, 16.3, 8.6, .9, 'white'); B(17.4, 10.45, .8, 19, 11, .87, 'stone'); B(15.98, 1.96, 0, 22.1, 2.1, 1.02, 'navy'); B(11, 8, 0, 14, 13.1, 1.0, 'plaster'); B(13.9, 10, 0, 16.1, 13.1, 1.0, 'plaster'); B(13.98, 9.96, 0, 15.98, 10.3, 1.0, 'oak'); B(13.7, 8, 0, 14.0, 10, 1.0, 'oak'); [C(14.15 + k * 0.13, 10.14, 1.0, 0.04, 0.24, 'dark') for k in range(14)]; [C(13.85, 8.15 + k * 0.13, 1.0, 0.04, 0.24, 'dark') for k in range(14)]; B(16.2, 2.3, 1.0, 21.9, 8.8, 1.012, 'coal', 0); B(11.2, 8.2, 1.0, 13.8, 12.9, 1.012, 'coal', 0); B(3.7, 7.94, 0, 6.95, 8.06, 1.0, 'coal')
    # pillars with their beams cut off, lace in blue and red
    for x in (10.5, 13.5):
        B(x - 0.36, 2.14, 0, x + 0.36, 2.86, 2.2, 'plaster')
        for i in range(9): B(x - 0.3 + rs.uniform(0, .5), 2.86, 0.2 + i * 0.2, x - 0.22 + rs.uniform(0, .5), 2.87, 0.34 + i * 0.2, ['blue', 'steel', 'red'][i % 3], 0)
    B(9.36, 2.2, 0, 9.86, 2.7, 1.3, 'white'); B(9.44, 2.7, 0.75, 9.78, 2.72, 1.2, 'blue', 0)
    # benches of the low tables: slats with cushions
    for x, y, c in ((19.5, -2, 'teal'), (21.3, -2, 'green'), (4.7, 8, 'gray'), (4.7, 11, 'gray'), (10.3, 8, 'gray'), (10.3, 11, 'gray')):
        B(x - 0.24, y + 0.05, 0.3, x + 0.24, y + 1.95, 0.4, 'oak'); B(x - 0.22, y + 0.08, 0.4, x + 0.22, y + 1.92, 0.46, c)
    for y in (-1, 2, 5, 8, 11):
        for q in (y - 0.35, y + 1.35): B(-1.95, q - 0.24, 0.3, -0.05, q + 0.24, 0.4, 'oak'); B(-1.92, q - 0.22, 0.4, -0.08, q + 0.22, 0.46, 'green')
    # shelves in the niche and a painting over the last table
    for k in range(9): C(18.5 + k * 0.32, 1.9, 1.02, 0.04, 0.24, ['green', 'dark', 'white'][k % 3])
    B(4.6, 2.9, 0.013, 6.2, 7.9, 0.03, 'black')          # rubber mat behind the bar
    M.object('bar', mats)
    for x, y in ((15, 1), (20, 1), (5.5, 10.6), (9.5, 10.6), (17.6, 9.4), (15, 6), (9, 0.4), (10.5, 5), (7.2, 4), (7.2, 7), (-0.8, 1.4), (-0.8, 5.6), (-0.8, 10.6)):
        l = bpy.data.lights.new('l', 'POINT'); l.energy = 24; l.color = (1, 0.72, 0.42); l.shadow_soft_size = 0.25; o = bpy.data.objects.new('l', l); o.location = (bx(x), by(y), 2.2); sc.collection.objects.link(o)

def roof():
    M = Mesh(); x0, x1 = bx(-4.45), bx(23.45); yN, yS, ym = by(-4.4), by(14.35), by(4.95); e, rz = 2.4, 3.5
    logs(M, bx(-3.8), by(13.9), bx(22.8), by(13.5), 2.05, 'x')
    for i in range(8):
        x = bx(-2.6 + i * 3.15)
        M.box((x - 0.1, by(14.00), 0.8), (x + 1.5, by(13.85), 1.95), P['pale']); M.box((x, by(14.03), 0.9), (x + 1.4, by(13.90), 1.85), P['screen']); M.box((x + 0.67, by(14.05), 0.9), (x + 0.73, by(13.90), 1.85), P['pale']); M.box((x - 0.15, by(14.25), 0.62), (x + 1.55, by(13.90), 0.82), P['clay']); leaves(M, rs, (x + 0.7, by(14.10), 0.95), (0.8, 0.14, 0.16), 160, P['leaf0'], 0.06, 0.9)
        for k in range(9): M.ellipsoid((x - 0.05 + k * 0.18, by(14.22), 1.0 + rs.uniform(-.05, .08)), (0.05, 0.05, 0.05), P[f'bloom{k % 2}'], tiny=True)
    for ya, yb, n in ((yS, ym, 36), (yN, ym, 36)):       # dark corrugated sheets
        d = V(0, yb - ya, rz - e); 
        for j in range(n):
            a = V(0, ya, e) + d * (j / n); b = V(0, ya, e) + d * ((j + 1.35) / n); up = V(0, 0, 0.055)
            xs = np.arange(x0, x1, 0.32)
            for i, x in enumerate(xs):
                s = P['dark']; q = [(x, 0.0), (x + 0.08, 0.05), (x + 0.24, 0.05), (x + 0.32, 0.0)]
                v = [V(u, *(a + up)[1:]) + UP * z for u, z in q] + [V(u, *b[1:]) + UP * z for u, z in q]; M.add(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 2, 1, 0)], s, False)
    M.limb((x0, ym, rz + 0.06), (x1, ym, rz + 0.06), 0.14, 0.14, P['dark'])
    for x in (x0 + 0.05, x1 - 0.05): M.beam((x, yS, e), (x, ym, rz), 0.14, 0.2, P['dark']); M.beam((x, yN, e), (x, ym, rz), 0.14, 0.2, P['dark'])
    M.beam((x0, yS - 0.03, e), (x1, yS - 0.03, e), 0.08, 0.14, P['dark'])
    cx, cy = bx(18.5), by(8.5); M.box((cx, cy, 2.6), (cx + 1.0, cy + 0.9, 4.7), P['stone'], 0, 0.03); M.box((cx - 0.1, cy - 0.1, 4.7), (cx + 1.1, cy + 1.0, 4.85), P['stone2'])
    for k in (0.28, 0.72): M.cyl((cx + k, cy + 0.45, 4.85), 0.14, 0.3, P['clay'], 0.12)
    # awning over the front door
    for i in range(64):
        x = bx(-3.6) + i * 0.4; M.add([(x, by(-4.0), 2.25), (x + 0.4, by(-4.0), 2.25), (x + 0.4, by(-5.0), 1.95), (x, by(-5.0), 1.95)], [(0, 1, 2, 3)], P['white'], False)
    # sign on the ridge
    sx, w = bx(9.5), 4.0; M.box((sx - w, ym - 0.42, rz + 0.05), (sx + w, ym - 0.24, rz + 1.85), P['dark'], 0, 0.05); M.box((sx - w + 0.14, ym - 0.46, rz + 0.19), (sx + w - 0.14, ym - 0.38, rz + 1.71), P['woodx'], 0, 0.02)
    for s in (-1, 1): M.beam((sx + s * 3, ym - 0.2, rz + 1.2), (sx + s * 3, ym + 1.0, rz - 0.4), 0.1, 0.1, P['iron'])
    o = [M.object('roof', mats)]; F = {'П': ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'], 'Р': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'], 'О': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], 'Л': ['..###', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '#...#'], 'Е': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], 'Т': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..']}
    N = Mesh(); u, uz = 0.19, 0.165
    for i, ch in enumerate('ПРОЛЕТ'):
        for r, row in enumerate(F[ch]):
            for c, on in enumerate(row):
                if on == '#': X = sx - 3.42 + i * 6.05 * u + c * u; Z = rz + 1.53 - r * uz; N.box((X, ym - 0.60, Z - uz), (X + u, ym - 0.45, Z), P['letter'])
    o.append(N.object('letters', mats)); return o
UP = V(0, 0, 1)

def extras():
    M = Mesh()
    # zebra crossings
    for a, b, c, d in T['stripes']: M.beam((bx(a), by(b), -0.09), (bx(c), by(d), -0.09), 0.48, 0.02, P['white'])
    # stairs of the culture centre
    q = [np.array((bx(x), by(y))) for x, y in T['steps']]
    for k in range(5): t = k / 6; a, b, c, d = q[0], q[1], q[2] + (q[1] - q[2]) * t, q[3] + (q[0] - q[3]) * t; v = [(*r, z) for z in (0, 0.18 * (k + 1)) for r in (a, d, c, b)]; M.add(v, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], P['stone'], False)
    # railings of the bridge
    for pts in ([(-42.5, -63.4), (-38, -64), (-20.5, -65.7)],):
        for s in (-3.2, 3.2):
            for a, b in zip(pts, pts[1:]):
                a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); n = np.array([-d[1], d[0]]) * s; k = int(np.linalg.norm(b - a) / 1.4); q = [a + n + (b - a) * i / k for i in range(k + 1)]
                for p in q: M.box((bx(p[0]) - .06, by(p[1]) - .06, 0), (bx(p[0]) + .06, by(p[1]) + .06, 0.85), P['iron'])
                for z in (0.45, 0.8): M.beam((bx(q[0][0]), by(q[0][1]), z), (bx(q[-1][0]), by(q[-1][1]), z), 0.06, 0.06, P['iron'])
    # names on the walls, lines on the pitches
    for i, g in enumerate(SG):
        if g.get('stand'): continue
        # flat against the nearest wall, however that one is turned
        x, y, best = bx(g['x']), by(g['y']), (3.5, by(g['y']), 0.0)
        for b in T['buildings']:
            for poly in b['base']:
                q = [(u, -w) for u, w in poly]; q = q if area(q) > 0 else q[::-1]
                for (ax, ay), (cx, cy) in zip(q, q[1:] + q[:1]):
                    if cx - ax < 0.5 or not ax <= x <= cx: continue
                    wy = ay + (cy - ay) * (x - ax) / (cx - ax)
                    if abs(wy - y) < best[0]: best = (abs(wy - y), wy, math.atan2(cy - ay, cx - ax))
        _, y, t = best; add = M.add; c, sn = math.cos(t), math.sin(t)
        def turned(v, *r):
            v = np.array([tuple(p) for p in v], float); X, Y = v[:, 0] - x, v[:, 1] - y - 0.24; v[:, 0] = x + X * c - Y * sn; v[:, 1] = y + X * sn + Y * c; return add(v, *r)
        M.add = turned; board(M, P, SG, i, x, y, g['z']); M.add = add
    for x0, y0, x1, y1 in ((-132, 97, -103, 114), (-150, 122, -107, 143)):
        ln = lambda a, b, c, d: M.box((bx(min(a, c)) - .06, by(max(b, d)) - .06, 0.01), (bx(max(a, c)) + .06, by(min(b, d)) + .06, 0.022), P['white'])
        x0 += 1; y0 += 1; x1 -= 1; y1 -= 1; mx, my = (x0 + x1) / 2, (y0 + y1) / 2; ln(x0, y0, x1, y0); ln(x0, y1, x1, y1); ln(x0, y0, x0, y1); ln(x1, y0, x1, y1); ln(mx, y0, mx, y1)
        for i in range(40):
            a, b = 6.2832 * i / 40, 6.2832 * (i + 1) / 40; M.beam((bx(mx + 3 * math.cos(a)), by(my + 3 * math.sin(a)), .016), (bx(mx + 3 * math.cos(b)), by(my + 3 * math.sin(b)), .016), 0.12, 0.012, P['white'])
        for x, s in ((x0, 1), (x1, -1)):
            ln(x, my - 4, x + 5 * s, my - 4); ln(x, my + 4, x + 5 * s, my + 4); ln(x + 5 * s, my - 4, x + 5 * s, my + 4)
            for q in (-1.6, 1.6): M.limb((bx(x), by(my + q), 0), (bx(x), by(my + q), 2), 0.05, 0.05, P['white'])
            M.limb((bx(x), by(my - 1.6), 2), (bx(x), by(my + 1.6), 2), 0.05, 0.05, P['white'])
    M.object('extras', mats)

for k, a, b, sc_ in (('floor', '#7d4e2d', '#94613a', 0), ('smokefloor', '#9d9a92', '#a9a69d', 0), ('slab', '#5d5b58', '#676560', 0)):
    m = flat(k, a, 0.55 if k == 'floor' else 0.8); t = m.node_tree; br = t.nodes.new('ShaderNodeTexBrick'); g = t.nodes.new('ShaderNodeNewGeometry'); br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 2.2; br.inputs['Row Height'].default_value = 0.17; br.inputs['Mortar Size'].default_value = 0.008
    if k != 'floor': br.offset = 0; br.inputs['Brick Width'].default_value = br.inputs['Row Height'].default_value = 0.5
    for i, c in zip(('Color1', 'Color2', 'Mortar'), (a, b, '#4a2d19' if k == 'floor' else '#4c4a49')): br.inputs[i].default_value = (*lin(c), 1)
    t.links.new(g.outputs['Position'], br.inputs[0]); t.links.new(br.outputs[0], next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color']); add(k, m)
add('rug1', grain('rug1', '#742a2e', '#8c373a', (14, 14, 14), 0.95)); add('rug2', grain('rug2', '#a8494a', '#b8595a', (14, 14, 14), 0.95)); add('letter', flat('letter', '#ffc14d', emit=0.35))
for i, c in enumerate(('#96412e', '#a84c35', '#8a3a2b')): add(f'tile{i}', flat(f'tile{i}', c, 0.85))

ground(); grass(); extras(); bar()
for n, b in enumerate(T['buildings']): house(b, n)
cast = {}
def ghost(k, v, x, y, w=3):
    """casts a shadow but is not drawn: the game draws it as a sprite"""
    if (k, v, w) not in cast: M = Mesh(); build(M, P, k, v, w); cast[k, v, w] = M.object(f'{k}{v}{w}', mats); o = cast[k, v, w]
    else: o = bpy.data.objects.new(k, cast[k, v, w].data); sc.collection.objects.link(o)
    o.location = (x, -y, 0); o.visible_camera = False; o.visible_diffuse = o.visible_glossy = False
for p in T['props']:
    if p['kind'] != 'barista': ghost(p['kind'], p['v'] % 2 if p['kind'] == 'pine' else [0, 1, 2, 3, 2, 1, 3, 3][p['v']] if p['kind'] == 'tree' else p['v'], p['x'], p['y'])
for t in T['tables']:
    ghost('long' if t['h'] > 1 or t['look'] == 'ledge' else 'tall' if t['tall'] else 'table', 2 if t['look'] == 'ledge' else int(t['tall']) if t['h'] > 1 else 0, t['x'] + t['w'] / 2, t['y'] + t['h'] - 0.5, t['w'])
    for s in t['seats']:
        if t['tall']: ghost('stool', 0, s['x'], s['y']); continue
        ghost('seat', s['dir'], s['x'], s['y']); ghost('back', s['dir'], s['x'], s['y'])
R = roof()
for o in R: o.hide_render = True
if crop:
    camera(crop[0], -crop[1], crop[2], crop[3], PPM); render(f'{TMP}/crop.png', 48)
    if len(crop) > 4: sys.exit()
elif not only:   # in pieces with a rim of a metre: the whole map at once does not fit on a graphics card
    whole = np.zeros((H * PPM, W * PPM, 3), np.uint8); pw, ph, e = 96, 120, 1
    for j in range(0, H, ph):
        for i in range(0, W, pw):
            camera(i - e, -(j - e), pw + 2 * e, ph + 2 * e, PPM); render(f'{TMP}/piece.png', 96); q = pixels(f'{TMP}/piece.png')[e * PPM:-e * PPM, e * PPM:-e * PPM, :3]
            whole[j * PPM:(j + ph) * PPM, i * PPM:(i + pw) * PPM] = q; print('piece', i, j, flush=True)
    write_png(f'{TMP}/town.png', whole); del whole
if only:   # the small maps get the new pieces pasted in
    web = lambda *a: subprocess.run([*a], check=True); small = {'mini': (2, '90'), 'atlas': (5, '80')}; art = lambda n: f'{ROOT}/src/art/{n}.webp'; maps = {}
    for n in small: web('dwebp', '-quiet', art(n), '-o', f'{TMP}/{n}.png'); maps[n] = pixels(f'{TMP}/{n}.png')[..., :3].copy()
    for i, j in only:
        camera(i * 32 - 1, -(j * 30 - 1), 34, 32, PPM); render(f'{TMP}/piece.png', 96); q = pixels(f'{TMP}/piece.png')[PPM:-PPM, PPM:-PPM, :3]; write_png(f'{TMP}/piece1.png', q.copy()); print('piece', i, j, flush=True)
        web('cwebp', '-quiet', '-q', '84', '-m', '6', '-sharp_yuv', '-noalpha', f'{TMP}/piece1.png', '-o', art(f'ground-{i}-{j}'))
        for n, (k, _) in small.items(): web('cwebp', '-quiet', '-lossless', '-resize', str(32 * k), str(30 * k), f'{TMP}/piece1.png', '-o', f'{TMP}/bit.webp'); web('dwebp', '-quiet', f'{TMP}/bit.webp', '-o', f'{TMP}/bit.png'); maps[n][j * 30 * k:(j + 1) * 30 * k, i * 32 * k:(i + 1) * 32 * k] = pixels(f'{TMP}/bit.png')[..., :3]
    for n, (_, q) in small.items(): write_png(f'{TMP}/{n}.png', maps[n]); web('cwebp', '-quiet', '-q', q, '-m', '6', '-noalpha', f'{TMP}/{n}.png', '-o', art(n))
for o in sc.collection.objects: o.hide_render = o.type == 'MESH' and o not in R or (o.type == 'LIGHT' and o.data.type == 'POINT')
rx, ry, rw, rh = (T['roof'][k] for k in 'xywh')
camera(rx, -ry, rw, rh, PPM * 2); render(f'{TMP}/roof.png', 48); a = pixels(f'{TMP}/roof.png').astype(float); h, w = a.shape[0] // 2, a.shape[1] // 2; b = a.reshape(h, 2, w, 2, 4); al = b[..., 3:] / 255; s = al.sum((1, 3)); rgb = (b[..., :3] * al).sum((1, 3)) / np.maximum(s, 1e-6)
write_png(f'{TMP}/roof1.png', np.dstack([rgb, np.where(s[..., 0] > 1.9, 255, 0)]).round().astype(np.uint8)); subprocess.run(['cwebp', '-quiet', '-q', '88', '-alpha_q', '100', f'{TMP}/roof1.png', '-o', f'{ROOT}/src/art/roof.webp'], check=True)
if not crop and not only:
    CW, CH = 1024, 960
    for j in range(H * PPM // CH):
        for i in range(W * PPM // CW): subprocess.run(['cwebp', '-quiet', '-q', '84', '-m', '6', '-sharp_yuv', '-noalpha', '-crop', str(i * CW), str(j * CH), str(CW), str(CH), f'{TMP}/town.png', '-o', f'{ROOT}/src/art/ground-{i}-{j}.webp'], check=True)
    subprocess.run(['cwebp', '-quiet', '-q', '90', '-resize', str(W * 2), str(H * 2), '-noalpha', f'{TMP}/town.png', '-o', f'{ROOT}/src/art/mini.webp'], check=True)
    subprocess.run(['cwebp', '-quiet', '-q', '80', '-m', '6', '-resize', str(W * 5), str(H * 5), '-noalpha', f'{TMP}/town.png', '-o', f'{ROOT}/src/art/atlas.webp'], check=True)   # the big map
