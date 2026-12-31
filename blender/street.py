"""Everything that stands or moves in the street: lamps, signals, cars, cafe tables, people, trees."""
import math

import numpy as np

import corner
import garage
import library
import plants
from fronts import SMALL, along, front_at, write
from ground import A_, FARMER, GRAND_N, LIBRARY, U_, road_sdf
from kit import Mesh, lin, pick, rnd, shade, stand
from people import HAIR, SKIN, dog, person
from place import LIBRARY_ST, PLAN, front, outline

LAMPS, SEATS, PEOPLE, POSTS, SHUT, SIGNALS = [], [], [], [], [], []      # lamp heads; who sits where; everybody; anything thin that stands (x, y, radius); umbrellas; traffic signals, and the street each one stops
LAMP = (1., .78, .5)
EAST, WEST = math.atan2(A_[1], A_[0]), math.atan2(-A_[1], -A_[0])       # the two ways along Library Street
NORTH, SOUTH = math.atan2(U_[1], U_[0]), math.atan2(-U_[1], -U_[0])     # toward the shops, and away from them


def lib(s, w):
    """A spot s metres down Library Street from the end of Farmer, w metres from its middle toward the shops."""
    return LIBRARY[2][0] + A_[0] * s + U_[0] * w, LIBRARY[2][1] + A_[1] * s + U_[1] * w


YOUNG = [(3.2, 7.1), (20.6, 7.2), (33.4, 7.3), (52.9, 7.2), (64.4, 7.6), (76.6, 7.6)]                    # thin street trees by the shops
PITS = [lib(s, w) for s, w in YOUNG]
TALL = ((-24., 6.7), (-8., 7.6), (12., 7.), (38.6, 7.2), (60.2, 7.4), (84.6, 7.7)), ((8., -6.6), (30., -6.4), (52., -6.3), (74., -6.1))          # the lamps of Library Street, on the shops' side and on ours


def lamp_tall(M, x, y, a, banner=None):
    """The black street lamp with a crook at the top, and a banner on some."""
    F, k = stand(x, y, a), '#1a2320'
    M.tube('iron', F.at(0, 0), F.at(0, .25), .26, .24, k, 12); M.tube('iron', F.at(0, .25), F.at(0, 1.1), .17, .12, k, 12); M.tube('iron', F.at(0, 1.1), F.at(0, 7.4), .085, .06, k, 10); M.ball('iron', F.at(0, 7.5), (.09, .09, .16), k, 8, 6)
    p = [(0, 7.), (.25, 7.55), (.7, 7.85), (1.1, 7.75), (1.3, 7.4)]
    for (w0, z0), (w1, z1) in zip(p, p[1:]):
        M.tube('iron', F.at(0, z0, w0), F.at(0, z1, w1), .035, .032, k, 6)
    M.tube('iron', F.at(0, 6.4, 0), F.at(0, 7.6, .5), .02, .02, k, 5)
    M.tube('iron', F.at(0, 7.42, 1.3), F.at(0, 7.1, 1.3), .07, .24, k, 12); M.tube('iron', F.at(0, 7.1, 1.3), F.at(0, 6.98, 1.3), .26, .27, k, 12)
    M.ball('glow', F.at(0, 6.92, 1.3), (.2, .2, .26), (1., .80, .55), 12, 8, (0, 30., .35)); LAMPS.append((*F.at(0, 6.55, 1.3), 1.)); POSTS.append((x, y, .26))
    if banner:
        for w0, w1 in ((-.85, -.12), (.12, .85)):
            M.tube('iron', F.at(0, 5.6, 0), F.at(0, 5.6, w1 if w1 > 0 else w0), .02, .02, k, 5)
            M.box('cloth', F, -.012, .012, 4., 5.55, w0, w1, banner); M.box('cloth', F, -.014, .014, 4.35, 4.8, w0 + .12, w1 - .12, '#dfe9ea')


