"""1274, 1260 and 1250 Library Street: the corner by Grand River, and Vicente's at the end of it."""
import math

from fronts import SMALL, SPILL, along, arch, blank, blind, edges, lines, number, office, panel, ring, room, roof, small_window, stud, sweep, window, write
from kit import Frame, lin, pick, rnd, shade
from place import GRAND, HEIGHT, LIBRARY_ST, front, outline

WHITE, GREEN = '#e8e4db', '#0b6b47'
WARM, NEON = (1., .74, .46), (1., .12, .1)
FACTS, UMBRELLAS, POTS = {}, [], []


def make(M, season):
    FACTS.clear(); UMBRELLAS.clear(); POTS.clear()
    king(M); tan(M); remick(M); vicente(M)


# ---------------------------------------------------------------- 1274: white terra cotta, green iron
FLOORS = [(9.62, 12.12), (13.4, 15.7), (16.92, 19.2), (20.4, 22.62)]        # window bottoms and tops, floors three to six
KEY = [(3.9, .9), (.8, .9), (.8, 5.1), (4.9, 5.1), (4.9, 2.4), (2.6, 2.4), (2.6, 3.7), (3.6, 3.7)]        # half of a Greek key on a 12 by 6 grid


def king(M):
    L, l = front('1274', LIBRARY_ST); G, g = front('1274', GRAND); M.obj = 'corner/1274'
    r = .95; c = L.at(r, 0, -r)[:2]; turn = [(c[0] + r * (G.n[0] * math.cos(a) + L.n[0] * math.sin(a)), c[1] + r * (G.n[1] * math.cos(a) + L.n[1] * math.sin(a))) for a in (math.pi / 16 * i for i in range(9))]
    xy = lambda F, u, w=0.: F.at(u, 0, w)[:2]
    whole = [xy(G, 0)] + turn + [xy(L, l)]; sharp = [xy(G, 0), xy(L, 0), xy(L, l)]
    sides = (('L', L, l, 4, 3.55, 1.42, True), ('G', G, g, 6, 3.7, 1.42, False))

    # the round corner, below and above the belt
    foot = [(.13, 0), (.13, .55), (.07, .63), (.07, .72), (0, .8), (0, 7.25), (.06, 7.3), (.06, 7.4), (.03, 7.45), (.1, 7.72), (.17, 7.8), (.17, 8.06)]
    sweep(M, 'stone', [xy(G, g - 1.25)] + turn + [xy(L, 1.25)], foot, WHITE)
    sweep(M, 'stone', [xy(G, g - 1.25)] + turn + [xy(L, 1.25)], [(.1, 9.5), (.1, 10.05), (.03, 10.15), (0, 10.2), (0, 23.8)], WHITE)
    # belt with dentils between the shop floors and the offices
    sweep(M, 'stone', whole, [(-.4, 8.04), (.05, 8.04), (.05, 8.3), (.1, 8.32), (.1, 8.6), (.2, 8.72), (.2, 9.02), (.42, 9.08), (.46, 9.3), (.52, 9.34), (.52, 9.42), (0, 9.56), (-.45, 9.56)], WHITE)
    for F in along(whole, .23)[0]:
        M.box('stone', F, -.065, .065, 8.78, 9.0, .18, .33, WHITE, 'b')
    # frieze: beads, attic windows between Greek keys
    sweep(M, 'stone', whole, [(0, 23.72), (.1, 23.8), (.22, 23.96), (.22, 24.05), (.04, 24.13), (0, 24.13), (0, 25.28), (.08, 25.32), (.15, 25.44), (.15, 25.5), (.02, 25.54), (.02, 26.7)], WHITE)
    for F in along(whole, .5)[0]:
        stud(M, 'stone', F, 0, 23.98, .2, .09, WHITE, .07)
    # shells between brackets, then the crown and its crest
    for a, b in zip(sharp, sharp[1:]):
        fr, s = along([a, b], 1.045)
        for F in fr:
            arch(M, 'stone', F, -s / 2, s / 2, 26.02, 26.7, -.4, .4, 26.1, .46, WHITE, .1, 1.1, 10)
            rim = [(-math.cos(math.pi * i / 10) * .41, 26.08 + math.sin(math.pi * i / 10) * .45) for i in range(11)]
            for i, (p, q) in enumerate(zip(rim, rim[1:])):          # each shell is a hollow half cone with ribs
                M.add('stone', [F.at(0, 25.82, .03), F.at(*p, .4), F.at(*q, .4)], [(0, 1, 2)], shade(WHITE, .92 if i % 2 else .7))
            M.quad('stone', F.at(-.41, 26.08, .4), F.at(0, 25.82, .03), F.at(0, 25.82, .03), F.at(.41, 26.08, .4), shade(WHITE, .6))
        for i in range(len(fr) + 1):
            F = Frame(tuple(p + (i * s) * t for p, t in zip(a, fr[0].t)), fr[0].t, fr[0].n)
            for z0, z1, w, h in ((25.56, 25.72, .16, .09), (25.72, 25.9, .28, .11), (25.9, 26.02, .42, .13), (26.02, 26.14, .52, .15), (26.14, 26.7, .5, .11)):
                M.box('stone', F, -h, h, z0, z1, 0, w, WHITE, 'b')
            crest(M, F)
        for F in along([a, b], .2)[0]:
            stud(M, 'stone', F, 0, 26.92, .84, .075, WHITE, .05)
    sweep(M, 'stone', sharp, [(0, 26.64), (.6, 26.64), (.66, 26.7), (.66, 26.78), (.84, 26.84), (.84, 27.02), (.9, 27.08), (.9, 27.15), (.3, 27.2), (-.36, 27.2), (-.36, 26.6)], WHITE)

    n_arch = n_attic = 0; bays = []
    for name, F, w, n, o, m, lib in sides:
        p = (w - 2 * m - n * o) / (n - 1); B = [(m + i * (o + p), m + i * (o + p) + o) for i in range(n)]; bays.append(n)
        far = (w - 1.25, w) if lib else (0, 1.25)
        for u0, u1 in [far] + [(B[i][1] + .17, B[i + 1][0] - .17) for i in range(n - 1)]:
            M.box('stone', F, u0, u1, 9.5, 23.8, -.5, 0, WHITE, 'bd'); M.box('stone', F, u0 - .05, u1 + .05, 9.5, 10.08, -.1, .1, WHITE, 'b'); M.box('stone', F, u0 - .02, u1 + .02, 10.08, 10.18, -.1, .05, WHITE, 'b')
        for i, (a, b) in enumerate(B):
            sd = f'1274-{name}{i}'; c = (a + b) / 2; n_arch += 1; n_attic += 1
            # the flattened arch: a beaded inner edge, a moulded band, a scrolled keystone
            arch(M, 'stone', F, a - .17, b + .17, 9.5, 23.75, a, b, 21.95, -.12, WHITE, .4, .36)
            arch(M, 'stone', F, a - .18, b + .18, 21.9, 23.75, a - .17, b + .17, 21.95, 0, WHITE, .14, .42)
            ring(M, 'stone', F, c, 21.95, o / 2 + .19, .84, o / 2 + .4, 1.06, 0, .1, WHITE)
            for q in range(int((21.95 - 10.2) / .17)):
                for u in (a - .085, b + .085):
                    stud(M, 'stone', F, u, 10.3 + q * .17, -.12, .062, WHITE, .06)
            for q in range(1, 22):
                t = math.pi * q / 22; stud(M, 'stone', F, c - math.cos(t) * (o / 2 + .085), 21.95 + math.sin(t) * .72, -.12, .062, WHITE, .06)
            M.box('stone', F, c - .15, c + .15, 22.5, 23.3, 0, .2, WHITE, 'b'); M.box('stone', F, c - .1, c + .1, 22.62, 23.15, .2, .28, shade(WHITE, .95), 'b')
            for z, q, t in ((23.24, .3, .13), (22.56, .24, .09)):
                M.tube('stone', F.at(c - .2, z, q - .04), F.at(c + .2, z, q - .04), t, t, WHITE, 8)
            # attic
            M.box('matte', F, c - .5, c + .5, 24.22, 25.2, 0, .02, '#15181a', 'b')
            for v in ([(-.5, .0), (-.5, .98), (.5, .98), (.5, 0), (-.5, 0)], [(-.5, .49), (.5, .49)], [(0, 0), (0, .98)]):
                lines(M, 'iron', F, v, .045, .02, .06, '#22282a', (c, 24.22))
            for q in (-1, 1):
                k0 = c + q * (.5 + (o + p) / 2 - .5 - (p + o - 1.) / 4) - .62; lines(M, 'stone', F, [(0, 0), (12, 0), (12, 6), (0, 6), (0, 0)], .05, 0, .05, WHITE, (k0, 24.33), .104)
                lines(M, 'stone', F, KEY, .075, 0, .055, WHITE, (k0, 24.33), .104); lines(M, 'stone', F, [(12 - x, 6 - y) for x, y in KEY], .075, 0, .055, WHITE, (k0, 24.33), .104)
        lit = rooms(M, F, B, w, lib)
        for i, (a, b) in enumerate(B):
            iron(M, F, a, b, f'1274-{name}{i}', lit)
        lower(M, F, w, n, B, lib, lit)
    FACTS['1274'] = dict(floors=2 + len(FLOORS), bays=tuple(bays), arches=n_arch, attic=n_attic)
    for F, w, a, b in edges(outline('1274')):               # brick where the neighbours are
        if F.n[0] * L.n[0] + F.n[1] * L.n[1] < .9 and F.n[0] * G.n[0] + F.n[1] * G.n[1] < .9:
            blank(M, F, w, 27., '#8a6350', '1274-back', .55, lod=1); M.box('stone', F, -.02, .9, 9.5, 27.1, 0, .05, WHITE, 'b'); M.box('stone', F, w - .9, w + .02, 9.5, 27.1, 0, .05, WHITE, 'b')
    M.obj = 'corner/1274-roof'; roof(M, [xy(G, 0), xy(L, .2), xy(L, l)] + [p for p in outline('1274') if math.dist(p, xy(G, 0)) > .1 and math.dist(p, xy(L, 0)) > .1 and math.dist(p, xy(L, l)) > .1], 26.75, '#8f8b84', '1274roof', .9, '#9c948a')


