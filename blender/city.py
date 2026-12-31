"""Everything beyond the street, out to the horizon: right outlines, believable heights and windows."""
import math

import numpy as np

from fronts import blank, edges, facade, roof
from kit import area, inside, pick, rnd, shade, stand
from osm import NAMED
from place import FAR, PLAN, TERRACE

FLOOR = 3.8
HEIGHT = {784224230: 33.2, 69349723: 31, 107358327: 5, 107445413: 12, 107445415: 5, 655108151: 5, 574491028: 5, 107358336: 5}
SPEC = {        # fronts we have looked up: what they are made of
    469336108: dict(mat='stone', c='#cfc6b2', sp='#8f8a80', stone='#d9d1be', bay=4.6, pier=.8, base=6, floor=3.8, lights=3, crown=1.8, over=.8),                       # Lafer Bros.
    469336110: dict(c='#8d6b52', sp='#7d5f49', stone='#c3b394', bay=4.4, pier=1., base=6.5, floor=3.6, lights=3, crown=2., over=.8, belt=(2,)),                         # Harvard Square Centre
    469336112: dict(c='#a8583c', sp='#98503a', stone='#d2c4a6', bay=4., pier=1., base=5, floor=3.8, crown=1.6, over=.8, arched=1.),                                    # Cary Building
    469336109: dict(mat='stone', c='#d8d2c2', stone='#e4decf', bay=5, base=5, floor=3.9, lights=4, crown=1.2),
    469336139: dict(c='#8b3f2c', stone='#d2c4a6', bay=4, base=5, floor=3.8, crown=1.3), 469336143: dict(mat='stone', c='#cdbf9f', stone='#dcd1b6', bay=4.4, base=5, lights=3, crown=1.5),
    469336141: dict(c='#9a7a5a', sp='#8d6e50', stone='#cbbd9e', bay=3.6, base=6, floor=3.7, crown=1.8, over=.9), 469336132: dict(mat='stone', c='#b8ad98', bay=5, base=5, crown=1.),
    69349723: dict(c='#8e2f22', sp='#a03a28', stone='#b2452f', bay=4.2, pier=.9, base=6, floor=3.7, lights=3, crown=2.4, over=1.1, arched=1., cor='#8a2c20', frame='#24332f'),   # Shinola Hotel, the old T. B. Rayl store
    69117889: dict(c='#a8714e', stone='#d2c2a0', bay=3.8, base=5, crown=1.5), 69117916: dict(mat='stone', c='#d5cbb6', stone='#e4decf', bay=4.2, pier=.9, base=6, lights=3, crown=2.2, over=1.),
    69349714: dict(mat='stone', c='#c9b998', stone='#d8caa9', bay=3.2, base=7, floor=3.6, crown=2.6, over=1.2, belt=(2,)), 69349720: dict(mat='stone', c='#d4c8ae', stone='#e2d8c0', bay=3.2, base=8, floor=3.3, crown=4, over=1.1, belt=(3, 27)),
    838342841: dict(mat='stone', c='#d4c8ae', stone='#e2d8c0', bay=3.2, base=8, floor=3.3, crown=4, over=1.1, belt=(3, 27)), 107383231: dict(mat='stone', c='#ddd6c6', stone='#e8e2d4', bay=4, base=6, floor=4, crown=1.8, over=.8)}
BRICKS = [('#8d6b4e', '#83634a'), ('#9a7a5a', '#8f6f50'), ('#8b4a35', '#7f4230'), ('#b59d7c', '#a58d6d'), ('#a08a6e', '#8f7a60'), ('#75503b', '#6b4836'), ('#a9482f', '#9b4430')]
OPEN = ('Garage', 'Parking', 'Deck')                # stacked decks instead of windows


def height(b):
    return HEIGHT.get(b['id']) or b['height'] or (b['levels'] * FLOOR + 1. if b['levels'] else 11.)


def middle(b):
    n = len(b['pts'])
    return sum(p[0] for p in b['pts']) / n, sum(p[1] for p in b['pts']) / n


def box(M, pts, H, col, seed, z0=0., top=None, bay=3.2, fh=3.55):
    """A distant building: windows drawn on by the surface itself."""
    for F, l, a, b in edges(pts):
        M.quad('farwall', F.at(0, z0), F.at(l, z0), F.at(l, H), F.at(0, H), col, ((0, z0), (l, z0), (l, H), (0, H)), (rnd(seed, a) * 50, l / max(1, round(l / bay)), fh))
        if l > 6:
            M.box('stone', F, 0, l, H - .5, H + .5, -.2, .35, shade(col, 1.05), 'b')
    M.poly('roof', pts, H, top or shade(col, .7))


