"""The Z: a garage folded like cut paper, the shops under it, its glass stair and its painted roof."""
import math

from fronts import SMALL, SPILL, blank, claim, edges, inset, pierced, room, store, window, write
from kit import Frame, inside, pick, rnd, shade
from place import LIBRARY_ST, front, outline
from plants import BOX, COLD

CONCRETE, SALMON = '#b8b1a6', '#b26a58'
BASE, FLOOR, DECK, TOP = 5., 3.525, 33.2, 34.25          # top of the shops, floor to floor, roof deck, top of its wall
SHOPS = [('Le Labo', 2, 14), ('Mootz', 14.6, 29), ('patio', 29.4, 38), ('yoga', 38, 48), ('7 Greens', 48, 56), ('corner shop', 56, 60)]
STAIR = (60, 67.6)
SIGNS, UMBRELLAS, CARS, TABLES, WINDOWS, AWAY = {}, [], [], [], [], set()          # WINDOWS: the big ones over Library Street, along it and up, each as u0, u1, z0, z1. AWAY: which of CARS are left out of this season's picture. They keep their place in the list, so everybody else keeps kind and color
LANE = 29.4                                                 # to the right of this, on every floor inside, cars drive along the front instead of parking there: the way up
SNOWED_IN = ((3.0, -3.8), (22.2, -21.0), (-29.2, -54.9), (3.7, -42.8))          # in winter only these stay on the roof, whatever the weather. The page puts others there while it is dry
WARM, COOL = (1., .74, .46), (.5, .68, 1.)
INSIDE = (.52, .72, 1.05)                                   # what a white ceiling needs to be, so its lamps look white and not amber


def make(M, season):
    SIGNS.clear(); UMBRELLAS.clear(); CARS.clear(); TABLES.clear(); WINDOWS.clear(); AWAY.clear()
    F, l = front('garage', LIBRARY_ST)
    decks(M, F); folds(M, F); others(M, F); roof(M, F, l, season); stair(M, F, l)
    lelabo(M, F); mootz(M, F); patio(M, F, season); yoga(M, F); greens(M, F); corner(M, F)


def sign(M, F, shop, text, u, *a, **k):
    w = write(M, F, text, u, *a, **k); SIGNS.setdefault(shop, []).append((text, round(u - w / 2, 2), round(u + w / 2, 2)))


# ---------------------------------------------------------------- the building
def decks(M, F):
    """Real floors with white ceilings, beams, columns and lamps, so every opening looks into depth."""
    M.obj = 'garage/inside'; p = inset(outline('garage'), .97); n = len(p); ids = tuple(range(n)); lit = lambda k: (.2, k, 0.)
    for k in range(9):
        z = BASE + k * FLOOR
        if k < 8:
            M.add('room', [(*q, z) for q in p], [ids], '#5d5c58', [(.55, .55)] * n, lit(.2))
        if k:
            M.add('room', [(*q, z - .3) for q in p], [ids[::-1]], INSIDE, [(.7, .8)] * n, lit(.8))
            for i in range(37):                         # beams, one after the other
                M.box('room', F, .8 + i * 1.6, 1. + i * 1.6, z - .85, z - .3, -16, -.9, INSIDE, 'tbs', lit(.55))
            for i in range(8):
                M.box('room', F, 4.6 + i * 8., 4.9 + i * 8., z - FLOOR, z - .3, -9.3, -8.9, '#b9b6ae', 'td', lit(.6)); M.box('glow', F, 2.2 + i * 8., 3.6 + i * 8., z - .98, z - .92, -5.2, -5., (.9, .95, 1.), 't', (0, 16., .5))
    for z0, z1 in ((BASE, DECK - .3),):                 # the ramps in the middle stop the eye
        M.box('room', F, 4, 60, z0, z1, -17.4, -17., INSIDE, 'tdb', lit(.3)); E = second()
        M.box('room', E, 3, 50, z0, z1, -17.4, -17., INSIDE, 'tdb', lit(.3))
    for G, lo, hi in ((F, 2., 58.), (second(), 2., 51.)):
        for k in range(8):
            z = BASE + k * FLOOR
            for i in range(int((hi - lo) / 2.75)):
                lane = G is F and lo + (i + 1) * 2.75 > LANE + .2
                if not lane or lo + i * 2.75 < LANE + .2:
                    M.box('room', G, lo + i * 2.75 - .06, lo + i * 2.75 + .06, z + .01, z + .02, -6.4, -1.1, '#c9c9c2', 'bds', (.2, .3, 0.))
                if rnd('deckcar', G.o, k, i) < .78 - k * .08:
                    park(G, lo + 1.4 + i * 2.75, -3.9 - .3 * rnd(k, i, 'w'), z, rnd(k, i, 'turn') < .5, lane)
            if G is F:                                      # the way up: arrows on the floor
                for u in (34., 42., 50.):
                    for q in ([(u, -3.35), (u + 1.6, -3.35), (u + 1.6, -3.05), (u, -3.05)], [(u - .9, -3.2), (u, -3.65), (u, -2.75)]):
                        M.add('room', [G.at(a, z + .015, w) for a, w in q], [tuple(range(len(q)))[::-1]], '#d99a2b', aux=(.2, .3, 0.))


def second():
    """The other long wall that faces us, behind 1274, 1260 and 1250."""
    p = outline('garage'); return next(G for G, w, a, b in edges(p) if w > 40 and G.n[1] < -.8 and G.o[1] > 100)