def crest(M, F):
    """A leaf standing on the crown, over every bracket."""
    P = [(-.2, 0), (-.23, .16), (-.15, .27), (-.09, .24), (0, .4), (.09, .24), (.15, .27), (.23, .16), (.2, 0)]; n = len(P)
    M.add('stone', [F.at(x, 27.14 + z, .82) for x, z in P] + [F.at(x, 27.14 + z, .68) for x, z in P], [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], WHITE)
    for x in (-.1, 0, .1):
        stud(M, 'stone', F, x, 27.28, .82, .05, shade(WHITE, .85), .05)


def iron(M, F, a, b, sd, lit):
    """The green infill of one bay, floors three to six: windows, little columns, panels between floors."""
    F = Frame(F.at(0, 0, .13)[:2], F.t, F.n); o = b - a; g = GREEN; J, S, C = .1, .5, .26; m0, m1 = a + J + S, b - J - S          # jamb, side light, column
    cols = ((m0 + C / 2), (m1 - C / 2)); wide = (m0 + C, m1 - C)
    for k, (z0, z1) in enumerate(FLOORS):
        for q, (u0, u1, sash) in enumerate(((a + J, m0, .5), (*wide, None), (m1, b - J, .5))):
            window(M, F, u0, u1, z0, z1, -.42, g, 1, sash, f'{sd}-{k}-{q}', False, bars=.05)
            if rnd(sd, k, 'shade', q > 0) < (.72 if q == 1 else .5):            # white roller shades, pulled to where somebody left them
                h = (z1 - z0) * (.22 + .5 * rnd(sd, k, 'pull', q)); blind(M, F, u0, u1, z1 - h, z1, -.5, '#f0eee6', lit(k + 1, a))
        for u in (a, b - J):
            M.box('iron', F, u, u + J, z0, z1, -.45, -.2, g, 'bd')
        for u in cols:                                                          # columns with a beaded middle, a block at the foot and a cap
            M.box('iron', F, u - C / 2, u + C / 2, z0, z1, -.45, -.2, g, 'bd'); M.box('iron', F, u - .06, u + .06, z0 + .34, z1 - .14, -.2, -.14, shade(g, 1.1), 'b')
            M.box('iron', F, u - C / 2 - .02, u + C / 2 + .02, z0, z0 + .3, -.2, -.1, g, 'b'); M.box('iron', F, u - C / 2 - .02, u + C / 2 + .02, z1 - .12, z1, -.2, -.1, g, 'b')
            for q in range(int((z1 - z0 - .55) / .13)):
                stud(M, 'iron', F, u, z0 + .42 + q * .13, -.14, .045, shade(g, 1.25), .035)
        if k == len(FLOORS) - 1:
            continue
        za, zb = z1, FLOORS[k + 1][0]                                           # the band above this floor
        M.box('iron', F, a, b, za, zb, -.5, -.24, g, 'b')
        M.box('iron', F, a, b, za, za + .1, -.24, -.06, g, 'b'); M.box('iron', F, a, b, za + .1, za + .17, -.24, -.12, shade(g, .9), 'b')
        for u0, u1, w in ((a, b, .04), ):
            M.box('iron', F, u0, u1, zb - .22, zb - .05, -.24, w, g, 'b'); M.box('iron', F, u0, u1, zb - .05, zb, -.24, w + .05, shade(g, 1.08), 'b')
        for q in range(int(o / .125)):
            stud(M, 'iron', F, a + .06 + q * .125, zb - .13, .04, .055, shade(g, 1.2), .04)
        for q in range(int(o / .09)):                                           # fluting under the ledge
            M.box('iron', F, a + .03 + q * .09, a + .075 + q * .09, zb - .37, zb - .25, -.24, -.2, g, 'b')
        for u in cols:
            M.box('iron', F, u - .11, u + .11, za + .17, zb - .22, -.24, -.14, g, 'b')
        for u0, u1 in ((a + .05, cols[0] - .15), (cols[1] + .15, b - .05)):
            panel(M, 'iron', F, u0, u1, za + .25, zb - .42, -.24, g, .05, .06)
        u0, u1 = cols[0] + .16, cols[1] - .16
        if k:
            panel(M, 'iron', F, u0, u1, za + .25, zb - .42, -.24, g, .06, .07)
        else:                                                                   # over the lowest floor, a curved pediment with a shell in it
            c = (a + b) / 2; r = (cols[1] - cols[0]) / 2 + .1
            ring(M, 'iron', F, c, za + .2, r - .17, .72, r, .9, -.24, .06, g); ring(M, 'iron', F, c, za + .2, r - .26, .63, r - .17, .72, -.24, -.06, shade(g, .85))
            for q in range(9):
                t = math.pi * (q + .5) / 9; M.tube('iron', F.at(c, za + .3, -.2), F.at(c - math.cos(t) * .36, za + .3 + math.sin(t) * .42, -.12), .02, .06, shade(g, 1.15), 5)
            for q in (-1, 1):
                for e in range(4):
                    M.ball('iron', F.at(c + q * (.45 + e * .15), za + .3 + .12 * math.sin(e * 1.6), -.16), (.1, .1, .08), shade(g, 1.1), 6, 4)


