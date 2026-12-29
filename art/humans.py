"""The people of the 3D view: MakeHuman bodies (CC0) with a game rig, exported as src/art3d/{man,tee,woman}.glb.
Needs the MPFB extension and the MakeHuman system assets: see README. blender -b --python art/humans.py"""
import bpy, bmesh, math, os, subprocess, sys, addon_utils, numpy as np
addon_utils.enable('bl_ext.user_default.mpfb')
from bl_ext.user_default.mpfb.services.humanservice import HumanService as HS
from bl_ext.user_default.mpfb.services.locationservice import LocationService as LS
D = LS.get_user_data(); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{ROOT}/src/art3d'; os.makedirs(OUT, exist_ok=True)

HAIR = dict(man=dict(hair0='short02', hair2='short04', hair4='short01', hair7='afro01'), woman=dict(hair1='long01', hair5='ponytail01'))
PEOPLE = dict(man=dict(gender=1.0, suit='male_casualsuit01', skin='young_caucasian_male', hair='man', shoes='shoes04', height=0.56),
              tee=dict(gender=1.0, suit='male_casualsuit06', skin='young_caucasian_male', hair='man', shoes='shoes02', height=0.52),
              woman=dict(gender=0.0, suit='female_casualsuit01', skin='young_caucasian_female', hair='woman', shoes='shoes02', height=0.55))