# ---------------------------------------------------------------- cars
def car(kind, col, on=False):
    """A car skinned over cross sections. +x is forward, on the ground at 0."""
    M = Mesh(); M.obj = 'car'
    L, W, belt, top, hood, tail, cab = {'sedan': (4.8, 1.84, .92, 1.44, .86, .98, (.62, 1.45, 2.75, 3.65)), 'suv': (4.7, 1.9, 1.05, 1.70, 1.03, 1.12, (.10, .5, 2.75, 3.5)), 'van': (5.1, 1.98, 1.06, 1.76, 1.05, 1.15, (.06, .42, 3.25, 4.2)), 'hatch': (4.2, 1.78, .94, 1.48, .9, 1., (.14, .62, 2.35, 3.2)), 'truck': (5.6, 1.98, 1.14, 1.88, 1.16, 1.13, (1.95, 2.08, 3.6, 4.35))}[kind]
    xs = sorted(set(np.round(np.concatenate([np.linspace(0, L, 30), cab]), 3))); c0, c1, c2, c3 = cab; cc = lin(col)
    sm = lambda t: t * t * (3 - 2 * t)
    lerp = lambda x, a, b: min(1, max(0, (x - a) / (b - a)))
    def section(x):
        e = min(x, L - x); round_ = 1 - .17 * (1 - min(1, e / .75)) ** 2.4; w = W / 2 * round_; zb = .24 + .14 * (1 - min(1, e / .5)) ** 2
        low = tail + (belt - tail) * lerp(x, 0, c1) if x < c2 else belt + (hood - .13 * lerp(x, c3, L) ** 2 - belt) * lerp(x, c2, c3)
        low -= .16 * (1 - min(1, (L - x) / .35)) ** 2 + (.12 if kind == 'sedan' else .03) * (1 - min(1, x / .3)) ** 2
        if x <= c0 or x >= c3:
            rf = low + .035; k = 0.
        elif x < c1:
            k = sm(lerp(x, c0, c1)) if kind == 'sedan' else lerp(x, c0, c1) ** .7; rf = low + (top - .03 - low) * k
        elif x <= c2:
            k = 1.; t = (x - c1) / (c2 - c1); rf = top - .03 * (2 * t - 1) ** 2
        else:
            t = lerp(x, c2, c3); k = 1 - t; rf = low + (top - .03 - low) * (1 - t ** 1.12)
        roofw = w * (.9 - .2 * k)
        return [(w * .86, zb), (w * .985, zb + .13), (w, .56), (w * .985, low - .1), (w * .93, low), (w * .89, low + .015), (roofw, rf - .055 * (k > 0) - .01), (roofw * .84, rf), (0, rf + .025)]
    S = [section(x) for x in xs]; side = {}
    for s in (1, -1):
        for part, rng_ in (('body', range(0, 5)), ('green', range(5, 8))):
            for i in range(len(xs) - 1):
                xm = (xs[i] + xs[i + 1]) / 2; cabin = c0 < xm < c3
                for j in rng_:
                    glass = cabin and (j == 5 and c0 + .12 < xm < c3 - .1 and not any(abs(xm - q) < .06 for q in (c1 + .02, (c1 + c2) / 2 + .1, c2 + .05)) or j >= 6 and (xm < c1 - .04 or xm > c2 + .05))
                    m = 'carglass' if glass else 'carpaint'; a, b, c, d = (xs[i], S[i][j]), (xs[i + 1], S[i + 1][j]), (xs[i + 1], S[i + 1][j + 1]), (xs[i], S[i][j + 1]); q = [(p[0] - L / 2, p[1][0] * s, p[1][1]) for p in (a, b, c, d)]
                    side.setdefault(m, []).append(q if s < 0 else q[::-1])
    for m, qs in side.items():                          # share corners so the skin shades smoothly
        idx, V, F = {}, [], []
        for q in qs:
            f = []
            for p in q:
                k = tuple(round(v, 4) for v in p)
                if k not in idx:
                    idx[k] = len(V); V.append(p)
                f.append(idx[k])
            if len(set(f)) > 2:
                F.append(tuple(dict.fromkeys(f)))
        M.add(m, V, F, cc, smooth=True)
    for i, r in ((0, 1), (-1, 0)):
        p = [(xs[i] - L / 2, y, z) for y, z in S[i]] + [(xs[i] - L / 2, -y, z) for y, z in S[i][-2::-1]]; M.add('carpaint', p, [tuple(range(len(p)))[::1 if i else -1]], cc)
    M.box('matte', stand(0, 0, math.pi / 2), -L / 2 + .3, L / 2 - .3, .16, .4, -W / 2 * .86, W / 2 * .86, '#0b0b0c')
    for x in (.86, L - .92):
        for s in (1, -1):
            c = lambda y, z=.335: (x - L / 2, s * y, z)
            M.tube('matte', c(W / 2 - .02), c(W / 2 + .006), .415, .415, '#08080a', 20); M.tube('matte', c(W / 2 - .2), c(W / 2 + .012), .335, .33, '#141415', 20); M.tube('chrome', c(W / 2), c(W / 2 + .02), .225, .2, '#a2a6a8', 14)
            for q in range(5):
                t = q * 1.2566; M.tube('matte', (x - L / 2 + math.cos(t) * .08, s * (W / 2 + .018), .335 + math.sin(t) * .08), (x - L / 2 + math.cos(t + .6) * .17, s * (W / 2 + .022), .335 + math.sin(t + .6) * .17), .025, .035, '#1c1d1e', 5)
    G = stand(0, 0, 0); f = L / 2
    for s in (-1, 1):
        a, b = sorted((s * W * .24, s * W * .43)); M.box('glow', G, a, b, .62, .75, f - .13, f - .025, (1., .95, .86), 'bd', (0, 18. if on else .02, .25 if not on else 1.)); M.box('glow', G, *sorted((s * W * .27, s * W * .44)), tail - .24, tail - .1, -f + .015, -f + .1, (.62, .02, .015), 'fd', (0, 5. if on else .02, .3 if not on else .8))
        M.ball('carpaint', (c2 - L / 2 + .42, s * (W / 2 + .06), belt + .06), (.07, .1, .07), cc, 8, 5)
    M.box('matte', G, -W * .3, W * .3, .4, .62, f - .1, f - .015, '#0d0e0f', 'b'); M.box('paint', G, -.16, .16, .6, .72, -f - .005, -f + .05, '#c9ccd0', 'f')
    if kind == 'truck':                                 # the bed
        M.box('matte', G, -W * .38, W * .38, 1.12, 1.17, -f + .16, -f + 1.8, '#15171a')
    return M