def park(G, u, w, z, back=False, away=False):
    x, y, _ = G.at(u, 0, w)
    if inside(outline('garage'), x, y):
        if away:
            AWAY.add(len(CARS))
        CARS.append((x, y, z, math.atan2(G.n[1], G.n[0]) + (math.pi if back else 0)))


def folds(M, F):
    """Library Street: six by four hollow pyramids, each with its window pushed somewhere else."""
    M.obj = 'garage/front'; n, m, U = 6, 4, 56.; cw, ch = U / n, (DECK - BASE) / m
    def node(i, j):
        mid = 0 < i < n; return (i * cw + (rnd('nu', i, j) - .5) * 1.1 * mid, BASE + j * ch + (rnd('nz', i, j) - .5) * .9 * (0 < j < m), .42 + .4 * rnd('nw', i, j))
    for i in range(n):
        for j in range(m):
            a, b, c, d = node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1); sd = ('cell', i, j); lo, hi = max(a[0], d[0]) + .9, min(b[0], c[0]) - .9
            wd = min(hi - lo, pick([2., 2.4, 3.4, 3.6, 5.2], rnd(*sd, 'w'))); u0 = lo + (hi - lo - wd) * pick([0, .1, .5, .9, 1.], rnd(*sd, 'at')); u1 = u0 + wd; z0, z1 = max(a[1], b[1]) + .95, min(c[1], d[1]) - .8; w = -.38
            WINDOWS.append((u0, u1, z0, z1)); o = [(u0, z0, w), (u1, z0, w), (u1, z1, w), (u0, z1, w)]; P = lambda q: F.at(*q)
            for e, (p, q, r, s) in enumerate(((a, b, o[1], o[0]), (b, c, o[2], o[1]), (c, d, o[3], o[2]), (d, a, o[0], o[3]))):
                col = shade(CONCRETE, .95 + .1 * rnd(*sd, e)); M.quad('paint', P(p), P(q), P(r), P(s), col)
                if e % 2:                               # a joint across each side panel
                    g = lambda A, B, t: tuple(x + (y - x) * t for x, y in zip(A, B)); t = .47 + .06 * rnd(*sd, e, 'j'); A, B = g(p, q, t), g(s, r, t); M.quad('matte', F.at(A[0], A[1] - .02, A[2] + .012), F.at(B[0], B[1] - .02, B[2] + .012), F.at(B[0], B[1] + .02, B[2] + .012), F.at(A[0], A[1] + .02, A[2] + .012), shade(CONCRETE, .4))
            for A, B in ((o[0], o[1]), (o[1], o[2]), (o[2], o[3]), (o[3], o[0])):                       # the thickness of the wall
                M.quad('paint', P(A), P(B), F.at(B[0], B[1], -.95), F.at(A[0], A[1], -.95), shade(CONCRETE, .9))
            zf = BASE + (j * 2 + 1) * FLOOR; M.box('paint', F, u0, u1, zf - .35, zf + 1.08, -.95, -.7, shade(CONCRETE, .62), 'bs')                                         # the deck in between
            u = u0 + .05 if rnd(*sd, 'led') < .5 else u1 - .05; M.box('glow', F, u - .035, u + .035, z0 + .02, z1 - .02, -.42, -.34, COOL, 'b', (0, 7., .04))
    M.box('paint', F, -.05, U, DECK - .02, TOP, -.35, .5, CONCRETE, 'b'); M.box('paint', F, -.1, U, TOP, TOP + .12, -.45, .62, shade(CONCRETE, 1.05), 'b')
    M.box('paint', F, 0, U + 4, BASE - .35, BASE + .25, -.6, .55, shade(CONCRETE, .97))
    for i in range(1, n):                               # joints where the frames meet the band over the shops
        M.box('matte', F, node(i, 0)[0] - .015, node(i, 0)[0] + .015, BASE - .35, BASE + .25, .55, .56, shade(CONCRETE, .45), 'b')
    for k in range(8):                                  # plain open decks beside the stair
        z = BASE + k * FLOOR; M.box('paint', F, U - .1, STAIR[0], z - .35, z + 1.1, -.6, .1, CONCRETE, 's')
    M.box('paint', F, U - .1, STAIR[0], DECK - .35, TOP, -.6, .1, CONCRETE, 's'); M.box('paint', F, U - .35, U + .2, BASE, TOP, -.9, .3, CONCRETE); M.box('paint', F, STAIR[0] - .7, STAIR[0] + .25, 0, 36.6, -7., .45, CONCRETE, 'd')


