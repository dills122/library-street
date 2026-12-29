"""The Skillman branch library with its copper roof, the lawn, and Lincoln."""
import math

from fronts import SMALL, along, edges, inset, loft, room, sweep, window, write
from kit import inside, rnd, shade, stand, wall
from place import outline

STONE, COPPER = '#d8cbb4', '#4c907d'
GUTTER, RIDGE, DEEP = 11.1, 14.6, 7.4                    # height of the gutter, of the ridge, and how far in the ridge is
LINCOLN = (-7., 47., math.atan2(47 - 33, -7 - 5.5))      # stands with his back to the round end of the library
TREES = [(-12.7, 42., 9.2), (-2.6, 51.2, 10.5), (-14.4, 55.2, 8.), (-4.2, 32.6, 8.2), (7.2, 45., 8.8), (10.6, 4.6, 8.4), (22.4, -15.4, 9.), (32., -9.8, 7.4), (50., 4., 9.6)]        # old honey locusts, from the map and the photographs
HEDGES = [([(-5.2, 32.6), (8.6, 8.6)], 1.), ([(10.4, 5.4), (24.4, -18.9)], 1.), ([(27.4, -20.6), (35., -11.2), (31.4, -5.6)], 1.), ([(3.6, 41.3), (.2, 39.7), (-2., 36.6), (-2.6, 33.4)], .9), ([(-16.6, 53.4), (-13., 57.2), (-5.6, 53.)], .8)]
SEAMS, EAVE, FLAT = [], [], []


def bed(pts, w):
    """The strip of ground a hedge stands in."""
    n = [wall(a, b)[0].n for a, b in zip(pts, pts[1:])]; L, R = [], []
    for i, p in enumerate(pts):
        a, b = n[max(0, i - 1)], n[min(len(n) - 1, i)]; k = 1 + a[0] * b[0] + a[1] * b[1]; m = ((a[0] + b[0]) / k * w / 2, (a[1] + b[1]) / k * w / 2); L.append((p[0] - m[0], p[1] - m[1])); R.append((p[0] + m[0], p[1] + m[1]))
    return L + R[::-1]


BEDS = [bed(p, w) for p, w in HEDGES]


def make(M, season):
    SEAMS.clear(); EAVE.clear(); FLAT.clear()
    walls(M); roof(M); hut(M); lincoln(M); lawn(M)


def hull(pts):
    P = sorted(set(pts))
    def half(Q):
        h = []
        for p in Q:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h[:-1]
    return half(P) + half(P[::-1])