# in the order they stand in the photographs of the garage's front: black, maroon, white, charcoal, silver, silver, a black pickup, white
PARKED = [(-10.6, 'van', '#e8e6e1'), (-3.6, 'suv', '#1c1e22'), (9.3, 'sedan', '#2b3442'), (15.9, 'suv', '#8b8f92'), (29.1, 'suv', '#121316'), (36., 'suv', '#5a1518'), (48.9, 'suv', '#e8e6e1'), (55.8, 'sedan', '#3b3d40'), (62.1, 'suv', '#c3c6c8'), (68.7, 'sedan', '#b4b7b8'), (75.4, 'truck', '#0f1012'), (82.4, 'suv', '#eceae4')]
MOVING = [(3.4, 1.75, WEST, 'hatch', '#9a2a20'), (43., 1.75, WEST, 'suv', '#1f3450'), (24., -2., EAST, 'sedan', '#c3c6c8'), (70., -2., EAST, 'van', '#33463f')]


def on_line(line, s, off):
    """A spot s metres along a street, off metres to the left of its middle, and its heading."""
    for a, b in zip(line, line[1:]):
        l = math.dist(a, b); d = math.atan2(b[1] - a[1], b[0] - a[0])
        if s <= l or b == line[-1]:
            return a[0] + (b[0] - a[0]) * s / l - math.sin(d) * off, a[1] + (b[1] - a[1]) * s / l + math.cos(d) * off, d
        s -= l


def cars(season='summer'):
    """Where each car is: (x, y, heading, kind, color, lights on). The garage's own are in garage.CARS."""
    out = [(*lib(s, 4.55 + .0085 * (s + 10)), WEST + (rnd('pk', s) - .5) * .035, k, c, False) for s, k, c in PARKED if season not in plants.COLD or s not in (15.9, 62.1)]
    out += [(*lib(s, w), d, k, c, True) for s, w, d, k, c in MOVING]
    for line, s, off, back, k, c, on in ((GRAND_N, 22., 1.6, 0, 'suv', '#e8e6e1', 1), (GRAND_N, 34., -1.6, 0, 'sedan', '#7a1d1a', 1), (FARMER, 34., -2.1, 0, 'hatch', '#b8b4a8', 1), (FARMER, 72., 2.1, 1, 'suv', '#4b5054', 1), (FARMER, 48., -3.2, 0, 'suv', '#26282b', 0)):
        x, y, d = on_line(line, s, off); out.append((x, y, d + math.pi * back, k, c, bool(on)))
    return out


# ---------------------------------------------------------------- signs, signals and small street things
def signal(M, x, y, a, l, go, way, names=()):
    """A mast arm with yellow heads, and the green street signs that hang from it. way: the street it stops."""
    F, k = stand(x, y, a), '#7f8482'; SIGNALS.append(dict(street=way, heads=[[*([round(float(q), 2) for q in F.at(0, z, w)] for z in (6.1, 5.8, 5.5)), round(a, 3)] for w in (l * .55, l * .95)])); POSTS.append((x, y, .15)); M.tube('iron', F.at(0, 0), F.at(0, .3), .24, .2, k, 12); M.tube('iron', F.at(0, .3), F.at(0, 6.9), .14, .1, k, 10); M.tube('iron', F.at(0, 6.2), F.at(0, 6.6, l), .085, .05, k, 8)
    for w in (l * .55, l * .95):
        M.box('paint', F, -.17, .17, 5.25, 6.35, w - .17, w + .17, '#d89a1c')
        for j, (z, c) in enumerate(((6.1, (1, .06, .03)), (5.8, (1, .55, .05)), (5.5, (.08, 1, .4)))):
            on = j == (2 if go else 0)
            for s in (-1, 1):
                M.ball('glow', F.at(s * .17, z, w), (.1, .1, .1), c if on else shade(c, .12), 8, 5, (0, 22. if on else 0, 2.5 if on else .02)); M.tube('paint', F.at(s * .17, z + .02, w), F.at(s * .34, z + .06, w), .13, .13, '#b8841a', 10, False)
    for w, text in zip((l * .3, l * .75), names):
        for s in (1, -1):
            G = front_at(F, s, w); n = .17 * len(text) + .3; M.box('paint', G, -n / 2 - .03, n / 2 + .03, 5.5, 6.03, .02, .035, '#f1f1ea', 'b'); M.box('paint', G, -n / 2, n / 2, 5.53, 6., .03, .045, '#14683c', 'b'); write(M, G, text, 0, 5.63, .27, .05, '#f4f6f0', mat='paint', thick=.01)


def name_post(M, x, y, signs):
    """Street names on a thin post: (text, heading) each."""
    F = stand(x, y, 0); POSTS.append((x, y, .05)); M.tube('iron', F.at(0, 0), F.at(0, 3.3), .035, .035, '#8d918f', 8)
    for q, (text, a) in enumerate(signs):
        for s in (0, math.pi):
            G = stand(x, y, a + s); n = .115 * len(text) + .2; M.box('paint', G, -n / 2, n / 2, 2.75 + q * .28, 2.99 + q * .28, .035, .05, '#14683c', ''); write(M, G, text, 0, 2.8 + q * .28, .16, .052, '#f4f6f0', mat='paint', thick=.008)