def others(M, F):
    """The rest of the walls: open decks between concrete bands, salmon where they look over 1274."""
    M.obj = 'garage/sides'; S = second()
    for G, w, a, b in edges(outline('garage')):
        if G.o == F.o:
            continue
        salmon = G.n[0] * S.n[0] + G.n[1] * S.n[1] > .9 or (w > 25 and G.n[0] < -.8 and G.o[0] > 20); col = SALMON if salmon else CONCRETE
        if w < 8:
            blank(M, G, w, TOP, col, 'garage', mat='paint'); continue
        blank(M, G, w, BASE - .3, shade(CONCRETE, .85), 'garage', mat='paint'); n = max(2, round(w / 9.4))
        for k in range(9):
            z = BASE + k * FLOOR; M.box('paint', G, 0, w, z - .4, z + 1.12 if k < 8 else TOP, -.4, 0, col, 'b')
        for i in range(n + 1):
            u = min(max(.45, w * i / n), w - .45); M.box('paint', G, u - .45, u + .45, BASE, TOP, -.42, .02, col, 'bd')
        # something to see in there: a wall 12 m in, which ends where cars drive: round its left end behind 1274, and across the two ends of the lanes
        lo, hi = 8.4 if G.o == S.o else 9.5 if abs(w - 17.7) < .3 else 0, w - 17.2 if abs(w - 32.9) < .3 and G.n[0] < 0 else w
        for k in range(8):
            M.quad('room', G.at(lo, BASE + k * FLOOR, -12), G.at(hi, BASE + k * FLOOR, -12), G.at(hi, BASE + k * FLOOR + 3.2, -12), G.at(lo, BASE + k * FLOOR + 3.2, -12), INSIDE, [(.4, .5)] * 4, (.2, .4, 0.))
            for i in range(int(w / 5)):
                M.box('glow', G, i * 5 + 2, i * 5 + 3.3, BASE + (k + 1) * FLOOR - .5, BASE + (k + 1) * FLOOR - .42, -4.2, -4., (1., .93, .74), 't', (0, 15., .5))
    # the far stair, over on Broadway, with the other Z
    p = min(outline('garage'), key=lambda q: abs(q[0] - 5.51) + abs(q[1] - 153.92)); G = next(g for g, w, a, b in edges(outline('garage')) if a == p)
    M.box('paint', G, -.6, 7.4, DECK, 41.4, -7.4, -6.9, CONCRETE); M.box('glow', G, .2, 6.6, DECK, 36.4, -6.6, -.2, (.78, .8, .5), 'd', (0, .55, .05))
    for i in range(8):
        M.box('iron', G, .1 + i * .93, .2 + i * .93, DECK, 36.5, -6.7, -.1, '#8c9092', 'td')
    M.box('iron', G, 0, 6.8, 36.4, 36.7, -6.8, 0, '#a9adae'); B = Frame(G.at(3.4, 0, -7.45)[:2], tuple(-v for v in G.t), tuple(-v for v in G.n)); write(M, B, 'Z', 0, 37.2, 3.4, 0, '#f2a01c', 2.4, .3, thick=.25)


def roof(M, F, l, season='summer'):
    M.obj = 'garage/deck'; p = outline('garage'); M.poly('roof', p, DECK, '#9b9c99'); S = second(); white, amber = '#d9d9d4', '#d99a2b'; L = lambda G, u0, u1, w0, w1, c: M.quad('matte', G.at(u0, DECK + .012, w1), G.at(u1, DECK + .012, w1), G.at(u1, DECK + .012, w0), G.at(u0, DECK + .012, w0), c)
    ok = lambda G, u, w: inside(p, *G.at(u, 0, w)[:2])
    taken = lambda x, y: math.dist((x, y), F.at(60, 0, -9)[:2]) < 8.5
    for G, w in ((F, 60), (S, 55)):
        rows = ((-6.4, -1.2), (-18.4, -13.2), (-23.6, -18.4), (-34.6, -29.4))
        for j, (w0, w1) in enumerate(rows):
            for i in range(int(w / 2.75)):
                u = 1.6 + i * 2.75; m = (w0 + w1) / 2
                if ok(G, u, w0) and ok(G, u, w1):
                    L(G, u - .055, u + .055, w0, w1, white)
                    x, y = G.at(u + 1.37, 0, m)[:2]
                    if ok(G, u + 2.4, w0) and ok(G, u + 2.4, w1) and not taken(x, y) and rnd('top', G.o, i, j) < (.46 if G is F else .3):
                        park(G, u + 1.37, m, DECK, rnd(i, j, 'b') < .5, season in COLD and min(math.dist((x, y), F.at(a, 0, b)[:2]) for a, b in SNOWED_IN) > .5)
        for i in range(3):                              # arrows
            u, w0 = 8 + i * 17, -9.8
            if ok(G, u + 2, w0):
                L(G, u, u + 2., w0 - .1, w0 + .1, amber); M.add('matte', [G.at(u + 2., DECK + .013, w0 - .45), G.at(u + 2., DECK + .013, w0 + .45), G.at(u + 3., DECK + .013, w0)], [(1, 2, 0)], amber)
        M.box('paint', G, 5, w - 14, DECK, DECK + 1.05, -18.52, -18.28, CONCRETE, 'd')                    # the ramp's wall
    M.box('roof', F, 14, 34, DECK + .015, DECK + .02, -27.8, -24.2, '#4b4b4a', 'bds'); M.box('paint', F, 14, 34, DECK, DECK + 1.05, -24.3, -24.1, CONCRETE, 'd'); M.box('paint', F, 13.9, 14.1, DECK, DECK + 1.05, -27.8, -24.1, CONCRETE, 'd')
    for G, w, a, b in edges(p):                         # a tall rail on every side
        if G.o != F.o:
            M.box('paint', G, 0, w, DECK, TOP, -.3, -.05, CONCRETE, 'd')
        for i in range(int(w / 2.4) + 1):
            u = min(w, i * 2.4); M.box('iron', G, u - .04, u + .04, TOP, TOP + 1.5, -.22, -.14, '#9aa0a2', 'd')
        for z in (.35, .7, 1.05, 1.46):
            M.box('iron', G, 0, w, TOP + z, TOP + z + (.05 if z > 1.4 else .02), -.2, -.16, '#9aa0a2')
    for G, u, w in ((F, 9, -12), (F, 27, -12), (F, 45, -12), (F, 18, -28.5), (F, 48, -28.5), (S, 9, -12), (S, 27, -12), (S, 45, -12)):                   # lamps
        if ok(G, u, w):
            M.tube('iron', G.at(u, DECK, w), G.at(u, DECK + 6.2, w), .08, .05, '#c9ccca', 6); M.box('iron', G, u - .5, u + .5, DECK + 6.15, DECK + 6.24, w - .14, w + .14, '#c9ccca')
            for e in (-.36, .36):
                M.box('glow', G, u + e - .13, u + e + .13, DECK + 6.11, DECK + 6.15, w - .11, w + .11, (1., .9, .74), 't', (0, 40., .1))
            x, y, z = G.at(u, DECK + 5.9, w); SMALL.append((x, y, z, 14., (1., .86, .68)))
    # the stair house, painted all over with facets
    H = Frame(F.at(57.4, 0, -8.)[:2], F.t, F.n); hue = ['#e0489a', '#f2b233', '#2aa7a0', '#7f58b8', '#f26a3c', '#f4eee0', '#e8c9d8', '#38b6d6', '#c93a5e', '#8fc36a']
    facets(M, H, 0, 8.4, DECK, DECK + 4.1, 0, hue, 'f'); B = Frame(H.at(8.4, 0, -6.4)[:2], tuple(-v for v in H.t), tuple(-v for v in H.n)); facets(M, B, 0, 8.4, DECK, DECK + 4.1, 0, hue, 'b')
    W = Frame(H.at(0, 0, -6.4)[:2], H.n, tuple(-v for v in H.t)); facets(M, W, 0, 6.4, DECK, DECK + 4.1, 0, hue, 'l'); E = Frame(H.at(8.4, 0, 0)[:2], tuple(-v for v in H.n), H.t); facets(M, E, 0, 6.4, DECK, DECK + 4.1, 0, hue, 'r')
    M.box('roof', H, -.1, 8.5, DECK + 4.1, DECK + 4.3, -6.5, .1, '#3a3b3c'); M.box('matte', H, 1.1, 2.2, DECK, DECK + 2.2, 0, .02, '#23262a', 'b')
    M.box('paint', H, -.5, 9.6, DECK, DECK + 6.6, -7.2, -6.6, '#e9e6df'); write(M, H, 'Z', 6.9, DECK + 4.5, 1.8, -6.58, '#6a3f9c', 1.6, .15, thick=.12); write(M, B, 'Z', 1.6, DECK + 4.5, 1.8, .85, '#6a3f9c', 1.6, .15, thick=.12)


