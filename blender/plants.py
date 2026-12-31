"""Trees that grow toward light, clipped hedges, shrubs and evergreens in pots."""
import math
import numpy as np
from kit import Mesh, pick, shade

SEASON = {
    'summer': dict(leaf=['#51752b', '#668a33', '#406228', '#86a342', '#5b7f2f'], grass=['#a9b27c', '#8b9a5e', '#c2bd8c', '#7a8d50', '#cdbf94'], shrub=['#3f5f30', '#567a3a', '#6b8f45'], flower=['#e8e2d2', '#c65a78', '#d8a13a', '#a83e52', '#e3c6cf'], dense=24),
    'autumn': dict(leaf=['#c98a1e', '#d9a634', '#b56a1c', '#9a8f34', '#a9481c'], grass=['#c2a566', '#a98c50', '#d6bf86', '#8f8a50', '#cdb27a'], shrub=['#5d6d34', '#7a6a34', '#8a5a2c'], flower=['#c8621e', '#8d2a4a', '#e0b13a'], dense=18),
    'spring': dict(leaf=['#f7d8e0', '#f0b9c9', '#fae6eb', '#e9a8bd', '#fbeff2', '#f3c8d5', '#f7dce3', '#a9bf62'], grass=['#a5b86a', '#8fae55', '#bcc98a', '#7fa04c', '#c9cf9a'], shrub=['#5c8038', '#76994a', '#8fae58'], flower=['#d8344a', '#f0b62c', '#f3efe6', '#e58aa0', '#8a4aa0'], dense=22),
    'winter': dict(leaf=[], grass=['#85796a', '#c9d0d8', '#9a907c', '#dde2e9'], shrub=['#4d5348', '#c3cad1', '#5a564a'], flower=[], dense=0),
    'bare': dict(leaf=[], grass=['#85796a', '#a8987a', '#9a907c', '#b5a684'], shrub=['#4d5348', '#5c5a46', '#5a564a'], flower=[], dense=0)}          # winter without snow
COLD = ('winter', 'bare')          # the page mixes these two spot by spot as the snow comes and goes: the same shapes in both, only other colors
# what stands in the flower boxes: green first, then what blooms
BOX = {'summer': ['#4f7a35', '#3d6b2f', '#7a9a45', '#d8b23a', '#c65a7a'], 'autumn': ['#5d6d34', '#4a5a2c', '#c8621e', '#d9a634', '#8d2a4a'], 'winter': ['#2f4a2c', '#3a5a34', '#47683c', '#26402a', '#34523a'], 'bare': ['#2f4a2c', '#3a5a34', '#47683c', '#26402a', '#34523a'], 'spring': ['#5c8038', '#76994a', '#d8344a', '#f0b62c', '#e58aa0']}
FALLEN = {'autumn': (['#e0b52e', '#d4a020', '#c98a1c', '#b56a1c', '#a9812c'], ['#c98a1e', '#b56a1c', '#a9481c', '#9a8f34']), 'spring': ([], ['#f7d8e0', '#f0b9c9', '#fae6eb', '#e9a8bd'])}          # under the old trees, under the young ones


def grow(rng, H, R, z0, n=620, step=.3, reach=2.4, kill=.55):
    """Space colonization: twigs creep toward scattered points until each is reached."""
    lob = rng.normal(size=(7, 3)); lob /= np.linalg.norm(lob, axis=1)[:, None]
    p = rng.normal(size=(n * 3, 3)); p /= np.linalg.norm(p, axis=1)[:, None]
    r = rng.random(n * 3) ** .42 * (.72 + .42 * np.max(p @ lob.T, axis=1) ** 3)
    A = p * r[:, None] * (R, R, (H - z0) / 2) + (0, 0, (H + z0) / 2)
    A = A[A[:, 2] > z0 * .92][:n]
    lean = rng.normal(size=2) * .05
    P, par = [np.zeros(3)], [-1]
    while P[-1][2] < z0 * 1.06:
        P.append(P[-1] + (lean[0] + rng.normal() * .03, lean[1] + rng.normal() * .03, step)); par.append(len(P) - 2)
    d = np.linalg.norm(A[:, None] - np.array(P)[None], axis=2); near, dist = d.argmin(1), d.min(1); alive = np.ones(len(A), bool)
    for _ in range(110):
        use = alive & (dist < reach * (1.6 if _ < 6 else 1))
        if not use.any():
            break
        new = []
        for i in np.unique(near[use]):
            v = A[use & (near == i)] - P[i]; v = (v / np.linalg.norm(v, axis=1)[:, None]).sum(0) + (0, 0, .25) + rng.normal(size=3) * .22
            q = P[i] + v / (np.linalg.norm(v) + 1e-9) * step; new.append((q, i))
        for q, i in new:
            P.append(q); par.append(int(i)); k = len(P) - 1; dd = np.linalg.norm(A - q, axis=1); c = dd < dist; near[c], dist[c] = k, dd[c]
        alive &= dist > kill
    return np.array(P), par