def mat(o, name, faces=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    o.data.materials.append(m); return len(o.data.materials) - 1
def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def bake(o, rig):
    """apply everything but the rig"""
    only(o)
    if o.data.shape_keys: bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for m in list(o.modifiers):
        if m.type != 'ARMATURE': bpy.ops.object.modifier_apply(modifier=m.name)
def thin(o, ratio):
    only(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
    bpy.ops.object.modifier_move_to_index(modifier='d', index=0); bpy.ops.object.modifier_apply(modifier='d')
def rigid(name, bm, rig, bone, material):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(bpy.data.materials.get(material) or bpy.data.materials.new(material)); g = o.vertex_groups.new(name=bone); g.add(range(len(me.vertices)), 1, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    m = o.modifiers.new('Armature', 'ARMATURE'); m.object = rig; o.parent = rig; return o

def make(name, p):
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('bl_ext.user_default.mpfb')
    b = HS.create_human(scale=0.1, macro_detail_dict={'gender': p['gender'], 'age': 0.5, 'muscle': 0.55, 'weight': 0.5, 'proportions': 0.6, 'height': p['height'], 'cupsize': 0.45, 'firmness': 0.6, 'race': {'asian': 0.0, 'caucasian': 1.0, 'african': 0.0}})
    rig = HS.add_builtin_rig(b, 'game_engine'); add = lambda f, t: HS.add_mhclo_asset(f'{D}/{f}.mhclo', b, asset_type=t, subdiv_levels=0, material_type='MAKESKIN')
    parts = {'suit': add(f"clothes/{p['suit']}/{p['suit']}", 'Clothes'), 'shoes': add(f"clothes/{p['shoes']}/{p['shoes']}", 'Clothes'), 'brows': add('eyebrows/eyebrow001/eyebrow001', 'Eyebrows'), 'eyes': add('eyes/low-poly/low-poly', 'Eyes'), 'lashes': add('eyelashes/eyelashes02/eyelashes02', 'Eyelashes')}
    for k, h in HAIR[p['hair']].items(): parts[k] = add(f'hair/{h}/{h}', 'Hair')
    bake(b, rig); b.data.materials.clear(); mat(b, 'skin'); b.name = 'body'
    for k, o in parts.items():
        bake(o, rig); o.name = k; o.data.materials.clear()
        if k == 'suit':
            mat(o, 'shirt'); mat(o, 'pants'); cut = None
            bm = bmesh.new(); bm.from_mesh(o.data); isl = {}
            for v in bm.verts:
                if v.index in isl: continue
                st, n = [v], [v]; isl[v.index] = v.index
                while st:
                    for e in st.pop().link_edges:
                        for w in e.verts:
                            if w.index not in isl: isl[w.index] = v.index; st.append(w); n.append(w)
            roots = {r: max(bm.verts[i].co.z for i in isl if isl[i] == r) for r in set(isl.values()) if bm.verts.ensure_lookup_table() is None}
            for f in bm.faces: f.material_index = 1 if (len(roots) == 1 and f.calc_center_median().z < rig.data.bones['pelvis'].head_local.z + 0.075) or (len(roots) > 1 and roots[isl[f.verts[0].index]] < rig.data.bones['spine_03'].tail_local.z) else 0
            bm.to_mesh(o.data); bm.free()
        else: mat(o, 'shoes' if k == 'shoes' else 'hair' if k.startswith('hair') and False else k)
    # where a beard grows: a soft weight on the lower face
    H = rig.data.bones['head']; me = b.data; co = np.array([v.co[:] for v in me.vertices]); head = co[co[:, 2] > H.head_local.z + 0.02]
    top, front = head[:, 2].max(), head[:, 1].min(); chin = H.head_local.z + 0.0
    face = co[(co[:, 1] < front + 0.045) & (co[:, 2] > chin - 0.05)]; low = face[:, 2].min(); tall = top - low; print(name, 'head', top, front, low, tall)
    z, x, y = (co[:, 2] - low) / tall, np.abs(co[:, 0]) / tall, (co[:, 1] - front) / tall
    s = lambda a, e0, e1: np.clip((a - e0) / (e1 - e0), 0, 1)
    jaw = s(z, -0.06, 0.0) * s(z, 0.31 + np.clip(x - 0.16, 0, 1) * 2.6, 0.25 + np.clip(x - 0.16, 0, 1) * 2.6) * s(y, 0.52, 0.42)
    lips = np.exp(-((z - 0.195) / 0.030) ** 2 - (x / 0.10) ** 2) * (y < 0.25); w = np.clip(jaw - lips * 1.3, 0, 1)
    a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.stack([w, w * 0, w * 0, w * 0 + 1], 1).ravel())
    thin(b, 0.62)
    if p['suit'].endswith('male_casualsuit01') and p['gender'] > 0.5: thin(parts['suit'], 0.42)
    # hats sit on the skull
    cy = (head[:, 1].min() + head[:, 1].max()) / 2 + 0.008; ry = (head[:, 1].max() - head[:, 1].min()) / 2 * 0.93; rx = np.abs(head[head[:, 2] > low + tall * 0.6][:, 0]).max(); cz = low + tall * 0.60
    def dome(z0, grow, up, n=28, m=9):
        bm = bmesh.new(); rows = []
        for j in range(m + 1):
            t = j / m * math.pi / 2; rows.append([bm.verts.new(((rx + grow) * math.cos(a) * math.cos(t) ** 0.8, cy + (ry + grow) * math.sin(a) * math.cos(t) ** 0.8, z0 + (top - z0 + up) * math.sin(t))) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] if j < m else [bm.verts.new((0, cy, top + up))])
        for j in range(m - 1):
            for i in range(n): bm.faces.new((rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]))
        for i in range(n): bm.faces.new((rows[m - 1][i], rows[m - 1][(i + 1) % n], rows[m][0]))
        return bm, rows
    bm, rows = dome(cz + 0.028, 0.012, 0.022); n = 28       # cap with a visor
    front_i = [i for i in range(n) if rows[0][i].co.y < cy - ry * 0.55]; front_i.sort(key=lambda i: rows[0][i].co.x); a = [rows[0][i] for i in front_i]
    c = [bm.verts.new((v.co.x * 1.02, v.co.y - 0.075 * math.sqrt(max(0, 1 - (v.co.x / (rx * 0.95)) ** 2)), v.co.z - 0.016)) for v in a]; d = [bm.verts.new(v.co - v.co.__class__((0, 0, 0.004))) for v in c]; e = [bm.verts.new(v.co - v.co.__class__((0, 0, 0.004))) for v in a]
    for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], c[i + 1], c[i])); bm.faces.new((c[i], c[i + 1], d[i + 1], d[i])); bm.faces.new((d[i], d[i + 1], e[i + 1], e[i]))
    rigid('cap', bm, rig, 'head', 'hat')
    bm, rows = dome(cz + 0.012, 0.014, 0.034)               # beanie with a folded edge
    prof = [(0.000, -0.012), (0.011, -0.010), (0.014, 0.012), (0.010, 0.034), (-0.002, 0.038)]; rings = [[bm.verts.new(((rx + 0.014 + g) * math.cos(a), cy + (ry + 0.014 + g) * math.sin(a), cz + 0.012 + h)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)] for g, h in prof]
    for j in range(len(prof) - 1):
        for i in range(28): bm.faces.new((rings[j][i], rings[j][(i + 1) % 28], rings[j + 1][(i + 1) % 28], rings[j + 1][i]))
    rigid('beanie', bm, rig, 'head', 'hat')
    # glasses in front of the eyes
    eye = np.array([v.co[:] for v in parts['eyes'].data.vertices]); ex, ez, ey = np.abs(eye[:, 0]).mean(), eye[:, 2].mean(), eye[:, 1].min(); bm = bmesh.new()
    def tube(pts, r, closed=False):
        k = len(pts); rs = []
        for i, q in enumerate(pts):
            q = np.array(q); d = np.array(pts[(i + 1) % k if closed else min(i + 1, k - 1)]) - np.array(pts[i - 1 if closed or i else 0]); d /= np.linalg.norm(d); u = np.cross(d, (0.1, 1, 0.2)); u /= np.linalg.norm(u); v = np.cross(d, u); rs.append([bm.verts.new(q + (u * math.cos(a) + v * math.sin(a)) * r) for a in (0, 1.571, 3.142, 4.712)])
        for i in range(k if closed else k - 1):
            for j in range(4): bm.faces.new((rs[i][j], rs[i][(j + 1) % 4], rs[(i + 1) % k][(j + 1) % 4], rs[(i + 1) % k][j]))
    for sgn in (1, -1):
        tube([(sgn * ex + 0.024 * math.copysign(abs(math.cos(a)) ** 0.7, math.cos(a)), ey - 0.016, ez - 0.002 + 0.018 * math.copysign(abs(math.sin(a)) ** 0.7, math.sin(a))) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)], 0.0017, True)
        tube([(sgn * (ex + 0.024), ey - 0.015, ez + 0.006), (sgn * (rx + 0.004), ey + 0.02, ez + 0.006), (sgn * (rx + 0.006), cy + 0.0, ez + 0.004)], 0.0017)
    tube([(-ex + 0.024, ey - 0.017, ez + 0.004), (0, ey - 0.02, ez + 0.007), (ex - 0.024, ey - 0.017, ez + 0.004)], 0.0017); rigid('glasses', bm, rig, 'head', 'glasses')
    # an apron for the staff: a sheet laid over the front of the clothes
    if name != 'tee':
        q = np.array([v.co[:] for v in parts['suit'].data.vertices]); P = rig.data.bones['pelvis'].head_local.z; zs = np.linspace(P - 0.36, P + 0.36, 15); xs = np.linspace(-1, 1, 13); bm = bmesh.new(); grid = []; wide = lambda z: 0.205 if z < P + 0.1 else 0.205 - (z - P - 0.1) * 0.36
        for zz in zs:
            row = []
            for xx in xs:
                X = xx * wide(zz); m = q[(np.abs(q[:, 0] - X) < 0.05) & (np.abs(q[:, 2] - zz) < 0.05)]; Y = m[:, 1].min() if len(m) else 0; row.append(Y)
            grid.append(row)
        g = np.array(grid)
        for _ in range(3): g = np.minimum(g, (np.roll(g, 1, 1) + np.roll(g, -1, 1) + g) / 3); g[1:-1] = (g[:-2] + g[2:] + 2 * g[1:-1]) / 4
        for j in range(4, -1, -1): g[j] = np.minimum(g[j], g[j + 1] + 0.004)
        vs = [[bm.verts.new((xx * wide(zz), g[j, i] - 0.012 + 0.05 * abs(xx) ** 3, zz)) for i, xx in enumerate(xs)] for j, zz in enumerate(zs)]
        for j in range(14):
            for i in range(12): bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
        o = rigid('apron', bm, rig, 'pelvis', 'apron'); g0 = o.vertex_groups['pelvis']; g1 = o.vertex_groups.new(name='spine_02'); gl, gr = o.vertex_groups.new(name='thigh_l'), o.vertex_groups.new(name='thigh_r')
        for v in o.data.vertices:
            up = min(1, max(0, (v.co.z - P - 0.05) / 0.12)); dn = min(0.75, max(0, (P - 0.02 - v.co.z) / 0.25)); side = min(1, max(0, v.co.x / 0.12 * 0.5 + 0.5))
            g1.add([v.index], up, 'REPLACE'); g0.add([v.index], max(0, 1 - up - dn), 'REPLACE'); gl.add([v.index], dn * side, 'REPLACE'); gr.add([v.index], dn * (1 - side), 'REPLACE')
    for o in bpy.data.objects:
        if o.type == 'MESH':
            for f in o.data.polygons: f.use_smooth = True
    print(name, {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{ROOT}/.art/{name}.glb', export_format='GLB', use_selection=True, export_image_format='NONE', export_animations=False, export_vertex_color='ACTIVE', export_all_influences=False, export_yup=True, export_skins=True, export_morph=False)
    subprocess.run(['npx', '-y', '@gltf-transform/cli', 'optimize', f'{ROOT}/.art/{name}.glb', f'{OUT}/{name}.glb', '--compress', 'meshopt', '--simplify', 'false', '--join', 'false', '--flatten', 'false', '--instance', 'false', '--palette', 'false', '--prune', 'false', '--weld', 'true'], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)

def picture(src, dst, size, *more): subprocess.run(['cwebp', '-quiet', '-q', '80', '-resize', str(size), str(size), *more, f'{D}/{src}', '-o', f'{OUT}/{dst}.webp'], check=True)
if '--pictures' not in sys.argv:
    for n, p in PEOPLE.items(): make(n, p)
for n, s in (('man', 'young_caucasian_male'), ('woman', 'young_caucasian_female')):
    d = f'{D}/skins/{s}'; picture(f'skins/{s}/' + next(f for f in os.listdir(d) if 'diffuse' in f), f'skin-{n}', 1024)
for n, s in (('man', 'male_casualsuit01'), ('tee', 'male_casualsuit06'), ('woman', 'female_casualsuit01')):
    for k in ('diffuse', 'normal', 'ao'): picture(f'clothes/{s}/{s}_{k}.png', f'suit-{n}-{k}', 1024)
for k, h in {**HAIR['man'], **HAIR['woman']}.items(): picture(f'hair/{h}/' + next(f for f in os.listdir(f'{D}/hair/{h}') if f.endswith('.png') and 'normal' not in f), k, 512, '-alpha_q', '90')
for s in ('shoes02', 'shoes04'): picture(f'clothes/{s}/' + next(f for f in os.listdir(f'{D}/clothes/{s}') if 'diffuse' in f), s, 512)
picture('eyebrows/eyebrow001/eyebrow001.png', 'brows', 256); picture('eyes/materials/brown_eye.png', 'eyes', 256); picture('eyelashes/eyelashes02/' + next(f for f in os.listdir(f'{D}/eyelashes/eyelashes02') if f.endswith('.png')), 'lashes', 256)