def rooms(M, F, B, w, lib):
    """Offices. The corner one is seen from both streets, so it is built once and has an open side."""
    def busy(k, s):
        return rnd('1274', k, s) < (.92 if k == 0 else .72)       # weekday evenings run late, the lower floors most of all
    R = []
    for k, (z0, z1) in enumerate([(5.2, 8.05)] + FLOORS):
        f, t = (5.15, 8.2) if not k else (z0 - .75, z1 + .45); m = 5.22 if lib else B[2][1] + .52
        if lib:
            R.append((m, office(M, F, .5, m - .02, f, t, -.6, f'1274-corner{k}', busy(k, 'c'), 4.7, 'l'), office(M, F, m + .02, w - .4, f, t, -.6, f'1274-L{k}', busy(k, 'L'), 7.)))
        else:
            R.append((m, office(M, F, .4, m - .02, f, t, -.6, f'1274-G{k}a', busy(k, 'a'), 5.), office(M, F, m + .02, w - 5.3, f, t, -.6, f'1274-G{k}b', busy(k, 'b'), 5.)))
    return lambda k, u: R[k][1] if u < R[k][0] else R[k][2]


def lower(M, F, w, n, B, lib, lit):
    """The two-storey glass base: white piers, a green band of squares, shop windows under lavender leaded glass."""
    g = GREEN; P = F.at; cuts = [(B[i][1] + B[i + 1][0]) / 2 for i in range(1, n - 1, 2)]; ends = [1.25] + cuts + [w - 1.25]; h = .52
    for i, c in enumerate(cuts + [w - .62 if lib else .62]):
        e = .62 if i == len(cuts) else h; u0, u1 = c - e, c + e
        M.box('stone', F, u0, u1, 0, 8.05, -.5, 0, WHITE, 'bd'); M.box('stone', F, u0 - .06, u1 + .06, 0, .6, -.4, .13, WHITE, 'b'); M.box('stone', F, u0 - .03, u1 + .03, .6, .75, -.4, .06, WHITE, 'b')
        M.box('stone', F, u0 - .03, u1 + .03, 7.3, 7.42, -.4, .06, WHITE, 'b'); M.box('stone', F, u0 - .07, u1 + .07, 7.75, 8.05, -.4, .15, WHITE, 'b')
        for q in (-1, 1):
            M.tube('stone', P(c + q * (e - .1), 7.62, 0), P(c + q * (e - .1), 7.62, .16), .11, .11, WHITE, 8)
        globe(M, F, c, 3.75)
    globe(M, F, .75 if lib else w - .75, 3.75)
    for i in range(len(ends) - 1):
        a, b = ends[i] + (h if i else 0), ends[i + 1] - (h if i < len(ends) - 2 else 0); c = (a + b) / 2; sd = f'1274-{"L" if lib else "G"}s{i}'
        # second floor: pairs of windows with a row of small panes on top
        M.box('iron', F, c - .3, c + .3, 5.7, 8.05, -.5, -.02, g, 'bd'); panel(M, 'iron', F, c - .22, c + .22, 6., 7.7, -.02, g, .05, .05); M.box('iron', F, c - .36, c + .36, 7.8, 8.05, -.02, .1, g, 'b')
        for u0, u1 in ((a, c - .3), (c + .3, b)):
            m = (u0 + u1) / 2; M.box('iron', F, m - .09, m + .09, 5.7, 8.05, -.45, -.12, g, 'bd')
            for q, (x0, x1) in enumerate(((u0, m - .09), (m + .09, u1))):
                window(M, F, x0, x1, 5.76, 8.0, -.34, g, 2, .68, f'{sd}-2-{u0:.0f}{q}', False)
                if rnd(sd, u0, q, 'shade') < .6:
                    z = 8. - 2.2 * (.32 + .3 * rnd(sd, q, 'pull')); blind(M, F, x0, x1, z, 8., -.44, '#f0eee6', lit(0, x0))
        # the green band
        M.box('iron', F, a, b, 4.46, 5.7, -.5, -.06, g, 'b')
        for z0, z1, x in ((4.46, 4.6, .1), (4.6, 4.7, .03), (5.42, 5.5, .06), (5.5, 5.6, .2), (5.6, 5.72, .34)):
            M.box('iron', F, a, b, z0, z1, -.06, x, shade(g, 1.05 if x > .15 else 1), 'b')
        k = max(1, round((b - a) / .62)); s = (b - a) / k
        for q in range(k):
            u = a + (q + .5) * s; z = 5.06; r = .29
            lines(M, 'iron', F, [(-r, -r), (r, -r), (r, r), (-r, r), (-r, -r)], .05, -.06, 0, shade(g, 1.1), (u, z)); lines(M, 'iron', F, [(-.16, -.16), (.16, -.16), (.16, .16), (-.16, .16), (-.16, -.16)], .035, -.06, -.02, shade(g, 1.1), (u, z))
            M.tube('iron', P(u, z, -.06), P(u, z, .02), .1, .085, shade(g, 1.2), 10)
            for e in range(4):
                x, y = math.cos(math.pi / 4 + e * math.pi / 2), math.sin(math.pi / 4 + e * math.pi / 2); M.tube('iron', P(u + x * .1, z + y * .1, -.04), P(u + x * .36, z + y * .36, -.04), .022, .022, shade(g, 1.1), 4, False)
        for q in range(int((b - a) / .14)):
            stud(M, 'iron', F, a + .07 + q * .14, 4.53, .1, .05, shade(g, 1.2), .03)
        # leaded glass, then the shop
        for u in (a, c - .16, b - .12):
            M.box('iron', F, u, u + (.32 if u == c - .16 else .12), .12, 4.46, -.5, -.04, g, 'bd')
        for j, (u0, u1) in enumerate(((a + .12, c - .16), (c + .16, b - .12))):
            k = max(2, round((u1 - u0) / 1.15)); s = (u1 - u0) / k; door = lib and (i, j) in ((0, 1), (1, 1))
            M.box('iron', F, u0, u1, 3.02, 3.14, -.42, -.06, g, 'bs'); M.box('stone', F, u0, u1, 0, .2, -.5, -.02, '#8d8a83', 'bs')
            for q in range(k):
                x0, x1 = u0 + q * s + .03, u0 + (q + 1) * s - .03; tiles(M, F, x0, x1, 3.16, 4.44, -.3, sd + str(j) + str(q)); M.box('iron', F, x0 - .06, x0, .2, 4.46, -.38, -.08, g, 'bd')
            d0 = u0 + (u1 - u0) * (.3 if i == 0 else .62); d1 = d0 + 1.5
            if door:
                entrance(M, F, d0, d1, sd)
            for x0, x1 in (((u0, d0), (d1, u1)) if door else ((u0, u1),)):
                window(M, F, x0, x1, .2, 3.04, -.3, g, max(1, round((x1 - x0) / 1.15)), None, f'{sd}{j}{x0:.0f}', False)
        boutique(M, F, a if i or not lib else a - .7, b, .12, 4.4, -.55, sd, 3.4 if lib else 3.)
        x, y, z = F.at(c, 2.6, .5); SPILL.append((x, y, z, F.n[0], F.n[1], (b - a) * .7, 1.))
        if lib and i == 0:
            write(M, F, 'GUCCI', c + 1.55, 3.55, .5, -.05, '#c9a27e', .9, .0)
        if not lib and i == len(ends) - 2:
            write(M, F, 'GUCCI', c - 1.7, 3.55, .5, -.05, '#c9a27e', .9, .0)
    for c in ([3.4, 7.2, 10.2, 13.6, 17.4] if lib else [2., 6.4, 10., 14.5, 18., 22.4, 26.6]):
        x, y, _ = F.at(c, 0, 1.15); POTS.append((x, y))