def small_things(M):
    """The mailbox, hydrant, trash box and plaque at 1274's front; scooters, bicycles, meters."""
    M.obj = 'street/things'
    x, y = lib(-13.4, 7.); F = stand(x, y, SOUTH); POSTS.append((x, y, .35)); M.box('paint', F, -.27, .27, .28, 1.15, -.27, .27, '#1c3f8f', ''); M.tube('paint', F.at(-.27, 1.15), F.at(.27, 1.15), .27, .27, '#1c3f8f', 18); M.box('paint', F, -.2, .2, 1.05, 1.16, .26, .29, '#dfe4ea', '')
    for u in (-.22, .22):
        for w in (-.22, .22):
            M.box('paint', F, u - .03, u + .03, 0, .28, w - .03, w + .03, '#1c3f8f', 'd')
    for s, w in ((-6.4, 6.8), (58.9, 7.2)):
        x, y = lib(s, w); F = stand(x, y, 0); POSTS.append((x, y, .16)); r = '#b3271c'; M.tube('paint', F.at(0, 0), F.at(0, .62), .12, .11, r, 12); M.tube('paint', F.at(0, .04), F.at(0, .1), .17, .17, r, 12); M.ball('paint', F.at(0, .64), .13, r, 10, 6); M.tube('paint', F.at(-.21, .44), F.at(.21, .44), .055, .055, r, 8); M.tube('paint', F.at(0, .42, 0), F.at(0, .42, .2), .07, .07, r, 8)
    for s, w, c in ((-16., 7., '#1f5c3e'), (26.6, 7.3, '#1a2320'), (80.6, 7.7, '#1a2320')):
        x, y = lib(s, w); F = stand(x, y, SOUTH); POSTS.append((x, y, .35)); M.box('paint', F, -.3, .3, .06, 1.12, -.3, .3, c, ''); M.box('paint', F, -.33, .33, 1.12, 1.2, -.33, .33, shade(c, .7), ''); M.box('matte', F, -.2, .2, .84, 1.02, .3, .31, '#0c0d0d', 'b')
    x, y = lib(-27.6, 8.2); F = stand(x, y, SOUTH); POSTS.append((x, y, .06)); M.tube('iron', F.at(0, 0), F.at(0, 1.5), .04, .04, '#1d3a2c', 8); M.box('paint', F, -.55, .55, 1.4, 2.35, -.03, .03, '#1e4d36', ''); M.box('paint', F, -.18, .18, 2.35, 2.6, -.03, .03, '#1e4d36', '')
    for q in range(6):                                      # the plaque's gold lines
        M.box('iron', F, -.45 + .04 * (q % 3), .45 - .05 * ((q + 1) % 3), 2.12 - q * .11, 2.15 - q * .11, .03, .036, '#d9b45a', 'b')
    for i in range(3):                                      # shared scooters
        x, y = lib(-1.6 + i * .8, 6.75); F = stand(x, y, NORTH + .25); POSTS.append((x, y, .3)); c = ('#1fa35a', '#1fa35a', '#e8763a')[i]; M.box('paint', F, -.08, .08, .12, .17, -.35, .35, '#22262a', ''); M.tube('paint', F.at(0, .15, .38), F.at(0, 1.12, .28), .03, .025, c, 7); M.tube('matte', F.at(-.22, 1.12, .28), F.at(.22, 1.12, .28), .018, .018, '#111213', 6)
        for w in (-.42, .45):
            M.tube('matte', F.at(-.025, .1, w), F.at(.025, .1, w), .1, .1, '#111213', 12)
    for i in range(4):                                      # bicycles by the salad shop
        x, y = lib(78.4 + i * .55, 8.1); POSTS.append((x, y, .3)); bicycle(M, x, y, NORTH + .12, ('#c4312a', '#2b5c8a', '#e4e0d4', '#1d1f21')[i])
    for s in (12.6, 32.3, 58., 72.):                        # pay stations
        x, y = lib(s, 6.75); F = stand(x, y, SOUTH); POSTS.append((x, y, .15)); M.box('paint', F, -.14, .14, .02, 1.45, -.11, .11, '#2f3b46', ''); M.box('glow', F, -.09, .09, 1.18, 1.34, .11, .115, (.6, .85, 1.), 'b', (0, 2.5, .3))


def bicycle(M, x, y, a, c):
    F = stand(x, y, a)
    for w in (-.52, .52):
        for q in range(14):
            t0, t1 = q / 14 * 6.283, (q + 1) / 14 * 6.283; M.tube('matte', F.at(0, .34 + math.sin(t0) * .31, w + math.cos(t0) * .31), F.at(0, .34 + math.sin(t1) * .31, w + math.cos(t1) * .31), .022, .022, '#141516', 5, False)
    for p, q in (((0, .4, -.4), (0, .85, .35)), ((0, .34, .52), (0, 1.02, .38)), ((0, .4, -.4), (0, .88, -.22)), ((0, .34, -.52), (0, .4, -.1))):
        M.tube('carpaint', F.at(*p), F.at(*q), .032, .032, c, 6)
    M.box('matte', F, -.07, .07, .88, .94, -.38, -.1, '#161718'); M.box('iron', F, -.2, .2, 1., 1.03, .34, .4, '#222222')


def ramps(M):
    """Red bumpy pads where every crossing meets the sidewalk."""
    M.obj = 'street/ramps'
    sd = lambda x, y: float(road_sdf(np.array([[x]]), np.array([[y]]))[0, 0])
    for pts in PLAN['crossings']:
        for a, b in ((pts[0], pts[1]), (pts[-1], pts[-2])):
            if not (-75 < a[0] < 95 and -45 < a[1] < 115):
                continue
            l = math.dist(a, b); t = next((q / 10 for q in range(int(l * 10)) if sd(a[0] + (b[0] - a[0]) * q / l / 10, a[1] + (b[1] - a[1]) * q / l / 10) < .45), None)
            if t:
                F = stand(a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l, math.atan2(b[1] - a[1], b[0] - a[0])); M.box('paint', F, -.75, .75, .005, .02, -.62, 0, '#9a3f30', 'd')
                for i in range(12):
                    for j in range(5):
                        M.ball('paint', F.at(-.69 + i * .125, .02, -.56 + j * .125), (.025, .025, .012), '#a84a39', 5, 3)