def facets(M, F, u0, u1, z0, z1, w, hue, seed):
    n, m = max(2, round((u1 - u0) / 1.5)), 3; Q = lambda i, j: (u0 + (u1 - u0) * (i + (rnd('fu', seed, i, j) - .5) * .8 * (0 < i < n)) / n, z0 + (z1 - z0) * (j + (rnd('fz', seed, i, j) - .5) * .8 * (0 < j < m)) / m)
    for i in range(n):
        for j in range(m):
            q = [Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)]; T = ((0, 1, 2), (0, 2, 3)) if rnd('d', seed, i, j) < .5 else ((0, 1, 3), (1, 2, 3))
            for k, t in enumerate(T):
                M.add('matte', [F.at(*q[e], w) for e in t], [(0, 1, 2)], pick(hue, rnd('hue', seed, i, j, k)))


def stair(M, F, l):
    """Glass on two sides, a blue line down the corner, zigzag flights and a number on every landing."""
    M.obj = 'garage/stair'; a, b, D, H = STAIR[0] + .25, l, 6.8, 35.6; P = F.at; steel = '#8f9698'; E = Frame(P(b, 0, 0)[:2], tuple(-v for v in F.n), F.t); lit = (.35, .9, 0.)
    glow = (.95, 1., .62)
    M.quad('room', P(a, 0, -D), P(b, 0, -D), P(b, H, -D), P(a, H, -D), glow, [(.8, .8)] * 4, lit); M.quad('room', P(a, 0, 0), P(a, 0, -D), P(a, H, -D), P(a, H, 0), glow, [(.6, .7)] * 4, lit)
    hues = ['#c8352f', '#2b9aa5', '#e07a2d', '#3f9c4e', '#d23a74', '#7a4fa3', '#2f6fb5', '#d8a728', '#c8352f']
    for k in range(10):
        z = BASE + (k - 1) * FLOOR if k else 0.
        M.box('room', F, a, b - 4.6, z - .16, z, -D, -.4, '#8f8f86', aux=lit); M.box('room', F, b - 1.5, b - .25, z + 1.6 if k < 9 else z, z + 1.76 if k < 9 else z + .1, -D, -.5, '#8f8f86', aux=lit)
        c = hues[k % len(hues)]; M.box('room', F, a + .5, a + 1.7, z + .5, z + 2.3, -D + .02, -D + .08, c, aux=(.2, 1.1, 0.))
        if k:
            write(M, F, str(k + 1), a + 1.1, z + .95, .8, -D + .1, '#ffffff', 1.4, .5, thick=.02)
        if k > 8:
            continue
        rise = FLOOR if k else BASE; x0, x1 = b - 4.6, b - 1.5
        for w0, w1, s, e in ((-D + .3, -D + 1.9, 0, .5), (-2.4, -.8, 1., .5)):     # two flights to a floor
            u0, u1 = x0, x1; z0, z1 = z + rise * s, z + rise * e
            for v, w in ((w0, w0 + .08), (w1 - .08, w1)):
                M.add('iron', [P(u0, z0 - .28, w), P(u1, z1 - .28, w), P(u1, z1, w), P(u0, z0, w), P(u0, z0 - .28, v), P(u1, z1 - .28, v), P(u1, z1, v), P(u0, z0, v)], [(0, 1, 2, 3), (7, 6, 5, 4)], '#3c4144')
            for q in range(10):
                t = (q + .5) / 10; M.box('iron', F, u0 + (u1 - u0) * (t - .045), u0 + (u1 - u0) * (t + .045), z0 + (z1 - z0) * t - .03, z0 + (z1 - z0) * t, w0, w1, '#5a6063')
            for h in (.5, .95):
                M.tube('iron', P(u0, z0 + h, w1), P(u1, z1 + h, w1), .022, .022, '#3c4144', 4, False)
    for G, w in ((F, b - a), (E, D)):
        o = a if G is F else 0.; n = max(4, round(w / 1.2))
        for i in range(n + 1):
            u = o + w * i / n; M.box('iron', G, u - .045, u + .045, 0, H, -.16, .04, steel, 'd')
        for j in range(int(H / 1.7625) + 1):
            z = min(H - .1, j * 1.7625 + .3); M.box('iron', G, o, o + w, z - .04, z + .04, -.12, .04, steel, 'bs')
            if 7 < z < H - 2.4:                         # sunshades reach past the corner
                M.box('iron', G, o - .1 if G is F else -.9, o + w + (.9 if G is F else 0), z + .06, z + .2, .15, .95, '#b9bfc1')
        M.quad('glass', G.at(o, 0, -.04), G.at(o + w, 0, -.04), G.at(o + w, H, -.04), G.at(o, H, -.04), (1, 1, 1))
    for w0, w1 in ((.05, .13), (-.36, -.28)):
        M.box('glow', F, b - .3, b - .2, .4, H - .3, w0 - .3, w1 - .3, (.06, .2, 1.), '', (0, 7., .5))
    M.box('glow', F, b - .06, b + .1, .4, H - .3, -.02, .12, (.06, .2, 1.), '', (0, 6., .5)); M.box('glow', F, b - .5, b - .3, .4, H - .4, -D + .15, -D + .3, (1., .96, .74), '', (0, 5., .4))
    M.box('iron', F, a - .2, b + .4, H, H + .3, -D - .2, .5, '#b9bfc1'); x, y, z = P(b - 3, 2.5, .8); SPILL.append((x, y, z, F.n[0], F.n[1], 5., 1.2, (.7, .8, 1.)))
    for z in (8., 16., 24., 31.):
        x, y, q = P(b + .7, z, .7); SMALL.append((x, y, q, 5., (.15, .3, 1.)))