def tiles(M, F, u0, u1, z0, z1, w, seed):
    """Leaded glass: small cream squares with a lavender ring in each light."""
    n, m = max(4, round((u1 - u0) / .16)), 8; P = F.at; V, f, c = [], [], []
    for i in range(n + 1):
        for j in range(m + 1):
            V.append(P(u0 + (u1 - u0) * i / n, z0 + (z1 - z0) * j / m, w))
    for i in range(n):
        for j in range(m):
            a, b = min(i, n - 1 - i), min(j, m - 1 - j); hue = '#b7a5a8' if min(a, b) == 2 else '#d9d3c2'; f.append((i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1)); c.append(shade(hue, .82 + .3 * rnd(seed, i, j)))
    M.add('glow', V, f, c, aux=(0, .75, .03))
    for j in range(1, m, 2):
        M.box('iron', F, u0, u1, z0 + (z1 - z0) * j / m - .008, z0 + (z1 - z0) * j / m + .008, w, w + .02, '#4c5a50', 'bs')


def entrance(M, F, u0, u1, seed):
    g = GREEN; P = F.at
    for a, b, c, d in ((u0 - .12, u0 + .06, .02, 3.1), (u1 - .06, u1 + .12, .02, 3.1), (u0, u1, 2.86, 3.1), (u0, u1, 2.24, 2.36)):
        M.box('iron', F, a, b, c, d, -.5, .1, g, 'b')
    m = (u0 + u1) / 2
    for a, b, s in ((u0 + .06, m, 1), (m, u1 - .06, -1)):
        M.quad('glass', P(a, .1, -.2), P(b, .1, -.2), P(b, 2.24, -.2), P(a, 2.24, -.2), (1, 1, 1))
        for q, e in ((a, a + .09), (b - .09, b)):
            M.box('iron', F, q, e, .04, 2.24, -.24, -.14, shade(g, .8), 'b')
        M.box('iron', F, a, b, .04, .3, -.24, -.14, shade(g, .8), 'b'); x = b - .14 if s > 0 else a + .14; M.tube('chrome', P(x, .9, -.08), P(x, 1.5, -.08), .025, .025, '#d9b36a', 6)
    M.quad('glass', P(u0, 2.36, -.2), P(u1, 2.36, -.2), P(u1, 2.86, -.2), P(u0, 2.86, -.2), (1, 1, 1))


