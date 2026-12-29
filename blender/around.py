"""What stands around the street: the YMCA, the Hudson's block and its tower, the Queens corner, and the People Mover."""
import math

from fronts import SMALL, SPILL, edges, inset, number, pierced, store, sweep, window, write
from kit import Frame, inside, pick, rnd, shade, stand, wall
from people import HAIR, SKIN, person
from place import LIBRARY_ST, PLAN, front, outline

METAL, BRONZE = '#8b8d90', '#8a6a42'
MACHINES, COLUMNS, TRACK, TRAIN = [], [], [], []
UNDER, RAIL = 6.6, 8.2                                      # underside of the beam, top of the rails
STOP = 168.                                                 # metres along the track, where the train is


def make(M, season):
    for a in (MACHINES, COLUMNS, TRACK, TRAIN):
        a.clear()
    ymca(M); block(M); tower(M); queens(M); mover(M)


# ---------------------------------------------------------------- the YMCA
def ribs(M, F, u0, u1, z0, z1, col=METAL, step=.42, w=0.):
    """Standing-seam metal, a rib every step."""
    M.box('iron', F, u0, u1, z0, z1, w - .3, w, col, 'd'); n = max(1, round((u1 - u0) / step))
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n; M.box('iron', F, u - .025, u + .025, z0, z1, w, w + .07, shade(col, .92), 'bd')