def walls(M):
    M.obj = 'library/walls'; p = outline('library'); E = list(edges(p)); i = max(range(len(E)), key=lambda q: E[q][1]); a, b = E[i][2:]; m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); k = p.index(b); path = [m] + p[k:] + p[:k] + [m]      # once round, from the middle of the longest wall
    S = STONE; dark = '#232826'
    sweep(M, 'stone', path, [(.35, 0), (.35, .75), (.28, .85), (.12, .9), (.12, 1.15), (0, 1.25)], shade(S, .92))
    sweep(M, 'stone', path, [(0, 8.1), (.3, 8.1), (.3, 8.45), (.36, 8.47), (.36, 8.8), (.42, 8.86), (.28, 8.95), (.28, 10.05), (.42, 10.12), (.46, 10.3), (.78, 10.42), (.82, 10.7), (.95, 10.85), (.95, 10.98), (-.6, 11.0)], S)
    for F in along(path, .34)[0]:
        M.box('stone', F, -.09, .09, 10.14, 10.32, .4, .62, S, 'b')
    for F, l, a, b in E:
        n = max(1, round(l / (2.6 if l < 4.2 else 4.3))); bw = l / n; ww = min(2.1, bw - 1.15)
        M.box('stone', F, 0, l, 1.2, 8.12, -.6, -.45, shade(S, .8), 'bds'); u = 0.
        if ww < .7:
            M.box('stone', F, 0, l, 1.2, 8.12, -.45, 0, S, 'bds'); continue
        for i in range(n):
            c = (i + .5) * bw; u0, u1 = c - ww / 2, c + ww / 2; sd = f'library-{round(a[0])}-{round(a[1])}-{i}'
            for z0, z1 in ((1.2, 1.55), (3.35, 4.25), (7.65, 8.12)):
                M.box('stone', F, u0, u1, z0, z1, -.45, -.02, S, 'bs')
            M.box('stone', F, i * bw, u0, 1.2, 8.12, -.45, 0, S, 'bd'); M.box('stone', F, u1, (i + 1) * bw, 1.2, 8.12, -.45, 0, S, 'bd')
            M.box('stone', F, u0 - .12, u1 + .12, 4.05, 4.22, 0, .22, S, 'b'); M.box('stone', F, u0 - .1, u1 + .1, 1.42, 1.55, 0, .14, S, 'b')
            for z0, z1, q in ((1.55, 3.35, 0), (4.25, 7.65, 1)):            # iron-framed windows, tall ones over low ones
                window(M, F, u0, u1, z0, z1, -.3, dark, 3, .72, f'{sd}-{q}', (u0 - .3, u1 + .3, z0 - .5, z1 + .3), always=rnd(sd, q) < .8, bars=.04)
                for e in range(1, 4 if q else 2):
                    z = z0 + (z1 - z0) * e / (4 if q else 2); M.box('iron', F, u0, u1, z - .02, z + .02, -.3, -.25, dark, 'bs')
            M.box('iron', F, u0 + .03, u1 - .03, 4.25, 4.75, -.3, -.2, '#2f4a5a', 'bs')
        for i in range(n + 1):                          # flat columns between them
            u = min(max(i * bw, .32), l - .32) if l > 4.2 else i * bw; h = .42 if l > 4.2 else .36
            M.box('stone', F, u - h, u + h, 1.25, 7.75, 0, .24, S, 'bd'); M.box('stone', F, u - h - .07, u + h + .07, 1.2, 1.55, 0, .32, S, 'b'); M.box('stone', F, u - h - .06, u + h + .06, 7.6, 7.72, 0, .3, S, 'b'); M.box('stone', F, u - h - .1, u + h + .1, 7.86, 8.12, 0, .36, S, 'b')
        if l > 25:
            write(M, F, 'DETROIT PUBLIC LIBRARY', l / 2, 9.18, .62, .28, '#a8843f', mat='iron', thick=.05, squeeze=1.25)