# ---------------------------------------------------------------- the shops
def spill(F, u, w, k=1., c=None):
    x, y, z = F.at(u, 2.5, .6); SPILL.append((x, y, z, F.n[0], F.n[1], w, k) + ((c,) if c else ()))


def gooseneck(M, F, u, z, w=.0):
    P = F.at; M.tube('iron', P(u, z, w), P(u, z + .16, w + .42), .02, .02, '#1b1d1d', 5, False); M.tube('iron', P(u, z + .16, w + .42), P(u, z - .08, w + .56), .035, .15, '#d8d8d2', 8); M.ball('glow', P(u, z - .1, w + .56), .07, WARM, 6, 4, (0, 14., 0)); x, y, q = P(u, z - .3, w + .6); SMALL.append((x, y, q, .9, (1., .78, .52)))


def grid(M, F, u0, u1, z0, z1, n, m, w, col, t=.03):
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n; M.box('iron', F, max(u0, u - t), min(u1, u + t), z0, z1, w - .04, w + .05, col, 'btd')
    for j in range(m + 1):
        z = z0 + (z1 - z0) * j / m; M.box('iron', F, u0, u1, max(z0, z - t), min(z1, z + t), w - .04, w + .05, col, 'bs')
    M.quad('glass', F.at(u0, z0, w), F.at(u1, z0, w), F.at(u1, z1, w), F.at(u0, z1, w), (1, 1, 1))


def lelabo(M, F):
    M.obj = 'shops/lelabo'; K = '#17181a'
    M.box('paint', F, .0, 14.55, 3.75, BASE, -.6, .32, '#c4bdb0', 'b'); M.box('paint', F, 0, 1.7, 0, 3.75, -.6, .3, '#a39c90', 'b'); M.box('iron', F, 1.7, 14.5, 3.5, 3.78, -.5, .22, K, 'b')
    M.box('iron', F, 1.7, 11., 0, .85, -.5, .2, K, 'b'); M.box('iron', F, 1.7, 2., .85, 3.5, -.5, .2, K, 'b'); M.box('iron', F, 14.1, 14.55, 0, 3.5, -.5, .2, K, 'b'); M.box('iron', F, 11., 11.4, 0, 3.5, -.5, .2, K, 'b')
    grid(M, F, 2., 11., .85, 3.5, 6, 4, .05, K, .035); store(M, F, 1.8, 11.2, .1, 3.7, -.1, 'lelabo', 5., 'bottles', '#8a5a3a')
    grid(M, F, 11.4, 14.1, .05, 3.5, 3, 4, -.35, K, .05)                                                 # the red doorway next to it
    room(M, F, 11.2, 14.3, 0, 3.7, -.5, 'lelabo-lobby', True); M.box('glow', F, 11.5, 14., 2.75, 3.35, -1.6, -1.5, (1., .13, .06), '', (0, 5., .5)); M.box('paint', F, 11.5, 14., .1, 3.4, -2.4, -2.3, '#b02a1f', 'b')
    sign(M, F, 'Le Labo', 'LE LABO', 7., 4.12, .42, .32, '#17181a', mat='iron', thick=.08, squeeze=1.2); spill(F, 6.5, 8., .8); spill(F, 12.8, 2.2, .6, (1., .3, .16))