def ymca(M):
    """A tall glass corner in a ribbed metal box: treadmills above, bicycles below."""
    F, l = front('ymca', LIBRARY_ST); p = outline('ymca'); i = p.index(min(p, key=lambda q: math.dist(q, F.at(l, 0)[:2]))); G, L = wall(p[i], p[(i + 1) % len(p)]); base, z0, mid, z1, H = 4.9, 7.2, 12.9, 20., 22.; R = 10.6
    M.obj = 'around/ymca'; dark, D = '#3a3f41', 13.; no = number(M, F, l / 2, 10, -3, 'ymca', True); lit = (.5, .85, no); P = F.at
    # the shell
    M.box('iron', F, -.1, l + .35, z1, H, -.6, .35, METAL, 'd'); M.box('iron', F, -.1, l + .5, base, z0, -.6, .5, shade(METAL, .95)); M.box('iron', G, -.35, L, z1, H, -.6, .35, METAL, 'd'); M.box('iron', G, -.5, R + .1, base, z0, -.6, .5, shade(METAL, .95))
    for q in range(17):                                    # joints between the flat sheets
        u = l * q / 16; M.box('matte', F, u - .012, u + .012, z1 + .02, H - .02, .35, .356, '#54575a', 'bd'); M.box('matte', F, u - .012, u + .012, base + .02, z0 - .02, .5, .506, '#54575a', 'bd')
    ribs(M, G, R, L, base, z1); ribs(M, G, R, L, z1, H, w=.35)
    for q, (E, k, a, b) in enumerate(edges(p)):
        if E.o != F.o and E.o != G.o:
            ribs(M, E, 0, k, 0, H, step=.9)
    for E, w in ((F, l), (G, L)):                           # frosted glass along the sidewalk, with a clear strip where you can look in
        n = round(w / 2.9); M.box('stone', E, 0, w, 0, .45, -.4, 0, '#a9a398', 'd')
        for q in range(n):
            u0, u1 = w * q / n, w * (q + 1) / n; clear = E is G and q in (3, 4, 5, 8, 9) or E is F and q in (3,)
            for j, (a, b) in enumerate(((.45, 1.75), (1.8, 3.2), (3.25, base))):
                if clear and j < 2:
                    M.quad('glass', E.at(u0, a, -.1), E.at(u1, a, -.1), E.at(u1, b, -.1), E.at(u0, b, -.1), (.8, .92, .88))
                else:
                    M.quad('glow', E.at(u0, a, -.1), E.at(u1, a, -.1), E.at(u1, b, -.1), E.at(u0, b, -.1), pick(['#7d9990', '#87a399', '#738f86'], rnd('fr', E is F, q, j)), None, (no, .16, .75))
                M.box('iron', E, u0, u1, b, b + .06, -.12, .02, '#6d7274', 'bs')
            M.box('iron', E, u0 - .04, u0 + .04, .45, base, -.12, .05, '#6d7274', 'd')
            if clear:
                M.box('room', E, u0, u1, .45, 3.2, -5., -4.9, '#c9b48e', aux=lit); M.quad('room', E.at(u0, .45, -4.9), E.at(u0, .45, -.1), E.at(u1, .45, -.1), E.at(u1, .45, -4.9), '#7a6a58', [(.6, .6)] * 4, lit)
    # the tall room behind the glass
    b, o = -D, .4; warm, red = '#d9c79c', '#b4623a'
    Q = lambda v, c, uv=(.6, .8): M.add('room', v, [(0, 1, 2, 3)], c, [uv] * 4, lit)
    for a, h, back in ((z0, mid, red), (mid + .3, z1, warm)):
        Q([P(0, a, b), P(l, a, b), P(l, h, b), P(0, h, b)], back); Q([P(0, a, b), P(0, h, b), P(0, h, -o), P(0, a, -o)][::-1], warm); Q([P(0, a, b), P(0, a, -o), P(l - o, a, -o), P(l - o, a, b)], '#8a7a5e' if a == z0 else '#6d6a64'); Q([P(0, h, -o), P(0, h, b), P(l - o, h, b), P(l - o, h, -o)], '#cfc9b4', (.5, .9))
        for q in range(9):                                 # lamps and ducts under each ceiling
            for w in (-2.5, -6., -9.5):
                M.box('glow', F, 1.2 + q * 2.75, 2.7 + q * 2.75, h - .5, h - .44, w - .08, w + .08, (1., .82, .5), 't', (no, 11., .4))
        for w in (-1.7, -4.6):
            M.tube('room', P(.4, h - .75, w), P(l - .6, h - .75, w), .28, .28, '#8f8c84', 10, aux=lit)
    M.box('room', F, 0, l - o, mid, mid + .3, -o - .25, -o, '#e0dcd0', 'd', lit); M.box('room', G, o, R, mid, mid + .3, -o - .25, -o, '#e0dcd0', 'd', lit)
    for q in range(5):                                     # round columns just inside
        c = P(2.4 + q * 5.2, z0, -1.); M.tube('room', c, (c[0], c[1], z1), .26, .26, '#dedad0', 12, aux=lit)
    for E, w, s in ((F, l, 'f'), (G, R, 'g')):               # the glass, its deep fins, and shades half down
        n = round(w / 1.06)
        for q in range(n + 1):
            u = w * q / n; M.box('iron', E, u - .04, u + .04, z0, z1, -.2, .3, dark, 'td')
        for z, t in ((z0, .08), (10.4, .05), (mid + .1, .09), (16., .05), (18.7, .05), (z1 - .06, .08)):
            M.box('iron', E, 0, w, z - t, z + t, -.16, .06, dark, 's')
        M.quad('glass', E.at(0, z0, -.05), E.at(w, z0, -.05), E.at(w, z1, -.05), E.at(0, z1, -.05), (.88, .96, .92))
        for q in range(n):
            u0, u1 = w * q / n + .05, w * (q + 1) / n - .05; k = rnd('shade', s, q // 4)
            for a, h, on in ((18.7, z1, 1), (16., 18.7, k < .8), (10.4, mid - .2, .25 < k < .9)):
                if on:
                    M.quad('glow', E.at(u0, a, -.24), E.at(u1, a, -.24), E.at(u1, h, -.24), E.at(u0, h, -.24), pick(['#a3b3a4', '#9aab9d', '#adbaa9'], rnd('sh', s, q, a)), None, (no, .24 if a < 18 else .1, .8))
    # machines along the glass, some with somebody on them
    for E, w, s in ((F, l, 'f'), (G, R, 'g')):
        for q in range(int((w - 2.4) / 1.25)):
            u = 1.7 + q * 1.25
            for kind, z, d in (('bike', z0, -1.9), ('run', mid + .3, -1.6)):
                x, y, _ = E.at(u, 0, d)
                if rnd('gym', s, kind, q) < .88 and inside(outline('ymca'), x, y) and (E is F or q > 1):
                    machine(M, kind, E, u, z, d, lit, rnd('who', s, kind, q) < .5, q)
    M.obj = 'around/ymca-sign'; M.box('glow', G, 5.4, 6.2, 10.5, 15.6, -.5, -.42, '#e0591e', '', (no, 3.2, .8))
    for q, c in enumerate('YMCA'):
        write(M, G, c, 5.8, 14.5 - q * 1.15, .85, -.4, '#fff3e2', 4., .9, thick=.02)
    # the roof
    M.obj = 'around/ymca-roof'; M.poly('roof', p, H - .25, '#5b5c5c')
    for E, k, a, b_ in edges(p):
        M.box('iron', E, 0, k, H - .4, H + .12, -.35, .0, shade(METAL, 1.05), 'd')
    A = Frame(P(l, 0, 0)[:2], tuple(-v for v in F.t), F.n, H - .25); B = Frame(P(l - 5.5, 0, -7.)[:2], F.t, F.n, H - .25)
    box = [B.at(u, 0, w)[:2] for u, w in ((-13, 0), (0, 0), (0, -16), (-13, -16))]
    for E, k, a, b_ in edges(box):
        ribs(M, Frame(E.o, E.t, E.n, H - .25), 0, k, 0, 4.4 if E.n[0] < .8 else 2.7)
        if E.n[0] > .8:
            T = Frame(E.o, E.t, E.n, H - .25)
            for q in range(8):
                M.quad('mirror', T.at(k * q / 8 + .05, 2.75, -.02), T.at(k * (q + 1) / 8 - .05, 2.75, -.02), T.at(k * (q + 1) / 8 - .05, 4.35, -.02), T.at(k * q / 8 + .05, 4.35, -.02), '#5f9a98'); M.box('iron', T, k * q / 8 - .05, k * q / 8 + .05, 2.7, 4.4, -.1, .03, '#5a6063', 'd')
    M.poly('roof', box, H + 4.15, '#66686a')
    for u, w, a, d, h, c in ((-1, 3, 2.6, 1.8, 1.7, '#b9bcbc'), (3.2, -6, 2.2, 1.4, 1.5, '#a3a7a7'), (-16.5, -3, 3.2, 2.2, 1.9, '#7d8080'), (3, -14, 1.6, 4., 1.8, '#8f9292'), (-17, -13, 2.4, 4, 2.2, '#77716a'), (2.6, -24, 2.4, 6, 2.2, '#87807a')):
        x, y, _ = B.at(u, 0, w)
        if inside(p, x, y):
            M.box('iron', B, u - a / 2, u + a / 2, 0, h, w - d / 2, w + d / 2, c, 'd'); M.tube('iron', B.at(u, h, w), B.at(u, h + .16, w), min(a, d) * .36, min(a, d) * .36, '#3b3e3f', 14)
    x, y, z = F.at(l / 2, 6, 3); SPILL.append((*F.at(l / 2, 4.2, 1.), F.n[0], F.n[1], 18., .7)); SMALL.append((x, y, z, 2., (1., .85, .6)))


def machine(M, kind, E, u, z, w, lit, used, q):
    """A treadmill or an exercise bicycle, facing the glass."""
    x, y, _ = E.at(u, 0, w); MACHINES.append((kind, round(x, 2), round(y, 2), z)); a = math.atan2(E.n[1], E.n[0]); F = stand(x, y, a, z); P = F.at; k = '#1b1d1f'
    who = dict(top=pick(['#c8442f', '#2f6fb5', '#e8e4da', '#35424a', '#d8a728', '#3f8a5a'], rnd('t', x)), legs=pick(['#1c1f24', '#2b3442', '#4a4f55'], rnd('l', y)), skin=pick(SKIN, rnd('s', x)), hair=pick(HAIR, rnd('h', y)), short=1, m='room')
    if kind == 'run':
        M.box('room', F, -.38, .38, .0, .2, -.85, .85, k, 'd', lit)
        for s in (-.36, .36):
            M.tube('room', P(s, .2, .7), P(s, 1.25, .85), .035, .035, '#4a4e50', 5, aux=lit)
        M.box('room', F, -.36, .36, 1.2, 1.5, .8, .88, k, aux=lit); M.box('glow', F, -.2, .2, 1.25, 1.45, .78, .8, (.45, .75, 1.), 'bst', (lit[2], 3., .3))
        if used:
            person(M, x, y, a, walk=1.2 if q % 2 else -1.1, z=z + .2, **who)
    else:
        M.box('room', F, -.25, .25, 0, .08, -.5, .6, k, 'd', lit); M.tube('room', P(0, .08, .3), P(0, 1.05, .45), .05, .04, k, 6, aux=lit); M.tube('room', P(0, .1, -.2), P(0, .85, -.32), .05, .04, k, 6, aux=lit); M.box('room', F, -.12, .12, .83, .9, -.48, -.18, k, aux=lit); M.tube('room', P(-.05, .4, .3), P(.05, .4, .3), .25, .25, '#3a3f42', 14, aux=lit); M.tube('room', P(-.24, 1.08, .5), P(.24, 1.08, .5), .025, .025, k, 5, aux=lit)
        M.box('glow', F, -.1, .1, 1.1, 1.24, .5, .52, (.4, 1., .5) if q % 3 else (1., .5, .3), '', (lit[2], 3., .4))
        if used:
            person(M, x, y, a, sit=1, z=z + .4, lean=.16, **who)


# ---------------------------------------------------------------- the Hudson's block, at the picture's left edge
def block(M):
    """Bronze fins below, tilted mirrors above, a terrace, a dark box on top."""
    p = outline('hudsons'); base, top = 17.5, 57.5; M.obj = 'around/hudsons'
    for F, l, a, b in edges(p):
        far = F.n[0] < -.5 or F.n[1] < -.5; n = round(l / (1.45 if not far else 2.9))
        M.quad('glassfar', F.at(0, .4, -.7), F.at(l, .4, -.7), F.at(l, base, -.7), F.at(0, base, -.7), '#ffc67a', None, (.4, .5, 0.)); M.box('iron', F, 0, l, 0, .4, -.8, .1, '#3a2f26')
        for z in (5.6, 11.5, base - .1):
            M.box('iron', F, 0, l, z - .25, z + .25, -.75, -.3, '#4a3826', 's')
        for i in range(n + 1):
            u = l * i / n; M.box('iron', F, u - .07, u + .07, .4, base, -.65, .35, BRONZE, 'd')
        rows, m = 10, round(l / 1.62); h = (top - base) / rows; M.box('matte', F, 0, l, base, top, -1.2, -.55, '#15181a', 'ds')
        for j in range(rows):
            o = [.42 * rnd('tilt', round(a[0]), i, j) - .2 for i in range(m + 1)]          # every edge stands out by its own amount, so no two panels face the same way
            for i in range(m):
                e = .16 * (rnd('lean', round(a[1]), i, j) - .5); u0, u1, z0, z1 = l * i / m + .015, l * (i + 1) / m - .015, base + j * h + .06, base + (j + 1) * h - .04
                M.quad('mirror', F.at(u0, z0, o[i] - e), F.at(u1, z0, o[i + 1] - e), F.at(u1, z1, o[i + 1] + e), F.at(u0, z1, o[i] + e), pick(['#a9bccb', '#c3d0d9', '#8fa6b8', '#dbe3e7', '#7d93a6'], rnd('mc', round(a[0]), i, j)))
            M.box('iron', F, 0, l, base + j * h - .05, base + j * h + .05, -.6, .1, '#6a6f74', 's')
        for i in range(int(l / 5)):                         # little warm lamps along the foot of the wall
            M.box('glow', F, 2.4 + i * 5, 2.6 + i * 5, .42, .5, .5, .7, (1., .72, .38), '', (0, 20., .2))
            if not far:
                SMALL.append((*F.at(2.5 + i * 5, 1.1, 1.), 1.6, (1., .72, .4)))
        M.box('iron', F, -.4, l + .4, top, top + .7, -1., .55, '#9aa3a8')
        if not far:
            SPILL.append((*F.at(l / 2, 5.4, .8), F.n[0], F.n[1], l * .8, 1.1, (1., .74, .42)))
    F = next(F for F, l, a, b in edges(p) if F.n[0] > .5 and F.n[1] > 0); M.box('paint', F, 70, 76, 46, 52, .3, .5, '#1c2f5c'); write(M, F, 'GM', 73, 47.6, 2.9, .52, '#ffffff', 5., .8, thick=.05)
    M.obj = 'around/hudsons-top'; M.poly('roof', p, top + .3, '#8a8f88'); q = inset(p, 4.)
    for F, l, a, b in edges(q):
        n = round(l / 1.6); M.quad('glassfar', F.at(0, top + .3), F.at(l, top + .3), F.at(l, 62.5), F.at(0, 62.5), '#ffd9a0', None, (.7, .35, 0.))
        for i in range(n + 1):
            M.box('iron', F, l * i / n - .04, l * i / n + .04, top + .3, 62.5, -.05, .08, '#5e666b', 'd')
        M.box('iron', F, -.5, l + .5, 62.4, 63.2, -.5, .5, '#8f989c')
    for F, l, a, b in edges(inset(p, 1.2)):                  # planting along the terrace
        for i in range(int(l / 1.3)):
            M.ball('leaf', F.at(.7 + i * 1.3, top + .75, -.6), (.7, .6, .4 + .3 * rnd('tp', i)), pick(['#5f7a3a', '#7d8f4a', '#47602f'], rnd('tc', i, a[0])), 7, 5)
    q = inset(p, 9.); c = (sum(v[0] for v in q) / 4, sum(v[1] for v in q) / 4)
    for F, l, a, b in edges(q):
        n = round(l / .8); M.box('iron', F, 0, l, 63., 70.7, -.4, 0, '#4a2c1d', 'd')
        for i in range(n):
            M.box('iron', F, l * i / n, l * i / n + .1, 63., 70.6, 0, .12, '#5e3826', 'd')
    M.poly('paint', q, 70.72, '#d5d7d6'); F = Frame(c, F.t, F.n, 70.7); N = 40; ring = lambda s, z: [F.at(math.cos(2 * math.pi * i / N) * 15 * s, z, math.sin(2 * math.pi * i / N) * 9.5 * s) for i in range(N)]
    M.add('matte', ring(1., .06), [tuple(range(N))], '#26333a'); R, T = ring(1., .05), ring(1.04, .5); O = ring(1.04, .05); M.add('paint', R + ring(1., .5) + T + O, [(i, (i + 1) % N, N + (i + 1) % N, N + i)[::-1] for i in range(N)] + [(N + i, N + (i + 1) % N, 2 * N + (i + 1) % N, 2 * N + i) for i in range(N)] + [(3 * N + i, 3 * N + (i + 1) % N, 2 * N + (i + 1) % N, 2 * N + i) for i in range(N)], '#e4e6e5')


def tower(M):
    """The tower we stand on. It is never in the picture, but its shadow is, and its light."""
    M.obj = 'around/tower'
    for b in PLAN['buildings']:
        if b['part'] and b['name'] != 'The Z' and b['height'] and 1565621013 <= b['id'] <= 1565621018:
            H = 49.9 if b['id'] == 1565621013 else b['height']
            for F, l, p, q in edges(b['pts']):
                M.box('mirror', F, 0, l, 0, H, -.2, 0, '#7f93a3', 'dt')
                for i in range(round(l / 1.6) + 1):
                    u = l * i / max(1, round(l / 1.6)); M.box('paint', F, u - .1, u + .1, 0, H - .2, 0, .3, '#e6e2d8', 'td')
            M.poly('roof', b['pts'], H, '#8d9090')


# ---------------------------------------------------------------- Queens, only its rounded corner is in the picture
def queens(M):
    M.obj = 'around/queens'; p = outline('queens'); C, H = '#d6cdbd', 9.
    for F, l, a, b in edges(p):
        busy = F.n[1] < .3 and F.n[0] > -.8; M.box('paint', F, 0, l, 3.9, 5.1, -.5, 0, C, 'ds'); M.box('paint', F, 0, l, 6.9, H, -.5, 0, C, 'ds'); M.box('paint', F, -.02, l + .02, H, H + .25, -.6, .15, shade(C, 1.06), 's')
        for z in (4.2, 4.5, 7.5, 7.8, 8.1):
            M.box('paint', F, 0, l, z, z + .1, 0, .07, shade(C, 1.05), 'bs')
        if not busy:
            M.box('paint', F, 0, l, 0, 3.9, -.5, 0, C, 'ds'); M.box('paint', F, 0, l, 5.1, 6.9, -.5, 0, C, 'ds'); continue
        n = max(1, round(l / 1.9)); sd = f'queens-{round(a[0], 1)}'
        if l < 3:
            M.quad('glassfar', F.at(0, 5.1, -.2), F.at(l, 5.1, -.2), F.at(l, 6.9, -.2), F.at(0, 6.9, -.2), '#ffd08a', None, (.5, 1., 0.)); M.quad('glassfar', F.at(0, .6, -.3), F.at(l, .6, -.3), F.at(l, 3.7, -.3), F.at(0, 3.7, -.3), '#ffb86a', None, (.3, 1., 0.)); M.box('matte', F, 0, l, 0, .6, -.4, 0, '#17191a', 'ds'); M.box('matte', F, 0, l, 3.6, 3.9, -.4, .1, '#17191a', 's')
        else:
            for i in range(n):
                u0, u1 = l * i / n, l * (i + 1) / n; window(M, F, u0 + .02, u1 - .02, 5.1, 6.9, -.2, '#20282a', 1, 1., f'{sd}-{i}', always=True)
            k = max(1, round(l / 5.2)); M.box('matte', F, 0, l, 0, .6, -.4, 0, '#17191a', 'ds'); M.box('matte', F, 0, l, 3.6, 3.9, -.4, .12, '#17191a', 's')
            for i in range(k):
                u0, u1 = l * i / k, l * (i + 1) / k; window(M, F, u0 + .1, u1 - .1, .6, 3.6, -.25, '#17191a', 4, .8, f'{sd}-shop-{i}', shop=True); M.box('matte', F, u0 - .1, u0 + .1, .6, 3.6, -.4, 0, '#17191a', 'd')
            SPILL.append((*F.at(l / 2, 2.8, .5), F.n[0], F.n[1], l * .7, .8, (1., .72, .42)))
        if l > 20:
            write(M, F, 'QUEENS', l - 5, 4.12, .75, .1, '#ffd9a0', 7., .6, thick=.05)
    M.poly('roof', p, H - .1, '#6d6b66')
    for u, w in ((-80., 84.), (-86., 82.)):
        F = stand(u, w, 1.05, H - .1); M.box('iron', F, -1.3, 1.3, 0, 1.4, -.9, .9, '#9a9d9b', 'd')


# ---------------------------------------------------------------- the People Mover
def soft(p, n=3):
    """The mapped line with its corners rounded, the way a train can take them."""
    for _ in range(n):
        q = [p[0]]
        for a, b in zip(p, p[1:]):
            q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        p = q + [p[-1]]
    return p


def at(s):
    """The spot s metres along the track: x, y and which way it runs."""
    for a, b in zip(TRACK, TRACK[1:]):
        l = math.dist(a, b)
        if s <= l:
            return a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l, math.atan2(b[1] - a[1], b[0] - a[0])
        s -= l
    return (*TRACK[-1], 0.)


def mover(M):
    import numpy as np
    import ground
    line = next(r for r in PLAN['rails'] if math.dist(r[0], (93.42, 6.28)) < .2); s = 0
    for q in soft([tuple(p) for p in line]):
        s += math.dist(TRACK[-1], q) if TRACK else 0
        if s > 420:
            break
        TRACK.append(q)
    M.obj = 'mover/beam'; C = '#b9b4a8'; path = TRACK
    sweep(M, 'paint', path, [(-.8, UNDER), (.8, UNDER), (1.0, 7.35), (1.75, 7.6), (1.75, 8.25), (1.55, 8.25), (1.55, 7.95), (-1.55, 7.95), (-1.55, 8.25), (-1.75, 8.25), (-1.75, 7.6), (-1.0, 7.35), (-.8, UNDER)], C)
    for w in (-.72, .72):                                  # rails, and the flat plate its motors pull against
        sweep(M, 'iron', path, [(w + .06, 7.95), (w + .035, RAIL - .03), (w - .035, RAIL - .03), (w - .06, 7.95)], '#6b5a4c')
    sweep(M, 'iron', path, [(.16, 7.95), (.16, 8.1), (-.16, 8.1), (-.16, 7.95)], '#a3a8aa'); sweep(M, 'iron', path, [(1.42, 7.95), (1.42, 8.5), (1.3, 8.5), (1.3, 7.95)], '#4a4d4f')
    n = int(s / 2.2)
    for i in range(n):                                     # a railing along the walkway side
        x, y, d = at((i + .5) * s / n); F = stand(x, y, d); M.tube('iron', F.at(1.68, 8.25), F.at(1.68, 9.3), .028, .028, '#6f7577', 5, False)
    for z in (8.6, 8.95, 9.3):
        sweep(M, 'iron', path, [(1.655, z - .025), (1.705, z - .025), (1.705, z + .025), (1.655, z + .025), (1.655, z - .025)], '#6f7577', False)
    # columns, where they are out of the way of doors, crossings and cars
    one = lambda v: np.array([[float(v)]]); clear = lambda x, y: min(float(ground.poly_sdf(one(x), one(y), b['pts'])[0, 0]) for b in PLAN['buildings'] if not b['part'] and math.dist(b['pts'][0], (x, y)) < 160); cross = lambda x, y: min(float(ground.seg(one(x), one(y), a, b)[0][0, 0]) for c in PLAN['crossings'] for a, b in zip(c, c[1:]))
    s, last = 34., 34.
    while s < 300:
        def cost(q):
            x, y, d = at(q)
            if clear(x, y) < 4.4 or cross(x, y) < 2.6:
                return 1e9
            r = float(ground.road_sdf(one(x), one(y))[0, 0]); return abs(q - last - 24) + max(0., 1.4 - r) * 9
        s = min([last + 12 + k for k in range(26)], key=cost)
        if cost(s) > 1e8:
            last += 12; continue
        x, y, d = at(s); COLUMNS.append((round(x, 2), round(y, 2))); last = s; F = stand(x, y, d); M.obj = 'mover/columns'
        M.tube('paint', (x, y, 0), (x, y, 5.5), .72, .72, C, 22); M.tube('paint', (x, y, 5.5), (x, y, UNDER), .72, 1.15, C, 22); M.box('paint', F, -1.1, 1.1, UNDER - .22, UNDER + .02, -.8, .8, C)
        for z in (1.8, 3.6):
            M.tube('paint', (x, y, z), (x, y, z + .03), .73, .73, shade(C, .75), 22, False)
    for k in (-1, 1):
        s = STOP + k * 6.65; (a, b, _), (c, d, _) = at(s - 4.), at(s + 4.); TRAIN.append(((a + c) / 2, (b + d) / 2, math.atan2(d - b, c - a)))
    M.obj = 'mover/train'
    for i, (x, y, d) in enumerate(TRAIN):
        carriage(M, x, y, d, i)


def carriage(M, x, y, d, i):
    """One car: a rounded white shell, a dark window band, doors, a lit inside with people in it."""
    F = stand(x, y, d - math.pi / 2, RAIL + .05); A = Frame((x, y), (math.cos(d), math.sin(d)), (math.sin(d), -math.cos(d)), RAIL + .05); L, W = 6.2, 1.25; no = number(M, A, 0, 1.5, 0, f'mover-{i}', True); lit = (.3, .9, no); white, teal = '#e9ebea', '#12776f'
    prof = [(1.02, .42), (1.2, .55), (W, 1.05), (W, 1.28), (W - .03, 2.35), (W - .1, 2.75), (.95, 3.02), (.5, 3.12)]           # half of the section: out, up
    ring = [(w, z) for w, z in prof] + [(-w, z) for w, z in prof[::-1]]; end = lambda s: 1 - .16 * max(0., (abs(s) - L + .7) / .7) ** 2; xs = [-L, -L + .3, -L + .7, L - .7, L - .3, L]
    skin = [[A.at(u, .42 + (z - .42) * (1 if abs(u) < L - .5 else .985), w * end(u)) for w, z in ring] for u in xs]; n = len(ring)
    band = lambda j: j in (3, n - 5)                          # which strip of the section the windows are in
    for j in range(n - 1):
        col = teal if j in (1, n - 3) else white
        if band(j):
            continue
        V = [v for r in skin for v in (r[j], r[j + 1])]; M.add('carpaint', V, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(len(xs) - 1)], col, smooth=True)
    for s in (0, -1):                                      # ends: a big dark window over a white nose
        r = skin[s]; u = xs[s]; e = 1 if u > 0 else -1; low = [v for v, (w, z) in zip(r, ring) if z < 1.3]; order = lambda q: q if e < 0 else q[::-1]
        M.add('carpaint', order(r), [tuple(range(len(r)))], white)
        g = lambda w, z: A.at(u + e * .02, z, w * .84); q = [g(-1.05, 1.35), g(1.05, 1.35), g(1., 2.6), g(-1., 2.6)]; M.add('carglass', q if e > 0 else q[::-1], [(0, 1, 2, 3)], (0, 0, 0)); g2 = lambda w, z: A.at(u + e * .03, z, w)
        for w in (-.72, .72):
            M.ball('glow', g2(w, .95), (.09, .09, .09), (1., .95, .85) if e > 0 else (.8, .05, .03), 8, 5, (0, 22. if e > 0 else 6., .5))
        q = [g(-.5, 2.66), g(.5, 2.66), g(.5, 2.86), g(-.5, 2.86)]; M.add('glow', q if e > 0 else q[::-1], [(0, 1, 2, 3)], (1., .62, .2), None, (0, 4., .5))
    doors = (-2.5, 2.5)
    for w in (1, -1):
        G = Frame(A.at(0, 0, 0)[:2], A.t if w > 0 else tuple(-v for v in A.t), A.n if w > 0 else tuple(-v for v in A.n), RAIL + .05); e = W + .0
        M.quad('glass', G.at(-L + .4, 1.28, e - .02), G.at(L - .4, 1.28, e - .02), G.at(L - .4, 2.35, e - .05), G.at(-L + .4, 2.35, e - .05), (.75, .82, .82))
        for u in (-L + .3, -4.4, -3.35, -1.65, -.55, .55, 1.65, 3.35, 4.4, L - .3):
            M.box('carpaint', G, u - .11, u + .11, 1.24, 2.4, e - .08, e + .005, '#22282a')
        for u in doors:
            for k in (-.85, 0, .85):
                M.box('matte', G, u - .02 + k, u + .02 + k, .6, 2.45, e - .06, e + .012, '#2b3133')
            for k in (-.42, .42):
                M.box('carpaint', G, u + k - .36, u + k + .36, .6, 1.28, e - .06, e + .008, '#c9cdcc')
        write(M, G, 'PEOPLE MOVER', 0, .92, .24, e + .02, white, mat='iron', thick=.01)
        M.box('matte', G, -L + 1., L - 1., .0, .42, .4, 1., '#1e2122', 'd'); M.box('iron', G, -.9, .9, 1.38 + 1.75, 1.38 + 1.95, -.05, .75, '#c3c8c8', 'd')
    M.quad('room', A.at(-L + .4, .62, W - .1), A.at(L - .4, .62, W - .1), A.at(L - .4, .62, -W + .1), A.at(-L + .4, .62, -W + .1), '#6d7274', [(.7, .7)] * 4, lit); M.quad('room', A.at(-L + .4, 2.62, -W + .1), A.at(L - .4, 2.62, -W + .1), A.at(L - .4, 2.62, W - .1), A.at(-L + .4, 2.62, W - .1), '#e6e6e0', [(.7, .9)] * 4, lit)
    M.box('glow', A, -L + .8, L - .8, 2.52, 2.58, -.1, .1, (.95, .97, 1.), 't', (no, 16., .8))
    for q, u in enumerate((-5.2, -4., -1.1, 0., 1.1, 4., 5.2)):
        for w in (1, -1):
            M.box('room', A, u - .42, u + .42, .62, 1.05, w * .95 - .2, w * .95 + .2, '#2f6f8f', 'd', lit); M.box('room', A, u - .42, u + .42, 1.05, 1.5, w * 1.12 - .04, w * 1.12 + .04, '#2f6f8f', 'd', lit)
            if rnd('rider', i, q, w) < .5:
                px, py, _ = A.at(u, 0, w * .92); person(M, px, py, math.atan2(-A.n[1] * w, -A.n[0] * w), sit=1, z=RAIL + .62, top=pick(['#b8452f', '#33506e', '#d9c8a8', '#4a5f45', '#6b3f5a'], rnd('rt', i, q, w)), legs='#262a30', skin=pick(SKIN, rnd('rs', i, q, w)), hair=pick(HAIR, rnd('rh', i, q, w)), m='room')
    for u in (-4.3, 4.3):                                  # wheels
        for w in (-.72, .72):
            for k in (-.65, .65):
                M.tube('iron', A.at(u + k, .3, w - .06), A.at(u + k, .3, w + .06), .33, .33, '#3b3f41', 14)