# ---------------------------------------------------------------- standing-seam copper
def roof(M):
    H = hull(outline('library')); EAVE.extend(inset(H, -.95)); P = EAVE; n = len(P); M.obj = 'library/roof'
    side = [wall(P[i], P[(i + 1) % n]) for i in range(n)]; far = lambda i, x, y: -((x - side[i][0].o[0]) * side[i][0].n[0] + (y - side[i][0].o[1]) * side[i][0].n[1])          # how far inside a wall a point is
    up = lambda d: GUTTER + (RIDGE - GUTTER) * d / DEEP

    def cut(pts, f):
        """The part of a shape where f is over 0."""
        out = []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            fa, fb = f(*a), f(*b)
            if fa >= 0:
                out.append(a)
            if (fa >= 0) != (fb >= 0):
                t = fa / (fa - fb); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        return out
    def far_in(d):
        """The roof's outline, d in from the gutter."""
        p = [(-60, -60), (100, -60), (100, 100), (-60, 100)]
        for i in range(n):
            p = cut(p, lambda x, y: far(i, x, y) - d)
        return p

    def slope(i, d0, d1):
        """The part of the roof that belongs to side i, between d0 and d1 in from the gutter."""
        p = [(-60, -60), (100, -60), (100, 100), (-60, 100)]
        for f in [lambda x, y: far(i, x, y) - d0, lambda x, y: d1 - far(i, x, y)] + [lambda x, y, k=k: far(k, x, y) - far(i, x, y) for k in range(n) if k != i]:
            p = cut(p, f) if p else p
        return p
    inner = far_in(DEEP)
    for i, (F, l) in enumerate(side):
        face = slope(i, 0, DEEP)
        if len(face) < 3:
            continue
        M.add('copper', [(x, y, up(far(i, x, y))) for x, y in face], [tuple(range(len(face)))], shade(COPPER, .96 + .08 * rnd('side', i)))
        reach = lambda u, F=F, i=i: min([DEEP] + [far(k, *F.at(u, 0)[:2]) / g for k in range(n) if k != i for g in [1 - (side[k][0].n[0] * F.n[0] + side[k][0].n[1] * F.n[1])] if g > 1e-6])
        m = max(1, math.ceil(l / .56)); us = [l * (q + .5) / m for q in range(m)]; SEAMS.append(us)
        for j, u in enumerate(us):                      # a seam is a thin fin from gutter to ridge
            t = reach(u)
            if t < .15:
                continue
            a, b = (0, up(0)), (t, up(t)); o = lambda s, q, w: F.at(u + s, q[1] + w, -q[0]); c = shade(COPPER, .8 + .3 * rnd('seam', i, j))
            M.add('copper', [o(-.022, a, 0), o(-.022, b, 0), o(-.022, b, .075), o(-.022, a, .075), o(.022, a, 0), o(.022, b, 0), o(.022, b, .075), o(.022, a, .075)], [(3, 2, 1, 0), (4, 5, 6, 7), (2, 3, 7, 6), (0, 4, 7, 3)][:3], c)
            if j + 1 < m:                               # sheets are joined across, not all at the same height
                d = DEEP * (.5 + .012 * (rnd('lap', i, j) - .5)); r = min(t, reach(us[j + 1]))
                if d < r:
                    M.add('copper', [F.at(u, up(d) + .02, -d), F.at(us[j + 1], up(d) + .02, -d), F.at(us[j + 1], up(d + .05) + .02, -d - .05), F.at(u, up(d + .05) + .02, -d - .05)], [(0, 1, 2, 3)], shade(COPPER, .55))
    # hips and ridge, capped with batten strips
    def cap(a, b, w=.17):
        l = math.dist(a, b)
        if l < .3:
            return
        G, _ = wall(a[:2], b[:2]); k = max(1, round(l / 1.15)); L = math.dist(a[:2], b[:2]); z = lambda q: a[2] + (b[2] - a[2]) * q
        for q in range(k):
            s, e = q / k + .012, (q + 1) / k - .012; g = lambda t, o, h: G.at(L * t, z(t) + h, o); c = shade(COPPER, .85 + .35 * rnd('cap', round(a[0], 1), q))
            M.add('copper', [g(s, w, -.06), g(e, w, -.06), g(e, w * .55, .15), g(s, w * .55, .15), g(s, -w, -.06), g(e, -w, -.06), g(e, -w * .55, .15), g(s, -w * .55, .15)], [(0, 1, 2, 3), (3, 2, 6, 7), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2)], c)
            t = (q + 1) / k; c = shade(COPPER, .4); M.add('copper', [g(t - .012, w * 1.15, -.05), g(t + .012, w * 1.15, -.05), g(t + .012, w * .6, .18), g(t - .012, w * .6, .18), g(t - .012, -w * 1.15, -.05), g(t + .012, -w * 1.15, -.05), g(t + .012, -w * .6, .18), g(t - .012, -w * .6, .18)], [(0, 1, 2, 3), (3, 2, 6, 7), (7, 6, 5, 4)], c)
    for a, b in zip(inner, inner[1:] + inner[:1]):
        cap((*a, RIDGE), (*b, RIDGE))
    for i in range(n):                                  # a hip wherever two sides meet at a real angle
        F, G = side[i - 1][0], side[i][0]; dot = F.n[0] * G.n[0] + F.n[1] * G.n[1]
        if dot < .93:
            k = 1 + dot; d = min(DEEP, *(far(q, *P[i]) / g for q in range(n) if q not in (i, (i - 1) % n) for g in [1 - (side[q][0].n[0] * (F.n[0] + G.n[0]) + side[q][0].n[1] * (F.n[1] + G.n[1])) / k] if g > 1e-6)); cap((*P[i], GUTTER), (P[i][0] - (F.n[0] + G.n[0]) / k * d, P[i][1] - (F.n[1] + G.n[1]) / k * d, up(d)))
    # gutter with a crest of small leaves
    loop = P + P[:1]; mid = tuple((a + b) / 2 for a, b in zip(P[0], P[1])); path = [mid] + P[1:] + P[:1] + [mid]
    sweep(M, 'copper', path, [(-.5, GUTTER - .32), (.1, GUTTER - .32), (.16, GUTTER - .1), (.16, GUTTER + .1), (.02, GUTTER + .1), (0, GUTTER - .02), (-.3, GUTTER + .1)], shade(COPPER, .75), False)
    for F in along(path, .42)[0]:
        for x, h in ((0, .34), (-.13, .22), (.13, .22)):
            M.add('copper', [F.at(x - .07, GUTTER + .08, .1), F.at(x + .07, GUTTER + .08, .1), F.at(x + .05, GUTTER + .08 + h * .7, .12), F.at(x, GUTTER + .08 + h, .12), F.at(x - .05, GUTTER + .08 + h * .7, .12)], [(0, 1, 2, 3, 4)], shade(COPPER, 1.15))
    # inside the ridge: a short slope, a wall, and the flat gray middle with its machinery
    J, flat = far_in(DEEP + 1.1), 12.75; FLAT.extend(J); down = lambda d: RIDGE - .75 * (d - DEEP) / 1.1
    for i, (F, l) in enumerate(side):
        face = slope(i, DEEP, DEEP + 1.1)
        if len(face) > 2:
            M.add('copper', [(x, y, down(far(i, x, y))) for x, y in face], [tuple(range(len(face)))], shade(COPPER, .9))
    for c, d in zip(J, J[1:] + J[:1]):
        G, l = wall(d, c); k = max(1, int(l / .56)); M.box('stone', G, 0, l, flat, RIDGE - .74, -.1, 0, '#a58e80', 'bds')
        for q in range(k):
            u = l * (q + .5) / k; M.add('copper', [G.at(u - .02, RIDGE - .72, .02), G.at(u + .02, RIDGE - .72, .02), G.at(u + .02, RIDGE + .03, -1.08), G.at(u - .02, RIDGE + .03, -1.08)], [(0, 1, 2, 3)], shade(COPPER, .62))
    M.obj = 'library/flat'; M.poly('roof', J, flat, '#a9a8a4'); machinery(M, J, flat)


