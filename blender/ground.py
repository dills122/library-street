"""Draws the ground as a picture: streets, curbs, paving, markings and wear. 5 cm a pixel.

  python3 with bpy: ground.py        writes build/ground-color.png and build/ground-surface.png
"""
import math

import numpy as np

from place import PLAN

PX = .05
X0, Y0, X1, Y1 = -100., -52., 106., 184.
HALF = {'primary': 7.6, 'tertiary': 5.3, 'unclassified': 4.6, 'residential': 4.4, 'tertiary_link': 2.7}      # metres from the middle of a street to its curb
WIDE = {'Library Street': 5.7, 'Broadway Street': 5.6}
A_, U_ = (.8625, -.506), (.506, .8625)      # along Library Street toward Gratiot; across it, toward the shops
ISLAND = [(-31.2, 68.8), (-27.9, 63.3), (-27.2, 63.), (-26.2, 64.4), (-24.4, 65.8), (-23.4, 66.), (-23.6, 67.1), (-29., 70.6), (-30.2, 71.), (-31.5, 70.)]
LIBRARY = [(-44.4, 87.7), (-38.2, 82.6), (-11.3, 67.2), (67.3, 22.1), (74.6, 18.1)]
GRAND_N, GRAND_S = [(-44.4, 87.7), (-38.8, 95.6), (-20.5, 127.1), (2.9, 168.1)], [(-135.4, 33.), (-80.1, 63.2), (-55.2, 77.8), (-44.4, 87.7)]
FARMER = [(18.8, -29.3), (-15., 28.3), (-27.8, 50.4), (-37.9, 68.5)]


def roads():
    """(centre line, half width) of every street with curbs. The short slip lane from Farmer into Library is narrow."""
    out = []
    for r in PLAN['roads']:
        if r['kind'] in HALF:
            pts = [tuple(p) for p in r['pts']]; slip = r['name'] == 'Farmer Street' and r['oneway']
            out.append((pts, 2.5 if slip else 6.6 if 'Gratiot' in r['name'] and (r['lanes'] or 0) >= 3 else WIDE.get(r['name'], HALF[r['kind']])))
    return out


ROADS = roads()
BELT = [[tuple(p) for p in r['pts']] for r in PLAN['roads'] if r['name'] in ('The Belt', 'Parker’s Alley', 'Nick Gilbert Way')]


