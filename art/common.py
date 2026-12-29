"""Shared helpers: tiny mesh builder, the one camera and light everything is rendered with."""
import bpy, math, numpy as np, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TMP = os.path.join(ROOT, '.art'); os.makedirs(TMP, exist_ok=True)
PPM = 32                              # pixels per metre in the game
TILT = math.radians(40)               # camera tilt from straight down
RISE = math.tan(TILT)                 # one metre up = RISE metres up the screen
SUN = np.array([0.75, 0.35, -0.95])   # from the left, a little from the front

V = lambda *a: np.array(a, float)
unit = lambda v: v / (np.linalg.norm(v) or 1)

def ball(nu=16, nv=9):
    v = [[0, 0, 1]]
    for j in range(1, nv):
        a = math.pi * j / nv
        v += [[math.sin(a) * math.cos(2 * math.pi * i / nu), math.sin(a) * math.sin(2 * math.pi * i / nu), math.cos(a)] for i in range(nu)]
    v.append([0, 0, -1]); f = []
    for i in range(nu): f.append((0, 1 + i, 1 + (i + 1) % nu))
    for j in range(nv - 2):
        for i in range(nu): a = 1 + j * nu; f.append((a + i, a + nu + i, a + nu + (i + 1) % nu, a + (i + 1) % nu))
    a = 1 + (nv - 2) * nu
    for i in range(nu): f.append((a + i, len(v) - 1, a + (i + 1) % nu))
    return np.array(v, float), f
BALL = ball(); TINY = ball(8, 5)