def machinery(M, J, z):
    c = (sum(p[0] for p in J) / len(J), sum(p[1] for p in J) / len(J)); G = stand(c[0], c[1], math.atan2(-.505, -.863), z); P = G.at          # u runs along Farmer Street
    for i in range(16):                                 # patches of newer felt
        u, w, s = (rnd('pu', i) - .5) * 13, (rnd('pw', i) - .5) * 9, .5 + rnd('ps', i)
        if all(inside(J, *P(u + a * s, 0, w + b * s)[:2]) for a in (-1, 1) for b in (-1, 1)):
            M.box('roof', G, u - s, u + s, .004, .012 + .002 * i, w - s * .7, w + s * .7, shade('#b5b3ad', .75 + .4 * rnd('pk', i)), 'bds')
    M.box('roof', G, -1.6, 1.8, 0, .4, -1.9, .7, '#c9c6be', 'd'); V = [P(-1.5, .4, .6), P(1.7, .4, .6), P(1.7, .4, -1.8), P(-1.5, .4, -1.8), P(-.6, 1.15, -.6), P(.8, 1.15, -.6)]            # glass hip skylight
    M.add('carglass', V, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], (0, 0, 0)); e = '#5d9a8c'
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0), (0, 4), (3, 4), (1, 5), (2, 5), (4, 5)):
        M.tube('iron', V[a], V[b], .05, .05, e, 5)
    for q in (.33, .66):
        for a, b, d, f in ((0, 1, 4, 5), (3, 2, 4, 5)):
            lerp = lambda s, t: tuple(x + (y - x) * q for x, y in zip(s, t)); M.tube('iron', lerp(V[a], V[b]), lerp(V[d], V[f]), .03, .03, e, 4)
    for u in (-5.2, -2.55):                             # ribbed metal barrel vents
        for k in range(8):
            a, b = math.pi * k / 8, math.pi * (k + 1) / 8; M.quad('iron', P(u, .25 + math.sin(a) * .5, 2.2 + math.cos(a) * .5), P(u + 2.45, .25 + math.sin(a) * .5, 2.2 + math.cos(a) * .5), P(u + 2.45, .25 + math.sin(b) * .5, 2.2 + math.cos(b) * .5), P(u, .25 + math.sin(b) * .5, 2.2 + math.cos(b) * .5), '#a9a7b0')
        M.box('roof', G, u, u + 2.45, 0, .25, 1.7, 2.7, '#8c8a86', 'd')
        for k in range(12):
            M.box('iron', G, u + .1 + k * .2, u + .14 + k * .2, .25, .3, 1.68, 2.72, '#7d7b84')
    M.box('roof', G, -5.6, .8, .0, .3, -4.4, -2.7, '#77756f', 'd'); M.box('iron', G, -5.5, .7, .3, 1.55, -4.3, -2.8, '#8d9190', 'd')           # the long air conditioner
    for k in range(4):
        M.box('matte', G, -5.3 + k * 1.5, -4.05 + k * 1.5, .45, 1.4, -2.8, -2.77, '#2c2f30', 'b'); M.tube('iron', P(-4.7 + k * 1.5, 1.55, -3.55), P(-4.7 + k * 1.5, 1.72, -3.55), .5, .5, '#3a3d3e', 14); M.tube('iron', P(-4.7 + k * 1.5, 1.72, -3.55), P(-4.7 + k * 1.5, 1.74, -3.55), .42, .42, '#1f2223', 14)
    for u, w, s in ((3.4, -2., 1.), (3.9, 1.6, .7), (-6.4, .4, .6), (2.6, 2.6, .5)):
        M.tube('iron', P(u, 0, w), P(u, .6 * s + .2, w), .2 * s, .2 * s, '#9da19f', 10); M.ball('iron', P(u, .75 * s + .25, w), (.42 * s, .42 * s, .24 * s), '#8b8f8d', 12, 6)
    for w in (1.05, -2.35):
        M.tube('iron', P(-6, .12, w), P(4, .12, w), .05, .05, '#8a8478', 6)