def mootz(M, F):
    M.obj = 'shops/mootz'; K, P, Y = '#15171a', F.at, '#e9b61f'; b = 28.7
    M.box('paint', F, 14.55, 29.2, 3.9, BASE, -.6, .1, '#a9a297', 'b'); M.box('matte', F, 14.55, 14.8, 0, 3.9, -.5, .15, K, 'b')
    grid(M, F, 14.8, 18.6, .5, 3.6, 4, 3, -.1, K, .04); M.box('matte', F, 14.8, 18.6, 0, .5, -.4, .0, K, 'b'); room(M, F, 14.7, 18.7, 0, 3.8, -.25, 'mootz-slice', True)
    M.box('matte', F, 18.6, 18.95, 0, 3.7, -.5, .2, '#4a3324', 'b'); M.box('matte', F, 28.6, 29.1, 0, 3.9, -.5, .3, '#4a3324', 'b')
    grid(M, F, 18.95, 28.6, .75, 3.3, 8, 3, -.2, K, .04); M.box('matte', F, 18.95, 28.6, 0, .75, -.5, -.1, '#5a3d2a', 'b'); room(M, F, 18.9, 28.7, 0, 3.8, -.35, 'mootz-bar', True); spill(F, 23.5, 9., 1.1); spill(F, 16.7, 3.6, 1.2, (.75, .95, 1.))
    # neon in the slice window
    ice = (.003, .07, .16)          # dark glass, so that the marquee's bulbs do not wash it out
    for t, u, z, s in (('PIZZA', 16.6, 2.02, .44), ('BY THE', 16.6, 1.72, .2), ('SLICE', 16.6, 1.18, .44)):
        sign(M, F, 'Mootz', t, u, z, s, .02, ice, 2.6, 5., thick=.03)
    # the marquee: a yellow wedge set with bulbs
    z0, z1, w0, w1 = 3.78, 4.55, .1, 2.1; e = 14.75
    M.add('paint', [P(e, z1 - .18, w1 - .35), P(b, z1 - .18, w1 - .35), P(b, z1 + .22, w0), P(e, z1 + .22, w0)], [(0, 1, 2, 3)], Y); M.add('paint', [P(e, z0, w1), P(b, z0, w1), P(b, z1 - .18, w1 - .35), P(e, z1 - .18, w1 - .35)], [(0, 1, 2, 3)], shade(Y, 1.1)); M.add('paint', [P(e, z0, w0), P(b, z0, w0), P(b, z0, w1), P(e, z0, w1)], [(3, 2, 1, 0)], shade(Y, .9))
    for u, o in ((e, (0, 1, 2, 3)), (b, (3, 2, 1, 0))):
        M.add('paint', [P(u, z0, w0), P(u, z0, w1), P(u, z1 - .18, w1 - .35), P(u, z1 + .22, w0)], [o], Y)
    bulb = (1., .76, .3)
    for i in range(int((b - e) / .27)):
        u = e + .13 + i * .27
        for t in (.1, .5, .9):
            M.ball('glow', P(u, z0 + (z1 - .18 - z0) * t, w1 - .35 * t + .04), .055, bulb, 6, 4, (0, 9., .9))
        M.ball('glow', P(u, z1 + .06, (w1 - .35) * .62), .05, bulb, 6, 4, (0, 7., .7)); M.ball('glow', P(u, z0 - .04, w1 * .5), .055, bulb, 6, 4, (0, 16., .3))
    for i in range(5):
        x, y, z = P(e + 1.4 + i * 2.8, z0 - .3, 1.4); SMALL.append((x, y, z, 2.6, (1., .72, .3)))
    # the upright blade of orange bulbs
    M.box('paint', F, 19.05, 19.55, 4.4, 6.5, .1, 1.5, '#3a1d12'); M.box('paint', F, 19., 19.6, 6.5, 6.6, .05, 1.55, '#d9a441')
    for i in range(12):
        for w, u in ((1.53, 19.18), (1.53, 19.42)):
            M.ball('glow', P(u, 4.55 + i * .165, w), .05, (1., .5, .16), 6, 4, (0, 10., .8))
        for j in range(5):
            M.ball('glow', P(19.03, 4.55 + i * .165, .3 + j * .27), .04, (1., .5, .16), 5, 3, (0, 8., .7))
    M.box('iron', F, 20.2, 28.5, 4.84, 5.98, .3, .4, '#2b2a29'); sign(M, F, 'Mootz', 'MOOTZ', 22.55, 4.86, .92, 1.0, '#f3ecd9', 1.05, .8, thick=.2, squeeze=1.12); M.box('iron', F, 20.4, 28.3, 4.72, 4.84, .3, 1.3, K); M.box('glow', F, 25.05, 28.4, 4.88, 5.36, .95, 1.1, (.93, .97, .95), '', (0, .7, .5)); sign(M, F, 'Mootz', 'PIZZERIA • BAR', 26.72, 5.0, .25, 1.1, '#20262a', mat='iron', thick=.02, squeeze=1.05)
    # the dark canopy, the garland and its lights, the wooden rail
    c0, c1, out = 18.4, 29., 3.9; M.quad('cloth', P(c0, 3.12, out), P(c1, 3.12, out), P(c1, 3.74, 2.05), P(c0, 3.74, 2.05), '#1d2024'); M.quad('cloth', P(c0, 2.72, out), P(c1, 2.72, out), P(c1, 3.12, out), P(c0, 3.12, out), '#23272b')
    for u in (c0, c1):
        M.add('cloth', [P(u, 2.72, 2.05), P(u, 2.72, out), P(u, 3.12, out), P(u, 3.74, 2.05)], [(0, 1, 2, 3)], '#1d2024')
    sign(M, F, 'Mootz', 'MOOTZ', 20.1, 2.8, .25, out + .01, '#e8e6de', .9, .1, thick=.01); write(M, F, 'MOOTZ', 27.4, 2.8, .25, out + .01, '#e8e6de', .9, .1, thick=.01)
    for i in range(6):
        u = c0 + .1 + i * (c1 - c0 - .2) / 5; M.box('matte', F, u - .06, u + .06, 0, 2.75, out - .16, out - .04, '#5a3d2a')
    for i in range(62):
        u = c0 + .2 + i * (c1 - c0 - .4) / 61; h = 2.62 - .1 * abs(math.sin(i * .9)); M.ball('leaf', P(u, h, out - .1 + .06 * math.sin(i * 2.3)), (.15, .15, .12), pick(['#2f5a2a', '#3d6b2f', '#274d2a', '#5b7a33'], rnd('gar', i)), 6, 4)
        if i % 3 == 0:
            M.ball('leaf', P(u + .05, h - .08, out + .03), .07, pick(['#d8502c', '#e8a23a', '#c22f3a'], rnd('fl', i)), 5, 4)
        if i % 5 == 2:
            M.ball('glow', P(u, h - .16, out + .02), .07, (1., .1, .05) if i % 2 else (.08, 1., .3), 6, 4, (0, 12., .6))
    M.box('matte', F, c0, c1, .1, .98, out - .1, out - .02, '#6b4a30'); M.box('matte', F, c0, c0 + .08, .1, .98, 1.6, out, '#6b4a30')
    for i in range(24):
        M.box('matte', F, c0 + i * .44, c0 + i * .44 + .02, .1, .98, out - .02, out - .012, '#3f2a1a', 'b')
    TABLES.extend((*F.at(20. + i * 1.95, 0, 2.6)[:2], 'mootz') for i in range(5)); claim(M, F, 22., 4.5, 1.)