class Mesh:
    def __init__(s): s.v, s.f, s.m, s.smooth, s.n = [], [], [], [], 0
    def add(s, v, f, m, smooth=True):
        s.v.append(np.asarray(v, float)); s.f += [tuple(i + s.n for i in q) for q in f]
        s.m += [m] * len(f); s.smooth += [smooth] * len(f); s.n += len(v)
    def ellipsoid(s, c, r, m, axes=None, shape=None, tiny=False):
        """axes: 3x3 rows = local x, y, z directions. shape(dirs) -> radius factor"""
        v, f = TINY if tiny else BALL
        k = v * (shape(v)[:, None] if shape else 1) * np.asarray(r, float)
        s.add(np.asarray(c) + (k @ axes if axes is not None else k), f, m)
    def tube(s, rings, m, caps=True, smooth=True, n=12):
        """rings: list of (centre, axis_a * radius, axis_b * radius)"""
        v = []; f = []
        for c, a, b in rings: v += [np.asarray(c) + np.asarray(a) * math.cos(2 * math.pi * i / n) + np.asarray(b) * math.sin(2 * math.pi * i / n) for i in range(n)]
        for j in range(len(rings) - 1):
            for i in range(n): a = j * n; f.append((a + i, a + (i + 1) % n, a + n + (i + 1) % n, a + n + i))
        if caps: f += [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))]
        s.add(v, f, m, smooth)
    def limb(s, p, q, r0, r1, m):
        p, q = np.asarray(p, float), np.asarray(q, float); d = unit(q - p)
        a = unit(np.cross(d, V(0.3, 0.2, 1) if abs(d[2]) < 0.9 else V(1, 0, 0))); b = np.cross(d, a)
        s.tube([(p, a * r0, b * r0), (q, a * r1, b * r1)], m, False)
        s.ellipsoid(p, [r0] * 3, m, tiny=True); s.ellipsoid(q, [r1] * 3, m, tiny=True)
    def cyl(s, c, r, h, m, r2=None, n=16, smooth=True):
        c = np.asarray(c, float); r2 = r if r2 is None else r2
        s.tube([(c, V(r, 0, 0), V(0, r, 0)), (c + V(0, 0, h), V(r2, 0, 0), V(0, r2, 0))], m, True, False, n)
        if smooth:
            for i in range(-n - 2, -2): s.smooth[i] = True
    def box(s, lo, hi, m, turn=0, bevel=0):
        """axis aligned box from lo to hi; turn rotates around its centre (radians)"""
        lo, hi = np.asarray(lo, float), np.asarray(hi, float); c = (lo + hi) / 2; h = (hi - lo) / 2; b = min(bevel, *(h * 0.9))
        v = []
        if b <= 0:
            v = [[x, y, z] for z in (-h[2], h[2]) for x, y in ((-h[0], -h[1]), (h[0], -h[1]), (h[0], h[1]), (-h[0], h[1]))]; n = 4; L = 2
        else:
            n = 8; L = 4
            for z, i in ((-h[2], b), (-h[2] + b, 0), (h[2] - b, 0), (h[2], b)):
                X, Y = h[0] - i, h[1] - i
                v += [[-X + b, -Y, z], [X - b, -Y, z], [X, -Y + b, z], [X, Y - b, z], [X - b, Y, z], [-X + b, Y, z], [-X, Y - b, z], [-X, -Y + b, z]]
        v = np.array(v)
        if turn: k = np.array([[math.cos(turn), math.sin(turn), 0], [-math.sin(turn), math.cos(turn), 0], [0, 0, 1]]); v = v @ k
        f = [tuple(range(n))[::-1], tuple(range((L - 1) * n, L * n))]
        for j in range(L - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
        s.add(v + c, f, m, False)
    def beam(s, p, q, w, t, m):
        """square bar between two points"""
        p, q = np.asarray(p, float), np.asarray(q, float); d = unit(q - p)
        a = unit(np.cross(d, V(0, 0, 1) if abs(d[2]) < 0.95 else V(0, 1, 0))); b = np.cross(d, a)
        k = [(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)]
        v = [e + a * x + b * y for e in (p, q) for x, y in k]
        s.add(v, [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], m, False)
    def object(s, name, mats, zscale=1):
        me = bpy.data.meshes.new(name); me.from_pydata((np.concatenate(s.v) * [1, 1, zscale]).tolist() if s.v else [], [], s.f)
        for m in mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', s.smooth); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    sc.cycles.device = 'GPU'; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
    sc.cycles.max_bounces = 4; sc.render.use_persistent_data = True
    return sc

def light(sun=3.2, sky=(0.62, 0.72, 0.95), power=0.55, soft=2.5):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.angle = math.radians(soft); l.color = (1, 0.95, 0.86)
    o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = Vector(SUN).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = power

def camera(x0, y0, w, h, ppm):
    """Shows ground from (x0, y0) = top left, w x h metres; y is north."""
    sc = bpy.context.scene; cam = sc.camera
    if not cam: cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    c = V(x0 + w / 2, y0 - h / 2, 0); d = 300
    cam.location = c + V(0, -math.sin(TILT), math.cos(TILT)) * d; cam.rotation_euler = (TILT, 0, 0)
    cam.data.type = 'ORTHO'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w; cam.data.clip_end = 900
    r = sc.render; r.resolution_x = round(w * ppm); r.resolution_y = round(h * ppm); r.resolution_percentage = 100
    # wide pixels undo the squash of looking at the ground from an angle
    r.pixel_aspect_x = 1 / math.cos(TILT); r.pixel_aspect_y = 1

def render(path, samples=48, denoise=True, sharp=False):
    sc = bpy.context.scene; sc.cycles.samples = samples; sc.cycles.use_denoising = denoise; sc.cycles.use_adaptive_sampling = not sharp
    sc.cycles.pixel_filter_type = 'BOX' if sharp else 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 0.01 if sharp else 1.2
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '8'; sc.render.image_settings.compression = 5
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def pixels(path):
    """uint8 array [row from the top][column][rgba], values as stored in the file"""
    im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); w, h = im.size; bpy.data.images.remove(im)
    return np.rint(a.reshape(h, w, 4)[::-1] * 255).astype(np.uint8)

def write_png(path, a):
    """a: uint8 [h][w] or [h][w][c]"""
    import zlib, struct
    a = a if a.ndim == 3 else a[:, :, None]; h, w, c = a.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, w * c)], 1).tobytes()
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(path, 'wb') as f: f.write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, {1: 0, 3: 2, 4: 6}[c], 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b''))

def lin(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def flat(name, color, rough=0.9, metal=0.0, emit=0.0, spec=0.3):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = (*lin(color), 1) if isinstance(color, str) else (*color, 1)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    return m

def glow(name, v):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (v, v, v, 1); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); return m

def crop(a):
    ys, xs = np.nonzero(a[:, :, 3] > 0); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def clean(img, SS):
    """average down, hard edges, darker rim"""
    h, w = img.shape[0] // SS, img.shape[1] // SS; b = img[:h * SS, :w * SS].reshape(h, SS, w, SS, 4).astype(float); a = b[..., 3:] / 255
    s = a.sum((1, 3)); rgb = (b[..., :3] * a).sum((1, 3)) / np.maximum(s, 1e-6); on = s[..., 0] / SS ** 2 >= 0.42
    pad = np.pad(on, 1); inner = pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]; rgb = np.where((on & ~inner)[..., None], rgb * 0.55 + [4, 2, 8], rgb)
    return np.dstack([rgb, on * 255.0]).round().clip(0, 255).astype(np.uint8) * on[..., None]