PALE = ('#eee9de', '#ece6d8', '#efe9dc')


def umbrella(M, x, y, cols, r=1.55, h=2.35, shut=False):
    SHUT.append(bool(shut))
    M.tube('iron', (x, y, 0), (x, y, h + .5), .026, .026, '#bdb3a0', 7); M.tube('iron', (x, y, 0), (x, y, .09), .3, .3, '#34363a', 12)
    if shut:
        M.tube('cloth', (x, y, 1.), (x, y, 2.7), .2, .05, shut if isinstance(shut, str) else '#4d5a63' if cols[0] in PALE else cols[0], 9); return   # pale cloth is lost against lamplit snow
    n = 16 if len(cols) > 1 else 8; o = rnd(x, y) * 3
    for i in range(n):
        a, b = o + i / n * 2 * math.pi, o + (i + 1) / n * 2 * math.pi; rib = lambda t, q: (x + math.cos(t) * r * q, y + math.sin(t) * r * q, h + .55 * (1 - q ** 1.5)); c = cols[i % len(cols)]
        for q0, q1 in ((.0, .4), (.4, .75), (.75, 1.)):
            p = [rib(a, q1), rib(b, q1), rib(b, q0), rib(a, q0)]; M.add('cloth', p if q0 else p[:3], [(0, 1, 2, 3)] if q0 else [(0, 1, 2)], c)
        p, q = rib(a, 1), rib(b, 1); M.quad('cloth', (p[0], p[1], p[2] - .17), (q[0], q[1], q[2] - .17), q, p, shade(c, .92))
    SMALL.append((x, y, h - .15, 1., LAMP))


# ---------------------------------------------------------------- people
def P(top, legs='#23262e', **k):
    return dict(top=top, legs=legs, **k)


def folk(seed, **k):
    """Somebody ordinary, always the same for the same seed."""
    w = P(pick(['#b8452f', '#33506e', '#e2d8c3', '#4a5f45', '#6b3f5a', '#d8a02a', '#7d8f9a', '#8d2a3e', '#2f5a48', '#c98f3a', '#efe7d6', '#5a6e8c', '#1e2f4a'], rnd(seed, 'top')), pick(['#23262e', '#31405a', '#4b3b2b', '#a99a7c', '#2b3342', '#1c1f24'], rnd(seed, 'legs')), skin=pick(SKIN, rnd(seed, 'skin')), hair=pick(HAIR, rnd(seed, 'hair')))
    if rnd(seed, 'long') < .45:
        w['long'] = 1
    if rnd(seed, 'short') < .4:
        w['short'] = 1
    return {**w, **k}


COLD = False


def put(Q, x, y, d, at, **w):
    """Everybody goes through here, so everybody is on the list and dressed for the weather."""
    if COLD and at != 'table':
        w = {**w, 'coat': 1, 'short': 0, 'dress': 0, 'hat': w.get('hat') or pick(['#8d2a22', '#e0d6c2', '#23262b', '#24425e'], rnd(x, y)), 'scarf': pick(['#d9a441', '#8d2a22', '#dfd6c4'], rnd(y, x)), 'top': shade(w['top'], .8)}
    PEOPLE.append(dict(x=x, y=y, d=d, at=at, **w))
    if at in ('table', 'bench'):
        SEATS.append(dict(x=x, y=y, d=d, at=at, **w))
    person(Q, x, y, d, **w)


def table(M, Q, x, y, a, who, n=2, top='#d9d2c4', chair='#7e1f1a', food=None):
    """A small round table with n chairs. food: 'pizza' or a plate color. What they ordered comes and goes with them."""
    r = .4; POSTS.append((x, y, .2)); M.tube('iron', (x, y, 0), (x, y, .72), .035, .035, '#2a2a2a', 6); M.tube('paint', (x, y, .72), (x, y, .75), r, r, top, 18); M.tube('iron', (x, y, 0), (x, y, .04), .22, .2, '#2a2a2a', 10)
    if who and not COLD:
        Q.tube('glow', (x, y, .75), (x, y, .86), .035, .04, (1., .62, .25), 7, True, (0, 16., .05))
        if food == 'pizza':
            Q.tube('paint', (x + .02, y - .12, .752), (x + .02, y - .12, .762), .2, .2, '#c9cccd', 18); Q.tube('paint', (x + .02, y - .12, .762), (x + .02, y - .12, .778), .185, .175, '#d9a04a', 18); Q.tube('paint', (x + .02, y - .12, .778), (x + .02, y - .12, .781), .155, .155, '#c4472a', 16)
            for q in range(5):
                Q.tube('paint', (x + .02 + math.cos(q * 1.26) * .09, y - .12 + math.sin(q * 1.26) * .09, .78), (x + .02 + math.cos(q * 1.26) * .09, y - .12 + math.sin(q * 1.26) * .09, .785), .032, .032, '#f1e6cc', 8)
    for i in range(n):
        t = a + i * 2 * math.pi / n; cx, cy = x + math.cos(t) * (r + .36), y + math.sin(t) * (r + .36); F = stand(cx, cy, t + math.pi)
        M.box('iron', F, -.21, .21, .43, .46, -.21, .21, chair); M.box('iron', F, -.21, .21, .6, .88, -.235, -.205, chair)
        for u in (-.18, .18):
            for q in (-.19, .19):
                M.tube('iron', F.at(u, 0, q), F.at(u, .44 if q > 0 else .88, q * (1 if q > 0 else 1.15)), .014, .014, chair, 5, False)
        w = who[i] if i < len(who) and not COLD else None
        if w:
            put(Q, cx, cy, t + math.pi, 'table', sit=1, **w); SEATS[-1].update(table=(round(x, 2), round(y, 2)), food=food or '#efeade'); g = F.at(.1, .75, .5); Q.tube('carglass', g, (g[0], g[1], g[2] + .13), .025, .035, (0, 0, 0), 7)
            if food != 'pizza':
                g = F.at(-.1, .755, .48); Q.tube('paint', g, (g[0], g[1], g[2] + .015), .1, .115, food or '#efeade', 12); Q.ball('paint', (g[0], g[1], g[2] + .02), (.06, .06, .025), pick(['#d99a3a', '#7a9a45', '#c4472a'], rnd(cx)), 7, 4)