def globe(M, F, u, z):
    """A pale glass globe on an iron arm."""
    M.box('iron', F, u - .1, u + .1, z - .75, z - .35, 0, .08, '#7d8c86', 'b'); M.tube('iron', F.at(u, z - .55, .06), F.at(u, z - .42, .42), .035, .035, '#7d8c86', 6); M.tube('iron', F.at(u, z - .46, .42), F.at(u, z - .2, .42), .05, .13, '#7d8c86', 8)
    M.ball('glow', F.at(u, z + .02, .42), (.21, .21, .25), (1., .9, .74), 12, 8, (0, 9., .25)); x, y, q = F.at(u, z + .1, .75); SMALL.append((x, y, q, 2.2, (1., .82, .6)))


def boutique(M, F, u0, u1, z0, z1, w, seed, D):
    """Shelves with a line of light under each, a few bags, clothes on a rail, two mannequins."""
    P, b, wd = F.at, w - D, u1 - u0; no = number(M, F, (u0 + u1) / 2, 2., w, seed, True); aux = (.45, .85, no); k = (.45, .55, no)
    R = lambda v, c, uv, a=k: M.add('room', v, [(0, 1, 2, 3)], c, uv, a)
    R([P(u0, z0, b), P(u1, z0, b), P(u1, z1, b), P(u0, z1, b)], '#cdb79a', [(.6, .2), (.6, .2), (.6, 1), (.6, 1)]); R([P(u0, z0, b), P(u0, z0, w), P(u1, z0, w), P(u1, z0, b)], '#8d8174', [(.7, .7)] * 4)
    R([P(u0, z1, w), P(u0, z1, b), P(u1, z1, b), P(u1, z1, w)], '#e6dccb', [(.6, .9)] * 4)
    for u, e in ((u0, 1), (u1, -1)):
        v = [P(u, z0, w), P(u, z0, b), P(u, z1, b), P(u, z1, w)]; R(v if e > 0 else v[::-1], '#c2ab8d', [(.5, .5)] * 4)
    n = max(1, int(wd / 2.4))
    for i in range(n):
        a, e = u0 + wd * i / n + .15, u0 + wd * (i + 1) / n - .15
        for q in range(4):
            z = .75 + q * .62; M.box('room', F, a, e, z, z + .04, b + .02, b + .42, '#8a6a48', aux=aux); M.box('glow', F, a, e, z - .03, z, b + .36, b + .4, (1., .8, .55), 'bt', (no, 14., .3))
            for j in range(int((e - a) / .42)):
                if rnd(seed, i, q, j) < .72:
                    s = .09 + .07 * rnd(seed, i, q, j, 's'); u = a + .22 + j * .42; M.box('room', F, u - s, u + s, z + .04, z + .04 + s * 1.8, b + .12, b + .32, pick(['#6b1f22', '#22302a', '#c69a62', '#e3d8c4', '#2a2523', '#8a4a2c'], rnd(seed, i, q, j, 'c')), aux=aux)
        u = (a + e) / 2 + (rnd(seed, i, 'm') - .5) * .8                          # somebody made of plaster
        M.tube('room', P(u, .95, w - .75), P(u, 1.52, w - .75), .16, .21, pick(['#0f6a4c', '#b43a32', '#d8c9ad', '#26303c', '#c98fa0'], rnd(seed, i, 'd')), 8, aux=aux); M.tube('room', P(u, z0, w - .75), P(u, .95, w - .75), .12, .2, '#3a332c', 8, aux=aux); M.ball('room', P(u, 1.72, w - .75), (.09, .09, .13), '#e8dfd0', 8, 6, aux)
        M.ball('glow', P(u, z1 - .35, w - 1.6), .09, WARM, 8, 5, (no, 30., .3))