def hut(M):
    """The stone stair house with its own little copper roof, at the Gratiot end of the flat part."""
    M.obj = 'library/hut'; c = (32.4, 15.); G = stand(c[0], c[1], math.atan2(-.505, -.863), 12.75); P = G.at; h, a, b = 3.5, 2.1, 1.75; S = '#c3a698'
    M.box('stone', G, -a, a, 0, h, -b, b, S, 'd'); M.box('stone', G, -a - .08, a + .08, h - .25, h, -b - .08, b + .08, shade(S, 1.1), 'd'); M.box('iron', G, -.5, .4, .1, 2.1, b, b + .03, '#51606a', 'b'); M.box('iron', G, -.35, .35, 2.5, 2.9, b, b + .1, '#33383a', 'b')
    e = .4; V = [P(-a - e, h, b + e), P(a + e, h, b + e), P(a + e, h, -b - e), P(-a - e, h, -b - e), P(-.5, h + 1.5, 0), P(.5, h + 1.5, 0)]; M.add('copper', V, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)], COPPER)
    for i in range(9):                                  # its seams
        t = (i + .5) / 9; u = -a - e + 2 * (a + e) * t; k = min(1., (a + e - abs(u)) / (a + e - .5)) if abs(u) > .5 else 1.
        for s in (1, -1):
            M.tube('copper', P(u, h + .03, s * (b + e)), P(u, h + 1.5 * k + .03, s * (b + e) * (1 - k)), .03, .03, shade(COPPER, 1.15), 4, False)
    for i in range(7):
        t = (i + .5) / 7; w = -b - e + 2 * (b + e) * t; k = 1 - abs(w) / (b + e)
        for s in (1, -1):
            M.tube('copper', P(s * (a + e), h + .03, w), P(s * (a + e - (a + e - .5) * k), h + 1.5 * k + .03, w), .03, .03, shade(COPPER, 1.15), 4, False)
    for p, q in ((0, 4), (3, 4), (1, 5), (2, 5), (4, 5)):
        M.tube('copper', V[p], V[q], .08, .08, shade(COPPER, .8), 6)