def patio(M, F, season):
    M.obj = 'shops/patio'; K, P = '#1d1f20', F.at; W = '#d3cabb'
    doors = ((29.9, 32.4, .9, 3.1), (33.1, 34.3, .1, 3.1), (35., 37.6, .9, 3.1)); pierced(M, 'paint', F, 29.1, 38.05, 0, BASE, doors, -.6, -.1, W)
    for u0, u1, h in ((29.1, 31.2, 4.4), (33., 35.2, 4.7), (36.6, 38., 4.4)):           # stepped gables in relief
        M.add('paint', [P(u0, 3.3, .02), P(u1, 3.3, .02), P(u1 - .4, h, .02), P(u0 + .4, h, .02)], [(0, 1, 2, 3)], shade(W, 1.1))
    for i, (u0, u1, z0, z1) in enumerate(doors):
        window(M, F, u0, u1, z0, z1, -.3, K, 2 if i != 1 else 1, .7, f'patio{i}', (u0 - .4, u1 + .4, 0, 3.6), shop=True, bars=.06); M.box('paint', F, u0 - .15, u1 + .15, 3.1, 3.32, -.2, .12, shade(W, 1.12), 'b')
    for u in (31., 36.3):
        gooseneck(M, F, u, 3.75)
    spill(F, 33.6, 7., .9); a, b = 29.6, 37.8                                            # a dark slatted fence with planters
    for i in range(int((b - a) / .16)):
        u = a + i * .16
        if not 33.2 < u < 34.4:
            M.box('matte', F, u, u + .1, .12, 1.02, 4.0, 4.04, '#26292b')
    for u0, u1 in ((a, 33.2), (34.4, b)):
        M.box('matte', F, u0, u1, 1.0, 1.06, 3.96, 4.08, '#26292b'); M.box('matte', F, u0 + .1, u1 - .1, .1, .55, 3.55, 3.92, '#3a3d3e')
        for i in range(int((u1 - u0) / .3)):
            M.ball('leaf', P(u0 + .25 + i * .3, .72 + .1 * rnd('pl', u0, i), 3.73), (.2, .18, .22), pick(BOX[season], rnd('plc', u0, i)), 6, 4)
    for u, c in ((30.8, '#f0b51f'), (32.7, '#1f8f8a'), (35.1, '#f07a22'), (37., '#2b6cc0')):
        x, y, _ = P(u, 0, 2.2); UMBRELLAS.append((x, y, (c,)))