def tree(seed, H, R, season, name, lights=False):
    rng = np.random.default_rng(seed); S = SEASON[season]; M = Mesh(); M.obj = name
    P, par = grow(rng, H, R, H * .3); n = len(P)
    r = np.zeros(n); kids = np.zeros(n, int)
    for i in range(n - 1, 0, -1):
        r[i] = max(r[i], .0085 ** 2.35) if not kids[i] else r[i]; r[par[i]] += r[i]; kids[par[i]] += 1
    r = np.minimum(r ** (1 / 2.35), .2)
    bark = '#5a4c40'
    for i in range(1, n):
        q = par[i]; M.tube('bark', P[q], P[i], max(r[i], min(r[q], r[i] * 1.25)), r[i], bark, 7 if r[i] > .05 else 4, False)
    M.tube('bark', (0, 0, -.05), (0, 0, .35), r[1] * 1.7, r[1] * 1.02, bark, 9, False)
    tips = [i for i in range(n) if r[i] < .021 and P[i][2] > H * .27]
    if S['dense']:
        V, F, C = [], [], []
        base = rng.random()
        for i in tips:
            clump = rng.random() * .5 + base * .3
            for _ in range(S['dense']):
                o = P[i] + rng.normal(size=3) * (.24, .24, .19); a, t = rng.random() * 6.283, rng.normal() * .5
                u = np.array((math.cos(a) * math.cos(t), math.sin(a) * math.cos(t), math.sin(t) - .15)); v = np.cross(u, (rng.normal() * .35, rng.normal() * .35, 1.)); v /= np.linalg.norm(v)
                s = .07 + .05 * rng.random(); k = len(V); w = np.cross(v, u) * s * .25
                V += [tuple(o - u * s), tuple(o + v * s * .55 + w), tuple(o + u * s), tuple(o - v * s * .55 + w)]; F.append((k, k + 1, k + 2, k + 3))
                C.append(shade(pick(S['leaf'], min(.999, clump + rng.random() * .3)), .72 + .56 * rng.random()))
        M.add('leaf', V, F, C)
    if lights:
        for i in tips[::9]:
            M.ball('glow', tuple(P[i]), .035, (1., .72, .38), 5, 3, (0, 26., .3))
    return M


def shrub(seed, season, name, R=.5, flowers=False):
    rng = np.random.default_rng(seed); S = SEASON[season]; M = Mesh(); M.obj = name; V, F, C = [], [], []
    for i in range(520):
        d = rng.normal(size=3); d /= np.linalg.norm(d); d[2] = abs(d[2]); o = d * R * (.6 + .45 * rng.random()) * (1, 1, 1.05) + (0, 0, .08); u = np.cross(d, rng.normal(size=3)); u /= np.linalg.norm(u); v = np.cross(d, u); s = .05 + .045 * rng.random(); k = len(V)
        V += [tuple(o - u * s), tuple(o + v * s * .6), tuple(o + u * s), tuple(o - v * s * .6)]; F.append((k, k + 1, k + 2, k + 3)); C.append(shade(pick(S['shrub'], rng.random()), .6 + .7 * rng.random()))
    M.add('leaf', V, F, C)
    if flowers and S['flower']:
        c = pick(S['flower'], rng.random())
        for i in range(46):
            d = rng.normal(size=3); d /= np.linalg.norm(d); d[2] = abs(d[2]) + .2; M.ball('leaf', tuple(d * R * 1.03 + (0, 0, .1)), .035 + .02 * rng.random(), shade(c if rng.random() < .75 else pick(S['flower'], rng.random()), .8 + .4 * rng.random()), 5, 3)
    return M


GOLD = {'summer': ['#7d9a40', '#93ad50', '#6a8a36', '#a6b95e', '#5c7c30'], 'autumn': ['#e0b52e', '#d4a020', '#ecc94a', '#b9a035', '#c98a1c'], 'winter': [], 'bare': [], 'spring': ['#b9c566', '#a8bb55', '#c9cf7c', '#9db04c', '#d3d48e']}