# ---------------------------------------------------------------- 1260: pale tan, plain and square
def tan(M):
    F, l = front('1260', LIBRARY_ST); M.obj = 'corner/1260'; T, K = '#cbb89c', '#1b1d1d'; P = F.at
    left, mid1, mid2, right = (.62, 3.72), (4.35, 6.32), (7.18, 9.15), (l - 3.72, l - .62); rows = [(4.36, 6.3), (7.5, 9.4), (10.2, 12.7)]; arches = 0
    piers = [(0, .62), (3.72, 4.35), (6.32, 7.18), (9.15, l - 3.72), (l - .62, l)]
    for i, (a, b) in enumerate(piers):
        M.box('paint', F, a, b, 4., 14.7, -.45, .0 if i == 2 else .12, T, 'bd')
    for a, b in (left, mid1, mid2, right):
        out = a in (left[0], right[0]); z = 4.
        for k, (z0, z1) in enumerate(rows):
            z0 = 10.9 if k == 2 and not out else z0; M.box('paint', F, a, b, z, z0, -.45, 0, T, 'bs'); z = z1
            M.box('paint', F, a - .04, b + .04, z0 - .12, z0, -.3, .09, shade(T, 1.08), 'b'); sd = f'1260-{k}-{a:.0f}'
            window(M, F, a, b, z0, z1, -.24, K, 3 if out else 2, .5, sd, (a - .25, b + .25, z0 - .6, z1 + .4), bars=.04, always=rnd(sd) < .4, kind='office')
            for q in range(1, 6):                       # small panes
                if q != 3:
                    y = z0 + (z1 - z0) * q / 6; M.box('iron', F, a, b, y - .013, y + .013, -.24, -.2, K, 'bs')
            for q in range(1, 9 if out else 6):
                x = a + (b - a) * q / (9 if out else 6); M.box('iron', F, x - .012, x + .012, z0, z1, -.24, -.2, K, 'btd')
        M.box('paint', F, a, b, z, 14.7, -.45, -.02 if out else 0, T, 'bs')
        if out:                                         # only the two outer top windows are arched, each with a small iron balcony
            arches += 1; arch(M, 'paint', F, a, b, 11., 13.6, a + .02, b - .02, 11.95, .02, T, .3, .5); ring(M, 'paint', F, (a + b) / 2, 11.95, 1.58, .8, 1.76, .98, 0, .1, shade(T, 1.08))
            M.box('iron', F, a - .1, b + .1, 10.12, 10.2, 0, .5, K, 'b')
            for q in range(17):
                x = a - .06 + (b - a + .12) * q / 16; M.tube('iron', P(x, 10.2, .46), P(x, 11.1, .46), .016, .016, K, 4, False)
            M.box('iron', F, a - .1, b + .1, 11.08, 11.14, .42, .5, K, 'b')
    ring(M, 'paint', F, 6.75, 13., 2.2, .75, 2.32, .87, 0, .05, shade(T, 1.06))
    for z in (5., 6.9, 8.6, 10.6, 13.4):                # scored joints
        for a, b in piers:
            M.box('matte', F, a, b, z, z + .025, .0, .125, shade(T, .62), 'bs')
    M.box('paint', F, 0, l, 14.6, 14.95, -.4, .14, T, 'b'); M.box('paint', F, -.05, l + .05, 14.95, 15.1, -.45, .24, shade(T, 1.08), 'b')
    M.box('paint', F, 3.72, 9.78, 14.9, 15.32, -.4, .16, T, 'b'); M.box('paint', F, 3.6, 9.9, 15.32, 15.5, -.45, .3, shade(T, 1.08), 'b')
    for u in (.3, l - .3):
        M.box('paint', F, u - .2, u + .2, 15.1, 15.3, -.3, .1, T); M.ball('paint', P(u, 15.55, -.1), .27, T, 12, 8)
    # street floor: stone blocks, three dark openings, gooseneck lamps
    S = '#c3b193'; holes = [(1.1, 3.4), (4.7, 8.85), (l - 3.2, l - 1.1)]; z = 2.95; x = 0.
    for a, b in holes:
        M.box('stone', F, x, a, 0, 4., -.45, .05, S, 'bd'); M.box('stone', F, a, b, z, 4., -.45, .05, S, 'bs'); x = b
    M.box('stone', F, x, l, 0, 4., -.45, .05, S, 'bd'); M.box('stone', F, -.02, l + .02, 3.94, 4.14, -.4, .2, shade(S, 1.1), 'b'); M.box('stone', F, 0, l, 0, .35, 0, .1, shade(S, .8), 'b')
    for i, (a, b) in enumerate(holes):
        window(M, F, a, b, .04, z, -.4, K, 4 if i == 1 else 2, .76, f'1260-g{i}', (a - .3, b + .3, 0, 3.6), shop=i == 1, always=True, kind='office'); x, y, q = F.at((a + b) / 2, 2.4, .5); SPILL.append((x, y, q, F.n[0], F.n[1], b - a, .5))
    write(M, F, '1260', 6.77, 3.28, .36, .06, '#2a2623', mat='iron')
    for u in (1.35, 2.25, 3.15, 6.77 - 1.6, 6.77 + 1.6, l - 3., l - 2.15, l - 1.3):
        M.tube('iron', P(u, 3.72, .05), P(u, 3.86, .4), .02, .02, K, 5, False); M.tube('iron', P(u, 3.86, .4), P(u, 3.62, .52), .03, .13, K, 8); M.ball('glow', P(u, 3.6, .52), .06, WARM, 6, 4, (0, 12., 0)); x, y, q = F.at(u, 3.45, .5); SMALL.append((x, y, q, .8, (1., .72, .42)))
    FACTS['1260'] = dict(floors=1 + len(rows), arches=arches)
    others(M, '1260', F, 14.9, '#9c7f66'); M.obj = 'corner/1260-roof'; roof(M, outline('1260'), 14.95, '#99948b', '1260roof', 1.1, '#a89880')