def yoga(M, F):
    M.obj = 'shops/yoga'; K, P = '#1f2224', F.at; a, b, z1 = 38.05, 48.05, 4.95; hole = [(38.9, 43.9, .2, 3.05), (44.5, 47.5, .85, 3.05)]
    n, m = 60, 40; V = [P(a + (b - a) * i / n, z1 * j / m, .08) for i in range(n + 1) for j in range(m + 1)]; f, c = [], []
    for i in range(n):                                  # pale mosaic, every tile its own gray
        for j in range(m):
            u, z = a + (b - a) * (i + .5) / n, z1 * (j + .5) / m
            if not any(p < u < q and r < z < s for p, q, r, s in hole):
                f.append((i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1)); c.append(shade(pick(['#d9d5cc', '#c7c3ba', '#e8e5de', '#b1aca2', '#d2cbbd'], rnd('ti', i, j)), .9 + .2 * rnd('tk', i, j)))
    M.add('matte', V, f, c); M.box('paint', F, a, b, z1 - .01, z1 + .06, -.4, .12, '#8f8a80', 'b')
    for i, (u0, u1, z0, z2) in enumerate(hole):
        grid(M, F, u0, u1, z0, z2, 5 if not i else 4, 3, -.02, K, .045); room(M, F, u0 - .4, u1 + .4, 0, 3.7, -.2, f'yoga{i}', True); M.box('iron', F, u0 - .08, u1 + .08, z2, z2 + .1, -.1, .14, K, 'b'); M.box('iron', F, u0 - .08, u1 + .08, z0 - .1, z0, -.1, .16, K, 'b')
    sign(M, F, 'yoga', 'CITIZEN YOGA', 43.1, 3.62, .62, .1, '#2a2826', mat='iron', thick=.05, squeeze=.86); M.box('glow', F, 40.2, 46., 3.5, 3.53, .1, .16, WARM, '', (0, 5., .1)); spill(F, 41.4, 5., .7); spill(F, 46., 3., 1.2)


def greens(M, F):
    M.obj = 'shops/greens'; K, P = '#1b1d1c', F.at; a, b, z1 = 48.1, 55.95, 5.; door, bay = (48.5, 50., 0, 2.7), (50.95, 55.35, .45, 2.75); wood = ['#5a3a28', '#7a5238', '#3f2b20', '#8f6a4a', '#66452f', '#9c7a58', '#4b3a30', '#7d4a33', '#a08a70']
    z = 0.
    while z < z1 - .02:                                 # planks from old barns, no two alike
        h, u = .15 + .04 * rnd('ph', round(z, 2)), a
        while u < b:
            e = min(b, u + .7 + 2.2 * rnd('pl', round(z, 2), round(u, 2))); c = shade(pick(wood, rnd('pc', round(z, 2), round(u, 2))), .85 + .35 * rnd('pk', round(z, 2), round(u, 2))); d = .1 + .03 * rnd('pd', round(z, 2), round(u, 2)); cut = [(u, e)]
            for p, q, r, s in (door, bay):
                if z + h > r and z < s:
                    cut = [x for v, w in cut for x in ((v, min(w, p)), (max(v, q), w)) if x[1] - x[0] > .01]
            for v, w in cut:
                M.box('matte', F, v + .006, w - .006, z + .006, min(z1, z + h) - .006, 0, d, c, 'b')
            u = e
        z += h
    for p, q, r, s in (door, bay):
        for u0, u1, y0, y1 in ((p - .1, p, r, s + .1), (q, q + .1, r, s + .1), (p - .1, q + .1, s, s + .12), (p - .1, q + .1, max(0, r - .1), max(.02, r))):
            M.box('iron', F, u0, u1, y0, y1, -.4, .18, K, 'b')
    grid(M, F, *bay, 5, 4, -.05, '#c9ccc8', .035); grid(M, F, *door, 2, 1, -.35, K, .05); room(M, F, 50.6, 55.7, 0, 3.7, -.2, 'greens', True); room(M, F, 48.3, 50.2, 0, 3.4, -.5, 'greens-door', True)
    lime = (.02, 1., .035)
    M.tube('glow', P(51.55, 3.98, .14), P(51.55, 3.98, .2), .55, .55, lime, 24, True, (0, .5, .55)); M.tube('matte', P(51.55, 3.98, .2), P(51.55, 3.98, .23), .46, .46, '#1c2a1c', 24); sign(M, F, '7 Greens', '7', 51.55, 3.68, .6, .24, lime, .5, .9, thick=.04)
    sign(M, F, '7 Greens', 'SEVEN GREENS', 54.02, 3.82, .4, .16, lime, .5, .85, thick=.08, squeeze=.98); sign(M, F, '7 Greens', 'DETROIT SALAD CO', 54.02, 3.36, .24, .16, '#f4f4ee', 1.05, .8, thick=.06, squeeze=1.02)
    for u in (51.55, 53.2, 54.9):
        gooseneck(M, F, u, 4.72, .1)
    M.box('matte', F, 51.3, 55., .42, .48, .9, 1.3, '#8a6240'); M.box('iron', F, 51.5, 51.56, 0, .42, .95, 1.25, K); M.box('iron', F, 54.7, 54.76, 0, .42, .95, 1.25, K); spill(F, 53.1, 4.4, 1.3, (.95, .95, .85)); spill(F, 49.2, 1.4, 1.)


def corner(M, F):
    M.obj = 'shops/corner'; rust = '#4a3a32'
    M.box('iron', F, 56., 59.7, 4.1, 7.1, -.6, .42, rust, 'b'); M.box('iron', F, 56., 56.9, 0, 4.1, -.6, .36, rust, 'b'); M.box('iron', F, 59.3, 59.7, 0, 4.1, -.6, .36, rust, 'b'); M.box('iron', F, 56.9, 59.3, 0, .3, -.5, .2, rust, 'b')
    grid(M, F, 56.9, 59.3, .3, 4.1, 2, 3, .1, '#141617', .04); store(M, F, 56.7, 59.5, .1, 4.3, -.05, 'cornershop', 4., 'bags', '#ddd8cc'); M.box('glow', F, 57.2, 59., 2.84, 3.26, .13, .17, (.5, .012, .012), '', (0, .5, .5))
    sign(M, F, 'corner shop', 'OPEN', 58.1, 2.94, .22, .18, '#fff4e4', 3.4, .8, thick=.02); spill(F, 58., 2.6, .9)