def make(M, season):
    """Fill the street. M gets the things, the mesh that comes back holds the people."""
    global COLD
    for q in (LAMPS, SEATS, PEOPLE, POSTS, SHUT, SIGNALS):
        q.clear()
    COLD = season in plants.COLD; Q = Mesh(); Q.obj = 'people'
    lamps(M); small_things(M); ramps(M); patios(M, Q); POSTS.extend((x, y, .25) for x, y in PITS); POSTS.extend((x, y, .45) for x, y, h in library.TREES); walkers(M, Q, season)
    if season in plants.FALLEN:                              # they lie on the lawn and the sidewalks, and in the gutter
        plants.fallen(M, season, [t[:2] for t in library.TREES], PITS, lambda x, y: road_sdf(x[None], y[None])[0] > -.5)
    return Q


def lamps(M):
    M.obj = 'street/lamps'; navy, teal = '#1d2f4d', '#24707c'
    for side, way in ((TALL[0], SOUTH), (TALL[1], NORTH)):
        for i, at in enumerate(side):
            lamp_tall(M, *lib(*at), way, navy if i % 2 else teal)
    for i, (s, off) in enumerate(((22., -5.6), (44., -5.6), (64., -5.6))):          # Farmer Street, on the library's side
        x, y, d = on_line(FARMER, s, off); lamp_tall(M, x, y, d + math.pi / 2, (None, teal, None)[i])
    for i, (s, off) in enumerate(((24., 6.4), (46., 6.4))):                            # Grand River, in front of the YMCA
        x, y, d = on_line(GRAND_N, s, off); lamp_tall(M, x, y, d - math.pi / 2, navy)
    M.obj = 'street/signals'
    signal(M, *lib(-29.6, 7.2), SOUTH - .1, 9., 0, 'library', ('Library', 'Farmer')); signal(M, -46.4, 103.6, EAST + .1, 8.5, 1, 'grand', ('E Grand River', 'Farmer')); signal(M, -47., 74., math.radians(105), 7., 0, 'grand', ('Farmer', 'E Grand River'))
    signal(M, *lib(87.8, 7.6), EAST + .5, 8., 1, 'gratiot', ('Gratiot', 'Library')); signal(M, 57.4, 15.4, math.atan2(8, 9), 8., 0, 'library', ('Library', 'Gratiot'))
    name_post(M, -18.6, 60., (('Library', EAST + math.pi / 2), ('Farmer', EAST)))


def patios(M, Q):
    M.obj = 'street/patio Vicente'; shut = COLD
    for i, (x, y, c) in enumerate(corner.UMBRELLAS):
        umbrella(M, x, y, list(c), 1.3, 2.35, shut); table(M, Q, x + .05, y, EAST + .5 * (i % 2), [folk(f'v{i}a'), folk(f'v{i}b')] if i != 2 else [folk('v2', lean=.1)], 2, '#e8dcc4', '#1e5fae', '#f0ead8')
    M.obj = 'street/patio'
    for i, (x, y, c) in enumerate(garage.UMBRELLAS):
        umbrella(M, x, y, list(c), 1.25, 2.35, shut); table(M, Q, x, y + .04, NORTH + .45 * (i % 3), [[folk('p0a'), folk('p0b'), folk('p0c')], [folk('p1a', lean=.12)], [], [folk('p3a'), folk('p3b', long=1)]][i], 3 if i == 0 else 2, '#b9bdbc', '#2b2f30')
    M.obj = 'street/patio Mootz'
    for i, (x, y, _) in enumerate(garage.TABLES):
        table(M, Q, x, y, NORTH, [[folk('m0a', hat='#1d2f4d'), folk('m0b', long=1)], [folk('m1a'), folk('m1b', lean=.1)], [folk('m2a')], [folk('m3a', skin=SKIN[1]), folk('m3b')], [folk('m4a', long=1), folk('m4b', skin=SKIN[4])]][i], 2, '#6b4a30', '#1d1f20', 'pizza')
    M.obj = 'street/pots'; F, l = front('1274', LIBRARY_ST)
    for x, y in corner.POTS:                                # square dark planters, a clipped yew in each
        G = stand(x, y, SOUTH); POSTS.append((x, y, .42)); M.box('matte', G, -.36, .36, 0, .72, -.36, .36, '#232729', 'd'); M.box('soil', G, -.31, .31, .7, .725, -.31, .31, '#3a2d20')


