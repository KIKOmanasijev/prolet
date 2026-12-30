"""Sprites of everything people can walk behind, plus the drinks. blender -b --python art/things.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import models
from models import build, palette
import json

SIGNS = json.load(open(f'{TMP}/town.json'))['signs']; models.SIGNS = SIGNS

LIST = [('tree', v) for v in range(4)] + [('pine', v) for v in range(2)] + [('bush', v) for v in range(4)] + [('car', v) for v in range(6)] + [('counter', v) for v in range(7)] + [('plant', 0), ('plant', 1), ('swing', 0), ('swing', 1), ('espresso', 1), ('kiosk', 1)] + [('side', v) for v in range(6)] + [('wall', v) for v in (1, 3, 4, 7, 9, 10, 12, 14, 19)] + [('sign', i) for i, g in enumerate(SIGNS) if g.get('stand')] \
     + [('auto', c * 16 + h) for c in range(6) for h in range(16)] + [('stall', v) for v in range(4)] + [('xmas', 0)] + [(k, 0) for k in ('bench', 'lamp', 'bin', 'monument', 'slide', 'kiosk', 'jukebox', 'board', 'fountain', 'postbox', 'toilet', 'sink', 'ashtray', 'tall', 'stool')] + [('table', 2), ('table', 3), ('table', 4)] + [('long', v) for v in range(3)] + [(k, v) for v in range(4) for k in ('seat', 'back')] + [(k, v) for v in range(4) for k in ('laptop', 'lapshut')]

def drinks(M, P, i, o):
    x, y, _ = o; C = lambda z, r, h, m, r2=None, dx=0, dy=0, n=20: M.cyl((x + dx, y + dy, z), r, h, P[m], r2, n)
    L = lambda p, q, r, m: M.limb(np.add(p, o), np.add(q, o), r, r, P[m])
    def handle(z, r, h, m, t=0.035):
        pts = [(r + math.sin(a) * h * 0.55, 0, z + h / 2 + math.cos(a) * h * 0.42) for a in np.linspace(0.1, math.pi - 0.1, 7)]; [L(a, b, t, m) for a, b in zip(pts, pts[1:])]
    saucer = lambda r=0.42: (C(0, r * 0.6, 0.04, 'white'), C(0.03, r * 0.7, 0.05, 'white', r))
    def mug(r, h, top, foam=None):
        saucer(r * 1.55); C(0.07, r * 0.7, h, 'white', r); C(0.07 + h - 0.03, r * 0.9, 0.035, top); handle(0.1, r * 0.95, h, 'white')
        if foam: M.ellipsoid((x, y, 0.07 + h + 0.0), (r * 0.62, r * 0.55, 0.05), P[foam])
    def glass(r, h, fill, top=None, tall=0.86): C(0, r, 0.05, 'ice'); C(0.05, r * 0.96, h * tall, fill, r * 1.05); C(0.05 + h * tall, r * 1.07, h * (1 - tall), top or 'ice', r * 1.1)
    if i == 0: mug(0.25, 0.30, 'latte', 'foam')
    if i == 1: mug(0.20, 0.22, 'coffee')
    if i == 2: saucer(0.4); C(0.06, 0.17, 0.26, 'brass', 0.21); C(0.32, 0.21, 0.05, 'brass', 0.19); C(0.365, 0.165, 0.02, 'coffee'); handle(0.08, 0.19, 0.26, 'brass')
    if i == 3: mug(0.31, 0.32, 'foam', 'latte')
    if i == 4: glass(0.21, 0.42, 'tea'); handle(0.05, 0.2, 0.4, 'ice'); M.ellipsoid((x - 0.17, y - 0.02, 0.47), (0.03, 0.1, 0.1), P['yellow']); L((0.05, 0.08, 0.3), (0.16, 0.1, 0.75), 0.025, 'steel')
    if i == 5: glass(0.2, 0.62, 'juice'); L((0.03, 0.05, 0.4), (0.15, 0.08, 0.98), 0.03, 'red'); M.ellipsoid((x - 0.2, y, 0.62), (0.035, 0.12, 0.12), P['orange'])
    if i == 6: glass(0.19, 0.60, 'fizz'); [M.ellipsoid((x + a, y - 0.05, 0.66), (0.07, 0.07, 0.05), P['white']) for a in (-0.06, 0.08)]
    if i == 7: glass(0.25, 0.62, 'beer', 'foam', 0.80); M.ellipsoid((x, y, 0.70), (0.27, 0.27, 0.09), P['foam']); handle(0.1, 0.26, 0.5, 'ice', 0.045)
    if i == 8: M.cyl((x, y, 0), 0.42, 0.035, P['steel'], 0.46, 28); M.cyl((x, y, 0.036), 0.40, 0.004, P['gray'], None, 28)

SS = 3
sc = reset(); light(3.0, power=0.75); P, mats = palette()
for k, c in dict(ice='#cfe3ea', latte='#b8793f', coffee='#2e170b', foam='#f3e6cb', tea='#b5621d', juice='#ee9420', fizz='#a9d6ea', beer='#dd9a1c').items(): P[k] = len(mats); mats.append(flat(k, c, 0.3, spec=0.5))
models.signs(P, mats, SIGNS); P['laplit'] = len(mats); mats.append(flat('laplit', '#8fd4ff', 0.4, emit=0.55))
GX, GY = 6.0, 9.0; cols = 8; rows = -(-len(LIST) // cols)
for i, (k, v) in enumerate(LIST):
    ax, ay = (i % cols + 0.5) * GX, -(i // cols) * GY - 6.0
    if k == 'auto':                     # a drivable car turned one sixteenth at a time, standing on its middle
        a = (v % 16) * math.pi / 8; M = Mesh(); build(M, P, 'car', v // 16); o = M.object(k, mats); o.rotation_euler = (0, 0, -a); o.location = (ax - 2.05 * math.sin(a), ay - 2.05 * math.cos(a), 0); continue
    M = Mesh(); build(M, P, k, v, v if k == 'table' else 3); o = M.object(k, mats); o.location = (ax, ay, 0)
camera(0, 0, cols * GX, rows * GY, PPM * SS); render(f'{TMP}/things.png', 32, False)
img = pixels(f'{TMP}/things.png'); parts = {}
for i, (k, v) in enumerate(LIST):
    x0, y0 = round(i % cols * GX * PPM), round(i // cols * GY * PPM); cell = clean(img[y0 * SS:(y0 + round(GY * PPM)) * SS, x0 * SS:(x0 + round(GX * PPM)) * SS], SS)
    l, t, r, b = crop(cell); parts[f'{k}{v}'] = (cell[t:b, l:r], round(GX / 2 * PPM) - l, round(6.0 * PPM) - t)
for o in list(sc.collection.objects):
    if o.type == 'MESH': o.hide_render = True
M = Mesh()
for i in range(9): drinks(M, P, i, V(i * 1.5 + 0.75, -1.0, 0))
M.object('drinks', mats)
for name, ppm in (('drink', 13), ('menu', 26)):
    camera(0, 0, 13.5, 1.5, ppm * 6); render(f'{TMP}/{name}.png', 32, False); img = pixels(f'{TMP}/{name}.png'); step = round(1.5 * ppm)
    for i in range(9):
        x0 = round(i * 1.5 * ppm); cell = clean(img[:step * 6, x0 * 6:(x0 + step) * 6], 6); l, t, r, b = crop(cell); parts[f'{name}{i}' if i < 8 else f'{name}tray'] = (cell[t:b, l:r], round((0.75 * ppm) - l), round(1.0 * ppm) - t)
# pack in shelves, tallest first
order = sorted(parts, key=lambda k: -parts[k][0].shape[0]); W = 768; x = y = shelf = 0; index = {}
for k in order:
    h, w = parts[k][0].shape[:2]
    if x + w > W: x = 0; y += shelf + 1; shelf = 0
    index[k] = [x, y, int(w), int(h), int(parts[k][1]), int(parts[k][2])]; x += w + 1; shelf = max(shelf, h)
sheet = np.zeros((y + shelf, W, 4), np.uint8)
for k, (X, Y, w, h, _, _) in index.items(): sheet[Y:Y + h, X:X + w] = parts[k][0]
write_png(f'{ROOT}/src/art/things.png', sheet); json.dump(index, open(f'{ROOT}/src/art/things.json', 'w'), separators=(',', ':')); print('things', sheet.shape)