def others(M, name, F, H, col, some=0.):
    """The walls nobody pays for."""
    for G, w, a, b in edges(outline(name)):
        if G.n[0] * F.n[0] + G.n[1] * F.n[1] < .9:
            blank(M, G, w, H, col, name + 'side', some)


# ---------------------------------------------------------------- 1250: pale stone edged in brick
def remick(M):
    F, l = front('1250', LIBRARY_ST); M.obj = 'corner/1250'; B, S, K = '#8f3b2b', '#d3c8b0', '#463a33'; P = F.at; e, q0, o = .85, .45, 4.05; p = (l - 2 * (e + q0) - 3 * o) / 2; G = [(e + q0 + i * (o + p), e + q0 + i * (o + p) + o) for i in range(3)]
    rows = [(6.1 + 3.55 * i, 8.28 + 3.55 * i) for i in range(5)]; H = HEIGHT['1250']; top = rows[-1]
    for u0, u1 in ((0, e), (l - e, l)):
        M.box('brick', F, u0, u1, 5.4, top[0] - .3, -.45, .02, B, 'bd')
    for u0, u1, s in ((e, e + q0, -1), (l - e - q0, l - e, 1)):                  # stone toothed into the brick
        M.box('stone', F, u0, u1, 5.4, H - .3, -.45, .05, S, 'bd'); z = 5.6
        while z < top[0] - .6:
            M.box('stone', F, *((u0 - .2, u0) if s < 0 else (u1, u1 + .2)), z, z + .3, -.02, .05, S, 'b'); z += .6
    for i in range(2):
        a, b = G[i][1], G[i + 1][0]; c = (a + b) / 2; M.box('stone', F, a, b, 5.4, H - .3, -.45, .05, S, 'bd'); z = 5.75
        while z < top[0] - .5:
            M.box('brick', F, c - .15, c + .15, z, z + .3, .05, .062, B, 'b'); z += .62
    arches = 0
    for i, (a, b) in enumerate(G):
        z = 5.4
        for k, (z0, z1) in enumerate(rows):
            M.box('stone', F, a, b, z, z0, -.45, 0, S, 'bs'); z = z1; M.box('stone', F, a - .2, b + .2, z0 - .2, z0, -.3, .17, shade(S, 1.05), 'b'); w = (b - a) / 3
            for q in range(3):
                window(M, F, a + q * w + .05, a + (q + 1) * w - .05, z0, z1, -.28, K, 1, .55 if k else .7, f'1250-{i}-{k}-{q}', False, bars=.06)
                sd = f'1250-{i}-{k}'
                if rnd(sd, 'shade') < .6 and rnd(sd, q) < .85:
                    h = (z1 - z0) * (.2 + .35 * rnd(sd, 'pull', q if rnd(sd, 'same') < .4 else 0)); blind(M, F, a + q * w, a + q * w + w, z1 - h, z1, -.36, pick(['#f4f1e6', '#e3d8c2', '#b85c46'], rnd(sd, 'sc') ** 1.6), number(M, F, a, z0, -.3, sd, False), rnd(sd, 'on') < .46)
            for q in (0, w, 2 * w, 3 * w):
                M.box('iron', F, max(a, a + q - .07), min(b, a + q + .07), z0, z1, -.36, -.14, K, 'bd')
            room(M, F, a - .25, b + .25, z0 - .75, z1 + .5, -.46, f'1250-{i}-{k}')
        c = (a + b) / 2; r = o / 2 + .28; sp = top[1] + .22; arches += 1         # three arches filled with brick
        M.box('brick', F, a - p / 2 if i else a - .3, b + p / 2 if i < 2 else b + .3, z, H - .45, -.45, .03, B, 'bs'); M.box('stone', F, a, b, z, z + .16, -.1, .1, S, 'b')
        ring(M, 'stone', F, c, sp, r, .78, r + .3, 1.08, .0, .3, S); ring(M, 'stone', F, c, sp, r - .1, .68, r, .78, 0, .16, shade(S, .9))
        for q in (-.7, .7):
            M.box('stone', F, c + q - .09, c + q + .09, z + .16, sp + .7, .0, .06, S, 'b')
    for u in (G[0][0] - q0 / 2, (G[0][1] + G[1][0]) / 2, (G[1][1] + G[2][0]) / 2, G[2][1] + q0 / 2):            # brackets with long tails
        M.box('stone', F, u - .2, u + .2, top[1] + .1, top[1] + .62, 0, .4, S, 'b'); M.box('stone', F, u - .12, u + .12, top[0] + .6, top[1] + .1, 0, .16, S, 'b'); M.ball('stone', P(u, top[0] + .55, .08), (.15, .15, .2), S, 8, 6); M.box('stone', F, u - .14, u + .14, top[1] + .62, top[1] + 1.05, 0, .3, S, 'b')
    M.box('stone', F, -.04, l + .04, top[0] - .42, top[0] - .2, -.3, .2, S, 'b'); M.box('stone', F, 0, l, H - .5, H - .1, -.4, .1, S, 'b'); M.box('stone', F, -.06, l + .06, H - .1, H + .06, -.45, .22, shade(S, 1.05), 'b')
    M.box('stone', F, 0, l, 4.95, 5.4, -.45, .12, S, 'b'); M.box('stone', F, -.05, l + .05, 5.3, 5.46, -.4, .34, shade(S, 1.05), 'b')
    for q in range(int(l / .26)):
        M.box('stone', F, .06 + q * .26, .19 + q * .26, 5.14, 5.3, .12, .26, S, 'b')
    FACTS['1250'] = dict(floors=1 + len(rows), groups=len(G), arches=arches)
    others(M, '1250', F, H, '#7d3a2b'); M.obj = 'corner/1250-roof'; roof(M, outline('1250'), H - .02, '#8f8a82', '1250roof', 1.2, '#94503f')
    for W, w, a, b in edges(outline('1250')):           # an old painted sign on the side that looks over 1260
        if W.n[0] * F.t[0] + W.n[1] * F.t[1] < -.9:
            for text, z, s in (('RADIO', 21.6, 1.3), ('TELEVISION', 19.6, 1.3)):
                write(M, W, text, w - 7.5, z, s, .004, '#a8705e', mat='paint', thick=.004)