def seg(X, Y, a, b):
    """Distance to a segment, and how far along it."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy)
    t = np.clip(((X - a[0]) * dx + (Y - a[1]) * dy) / l ** 2, 0, 1)
    return np.hypot(X - a[0] - t * dx, Y - a[1] - t * dy), t * l


def ruts(u, v, l, rough):
    """How much snow the wheels have taken off a straight stretch l metres long: u along it, v across from its middle."""
    k = sum(np.exp(-((np.abs(v) - o) / .3) ** 2) for o in (.95, 2.6))
    return .62 * np.minimum(k, 1) * np.clip(np.minimum(u, l - u) / .5 + .5, 0, 1) * rough


def road_sdf(X, Y):
    """Under 0 inside a street. Corners come out rounded like real curbs."""
    out = None
    for pts, hw in ROADS:
        d = None
        for a, b in zip(pts, pts[1:]):
            q, _ = seg(X, Y, a, b)
            d = q if d is None else np.minimum(d, q)
        d = d - hw
        if out is None:
            out = d
        else:
            k = 5.5
            h = np.maximum(k - np.abs(out - d), 0) / k
            out = np.minimum(out, d) - h * h * k * .25
    return np.maximum(out, -poly_sdf(X, Y, ISLAND))


def finer(a, W, H, k):
    """A small picture blown up k times, smoothly."""
    y, x = np.clip((np.arange(H) + .5) / k - .5, 0, a.shape[0] - 1.001), np.clip((np.arange(W) + .5) / k - .5, 0, a.shape[1] - 1.001)
    i, j = y.astype(int), x.astype(int)
    fy, fx = (y - i)[:, None].astype(np.float32), (x - j)[None].astype(np.float32)
    a = a[:, j] * (1 - fx) + a[:, j + 1] * fx
    return a[i] * (1 - fy) + a[i + 1] * fy


def curbs():
    """The curb line as short straight pieces."""
    s = .5
    xs, ys = np.arange(X0, X1, s), np.arange(Y0, Y1, s)
    X, Y = np.meshgrid(xs, ys)
    D = road_sdf(X, Y)
    out = []
    a, b, c, d = D[:-1, :-1] < 0, D[:-1, 1:] < 0, D[1:, 1:] < 0, D[1:, :-1] < 0
    n = a.astype(int) + b + c + d
    for j, i in zip(*np.nonzero((n > 0) & (n < 4))):
        co = [(xs[i], ys[j], D[j, i]), (xs[i + 1], ys[j], D[j, i + 1]), (xs[i + 1], ys[j + 1], D[j + 1, i + 1]), (xs[i], ys[j + 1], D[j + 1, i])]
        p = []
        for q in range(4):
            u, v = co[q], co[(q + 1) % 4]
            if (u[2] < 0) != (v[2] < 0):
                t = u[2] / (u[2] - v[2])
                p.append((u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t))
        if len(p) == 2:
            mx, my = (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2
            inn = [q for q in co if q[2] < 0][0]
            e = (p[1][0] - p[0][0], p[1][1] - p[0][1])
            if e[0] * (inn[1] - my) - e[1] * (inn[0] - mx) > 0:
                p.reverse()             # the street is always on the right
            out.append(p)
    return out


def fractal(rng, h, w, cell, octaves=4, rough=.55):
    """Smooth random blotches about `cell` pixels across, 0..1 around .5."""
    out, amp, tot = np.zeros((h, w), np.float32), 1., 0.
    for _ in range(octaves):
        gh, gw = int(h / cell) + 3, int(w / cell) + 3
        g = rng.random((gh, gw)).astype(np.float32)
        y, x = np.arange(h, dtype=np.float32) / cell, np.arange(w, dtype=np.float32) / cell
        yi, xi = y.astype(int), x.astype(int)
        fy, fx = (y - yi).astype(np.float32), (x - xi).astype(np.float32)
        fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
        g = g[:, xi] * (1 - fx) + g[:, xi + 1] * fx             # across first, while it is still small
        out += amp * (g[yi] * (1 - fy) + g[yi + 1] * fy)
        tot += amp
        amp *= rough
        cell = max(1.5, cell / 2)
    return out / tot


def poly_sdf(X, Y, pts):
    """Signed distance to an outline, under 0 inside."""
    d, ins = np.full(X.shape, 1e9, np.float32), np.zeros(X.shape, bool)
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        if a == b:
            continue
        d = np.minimum(d, seg(X, Y, a, b)[0])
        with np.errstate(divide='ignore', invalid='ignore'):
            c = ((a[1] > Y) != (b[1] > Y)) & (X < (b[0] - a[0]) * (Y - a[1]) / ((b[1] - a[1]) or 1e-9) + a[0])
        ins ^= c
    return np.where(ins, -d, d)


def draw(greens, beds, trees):
    """greens: lawns. beds: hedge and planting strips. trees: trunks standing in paving."""
    rng = np.random.default_rng(7)
    W, H, K = round((X1 - X0) / PX), round((Y1 - Y0) / PX), 4
    X, Y = np.meshgrid(X0 + (np.arange(W, dtype=np.float32) + .5) * PX, Y0 + (np.arange(H, dtype=np.float32) + .5) * PX)
    x, y = np.meshgrid(X0 + (np.arange(W // K) + .5) * PX * K, Y0 + (np.arange(H // K) + .5) * PX * K)
    slow = lambda f: finer(f(x, y).astype(np.float32), W, H, K)             # distances change slowly: work them out small
    C = np.zeros((H, W, 3), np.float32)
    R, P, S = np.full((H, W), .82, np.float32), np.full((H, W), .5, np.float32), np.ones((H, W), np.float32)      # roughness, where water stands, where snow stays
    A = lambda v: np.array(v, np.float32)
    cov = lambda d, soft=PX: np.clip(.5 - d / soft, 0, 1)

    def lay(k, c, kk=1.):
        k = (k * kk)[..., None]
        C[...] = C * (1 - k) + (c if isinstance(c, np.ndarray) and c.ndim == 3 else A(c)) * k

    def win(xs, ys, pad):
        """The part of the picture around some points."""
        i0, i1 = max(0, int((min(xs) - pad - X0) / PX)), min(W, int((max(xs) + pad - X0) / PX))
        j0, j1 = max(0, int((min(ys) - pad - Y0) / PX)), min(H, int((max(ys) + pad - Y0) / PX))
        return (slice(j0, j1), slice(i0, i1)) if i1 > i0 and j1 > j0 else None

    def stroke(a, b, hw, c, k=1., worn=None):
        w = win((a[0], b[0]), (a[1], b[1]), hw + .2)
        if not w:
            return
        l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1e-6
        t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        u, v = (X[w] - a[0]) * t[0] + (Y[w] - a[1]) * t[1], (Y[w] - a[1]) * t[0] - (X[w] - a[0]) * t[1]
        m = cov(np.maximum(np.abs(v) - hw, np.maximum(-u, u - l))) * k
        if worn is not None:
            m = m * worn[w]
        C[w] = C[w] * (1 - m[..., None]) + A(c) * m[..., None]

    n1, n2, n3 = fractal(rng, H, W, 300, 5), fractal(rng, H, W, 40, 4), fractal(rng, H, W, 6, 3)
    road = slow(road_sdf)
    # sidewalks: poured slabs, all lined up with Library Street, as this whole grid is
    u, v = (X * A_[0] + Y * A_[1]) / 1.52, (X * U_[0] + Y * U_[1]) / 1.52
    tone = rng.random((512, 512)).astype(np.float32)[np.floor(u).astype(int) % 512, np.floor(v).astype(int) % 512]
    joint = np.clip(1 - np.minimum(np.abs(u - np.round(u)), np.abs(v - np.round(v))) * 1.52 / .035, 0, 1)
    slab = (.32 + .026 * (tone - .5) * 2 + .10 * (n1 - .5) * 2 + .05 * (n2 - .5) * 2 + .05 * (n3 - .5) * 2) * (1 - .45 * joint)
    slab *= 1 - np.clip((n3 - .74) * 9, 0, 1) * .28
    C[...] = slab[..., None] * A((1., .955, .88))
    # alleys and the walk between the tower and its block: small dark pavers
    row = np.floor((X * U_[0] + Y * U_[1]) / .11).astype(int); bu = (X * A_[0] + Y * A_[1]) / .22 + .5 * (row % 2); bi = np.floor(bu).astype(int)
    each = rng.random((1024, 1024)).astype(np.float32)[bi % 1024, row % 1024]
    alley = np.full(x.shape, 1e9)
    for pts in BELT:
        for a, b in zip(pts, pts[1:]):
            alley = np.minimum(alley, seg(x, y, a, b)[0] - 3.4)
    lay(cov(finer(alley.astype(np.float32), W, H, K)), ((.12 + .12 * each) * (.8 + .4 * n1))[..., None] * A((1., .93, .86)))
    # streets
    ins = cov(road)
    side = np.full(x.shape, 1e9)
    for a, b in zip(LIBRARY, LIBRARY[1:]):
        side = np.minimum(side, seg(x, y, a, b)[0])
    side = finer(side.astype(np.float32), W, H, K)
    tar = .066 + .035 * (n1 - .5) * 2 + .016 * (n2 - .5) * 2 + .014 * (n3 - .5) * 2
    for o in (.95, 2.6):                                         # paler where tyres run
        tar += .012 * np.exp(-((side - o) / .34) ** 2) * (side < 6)
    lay(ins, tar[..., None] * A((1., .985, .955))); R[...] = R * (1 - ins) + .80 * ins
    worn = np.clip((n2 * .55 + n3 * .55 + n1 * .35 - .47) * 5, .2, 1)
    # a pale slab of concrete where the train crosses over Grand River
    for a, b, hw in (((-50, 74), (-38, 80.6), 3.),):
        w = cov(np.maximum(slow(lambda p, q, a=a, b=b, hw=hw: seg(p, q, a, b)[0] - hw), road + .4)); lay(w, (slab * .9)[..., None] * A((1., .97, .92)))
    for i in range(60):                                          # squares cut out and refilled
        pts, hw = ROADS[int(rng.integers(len(ROADS)))]; s = int(rng.integers(len(pts) - 1)); f, off = rng.random(), (rng.random() * 1.5 - .75) * hw; a, b = pts[s], pts[s + 1]
        l = math.dist(a, b); tx, ty = (b[0] - a[0]) / l, (b[1] - a[1]) / l; cx, cy = a[0] + (b[0] - a[0]) * f - ty * off, a[1] + (b[1] - a[1]) * f + tx * off; L = .8 + 5 * rng.random() ** 2
        stroke((cx - tx * L, cy - ty * L), (cx + tx * L, cy + ty * L), .5 + 1.1 * rng.random(), A((1, .99, .97)) * (.038 + .07 * rng.random()), .8, ins)
    ridge = np.abs(fractal(rng, H, W, 90, 4, .6) - .5)           # cracks, and the black tar that mends them
    lay(ins * np.clip(1 - ridge / .0035, 0, 1) * (n1 < .56), (.02, .02, .022), .8)
    r2 = np.abs(fractal(rng, H, W, 46, 3, .6) - .5); lay(ins * np.clip(1 - r2 / .0022, 0, 1) * (n1 > .55), (.03, .03, .032), .5)
    lay(cov(np.abs(road + .28) - .28), (slab * .82)[..., None] * A((1., .96, .89)), .85)        # gutter pan
    oil = np.clip((n2 - .56) * 6, 0, 1) * np.exp(-((side - 4.6) / .7) ** 2) * ins; lay(oil, (.014, .014, .015), .7)
    P[...] = .5 + .5 * np.exp(-((road + .5) / .8) ** 2) * ins + .22 * (ins - .5) + .5 * (n1 - .5)
    # lawns, hedges and the earth round street trees
    lawn = np.full(x.shape, 1e9)
    for g in greens:
        if max(p[0] for p in g) > X0 and min(p[0] for p in g) < X1 and max(p[1] for p in g) > Y0 and min(p[1] for p in g) < Y1:
            lawn = np.minimum(lawn, poly_sdf(x, y, g))
    k = cov(np.maximum(finer(lawn.astype(np.float32), W, H, K), .35 - road)); q = .75 + .6 * (n2 - .5) * 2 + .5 * (n3 - .5) * 2; bare = np.clip((n1 - .60) * 6, 0, 1)[..., None]
    lay(k, (q[..., None] * A((.070, .118, .030))) * (1 - bare) + q[..., None] * A((.17, .135, .085)) * bare); R[...] = R * (1 - k) + .95 * k
    for b in beds:
        w = win([p[0] for p in b], [p[1] for p in b], .5); m = cov(poly_sdf(X[w], Y[w], b))[..., None]; C[w] = C[w] * (1 - m) + A((.05, .042, .026)) * m
    for tx, ty in trees:
        w = win((tx,), (ty,), 1.2)
        if w:
            u, v = (X[w] - tx) * A_[0] + (Y[w] - ty) * A_[1], (X[w] - tx) * U_[0] + (Y[w] - ty) * U_[1]
            m = cov(np.maximum(np.abs(u), np.abs(v)) - .75)[..., None]; C[w] = C[w] * (1 - m) + (A((.045, .034, .022)) * (.6 + .8 * n3[w])[..., None]) * m
    # paint on the road
    white, yellow = (.60, .59, .56), (.52, .29, .035)

    def line(pts, off, hw, c, start=0., end=0., on=None, gap=0.):
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            l = math.dist(a, b); tx, ty = (b[0] - a[0]) / l, (b[1] - a[1]) / l; s, e = start if i == 0 else 0., l - (end if i == len(pts) - 2 else 0.)
            while s < e:
                q = min(e, s + (on or 4.)); stroke((a[0] + tx * s - ty * off, a[1] + ty * s + tx * off), (a[0] + tx * q - ty * off, a[1] + ty * q + tx * off), hw, c, .92, worn); s = q + (gap if on else 0.)
    for o in (-.17, .17):
        line(LIBRARY[1:], o, .06, yellow, 4, 12)
    line(LIBRARY[2:], 3.35, .055, white, 3, 14)                  # parking lane by the shops
    for s in np.arange(6, 72, 6.6):
        a = (LIBRARY[2][0] + A_[0] * s, LIBRARY[2][1] + A_[1] * s); stroke((a[0] + U_[0] * 3.35, a[1] + U_[1] * 3.35), (a[0] + U_[0] * 5.1, a[1] + U_[1] * 5.1), .05, white, .85, worn)
    line(GRAND_S, 0, .06, white, 4, 12, 2.6, 5.); line(GRAND_S, -3.1, .055, white, 4, 20); line(GRAND_N, 0, .06, white, 9, 8, 2.6, 5.); line(GRAND_N, 3.2, .055, white, 14, 12); line(FARMER, 0, .06, yellow, 6, 8)
    gr = [(74.6, 18.1), (63.3, 7.7), (55.3, -2.5), (36., -26.8)]; line(gr, 1.8, .06, white, 6, 4, 2.6, 5.); line(gr, -3.4, .07, white, 12, 6); line(gr, -1.7, .06, white, 14, 10)
    for s in np.arange(16, 40, 2.6):                             # hatching between the lanes on Gratiot
        a, b = (74.6, 18.1), (55.3, -2.5); l = math.dist(a, b); t = min(1, s / l); c = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); stroke((c[0] + 1.35, c[1] - 1.2), (c[0] + 1.6, c[1] - 3.2), .16, white, .9, worn * ins)
    tri = [(-36.4, 74.4), (-31.8, 71.2), (-24.2, 67.9), (-33.4, 77.6)]                    # the hatched corner in front of the island
    for a, b in zip(tri, tri[1:] + tri[:1]):
        stroke(a, b, .07, white, .92, worn * ins)
    for s in np.arange(.8, 11, 1.35):
        a = (-35.4 + s * .80, 75.4 - s * .62); stroke((a[0] - .4, a[1] - .5), (a[0] + 1.1, a[1] + 1.5 - s * .1), .13, white, .9, worn * ins)
    for pts in PLAN['crossings']:                                # crossings: thick bars, scuffed
        for a, b in zip(pts, pts[1:]):
            l = math.dist(a, b); s = .35
            if l < .5:
                continue
            tx, ty = (b[0] - a[0]) / l, (b[1] - a[1]) / l
            while s < l - .1:
                c = (a[0] + tx * s, a[1] + ty * s); stroke((c[0] - ty * 1.45, c[1] + tx * 1.45), (c[0] + ty * 1.45, c[1] - tx * 1.45), .29, white, .92, worn * cov(road + .6)); s += 1.18
    for cx, cy in ((-21., 72.4), (3.4, 59.6), (24.8, 46.2), (46.2, 35.4), (60., 24.8), (-36., 70.), (-19.6, 38.), (-6., 13.), (-34., 100.), (-24.6, 118.), (-60., 74.), (50., -6.)):     # iron covers
        w = win((cx,), (cy,), .7)
        if w:
            d = np.hypot(X[w] - cx, Y[w] - cy); m = cov(d - .52)[..., None]; C[w] = C[w] * (1 - m) + A((.085, .082, .08)) * m
            m = cov(d - .36)[..., None]; q = (.034 + .02 * ((np.floor(X[w] / .1) + np.floor(Y[w] / .1)) % 2))[..., None]; C[w] = C[w] * (1 - m) + q * A((1., .95, .9)) * m; R[w] = np.where(d < .5, .5, R[w])
    # where feet and tyres keep the snow off
    for r in PLAN['roads']:
        if not r['name'] or r['kind'] in ('service', 'pedestrian', 'footway'):
            continue
        for a, b in zip(r['pts'], r['pts'][1:]):
            w, l = win((a[0], b[0]), (a[1], b[1]), 4.), math.dist(a, b)
            if w and l > .5:
                t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); u, v = (X[w] - a[0]) * t[0] + (Y[w] - a[1]) * t[1], (Y[w] - a[1]) * t[0] - (X[w] - a[0]) * t[1]
                S[w] = np.minimum(S[w], 1 - ruts(u, v, l, np.clip(.25 + 2.2 * (n1[w] - .3), .15, 1)) * ins[w])
    path = finer(np.minimum(np.abs(((x + 11.3) * U_[0] + (y - 67.2) * U_[1]) - 9.2) - 1.1, 9).astype(np.float32), W, H, K); S[...] = np.where((path < 0) & (road > .5), .35, S)        # the shovelled walk along the shops
    return np.clip(C, 0, 1), np.stack([np.clip(R, 0, 1), np.clip(P, 0, 1), np.clip(S, 0, 1)], -1)


def write(folder, greens, beds, trees):
    import OpenImageIO as oi
    C, R = draw(greens, beds, trees)
    enc = np.where(C <= .0031308, C * 12.92, 1.055 * np.maximum(C, 1e-9) ** (1 / 2.4) - .055)
    for name, a in (('ground-color', enc), ('ground-surface', R)):
        b = oi.ImageBuf(np.ascontiguousarray((np.flipud(a) * 255 + .5).astype(np.uint8))); b.write(f'{folder}/{name}.png')
    print('ground drawn', C.shape)


if __name__ == '__main__':
    import os
    import sys
    here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); os.makedirs(f'{here}/build', exist_ok=True)
    try:
        import library, street
        beds, trees = library.BEDS, street.PITS
    except ImportError:
        beds, trees = [], []
    write(f'{here}/build', [[tuple(p) for p in g['pts']] for g in PLAN['greens']], beds, trees)
