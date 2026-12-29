"""Every pose of a person, as shade + part number sheets that the game colours in.
blender -b --python art/people.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import json

CW, CH, AX, AY, SS = 48, 76, 24, 56, 3   # cell size, feet position in the cell, oversampling
UP = V(0, 0, 1)
SKIN, SHIRT, PANTS, SHOE, EYE, DARK, APRON = 1, 2, 3, 4, 5, 6, 7
HAIR, HAT, TRIM = 1, 2, 3
SQUASH = 0.92                           # a touch shorter than life reads better from above
HS = 1.16                              # head size

def ik(a, b, l1, l2, pole):
    """elbow or knee between a and b, bending towards pole; b is pulled in when out of reach"""
    d = b - a; n = np.linalg.norm(d); m = (l1 + l2) * 0.999
    if n > m: b = a + d / n * m; d = b - a; n = m
    k = (l1 * l1 - l2 * l2 + n * n) / (2 * n); h = math.sqrt(max(0, l1 * l1 - k * k)); u = d / n
    p = pole - u * (pole @ u); return a + u * k + unit(p) * h, b

def rot(v, axis, a): return v * math.cos(a) + np.cross(axis, v) * math.sin(a) + axis * (axis @ v) * (1 - math.cos(a))
mix = lambda a, b, t: a + (b - a) * t
ease = lambda t: t * t * (3 - 2 * t)

# ---------------------------------------------------------------- poses
# feet: (side, forward, height, pitch); arms: ('swing', forward angle, elbow) or ('to', side, forward, height)
def stand(b=0.0):
    return dict(hip=0.79 + b * 0.006, chest=b * 0.012, feet=[(0.095, 0.0, 0, 0), (0.095, 0.03, 0, 0)], arms=[('swing', 0.04, 0.22 + b * 0.04), ('swing', 0.02, 0.2 + b * 0.04)])

def gait(t, duty, reach, lift, kick):
    """One foot over one cycle. On the ground it moves back at constant speed, so it never slides."""
    t %= 1
    if t < duty:
        k = t / duty; y = reach * (1 - 2 * k)
        z = 0.0; p = 0.35 * max(0, 1 - k * 5) - 0.75 * max(0, (k - 0.7) / 0.3) ** 1.5
    else:
        k = (t - duty) / (1 - duty); y = mix(-reach, reach, ease(k))
        z = lift * math.sin(math.pi * k) + kick * math.sin(math.pi * min(1, k * 1.6)) * (1 - k); p = mix(-0.75, 0.35, ease(k))
    return y, z, p

def walk(t):
    f = [(0.08, *gait(t + o, 0.6, 0.36, 0.06, 0.10)) for o in (0, 0.5)]
    s = math.cos(2 * math.pi * t)       # +1 when the right foot is in front
    return dict(hip=0.765 - 0.02 * math.cos(4 * math.pi * t), sway=0.02 * math.sin(2 * math.pi * t), lean=0.05, twist=0.16 * s, feet=f,
                arms=[('swing', -0.50 * s + 0.04, 0.32 + 0.12 * -s), ('swing', 0.50 * s + 0.04, 0.32 + 0.12 * s)])

def run(t):
    f = [(0.06, *gait(t + o, 0.36, 0.35, 0.10, 0.36)) for o in (0, 0.5)]
    s = math.cos(2 * math.pi * (t + 0.03))
    return dict(hip=0.735 + 0.035 * math.sin(4 * math.pi * t - 1.9), lean=0.2, twist=0.26 * s, feet=f,
                arms=[('swing', -0.75 * s - 0.15, 1.3), ('swing', 0.75 * s - 0.15, 1.3)])

def sit(b=0.0, **k):
    p = dict(hip=0.52, chest=b * 0.012, back=0.0, lean=0.06, feet=[(0.11, 0.40, 0, 0), (0.12, 0.36, 0, 0)], arms=[('to', 0.17, 0.36, 0.80), ('to', 0.15, 0.38, 0.80)]); p.update(k); return p

def lower(t):
    """standing (0) to seated (1)"""
    a, b = stand(), sit(); e = ease(t)
    return dict(hip=mix(a['hip'], b['hip'], e), back=-0.26 * (1 - e), lean=0.06 + 0.5 * math.sin(math.pi * t),
                feet=[tuple(mix(x, y, e) for x, y in zip((q[0], 0.18 + q[1], 0, 0), r)) for q, r in zip(a['feet'], b['feet'])],
                arms=[('to', 0.24, mix(0.12, 0.34, e), mix(0.72, 0.80, e))] * 2)

def sip(t):
    e = ease(t); return sit(arms=[('to', mix(0.12, 0.02, e), mix(0.36, 0.20, e), mix(0.80, 1.10, e)), ('to', 0.15, 0.38, 0.80)], nod=-0.28 * max(0, t - 0.6) / 0.4)
TALK = [(0.20, 0.36, 0.92, 0.10), (0.27, 0.34, 1.02, 0.02), (0.24, 0.40, 0.95, -0.08), (0.14, 0.38, 0.86, 0.06)]
def talk(i):
    x, y, z, n = TALK[i]; x2, y2, z2, _ = TALK[(i + 2) % 4]
    return sit(arms=[('to', x, y, z), ('to', mix(0.15, x2, 0.5), y2, mix(0.80, z2, 0.45))], nod=n, turn=[0.12, 0.0, -0.12, 0.0][i])
def typing(i):
    a, b = [(0, 0.03), (0.025, 0), (0.005, 0.035), (0.03, 0.005)][i]
    return sit(lean=0.13, nod=-0.10, arms=[('to', 0.085 + a * 0.4, 0.50, 0.83 + a), ('to', 0.085 + b * 0.4, 0.50, 0.83 + b)])
def tray(p):
    p = dict(p); p['arms'] = [p['arms'][0], ('to', 0.20, 0.30, 1.02)]; p['lean'] = 0.02; return p
def reach(t):
    p = stand(); e = ease(t); p.update(lean=0.05 + 0.24 * e, arms=[('to', mix(0.2, 0.08, e), mix(0.12, 0.48, e), mix(0.8, 0.92, e)), p['arms'][1]], nod=0.2 * e); return p
def work(i):
    a = [0, 1, 0, -1][i]; p = stand(); p.update(lean=0.12, nod=0.22, arms=[('to', 0.14 + 0.05 * a, 0.36 + 0.03 * a, 1.0 + 0.05 * a), ('to', 0.13, 0.36, 0.98 - 0.03 * a)]); return p
def wipe(i):
    a = i * math.pi / 2; p = stand(); p.update(nod=0.18, arms=[('to', 0.05 + 0.04 * math.cos(a), 0.30, 1.06 + 0.04 * math.sin(a)), ('to', 0.05, 0.28, 1.0)]); return p

ALL8, SEATS = list(range(8)), [0, 2, 4, 6]
EVERY = [('idle', [stand(b) for b in (0, 0.6, 1, 0.6)], ALL8), ('walk', [walk(i / 8) for i in range(8)], ALL8), ('run', [run(i / 8) for i in range(8)], ALL8),
         ('sit', [sit(b) for b in (0, 0.6, 1, 0.6)], SEATS), ('sip', [sip(t) for t in (0.25, 0.5, 0.75, 1)], SEATS), ('talk', [talk(i) for i in range(4)], SEATS), ('lower', [lower(t) for t in (0.1, 0.4, 0.65, 0.88)], SEATS), ('type', [typing(i) for i in range(4)], SEATS)]
STAFF = [('trayidle', [tray(stand())], ALL8), ('traywalk', [tray(walk(i / 8)) for i in range(8)], ALL8), ('reach', [reach(t) for t in (0.3, 0.65, 1)], SEATS), ('work', [work(i) for i in range(4)], [0, 4]), ('wipe', [wipe(i) for i in range(4)], [0])]

# ---------------------------------------------------------------- the body
def skeleton(p, h, at):
    a = h * math.pi / 4; F = V(math.sin(a), -math.cos(a), 0); R = np.cross(F, UP)
    sway, back, lean, tw = p.get('sway', 0), p.get('back', 0), p.get('lean', 0), p.get('twist', 0)
    base = at + F * -back; hip = base + UP * p['hip'] + R * sway
    up = rot(UP, R, -lean); fwd = rot(F, R, -lean)
    cr = rot(R, up, tw); cf = rot(fwd, up, tw); pr = rot(R, UP, -tw * 0.7)
    neck = hip + up * (0.54 + p.get('chest', 0)); nod, turn = p.get('nod', 0) - lean * 0.5 - 0.20, p.get('turn', 0)
    hf = rot(rot(F, UP, turn), R, -nod); hr = rot(R, UP, turn); hu = np.cross(hr, hf)
    return dict(F=F, R=R, base=base, hip=hip, up=up, fwd=fwd, cr=cr, cf=cf, pr=pr, neck=neck, head=neck + up * 0.035 + hu * 0.165 + hf * 0.015, hf=hf * 0.92, hr=hr * 1.09, hu=hu * 0.92)

def limbs(p, k):
    legs, arms = [], []
    for s, (x, y, z, pitch) in zip((1, -1), p['feet']):
        foot = k['base'] + k['R'] * (s * x) + k['F'] * y; f = rot(k['F'], k['R'], pitch); ankle = foot + UP * (z + 0.085 + 0.13 * max(0, -math.sin(pitch))) - k['F'] * 0.02
        a = k['hip'] + k['pr'] * (s * 0.09) - UP * 0.02; knee, ankle = ik(a, ankle, 0.385, 0.365, k['F'] + k['R'] * s * 0.12); legs.append((a, knee, ankle, f))
    for s, m in zip((1, -1), p['arms']):
        a = k['neck'] - k['up'] * 0.095 + k['cr'] * (s * 0.188)
        if m[0] == 'swing':
            d = rot(-k['up'], k['cr'], m[1]); d = unit(d + k['cr'] * s * 0.13); e = a + d * 0.27
            hand = e + unit(rot(d, k['cr'], m[2]) - k['cr'] * s * 0.10) * 0.25
        else:
            e, hand = ik(a, k['base'] + k['R'] * (s * m[1]) + k['F'] * m[2] + UP * m[3], 0.27, 0.26, -UP + k['R'] * s * 0.7 - k['F'] * 0.4)
        arms.append((a, e, hand))
    return legs, arms

def body(M, p, h, at):
    k = skeleton(p, h, at); legs, arms = limbs(p, k); up, cr, cf, hip, neck = k['up'], k['cr'], k['cf'], k['hip'], k['neck']; ax = np.array([k['hr'], k['hf'], k['hu']])
    for a, knee, ankle, f in legs:
        M.limb(a, knee, 0.105, 0.084, PANTS); M.limb(knee, ankle, 0.084, 0.072, PANTS)
        r = k['R']; u = np.cross(r, f); M.ellipsoid(ankle - u * 0.045 + f * 0.055, [0.070, 0.145, 0.058], SHOE, np.array([r, f, u]))
    pr = k['pr']; pf = np.cross(UP, pr)
    ring = lambda t, w, d, off=0.0, r=cr, f=cf: (hip + up * t + f * off, r * w, f * d)
    M.tube([ring(-0.09, 0.10, 0.09, 0, pr, pf), ring(-0.04, 0.155, 0.115, 0, pr, pf), ring(0.05, 0.158, 0.112, 0, pr, pf)], PANTS)
    M.tube([ring(0.015, 0.168, 0.120, 0, pr, pf), ring(0.06, 0.166, 0.128), ring(0.20, 0.164, 0.126, 0.004), ring(0.32, 0.178, 0.132, 0.010), ring(0.42, 0.176, 0.122, 0.004), ring(0.48, 0.140, 0.100), ring(0.535, 0.07, 0.066)], SHIRT, n=16)
    M.limb(neck - up * 0.03, neck + up * 0.07, 0.06, 0.055, SKIN)
    for s, (a, e, hand) in zip((1, -1), arms):
        M.limb(a, e, 0.066, 0.052, SHIRT); M.limb(e, mix(e, hand, 0.55), 0.052, 0.046, SHIRT); M.limb(mix(e, hand, 0.5), hand, 0.040, 0.036, SKIN)
        M.ellipsoid(hand + unit(hand - e) * 0.03, [0.048, 0.048, 0.055], SKIN, tiny=True)
    c = k['head']; hr, hf, hu = ax * HS
    # slightly narrower towards the chin
    M.ellipsoid(c, [0.152 * HS, 0.165 * HS, 0.170 * HS], SKIN, ax, lambda d: 1 - 0.10 * np.clip(-d[:, 2], 0, 1) * (np.abs(d[:, 0]) + 0.3))
    M.ellipsoid(c + hf * 0.168 - hu * 0.022, [0.022, 0.032, 0.030], SKIN, ax, tiny=True)
    for s in (1, -1):
        M.ellipsoid(c + hr * s * 0.152 - hu * 0.01, [0.022, 0.035, 0.045], SKIN, ax, tiny=True)
        M.ellipsoid(c + hr * s * 0.066 + hf * 0.142 + hu * 0.022, [0.034, 0.03, 0.046], EYE, ax, tiny=True)
    M.ellipsoid(c + hf * 0.146 - hu * 0.082, [0.042, 0.018, 0.012], DARK, ax, tiny=True)
    return k, arms

def apron(M, p, h, at):
    k = skeleton(p, h, at); up, cr, cf, hip = k['up'], k['cr'], k['cf'], k['hip']; v = []; f = []; n = 9
    rows = [(-0.32, 0.20, 0.235), (-0.05, 0.185, 0.175), (0.10, 0.170, 0.132), (0.34, 0.186, 0.140), (0.44, 0.15, 0.13)]; wide = [1.25, 1.35, 1.35, 0.75, 0.6]
    for (t, w, d), s in zip(rows, wide): v += [hip + (up if t > 0 else UP) * t + cf * 0.006 + cr * (math.sin(a) * w) + cf * (math.cos(a) * d) for a in np.linspace(-s, s, n)]
    for j in range(len(rows) - 1): f += [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for i in range(n - 1)]
    M.add(v, f, 1)

# ---------------------------------------------------------------- hair, hats, beard, glasses
def cap(M, k, m, grow=1.10, line=0.60, side=0.0, back=-0.55, lift=0.012):
    """A shell over the skull. line: how low it comes on the forehead, back: how low behind."""
    ax = np.array([k['hr'], k['hf'], k['hu']])
    def shape(d):
        f = np.clip((d[:, 1] + 0.25) / 1.0, 0, 1); low = back + (line - back) * f ** 0.8 + side * (np.abs(d[:, 0]) > 0.8)
        return np.where(d[:, 2] > low, grow, np.where(d[:, 2] > low - 0.18, 1.0, 0.86))
    M.ellipsoid(k['head'] + k['hu'] * lift - k['hf'] * 0.006, [0.155 * HS, 0.168 * HS, 0.172 * HS], m, ax, shape)

def top(M, k, style):
    c, r, f, u = k['head'], k['hr'], k['hf'], k['hu']; ax = np.array([r, f, u]); P = lambda x, y, z: c + (r * x + f * y + u * z * 0.94) * HS
    rs = np.random.RandomState(4 + style)
    if style == 0: cap(M, k, HAIR, 1.09, 0.74); M.ellipsoid(P(0.045, 0.075, 0.172), [0.10, 0.065, 0.035], HAIR, ax)
    if style == 1:
        cap(M, k, HAIR, 1.11, 0.70, -0.35, -0.8); d = k['up']
        for a in np.linspace(-2.15, 2.15, 11):
            s = P(math.sin(a) * 0.150, -math.cos(a) * 0.135 - 0.01, 0.0); M.limb(s, s - UP * 0.17 - f * 0.012 + r * math.sin(a) * 0.02, 0.052, 0.050, HAIR); M.limb(s - UP * 0.17 - f * 0.012 + r * math.sin(a) * 0.02, s - UP * 0.31 - f * 0.02, 0.050, 0.028, HAIR)
    if style == 2:
        cap(M, k, HAIR, 1.08, 0.72)
        for x, y, z in [(0, 0.08, 0.17), (-0.09, 0.07, 0.16), (0.09, 0.07, 0.16), (-0.05, 0.0, 0.19), (0.05, 0.0, 0.19), (0, -0.09, 0.17), (-0.11, -0.04, 0.13), (0.11, -0.04, 0.13), (0.06, -0.12, 0.1), (-0.06, -0.12, 0.1)]:
            d = unit(r * x + f * (y + 0.03) + u * z * 1.2); M.limb(P(x, y, z * 0.86), P(x, y, z * 0.86) + d * 0.085, 0.042, 0.008, HAIR)
    if style == 4 or style == 6: cap(M, k, HAIR, 1.05, 0.5, 0, -0.5)
    if style == 4:
        cap(M, k, HAT, 1.13, 0.62, 0, 0.10, 0.03); M.ellipsoid(P(0, 0.17, 0.128), [0.13, 0.10, 0.016], TRIM, np.array([r, unit(f + u * 0.10), unit(u - f * 0.10)])); M.ellipsoid(P(0, 0, 0.243), [0.02] * 3, TRIM, tiny=True)
    if style == 6:
        cap(M, k, HAT, 1.14, 0.62, 0, 0.0, 0.035); n = 16
        M.tube([(P(0, -0.012, z + 0.045), r * (0.150 + g), f * (0.160 + g)) for z, g in ((0.035, 0.012), (0.045, 0.024), (0.095, 0.022), (0.105, 0.008))], TRIM, False, n=n); M.ellipsoid(P(0, 0, 0.27), [0.05] * 3, TRIM, tiny=True)
    if style == 5: cap(M, k, HAIR, 1.09, 0.72, -0.2, -0.65); M.ellipsoid(P(0, -0.10, 0.215), [0.078, 0.078, 0.07], HAIR, ax)
    if style == 7:
        cap(M, k, HAIR, 1.07, 0.70, -0.2, -0.6)
        for _ in range(64):
            d = unit(rs.normal(size=3))
            if d[2] < (0.72 if d[1] > 0.15 else -0.45): continue
            M.ellipsoid(P(d[0] * 0.17, d[1] * 0.18, d[2] * 0.20 + 0.01), [0.052] * 3, HAIR, tiny=True)

def beard(M, k):
    ax = np.array([k['hr'], k['hf'], k['hu']])
    def shape(d):
        on = (d[:, 2] < -0.18) & (d[:, 1] > -0.05) & ~((np.abs(d[:, 0]) < 0.24) & (d[:, 2] > -0.52) & (d[:, 2] < -0.36) & (d[:, 1] > 0.5)); return np.where(on, 1.11, 0.84)
    M.ellipsoid(k['head'], [0.150 * HS, 0.163 * HS, 0.172 * HS], HAIR, ax, shape); c = k['head']; M.limb(c + k['hf'] * 0.158 * HS - k['hu'] * 0.052 - k['hr'] * 0.04, c + k['hf'] * 0.158 - k['hu'] * 0.052 + k['hr'] * 0.04, 0.016, 0.016, HAIR)

def glasses(M, k):
    c, r, f, u = k['head'], k['hr'] * HS, k['hf'] * HS, k['hu'] * HS
    for s in (1, -1):
        q = c + r * s * 0.068 + f * 0.168 + u * 0.022; pts = [q + r * 0.052 * math.cos(a) + u * 0.046 * math.sin(a) for a in np.linspace(0, 2 * math.pi, 11)]
        for a, b in zip(pts, pts[1:]): M.limb(a, b, 0.011, 0.011, 1)
        M.limb(q + r * s * 0.052, c + r * s * 0.158 + u * 0.022, 0.011, 0.011, 1)
    M.limb(c + f * 0.178 + u * 0.03 - r * 0.02, c + f * 0.178 + u * 0.03 + r * 0.02, 0.011, 0.011, 1)

# ---------------------------------------------------------------- sheets
quick = '--quick' in sys.argv
def cells(groups): return [(n, i, h, p) for n, fr, hs in groups for h in hs for i, p in enumerate(fr)]

def sheet(name, groups, layers):
    todo = cells(groups); cols = 20; rows = -(-len(todo) // cols); SX, SY = 2.4, CH / PPM * 1.5
    at = [V((i % cols + 0.5) * SX, -(i // cols + 0.65) * SY, 0) for i in range(len(todo))]
    sc = reset(); light(2.5, power=0.62); sc.cycles.max_bounces = 3
    shades = [flat(f's{i}', (0.8, 0.8, 0.8), 0.75, spec=0.15) for i in range(8)]; ids = [glow(f'i{i}', i * 0.1) for i in range(8)]
    M = Mesh(); keys = []; hands = []
    for (n, i, h, p), o in zip(todo, at):
        k, arms = body(M, p, h, o); keys.append(k); hands.append([[round(float((a[2] - o)[0]) * PPM, 1), round(float(-(a[2] - o)[1] - (a[2] - o)[2] * SQUASH * RISE) * PPM, 1), 1 if (a[2] - k['hip'])[1] > 0.04 else 0] for a in arms])
    base = M.object('body', shades, SQUASH)
    objs = {'body': base}
    for l in layers:
        if l == 'body': continue
        M = Mesh()
        for (n, i, h, p), o, k in zip(todo, at, keys):
            if l == 'beard': beard(M, k)
            elif l == 'glasses': glasses(M, k)
            elif l == 'apron': apron(M, p, h, o)
            else: top(M, k, int(l[4:]))
        objs[l] = M.object(l, shades, SQUASH)
    camera(0, 0, cols * SX, rows * SY, PPM * SS)
    for l in layers:
        for n, o in objs.items():
            o.hide_render = n not in (l, 'body'); o.is_holdout = n == 'body' and l != 'body'
        for kind, mats in (('shade', shades), ('id', ids)):
            for i, m in enumerate(mats): objs[l].data.materials[i] = m
            render(f'{TMP}/{name}-{l}-{kind}.png', 1 if kind == 'id' else (8 if quick else 24), False, kind == 'id')
        S, I = pixels(f'{TMP}/{name}-{l}-shade.png'), pixels(f'{TMP}/{name}-{l}-id.png')
        code = np.array([round(255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)) for v in np.arange(8) * 0.1])
        idm = np.abs(I[:, :, :1].astype(int) - code[None, None]).argmin(2) * (I[:, :, 3] > 127)
        alpha = np.maximum(S[:, :, 3].astype(float), 1); lum = S[:, :, :3].astype(float).mean(2)
        out = np.zeros((rows * CH, cols * CW), np.uint8)
        for j, o in enumerate(at):
            x0 = round(o[0] * PPM * SS) - AX * SS; y0 = round(-o[1] * PPM * SS) - AY * SS
            a = idm[y0:y0 + CH * SS, x0:x0 + CW * SS].reshape(CH, SS, CW, SS).transpose(0, 2, 1, 3).reshape(CH, CW, -1)
            b = lum[y0:y0 + CH * SS, x0:x0 + CW * SS].reshape(CH, SS, CW, SS).transpose(0, 2, 1, 3).reshape(CH, CW, -1)
            votes = np.stack([(a == q).sum(2) for q in range(8)], 2).astype(float); full = votes[:, :, 1:].sum(2)
            if l == 'body': votes[:, :, EYE] *= 2.2; votes[:, :, DARK] *= 1.3
            best = votes[:, :, 1:].argmax(2) + 1; hit = a == best[:, :, None]
            need = 2 if l == 'glasses' else 4; on = full >= need
            v = np.where(hit, b, 0).sum(2) / np.maximum(hit.sum(2), 1)
            y, x = (j // cols) * CH, (j % cols) * CW; out[y:y + CH, x:x + CW] = np.where(on, best * 32 + np.clip(v / 8, 0, 31).astype(int), 0)
        write_png(f'{ROOT}/src/art/{name}-{l}.png', out); print('sheet', name, l, out.shape, flush=True)
    index = {}; j = 0
    for n, fr, hs in groups: index[n] = dict(at=j, frames=len(fr), heads=hs); j += len(fr) * len(hs)
    return dict(cols=cols, anims=index, hands=hands)

if quick: EVERY = [(n, f, h if len(h) < 8 else [0, 1, 2, 4]) for n, f, h in EVERY]
only = next((a[7:] for a in sys.argv if a.startswith('--only=')), '')
meta = json.load(open(f'{ROOT}/src/art/people.json')) if only else dict(cw=CW, ch=CH, ax=AX, ay=AY)
if only != 'staff': meta['guest'] = sheet('guest', EVERY, ['body', 'hair0'] if quick else ['body', 'hair0', 'hair1', 'hair2', 'hair4', 'hair5', 'hair6', 'hair7', 'beard', 'glasses'])
if only != 'guest': meta['staff'] = sheet('staff', STAFF + [g for g in EVERY if g[0] in ('idle', 'walk')], ['body', 'apron', 'hair0', 'hair1'])
json.dump(meta, open(f'{ROOT}/src/art/people.json', 'w'), separators=(',', ':'))