def walkers(M, Q, season):
    """People, each where somebody would be. (along the street, across it, heading) and what they are up to."""
    E, W, N = EAST, WEST, NORTH; F, _ = front('garage', LIBRARY_ST)
    out = [(-27.2, 9.8, E - .4, 'stand', folk('w1', pack='#2a3a52')), (-26.3, 9.2, W + .5, 'stand', folk('w2', bag='#1d1d1d')), (-19.8, 8.4, W, 'walk', folk('w3', walk=1, pack='#7a2a1c')), (-12.6, 10.2, N, 'walk', folk('w4', walk=1, pack='#22252a')),
           (-3.4, 9.6, E, 'walk', folk('w5', walk=1, long=1)), (-3.3, 8.9, E, 'walk', folk('w6', walk=-1)), (3.6, 8.7, W, 'walk', folk('w7', walk=1.35, short=1)), (18.8, 8.6, E, 'dog', folk('w8', walk=1)),
           (24.6, 9., W, 'walk', folk('w9', walk=1, bag='#c99a4a')), (29.6, 10.9, N, 'stand', folk('w10', long=1, bag='#e9e0cc')), (30.4, 10.7, N + .3, 'stand', folk('w11')), (35.4, 9.3, E, 'walk', folk('w12', walk=1)),
           (39.4, 10.9, N, 'stand', folk('w13')), (39.7, 10., N, 'stand', folk('w14', long=1)), (39.1, 9.1, N + .2, 'stand', folk('w15', pack='#b3431f')), (44.6, 7.5, W, 'walk', folk('w16', walk=1)), (49.6, 7.6, E, 'pizza', folk('w17', walk=1, hold=1)),
           (56.2, 7.5, W, 'walk', folk('w18', walk=1, long=1)), (56.3, 8.05 - .02, W, 'walk', folk('w19', walk=-1, k=.66, top='#e0b52e')), (63.2, 9.7, N, 'stand', folk('w20', long=1, pack='#2b9aa5')), (66.6, 9.2, E, 'walk', folk('w21', walk=1, pack='#8a5fa8')), (67.4, 10.1, W, 'stand', folk('w22', long=1)),
           (72.6, 10.2, N, 'stand', folk('w23')), (71.8, 9.3, E + .4, 'stand', folk('w24', hold=1, long=1)), (76.8, 9.4, W, 'walk', folk('w25', walk=1, hold=1)), (82.2, 9.8, W, 'walk', folk('w26', walk=1, bag='#7a2a1c')), (86.4, 9.4, E, 'walk', folk('w27', walk=1)),
           (15., -7., E, 'walk', folk('w28', walk=1)), (33.6, -8.2, W, 'walk', folk('w29', walk=1, long=1)), (34.4, -8.8, W, 'walk', folk('w30', walk=-1)), (47., -7.6, E, 'walk', folk('w31', walk=1, pack='#33463f')), (62., -8., W, 'walk', folk('w32', walk=1)), (81., -7.4, E, 'walk', folk('w33', walk=1, bag='#c99a4a'))]
    spots = [(*lib(s, w), d, at, k) for s, w, d, at, k in out]
    lx, ly, la = library.LINCOLN; G = stand(lx, ly, la)
    x, y, _ = G.at(.5, 0, 4.6); spots.append((x, y, la + math.pi, 'stand', folk('photo', hold=1, pack='#c7502e')))
    if not COLD:
        x, y, _ = G.at(-3.6, 0, 3.4); spots += [(x, y, la + 2.4, 'grass', folk('g1', sit=1, seat=.1, long=1)), (x + 1.1, y + .3, la + 3.4, 'grass', folk('g2', sit=1, seat=.1))]
    for a, b, t, back, k in (((-34.43, 86.11), (-42.82, 78.44), .62, 0, 'c1'), ((-34.43, 86.11), (-42.82, 78.44), .8, 1, 'c2'), ((-55.18, 77.77), (-60.34, 84.73), .3, 0, 'c3'), ((-55.18, 77.77), (-50.5, 71.44), .4, 0, 'c4'), ((-35.2, 90.36), (-43.09, 101.74), .55, 0, 'c5'), ((-35.2, 90.36), (-43.09, 101.74), .66, 0, 'c6'), ((67.28, 22.1), (71.79, 26.04), .4, 1, 'c7'), ((67.28, 22.1), (60.69, 16.36), .5, 0, 'c8')):       # on the crossings
        d = math.atan2(b[1] - a[1], b[0] - a[0]); o = .55 if back else -.55; spots.append((a[0] + (b[0] - a[0]) * t - math.sin(d) * o, a[1] + (b[1] - a[1]) * t + math.cos(d) * o, d + math.pi * back, 'walk', folk(k, walk=1, **({'bag': '#33463f'} if k in ('c5', 'c8') else {}))))
    Y, _ = front('ymca', LIBRARY_ST)                         # in and out of the gym
    for u, w, d, k in ((9., 2.6, 2.6, 'y1'), (13.2, 3.4, -.4, 'y2'), (13.9, 4.2, -.5, 'y3'), (20.6, 4., 2.4, 'y4')):
        x, y, _ = Y.at(u, 0, w); spots.append((x, y, d, 'walk', folk(k, walk=1, bag=pick(['#1d1d1d', '#b8452f', '#2f6fb5'], rnd(k)))))
    from kit import wall
    h = outline('hudsons'); B = next(f for f, l in (wall(h[i], h[(i + 1) % 4]) for i in range(4)) if f.n[0] > .5 and f.n[1] > 0)       # under the train
    for u, w, up, k in ((22., 2.6, 1, 'h1'), (38., 3.4, 0, 'h2'), (38.7, 2.6, 0, 'h3'), (55., 3., 1, 'h4'), (69., 2.8, 0, 'h5')):
        x, y, _ = B.at(u, 0, w); spots.append((x, y, math.atan2(B.t[1], B.t[0]) + math.pi * (1 - up), 'walk', folk(k, walk=1)))
    for i, (x, y, d, at, w) in enumerate(spots):
        if COLD and i % 5 in (1, 3):                         # half of them stay in
            continue
        put(Q, x, y, d, at, **w)
        if at == 'dog':
            dx, dy = x + math.cos(d) * 1.3 + .3, y + math.sin(d) * 1.3 + .2; dog(Q, dx, dy, d + .2, '#b98a54'); Q.tube('cloth', (x + math.cos(d) * .3, y + math.sin(d) * .3, .95), (dx, dy, .6), .008, .008, '#7a2a1c', 4, False)
        if at == 'pizza':
            Q.box('cloth', stand(x, y, d), -.05, .39, 1.17, 1.23, .1, .54, '#e9e0cc', '')
    if not COLD:                                             # on the bench by the salad shop, on the grass, on a bicycle
        for u, k in ((52., 'b1'), (52.8, 'b2'), (54.4, 'b3')):
            x, y, _ = F.at(u, 0, 1.12); put(Q, x, y, SOUTH, 'bench', sit=1, **folk(k))
        x, y = lib(33., -4.35); bicycle(Q, x, y, EAST, '#2b9aa5'); put(Q, *lib(32.75, -4.35), EAST, 'bike', sit=1, seat=.86, lean=.2, **folk('rider', hat='#e8e4da', short=1))