def locust(seed, H, R, season, name):
    """An old honey locust: a leaning trunk, wide arms, and small leaves that let the light through."""
    rng = np.random.default_rng(seed); M = Mesh(); M.obj = name; P, par = grow(rng, H, R, H * .26, 760, .34, 3., .62); n = len(P)
    r, kids = np.zeros(n), np.zeros(n, int)
    for i in range(n - 1, 0, -1):
        r[i] = r[i] if kids[i] else .009 ** 2.3
        r[par[i]] += r[i]; kids[par[i]] += 1
    r = np.minimum(r ** (1 / 2.3) * 1.5, .3); bark = '#4b4038'
    for i in range(1, n):
        q = par[i]; M.tube('bark', P[q], P[i], max(r[i], min(r[q], r[i] * 1.25)), r[i], bark, 8 if r[i] > .06 else 4, False)
    M.tube('bark', (0, 0, -.05), (0, 0, .4), r[1] * 1.6, r[1] * 1.02, bark, 10, False)
    if not GOLD[season]:
        return M
    V, F, C = [], [], []; per = {'summer': 36, 'autumn': 26, 'spring': 17}[season]
    for i in [i for i in range(n) if not kids[i] and P[i][2] > H * .24 or r[i] < .03 and P[i][2] > H * .3]:
        clump = rng.random() * .6
        for _ in range(per):                                # a leaf is a drooping feather; two quads stand for one
            o = P[i] + rng.normal(size=3) * (.34, .34, .2); a = rng.random() * 6.283; u = np.array((math.cos(a), math.sin(a), -.35 - .4 * rng.random())); u /= np.linalg.norm(u); v = np.cross(u, (rng.normal() * .3, rng.normal() * .3, 1.)); v /= np.linalg.norm(v); s = .1 + .06 * rng.random(); k = len(V)
            V += [tuple(o - u * s), tuple(o + v * s * .34), tuple(o + u * s), tuple(o - v * s * .34)]; F.append((k, k + 1, k + 2, k + 3)); C.append(shade(pick(GOLD[season], min(.999, clump + rng.random() * .4)), .74 + .5 * rng.random()))
    M.add('leaf', V, F, C); return M


def cone(seed, H, R, name):
    """A clipped yew in the shape of a cone. Green all year."""
    rng = np.random.default_rng(seed); M = Mesh(); M.obj = name; V, F, C = [], [], []
    M.tube('leaf', (0, 0, 0), (0, 0, H * .97), R * .86, .02, '#1f3320', 14, False)
    for i in range(1500):
        t = 1 - math.sqrt(rng.random()); a = rng.random() * 6.283; k = R * (1 - t) * (.9 + .16 * rng.random()); o = np.array((math.cos(a) * k, math.sin(a) * k, H * t)); d = np.array((math.cos(a), math.sin(a), .5)); u = np.cross(d, rng.normal(size=3)); u /= np.linalg.norm(u); v = np.cross(d, u); s = .022 + .02 * rng.random(); q = len(V)
        V += [tuple(o - u * s), tuple(o + v * s * .6 + d * .012), tuple(o + u * s), tuple(o - v * s * .6)]; F.append((q, q + 1, q + 2, q + 3)); C.append(shade(pick(['#2f4a2c', '#3a5a34', '#26402a', '#47683c'], rng.random()), .7 + .6 * rng.random()))
    M.add('leaf', V, F, C); return M


def fallen(M, season, old, young, ok):
    """Leaves or petals on the ground, thick under each tree and thinner further out. ok(x, y): which of these spots may have one?"""
    M.obj = 'street/fallen'
    for at, cols, n, reach, size in ((old, FALLEN[season][0], 2600, 4.2, .075), (young, FALLEN[season][1], 700, 1.5, .05)):
        for i, (x, y) in enumerate(at if cols else ()):
            rng = np.random.default_rng(900 + i); a, d, t, q, k = rng.random(n) * 6.283, np.minimum(abs(rng.normal(size=n)) * .5, 1.9) * reach, rng.random(n) * 6.283, rng.random(n), rng.random(n)
            p, r = x + np.cos(a) * d, y + np.sin(a) * d; on = ok(p, r); V, F, C = [], [], []
            for p, r, t, q, k in zip(p[on], r[on], t[on], q[on], k[on]):
                s, z, b = size * (.7 + .6 * k), .012 + .02 * q, len(V); u, v = (math.cos(t) * s, math.sin(t) * s), (-math.sin(t) * s * .55, math.cos(t) * s * .55)
                V += [(p - u[0], r - u[1], z), (p + v[0], r + v[1], z + .01), (p + u[0], r + u[1], z), (p - v[0], r - v[1], z + .01)]; F.append((b, b + 1, b + 2, b + 3)); C.append(shade(pick(cols, q), .7 + .5 * k))
            M.add('leaf', V, F, C)