def decks(M, pts, H, col, seed):
    """An open garage: bands of concrete, dark gaps, some of them lit."""
    n = max(2, round(H / 3.2)); fh = H / n
    for F, l, a, b in edges(pts):
        for k in range(n):
            z = k * fh; M.quad('paint', F.at(0, z), F.at(l, z), F.at(l, z + 1.15), F.at(0, z + 1.15), col); M.quad('glassfar', F.at(0, z + 1.15, -1.2), F.at(l, z + 1.15, -1.2), F.at(l, z + fh, -1.2), F.at(0, z + fh, -1.2), '#ffe2b0', None, (rnd(seed, k), .16, 0)); M.box('paint', F, 0, l, z + fh - .3, z + fh, -1.2, 0, col, 'bf')
            for i in range(int(l / 8.5) + 1):
                M.box('paint', F, min(l - .5, i * 8.5), min(l, i * 8.5 + .5), z + 1.15, z + fh, -.5, 0, shade(col, .9), 'btd')
        M.quad('paint', F.at(0, H), F.at(l, H), F.at(l, H + 1.), F.at(0, H + 1.), col); M.quad('paint', F.at(l, H, -.2), F.at(0, H, -.2), F.at(0, H + 1., -.2), F.at(l, H + 1., -.2), col)
    M.poly('roof', pts, H + .05, '#8f8e8a')


def ford_field(M, b):
    """The football stadium: long brick and glass walls under a white roof with a raised spine."""
    for F, l, a, e in edges(b['pts']):
        M.quad('farwall', F.at(0, 0), F.at(l, 0), F.at(l, 21), F.at(0, 21), '#9a5a42', ((0, 0), (l, 0), (l, 21), (0, 21)), (rnd('ff', a) * 50, 7.4, 6.8)); M.box('stone', F, 0, l, 20.5, 22, -.4, .5, '#cfc8ba', 'b')
    M.poly('paint', b['pts'], 21.6, '#c9ccce'); xs, ys = [p[0] for p in b['pts']], [p[1] for p in b['pts']]; cx, cy = middle(b)
    F = stand(cx, cy, math.radians(-30)); w, d = (max(xs) - min(xs)) * .30, (max(ys) - min(ys)) * .27
    for k, (s, z0, z1) in enumerate(((1.16, 21.6, 27.), (1., 27., 34.), (.55, 34., 38.))):
        M.box('paint', F, -w * s, w * s, z0, z1, -d * s, d * s, ('#b9bec2', '#dfe2e3', '#eceeee')[k], 'd')
    for i in range(-9, 10):
        M.box('paint', F, w * i / 9.6 - .5, w * i / 9.6 + .5, 34, 34.8, -d, d, '#c9ced1', 'd')


def ballpark(M, b):
    """Comerica Park from outside: tan brick, a rim of steel and light towers."""
    for F, l, a, e in edges(b['pts']):
        M.quad('farwall', F.at(0, 0), F.at(l, 0), F.at(l, 17), F.at(0, 17), '#b08a66', ((0, 0), (l, 0), (l, 17), (0, 17)), (rnd('cp', a) * 50, 6., 7.)); M.box('iron', F, 0, l, 17, 25, -9, -8.6, '#2d4038', 'b')
    M.poly('soil', b['pts'], 8., '#3f6a30')
    for i in range(6):
        x, y = b['pts'][int(i * len(b['pts']) / 6)]; F = stand(x, y, math.atan2(TERRACE[1] - y, TERRACE[0] - x)); M.box('iron', F, -.8, .8, 0, 46, -.5, .5, '#39453f'); M.box('paint', F, -9, 9, 43, 50, .5, .9, '#d8dcdc')