# ---------------------------------------------------------------- the lawn and the man on it
def lincoln(M):
    M.obj = 'lawn/Lincoln'; x, y, an = LINCOLN; F = stand(x, y, an); P = F.at; S, B = '#cfc6b2', '#3a2f28'
    M.box('stone', F, -1.2, 1.2, 0, .32, -1.2, 1.2, shade(S, .72), 'd'); M.box('stone', F, -1.26, 1.26, .32, .42, -1.26, 1.26, shade(S, .78))
    pr = [(.42, .8), (.5, .72), (.6, .6), (.72, .53), (.86, .5), (.92, .52), (1.0, .5), (1.98, .43), (2.05, .43)]
    for (z0, a), (z1, b) in zip(pr, pr[1:]):            # a base that flares like a trumpet
        for q in range(4):
            c, s = math.cos(q * math.pi / 2), math.sin(q * math.pi / 2); g = lambda u, z, w: P(u * c - w * s, z, u * s + w * c); M.quad('stone', g(-a, z0, a), g(a, z0, a), g(b, z1, b), g(-b, z1, b), S, ((-a, z0), (a, z0), (b, z1), (-b, z1)))
    M.box('stone', F, -.43, .43, 2.04, 2.06, -.43, .43, S); write(M, F, 'LET MAN BE FREE', 0, 1.56, .085, .478, '#5a5348', mat='iron', thick=.01); M.box('iron', F, -.34, .34, 2.06, 2.18, -.3, .3, B)
    k, z = 1.24, 2.18; T = lambda r: [(z + a * k, b * k, c * k, d * k, e * k) for a, b, c, d, e in r]; Q = lambda u, h, w: P(u * k, z + h * k, w * k)
    for s, w in ((-1, .07), (1, -.05)):                 # legs, one a little forward
        loft(M, 'iron', F, T([(0, s * .11, w + .04, .06, .13), (.07, s * .11, w + .03, .055, .11), (.1, s * .11, w, .06, .07), (.5, s * .1, w * .6, .075, .085), (.92, s * .085, 0, .1, .11)]), B, 9)
    loft(M, 'iron', F, T([(.5, 0, -.07, .27, .13), (.62, 0, -.05, .25, .15), (.95, 0, -.02, .19, .15), (1.1, 0, 0, .175, .135), (1.35, 0, 0, .215, .145), (1.47, 0, -.005, .225, .12), (1.53, 0, -.01, .12, .085), (1.57, 0, 0, .07, .07)]), B, 14)           # the long coat
    M.add('iron', [Q(-.05, 1.5, .1), Q(.05, 1.5, .1), Q(.09, .95, .155), Q(-.09, .95, .155)], [(0, 3, 2, 1)], shade(B, 1.5)); loft(M, 'iron', F, T([(1.54, 0, .03, .045, .045), (1.575, 0, .035, .058, .062), (1.64, 0, .015, .07, .086), (1.71, 0, .005, .076, .096), (1.77, 0, -.005, .078, .096), (1.815, 0, -.01, .06, .074), (1.835, 0, -.01, .025, .03)]), B, 14); M.box('iron', F, -.014 * k, .014 * k, z + 1.655 * k, z + 1.7 * k, .09 * k, .125 * k, B)
    for a, b, c in ((Q(-.2, 1.43, 0), Q(-.3, 1.12, -.01), Q(-.33, .86, .1)), (Q(.2, 1.43, 0), Q(.28, 1.13, -.03), Q(.3, .84, .03))):
        M.ball('iron', a, .078 * k, B, 9, 6); M.tube('iron', a, b, .075 * k, .062 * k, B, 9); M.tube('iron', b, c, .062 * k, .048 * k, B, 9); M.ball('iron', b, .062 * k, B, 8, 6); M.ball('iron', c, (.045 * k, .045 * k, .06 * k), B, 8, 6)
    M.tube('iron', Q(-.33, .84, .1), Q(-.36, .8, .2), .035 * k, .02 * k, B, 6)                      # his open hand
    for u, w in ((-1.9, 2.1), (1.9, 2.1)):              # two small lamps in the grass look up at him
        a, b, _ = P(u, 0, w); M.tube('iron', (a, b, 0), (a, b, .3), .06, .08, '#1c1e1f', 8); M.ball('glow', (a, b, .32), .07, (1., .84, .6), 8, 5, (0, 14., 0)); a, b, q = P(u * .8, .5, w * .85); SMALL.append((a, b, q, 1.6, (1., .84, .62)))


def lawn(M):
    """Low stone curbs, with nothing standing on them yet: the hedges are planted by street.py."""
    M.obj = 'lawn/edge'
    for b in BEDS:
        for F, l, p, q in edges(b):
            M.box('stone', F, -.06, l + .06, 0, .24, -.02, .14, '#b9ae9b', 'd')
        M.poly('soil', b, .16, '#4a3a28')