def decked():
    """The garage's cars, as cars() lists the street's, with the height of their deck last."""
    paints = ['#15171b', '#c3c6c8', '#2b3442', '#7a1d1a', '#e8e6e1', '#4b5054', '#1f3450', '#8b8f92', '#0f1012', '#33463f', '#9a2a20', '#b8b4a8']; kinds = ['suv', 'sedan', 'suv', 'hatch', 'suv', 'hatch', 'sedan', 'suv']          # nothing long: they park nose to nose
    return [(x, y, a, kinds[int(rnd('gk', i) * 8)], paints[int(rnd('gc', i) * 12)], False, z) for i, (x, y, z, a) in enumerate(garage.CARS) if i not in garage.AWAY]


def far_trees():
    """The other trees on the map, further off. Most stand in the strip down the middle of Broadway."""
    return [tuple(t) for t in PLAN['trees'] if min(math.dist(t, q[:2]) for q in library.TREES) > 6 and math.dist(t, (0, 60)) < 160]


def trees():
    """Where every tree stands."""
    return [t[:2] for t in library.TREES] + PITS + far_trees()


def dress(K, season, collection, instance):
    """Everything above, and the plants and cars, as copies of a few originals."""
    M = Mesh(); Q = make(M, season); M.build(K, collection('street')); Q.build(K, collection('people'))
    src = collection('originals'); src.hide_render = src.hide_viewport = True; green = collection('plants')
    T = [plants.locust(21 + i, h, r, season, f'locust{i}').build(K, src)[f'locust{i}'] for i, (h, r) in enumerate(((9.4, 4.5), (8.4, 3.9), (9.8, 4.9)))]
    for i, (x, y, h) in enumerate(library.TREES):
        j = i % 3; instance(green, T[j], f'locust {i}', x, y, 0, rnd('lr', i) * 6.28, h / (9.4, 8.4, 9.8)[j])
    small = [plants.tree(61 + i, h, r, season, f'young{i}').build(K, src)[f'young{i}'] for i, (h, r) in enumerate(((5., 1.25), (4.6, 1.05), (5.6, 1.5)))]
    for i, (x, y) in enumerate(PITS):
        instance(green, small[i % 3], f'street tree {i}', x, y, 0, rnd('sr', i) * 6.28, .88 + .2 * rnd('ss', i))
    for i, (x, y) in enumerate(far_trees()):
        instance(green, small[i % 3], f'far tree {i}', x, y, 0, rnd('fr', i) * 6.28, 1.15 + .4 * rnd('fs', i))
    bush = [plants.shrub(51 + i, season, f'shrub{i}', .5).build(K, src)[f'shrub{i}'] for i in range(5)]
    for h, (pts, w) in enumerate(library.HEDGES):
        for q, F in enumerate(along(pts, .5)[0]):
            for j, o in enumerate((-w * .24, w * .24)):
                x, y, _ = F.at(0, 0, o); instance(green, bush[int(rnd(h, q, j) * 5)], 'hedge', x, y, .14, rnd(q, j, h) * 6.28, (.8, .8, 1.25 + .15 * rnd('hh', h, q, j)))
    yew = plants.cone(71, 1.35, .33, 'yew').build(K, src)['yew']
    for i, (x, y) in enumerate(corner.POTS):
        instance(green, yew, f'yew {i}', x, y, .7, i * 1.3, 1.)
    have, still, moving = {}, collection('parked'), collection('traffic')
    for i, (x, y, a, kind, col, on, *z) in enumerate(cars(season) + decked()):
        k = (kind, col, on)
        if k not in have:
            have[k] = car(kind, col, on).build(K, src)['car']
        instance(moving if on else still, have[k], f'car {i}', x, y, z[0] if z else 0, a)