# ---------------------------------------------------------------- Vicente's
def vicente(M):
    F, l = front('1250', LIBRARY_ST); M.obj = 'corner/vicente'; P = F.at; S, K, steel = '#cfc3aa', '#141414', '#9da3a6'
    piers = [(0, .75), (5.05, 5.6), (10.7, 11.25), (l - .75, l)]
    for a, b in piers:
        M.box('stone', F, a, b, 0, 4.95, -.45, .1, S, 'bd'); M.box('stone', F, a - .05, b + .05, 0, .5, -.3, .17, shade(S, .85), 'b'); M.box('stone', F, a - .04, b + .04, 4.6, 4.8, -.3, .18, S, 'b')
    for i, (a, b) in enumerate(((.75, 5.05), (5.6, 10.7), (11.25, l - .75))):
        window(M, F, a, b, 3.62, 4.95, -.3, K, 4, None, f'vic-t{i}', False); window(M, F, a, b, .3, 3.05, -.3, K, 4, None, f'vic-s{i}', False); M.box('stone', F, a, b, 0, .3, -.4, -.05, '#3a3532', 'bs')
        room(M, F, a - .5, b + .5, 0, 5., -.44, f'vicente{i}', True); x, y, z = F.at((a + b) / 2, 2.6, .6); SPILL.append((x, y, z, F.n[0], F.n[1], b - a, 1.1))
    M.box('iron', F, .5, l - .3, 3.05, 3.62, -.1, .42, steel); M.box('iron', F, .5, l - .3, 3.0, 3.06, .1, .5, shade(steel, .7))
    write(M, F, 'TWELVE FIFTY LIBRARY', l / 2 + .3, 3.17, .34, .42, '#1e2022', mat='iron', squeeze=1.15)
    M.box('matte', F, .8, 5.02, 3.68, 4.9, -.2, -.06, '#101214', 'b')                 # the blue name, on dark
    blue = (.05, .36, 1.)
    write(M, F, 'VICENTE’S', 2.9, 4.32, .46, .0, blue, 3.4, .35, squeeze=1.05); write(M, F, 'CUBAN CUISINE', 2.9, 3.76, .38, .0, blue, 3.4, .35, squeeze=.98); x, y, z = P(2.9, 4.2, .9); SMALL.append((x, y, z, 1.2, (.2, .5, 1.)))
    n = 18; a, b = 5.5, 11.9                                                       # the curved steel canopy
    for i in range(n):
        u0, u1 = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; h = lambda u: 4.55 + .75 * math.sin(math.pi * (u - a) / (b - a))
        M.add('iron', [P(u0, h(u0), 1.6), P(u1, h(u1), 1.6), P(u1, h(u1) + .1, .1), P(u0, h(u0) + .1, .1)], [(0, 1, 2, 3)], '#c9ced0'); M.add('iron', [P(u0, h(u0) - .07, .1), P(u1, h(u1) - .07, .1), P(u1, h(u1) - .07, 1.6), P(u0, h(u0) - .07, 1.6)], [(0, 1, 2, 3)], shade(steel, .7)); M.quad('iron', P(u0, h(u0) - .07, 1.6), P(u1, h(u1) - .07, 1.6), P(u1, h(u1), 1.6), P(u0, h(u0), 1.6), '#d6dadb')
        if i % 3 == 1:
            M.box('iron', F, u0 - .03, u0 + .03, h(u0) - .2, h(u0) - .07, .1, 1.8, shade(steel, .8))
    for u in (5.3, 11.):
        M.tube('iron', P(u, 3.7, .2), P(u, 4.72, 1.7), .05, .05, steel, 6); M.tube('iron', P(u, 3.7, .2), P(u, 5., .2), .05, .05, steel, 6)
    # the upright sign at the left edge, red neon down both faces
    M.box('iron', F, .22, .5, 5.9, 9.3, .2, 1.05, '#1b1413'); M.box('iron', F, .18, .54, 9.3, 9.42, .16, 1.09, '#c9a35c'); M.box('iron', F, .18, .54, 5.8, 5.9, .16, 1.09, '#c9a35c')
    for s, u in ((1, .5), (-1, .22)):
        W = Frame(P(u, 0, .625)[:2], tuple(-s * v for v in F.n), tuple(s * v for v in F.t))
        for i, ch in enumerate('VICENTE’S'):
            write(M, W, ch, 0, 8.9 - i * .36 + (.1 if ch == '’' else 0), .26 if ch != '’' else .1, .02, NEON, 5., .5, thick=.03)
    # string of bulbs under the band, neon in the window, a red door panel
    for i in range(int((l - 1.4) / .62)):
        u = .9 + i * .62; M.ball('glow', P(u, 2.86 - .1 * (i % 2), .95), .05, WARM, 6, 4, (0, 26., .5)); M.tube('iron', P(u, 2.86 - .1 * (i % 2), .95), P(u + .62, 2.86 - .1 * ((i + 1) % 2), .95), .012, .012, K, 3, False)
    M.box('paint', F, 1.9, 3.1, .3, 2.7, -.36, -.3, '#a5243a', 'b'); write(M, F, 'OPEN', 1.3, 2.35, .2, -.22, NEON, 6., .8, thick=.02)
    for u, c in ((1.7, ('#c5302a',)), (4.5, ('#c5302a',)), (7.3, ('#c5302a', '#e8d9b4')), (10., ('#c5302a',))):
        x, y, _ = P(u, 0, 2.7); UMBRELLAS.append((x, y, c))