def make(M, season):
    solids = [b for b in PLAN['buildings'] + FAR if not b['part']]
    known = set(NAMED.values()); near = [(b, height(b)) for b in PLAN['buildings'] if not b['part'] or b['id'] == 784224230]
    for b in solids:
        i, H = b['id'], height(b)
        if i in known or b['name'] == "One Campus Martius" or H < 3:
            continue
        cx, cy = middle(b); d = math.hypot(cx - TERRACE[0], cy - TERRACE[1]); az = math.degrees(math.atan2(cx - TERRACE[0], cy - TERRACE[1])); M.obj = f"city/{b['name'] or i}"
        if d > 2600 or area(b['pts']) == 0 or abs(area(b['pts'])) < 30 and d > 250:
            continue
        if b['name'] == 'Ford Field':
            ford_field(M, b); continue
        if i == 107327514:
            ballpark(M, b); continue
        s = SPEC.get(i) or (lambda q: dict(c=q[0], sp=q[1], bay=3.4 + rnd(i, 'b'), pier=1., base=5, arched=1. if rnd(i, 'arc') < .2 else 0))(pick(BRICKS, rnd(i, 'pal')))
        if any(w in b['name'] for w in OPEN):
            decks(M, b['pts'], H, pick(['#c4c0b6', '#b4b1a9', '#cbbfa8'], rnd(i, 'dk')), i); continue
        if not -42 < az < 58 or d > 330:                 # out of the picture, or a shape on the skyline
            box(M, b['pts'], H, s['c'] if d < 900 else pick(['#a08a6c', '#8f7058', '#b0a28c', '#845f4a', '#b9ab92', '#93958f'], rnd(i, 'fc')), i, 0, None, 2.8 + rnd(i, 'fb') * 1.4, 3.3 + .6 * rnd(i, 'fh')); continue
        lod = 1 if d < 215 else 2
        for q, (F, l, a, c) in enumerate(edges(b['pts'])):
            mx, my = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2
            if F.n[0] * (TERRACE[0] - mx) + F.n[1] * (TERRACE[1] - my) < 0 and l > 5:       # its back is turned to us
                blank(M, F, l, H, s.get('sp', s['c']), f'{i}-{q}', 0, s.get('mat', 'brick')); continue
            hit, hh, r = 99, 0, .6
            while r < 12:                               # does a neighbour stand against this wall?
                o = next(((o, h) for o, h in near if o is not b and inside(o['pts'], mx + F.n[0] * r, my + F.n[1] * r)), None)
                if o:
                    hit, hh = r, o[1]; break
                r += 1.2
            if hit < 1.5 and hh >= H - .5:
                continue
            if 0 < hit < 12 and hh < H * .62 and l > 5:
                facade(M, F, l, H, {**s, 'base': hh + 2., 'plainbase': 1}, f'{i}-{q}', lod)
            elif l < 3 or hit < 12:
                blank(M, F, l, H, shade(s.get('sp', s['c']), .92), f'{i}-{q}', 0 if hit < 1.5 else .5)
            else:
                facade(M, F, l, H, s, f'{i}-{q}', lod)
        roof(M, b['pts'], H, pick(['#8a8781', '#6b6a68', '#a09c93', '#76736e', '#55534f'], rnd(i, 'roof')), i, 1. if d < 260 else .4, s['c'])
        cxy = [p for p in b['pts']]
        if H > 24 and d < 330 and rnd(i, 'tank') < .4 and inside(cxy, cx, cy):     # an old water tank on legs
            F = stand(cx, cy, rnd(i, 'ta') * 6, H - .85)
            for x, y in ((-1.3, -1.3), (1.3, -1.3), (1.3, 1.3), (-1.3, 1.3)):
                M.tube('iron', F.at(x, 0, y), F.at(x * .8, 4.4, y * .8), .09, .09, '#2b2a28', 5)
            M.tube('bark', F.at(0, 4.4), F.at(0, 7.8), 1.7, 1.6, '#6a5138', 16); M.tube('roof', F.at(0, 7.8), F.at(0, 9.), 1.8, .1, '#5b5a56', 16)
    outskirts(M, [middle(b) for b in solids], season)


def outskirts(M, taken, season):
    """Low city and trees out to the horizon, where the map we keep stops."""
    rng = np.random.default_rng(5); M.obj = 'city/outskirts'; pts = np.array(taken)
    for gx in range(-1500, 2500, 58):
        for gy in range(420, 3000, 66):
            x, y = gx + rng.random() * 14, gy + rng.random() * 16; d = math.hypot(x, y); az = math.degrees(math.atan2(x - TERRACE[0], y - TERRACE[1]))
            if not 500 < d < 2700 or not -40 < az < 56 or rng.random() < .25 or np.min(np.hypot(pts[:, 0] - x, pts[:, 1] - y)) < 62:
                continue
            w, l = 12 + 24 * rng.random(), 14 + 30 * rng.random(); h = 5 + 9 * rng.random() + (34 * rng.random() if rng.random() < .07 else 0)
            box(M, [(x, y), (x + w, y), (x + w, y + l), (x, y + l)], h, pick(['#8f6f58', '#a3927a', '#7c5a48', '#b3a894', '#8c8a84', '#9a5f48'], rng.random()), f'o{gx}{gy}', 0, pick(['#8a867d', '#6d6a64', '#a8a398'], rng.random()), 3.4, 3.7)
    green = {'summer': ['#4c6334', '#5b7239', '#3f5630'], 'autumn': ['#a8742c', '#8f7a34', '#8d4a26', '#6b6f36'], 'winter': ['#6a6158', '#5b544d', '#77706a'], 'spring': ['#8ca04e', '#a3b05e', '#74904a', '#d9b8bd']}['winter' if season == 'bare' else season]
    for i in range(2600):
        a, r = math.radians(-40 + 96 * rng.random()), 300 + 2300 * rng.random() ** .8; x, y, s = math.sin(a) * r, math.cos(a) * r, 3 + 3.5 * rng.random()
        if np.min(np.hypot(pts[:, 0] - x, pts[:, 1] - y)) > 16:
            M.ball('soil', (x, y, s * .9), (s, s, s * .95), shade(pick(green, rng.random()), .9), 7, 5)
