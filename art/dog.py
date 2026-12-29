"""Serdzho the street dog, every pose from eight sides. blender -b --python art/dog.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import json

CW, CH, AX, AY, SS = 64, 64, 32, 44, 4   # cell size, the spot between his paws, oversampling
UP = V(0, 0, 1)
TAN, DARK, CREAM, NOSE, EYE, TAG, MOUTH, TONGUE = range(8)
COLORS = ['#c48a4c', '#4a3226', '#ecd3a6', '#1c1518', '#1a1216', '#ffd23a', '#5a1f24', '#e0707a']
ease = lambda t: t * t * (3 - 2 * t)
mix = lambda a, b, t: a + (b - a) * t
rot = lambda v, axis, a: v * math.cos(a) + np.cross(axis, v) * math.sin(a) + axis * (axis @ v) * (1 - math.cos(a))

def ik(a, b, l1, l2, pole):
    d = b - a; n = np.linalg.norm(d); m = (l1 + l2) * 0.999
    if n > m: b = a + d / n * m; d = b - a; n = m
    k = (l1 * l1 - l2 * l2 + n * n) / (2 * n); h = math.sqrt(max(0, l1 * l1 - k * k)); u = d / n
    return a + u * k + unit(pole - u * (pole @ u)) * h, b

def step(t, duty, stride, lift):
    """One paw over one cycle; on the ground it moves back exactly as fast as the body moves on."""
    t %= 1; r = stride * duty / 2
    if t < duty: return r * (1 - 2 * t / duty), 0.0
    k = (t - duty) / (1 - duty); return mix(-r, r, ease(k)), lift * math.sin(math.pi * k)

# feet: front right, front left, back right, back left as (forward, height)
def stand(wag=0.0, **k): return dict(dict(hip=(-0.27, 0.50), sho=(0.25, 0.52), feet=[(0, 0), (0.02, 0), (0, 0), (-0.03, 0)], head=(0.24, 0.29), pitch=0.0, jaw=0.0, wag=wag, tail=0.9), **k)
def walk(t):
    b = 0.010 * math.cos(4 * math.pi * t)
    return stand(0.35 * math.sin(2 * math.pi * t), hip=(-0.27, 0.49 + b), sho=(0.25, 0.51 - b), head=(0.27, 0.23 + b), feet=[step(t + o, 0.62, 0.74, 0.07) for o in (0, 0.5, 0.75, 0.25)], tail=0.6)
def trot(t):
    b = 0.022 * math.sin(4 * math.pi * t)
    return stand(0.2 * math.sin(2 * math.pi * t), hip=(-0.27, 0.49 + b), sho=(0.26, 0.51 + b), head=(0.29, 0.22), feet=[step(t + o, 0.45, 1.16, 0.12) for o in (0, 0.5, 0.5, 0)], tail=0.5, jaw=0.25)
def sit(wag, jaw=0.22): return stand(wag, hip=(-0.17, 0.19), sho=(0.13, 0.50), head=(0.15, 0.32), feet=[(-0.08, 0), (-0.07, 0), (0.25, 0), (0.25, 0)], tail=-0.35, jaw=jaw, sit=True)
def sad(i):
    # shrinks down, head low and turned up a little, tail between his legs
    b = [0, 0.012, 0.02, 0.008][i]
    return stand([0.06, -0.06, 0.04, -0.04][i], hip=(-0.21, 0.27 - b), sho=(0.17, 0.40 - b), head=(0.24, 0.10 - b), pitch=0.12, jaw=[0.05, 0.3, 0.35, 0.1][i], feet=[(0.08, 0), (0.09, 0), (0.05, 0), (0.03, 0)], tail=-1.15, sad=True)
def slink(t):
    p = walk(t); p.update(hip=(-0.26, p['hip'][1] - 0.07), sho=(0.24, p['sho'][1] - 0.06), head=(0.29, 0.04), wag=0.0, tail=-1.1, sad=True); return p
def bark(i):
    b = [0.2, 0.7, 1.0, 0.35][i]
    return stand([0.3, -0.3, 0.3, -0.3][i], hip=(-0.29, 0.47), sho=(0.23 + 0.03 * b, 0.51 + 0.04 * b), head=(0.23 + 0.04 * b, 0.28 + 0.03 * b), pitch=0.38 * b, jaw=b, tail=1.2)

def dog(M, p, h, at):
    a = h * math.pi / 4; F = V(math.sin(a), -math.cos(a), 0); R = np.cross(F, UP)
    P = lambda x, y, z: at + R * x + F * y + UP * z
    (hy, hz), (sy, sz) = p['hip'], p['sho']; hip, sho = P(0, hy, hz), P(0, sy, sz); A = unit(sho - hip); B = np.cross(R, A); L = np.linalg.norm(sho - hip); ax = np.array([R, A, B]); up = B
    T = lambda t, w, d, off=0.0: (hip + A * (t * L) + up * off, R * w * 1.15, up * d * 1.06)
    M.tube([T(-0.20, 0.05, 0.06, 0.02), T(-0.08, 0.110, 0.120), T(0.22, 0.112, 0.112, 0.004), T(0.50, 0.128, 0.140, -0.014), T(0.85, 0.140, 0.168, -0.030), T(1.10, 0.110, 0.130, -0.005), T(1.24, 0.05, 0.06, 0.02)], TAN, n=16)
    M.ellipsoid(hip + A * L * 0.42 + up * 0.050, [0.134, 0.33, 0.098], DARK, ax)                 # dark saddle
    M.ellipsoid(sho + A * 0.075 - up * 0.055, [0.10, 0.085, 0.125], CREAM, ax)                  # pale chest
    # legs
    for i, (y, z) in enumerate(p['feet']):
        s = 1 if i % 2 == 0 else -1; front = i < 2; seated = p.get('sit') and not front
        root = (sho - up * 0.05 + R * s * 0.085) if front else (hip + R * s * 0.085 - UP * 0.01)
        base = sy + 0.0 if front else hy
        paw = P(s * (0.16 if seated else 0.082), base + y, z + 0.045); knee, paw = ik(root, paw, 0.235, 0.245, (-F if front else F + UP * (0.8 if seated else 0) + R * s * (0.5 if seated else 0)))
        M.limb(root, knee, 0.068 if front else 0.088, 0.046, TAN); M.limb(knee, paw, 0.044, 0.034, TAN)
        M.ellipsoid(paw + F * 0.025 - UP * 0.008, [0.044, 0.062, 0.036], CREAM, np.array([R, F, UP]))
    # tail
    q = hip - A * 0.10 + up * 0.05; d = unit(-F * math.cos(p['tail']) + UP * math.sin(p['tail']) + R * p['wag'] * 0.8)
    for j, (l, r0, r1, m) in enumerate([(0.13, 0.042, 0.040, DARK), (0.12, 0.040, 0.034, TAN), (0.10, 0.034, 0.014, CREAM)]):
        e = q + d * l; M.limb(q, e, r0, r1, m); q = e; d = unit(d + UP * 0.30 + R * p['wag'] * 0.45)
    # head
    k = p['pitch']; hf = rot(F, R, k); hu = np.cross(R, hf); c = sho + F * (p['head'][0] - 0.05) + UP * (p['head'][1] - 0.04); hx = np.array([R, hf, hu]); H = lambda x, y, z: c + R * x + hf * y + hu * z
    M.limb(sho + A * 0.03, c - hf * 0.045 - hu * 0.03, 0.122, 0.100, TAN)
    M.ellipsoid(c, [0.134, 0.142, 0.122], TAN, hx); M.ellipsoid(H(0, -0.02, 0.035), [0.106, 0.112, 0.096], DARK, hx)
    M.limb(H(0, 0.09, -0.018), H(0, 0.215, -0.030), 0.068, 0.048, CREAM); M.ellipsoid(H(0, 0.262, -0.010), [0.034, 0.026, 0.026], NOSE, hx)
    j = p['jaw'] * 0.75
    if j > 0.05:
        e = lambda y: H(0, 0.07 + math.cos(j) * y, -0.055 - math.sin(j) * y)
        M.limb(e(0), e(0.13), 0.046, 0.034, CREAM); M.limb(H(0, 0.08, -0.05), H(0, 0.19, -0.06 - 0.03 * j), 0.040, 0.028, MOUTH); M.limb(e(0.04) + hu * 0.028, e(0.145) + hu * 0.022, 0.027, 0.022, TONGUE)
    for s in (1, -1):
        M.ellipsoid(H(s * 0.060, 0.108, 0.040), [0.025, 0.018, 0.027], EYE, hx, tiny=True)
        if p.get('sad'):  # ears flat against the neck
            M.limb(H(s * 0.095, -0.03, 0.075), H(s * 0.150, -0.10, 0.045), 0.044, 0.030, DARK); M.limb(H(s * 0.150, -0.10, 0.045), H(s * 0.165, -0.165, 0.0), 0.030, 0.012, DARK); continue
        M.limb(H(s * 0.082, -0.03, 0.085), H(s * 0.118, -0.035, 0.155), 0.044, 0.028, DARK); M.limb(H(s * 0.118, -0.035, 0.155), H(s * 0.140, 0.03, 0.125), 0.028, 0.012, DARK)
    M.ellipsoid(H(-0.128, 0.005, 0.120), [0.020, 0.024, 0.026], TAG, hx, tiny=True)               # the tag every looked-after street dog has

ALL = [('idle', [stand(w) for w in (0.5, 0, -0.5, 0)]), ('walk', [walk(i / 8) for i in range(8)]), ('trot', [trot(i / 8) for i in range(8)]), ('sit', [sit(w, j) for w, j in ((0.7, 0.2), (0, 0.3), (-0.7, 0.2), (0, 0.3))]), ('bark', [bark(i) for i in range(4)]), ('sad', [sad(i) for i in range(4)]), ('slink', [slink(i / 8) for i in range(8)])]
todo = [(h, p) for _, fr in ALL for h in range(8) for p in fr]; cols = 16; rows = -(-len(todo) // cols)
sc = reset(); light(2.9, power=0.72); mats = [flat(f'd{i}', c, 0.85, spec=0.2) for i, c in enumerate(COLORS)]
SX, SY = CW / PPM, CH / PPM; M = Mesh()
GX, GY = SX * 1.25, SY * 1.6                                                                      # apart, so shadows stay in their own cell
for i, (h, p) in enumerate(todo): dog(M, p, h, V((i % cols + 0.5) * GX, -(i // cols + 0.6) * GY, 0))
M.object('dog', mats); camera(0, 0, cols * GX, rows * GY, PPM * SS); render(f'{TMP}/dog.png', 24, False); img = pixels(f'{TMP}/dog.png')
out = np.zeros((rows * CH, cols * CW, 4), np.uint8)
for i in range(len(todo)):
    x0 = round((i % cols + 0.5) * GX * PPM * SS) - AX * SS; y0 = round((i // cols + 0.6) * GY * PPM * SS) - AY * SS
    x, y = i % cols * CW, i // cols * CH; out[y:y + CH, x:x + CW] = clean(img[y0:y0 + CH * SS, x0:x0 + CW * SS], SS)
write_png(f'{ROOT}/src/art/dog.png', out); at = 0; anims = {}
for n, fr in ALL: anims[n] = dict(at=at, frames=len(fr)); at += len(fr) * 8
json.dump(dict(cw=CW, ch=CH, ax=AX, ay=AY, cols=cols, anims=anims), open(f'{ROOT}/src/art/dog.json', 'w'), separators=(',', ':')); print('dog', out.shape)
