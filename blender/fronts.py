"""What fronts are made of: windows with rooms behind them, arches, mouldings, shopfronts, roofs, letters. From Capitol Park."""
import math

import bpy

from kit import Frame, ccw, inside, lin, pick, rnd, shade, stand, wall

WARM = ['#ffd9a8', '#ffe2bd', '#ffcf94', '#ffe9cf', '#ffc98a', '#f7dcc0']
WALLS = ['#d8c3a0', '#cdb08a', '#b98d68', '#c9b79c', '#d9cbb2', '#a9795a', '#b7ab8c', '#9aa38a', '#8f9ba3', '#c08a6a']
CLOTH = ['#8d3a2c', '#33506a', '#4f6a4c', '#c79a4a', '#5a4032', '#2f3238', '#a8674a']
SPILL = []          # light that falls out of shop doors: (x, y, z, nx, ny, width, strength)
SMALL = []          # wall lamps, neon, bulbs: (x, y, z, strength, color)


def edges(pts):
    p = ccw(pts)
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]
        if math.hypot(b[0] - a[0], b[1] - a[1]) > .05:
            yield (*wall(a, b), a, b)


# ---------------------------------------------------------------- windows and the rooms behind them
SIGNS = []          # every lit sign: its text and the four corners of its letters
ROOMS, NUMBER = [], {}      # every room behind a window, for the live painting; and which number each one has


def forget():
    """Start a new scene: no lights, signs or rooms yet."""
    for q in (SPILL, SMALL, SIGNS, ROOMS, NUMBER):
        q.clear()


def number(M, F, u, z, w, seed, shop, **more):
    if seed not in NUMBER:
        ROOMS.append(dict(at=[round(float(q), 1) for q in F.at(u, z, w)], where=M.obj.split('/')[-1], shop=bool(shop), seed=seed, **more)); NUMBER[seed] = len(ROOMS)
    return float(NUMBER[seed])


def sign_number(M, F, u, z, w, text):
    """A lit sign is numbered like a room, so the live painting can switch it off when its place closes."""
    n = 0
    while f'{M.obj}-{text}-{n}' in NUMBER:
        n += 1
    return number(M, F, u, z, w, f'{M.obj}-{text}-{n}', False, kind='sign', text=text, on=True)


def claim(M, F, u, z, w):
    """Every bulb of this place that has no number yet goes dark with the place."""
    d = M.g[M.obj, 'glow']; no = sign_number(M, F, u, z, w, 'bulbs'); d['a'] = [a if a[0] > .5 else (no, *a[1:]) for a in d['a']]


def room(M, F, u0, u1, z0, z1, w, seed, shop=False, always=None, kind='home'):
    """What you see through a window: walls, a ceiling light, a few things."""
    if kind == 'office':
        return office(M, F, u0 + .03, u1 - .03, z0 + .02, z1 - .02, w, seed, always)
    e = .4 if shop else .03; u0, u1, z0, z1 = u0 + e, u1 - e, z0 + .02, z1 - .02
    D = 7.5 if shop else 3.6 + 1.6 * rnd(seed, 'D')
    lit = 1. if shop else (rnd(seed, 'on') < .46 if always is None else always)
    k = (.32 + .75 * rnd(seed, 'k')) if shop else (.4 + 1.25 * rnd(seed, 'k') ** 1.5) * (1 if lit else -1); no = number(M, F, (u0 + u1) / 2, (z0 + z1) / 2, w, seed, shop); ROOMS[int(no) - 1]['on'] = bool(lit)
    warm = (1., .97, .92)
    base = lin(pick(WALLS, rnd(seed, 'c')))
    tint = lambda c, q=1.: tuple(a * b * q for a, b in zip(lin(c), warm))
    P, a, b = F.at, w, w - D
    R = lambda v, c, uv: M.add('room', v, [(0, 1, 2, 3)], c, uv, (rnd(seed), k, no))
    l, r = .35 + .65 * rnd(seed, 'l'), .35 + .65 * rnd(seed, 'r')
    R([P(u0, z0, b), P(u1, z0, b), P(u1, z1, b), P(u0, z1, b)], tint(base), [(l, .1), (r, .1), (r, 1), (l, 1)])
    R([P(u0, z0, a), P(u0, z0, b), P(u0, z1, b), P(u0, z1, a)], tint(base, .85), [(.35, .1), (l, .1), (l, 1), (.35, 1)])
    R([P(u1, z0, b), P(u1, z0, a), P(u1, z1, a), P(u1, z1, b)], tint(base, .85), [(r, .1), (.35, .1), (.35, 1), (r, 1)])
    R([P(u0, z1, a), P(u0, z1, b), P(u1, z1, b), P(u1, z1, a)], tint('#efe6d6', .9), [(.5, .8), (l, .9), (r, .9), (.5, .8)])
    R([P(u0, z0, b), P(u0, z0, a), P(u1, z0, a), P(u1, z0, b)], tint(pick(['#6b4a32', '#7d5a3e', '#5a4a40', '#87735c'], rnd(seed, 'f'))), [(l, .7), (.6, .5), (.6, .5), (r, .7)])
    wd = u1 - u0
    aux = (rnd(seed), k, no); on = 1 if lit else -1
    if shop:
        n = max(2, int(wd / 1.7))
        for i in range(n):                              # pendant lamps over tables and counters
            for j, q in enumerate((1.5, 3.6)):
                u = u0 + wd * (i + .5) / n
                M.ball('glow', P(u, z1 - .9, w - q), .11, (1., .74, .42), 8, 5, (no, 26., .4))
                M.box('room', F, u - .42, u + .42, z0 + .7, z0 + .77, w - q - .4, w - q + .4, tint('#8a5c3a'), aux=aux)
                for s in (-.62, .62):
                    if rnd(seed, i, j, s) < .7:
                        M.box('room', F, u + s - .17, u + s + .17, z0, z0 + (1.22 if rnd(seed, i, j, s, 'p') < .45 else .88), w - q - .2, w - q + .15, tint(pick(CLOTH, rnd(seed, i, j, s, 'c')), .8), aux=aux)
        M.box('room', F, u0 + .3, u1 - .3, z0 + .9, z1 - .8, b + .02, b + .35, tint('#6a4630', .8), aux=aux)
        for i in range(int(wd / .28)):
            for q in range(3):
                if rnd(seed, i, q, 'b') < .8:
                    M.box('room', F, u0 + .4 + i * .28, u0 + .56 + i * .28, z0 + 1.2 + q * .45, z0 + 1.5 + q * .45, b + .36, b + .42, tint(pick(['#d8a24a', '#7a9a5a', '#c9d2cf', '#a8412f'], rnd(seed, i, q)), 1.4), aux=aux)
        return
    if True:
        u = u0 + wd * (.25 + .5 * rnd(seed, 'u'))
        if rnd(seed, 'kind') < .6:
            M.ball('glow', P(u, z1 - .5, w - D * .45), .15, (1., .76, .46), 8, 5, (no, 24. * on, 0))
        else:
            M.tube('glow', P(u, z0 + 1.25, b + .5), P(u, z0 + 1.55, b + .5), .24, .15, (1., .7, .38), 10, True, (no, 14. * on, 0))
    s = rnd(seed, 'side')
    M.box('room', F, u0 + .05 + s * .8, min(u1 - .05, u0 + .05 + s * .8 + 1.7), z0, z0 + .78, b + .2, b + 1.05, tint(pick(CLOTH, rnd(seed, 'sofa'))), aux=aux)
    if rnd(seed, 'pic') < .7:
        c = u0 + wd * (.35 + .4 * rnd(seed, 'pu'))
        M.box('room', F, c - .4, c + .4, z0 + 1.35, z0 + 1.95, b + .01, b + .04, tint(pick(CLOTH + ['#e5dccb'], rnd(seed, 'pc')), 1.2), aux=aux)
    if rnd(seed, 'plant') < .3:
        M.ball('room', P(u1 - .5, z0 + 1.1, w - .7), (.28, .28, .42), tint('#4a6b3a'), 8, 5, aux)


def office(M, F, u0, u1, z0, z1, w, seed, always=None, D=8., open=''):
    """A floor of desks: ceiling panels in rows, screens, chairs, a plant. open: 'l' or 'r', an end without a wall. Returns its room number."""
    lit = rnd(seed, 'on') < .5 if always is None else always; on = 1 if lit else -1; no = number(M, F, (u0 + u1) / 2, (z0 + z1) / 2, w, seed, False); ROOMS[int(no) - 1].update(on=bool(lit), office=True)
    k, P, b, wd = (.4 + .35 * rnd(seed, 'k')) * on, F.at, w - D, u1 - u0; aux = (.3 + .5 * rnd(seed, 'warm'), k, no)
    R = lambda v, c, uv: M.add('room', v, [(0, 1, 2, 3)], c, uv, aux); back = pick(['#d9d6cc', '#cfd3d2', '#b9c4c0', '#c9b79c', '#7d9a8a'], rnd(seed, 'c'))
    R([P(u0, z0, b), P(u1, z0, b), P(u1, z1, b), P(u0, z1, b)], back, [(.5, .3), (.5, .3), (.5, 1), (.5, 1)])
    if 'l' not in open:
        R([P(u0, z0, w), P(u0, z0, b), P(u0, z1, b), P(u0, z1, w)], shade(back, .85), [(.35, .3), (.5, .3), (.5, 1), (.35, 1)])
    if 'r' not in open:
        R([P(u1, z0, b), P(u1, z0, w), P(u1, z1, w), P(u1, z1, b)], shade(back, .85), [(.5, .3), (.35, .3), (.35, 1), (.5, 1)])
    R([P(u0, z1, w), P(u0, z1, b), P(u1, z1, b), P(u1, z1, w)], '#c9c9c4', [(.5, .8)] * 4); R([P(u0, z0, b), P(u0, z0, w), P(u1, z0, w), P(u1, z0, b)], '#5b5f62', [(.5, .6)] * 4)
    for q in [v for v in (1.1, 3.1, 5.1, 7.1) if v < D - .3]:
        for i in range(max(1, int(wd / 2.2))):
            u = u0 + wd * (i + .5) / max(1, int(wd / 2.2)); M.box('glow', F, u - .6, u + .6, z1 - .16, z1 - .11, w - q - .09, w - q + .09, (1., .85, .62), 't', (no, 5. * on, .1))
    for q in [v for v in (1.5, 3.9) if v < D - 1]:
        for i in range(max(1, int(wd / 1.5))):
            u = u0 + wd * (i + .5) / max(1, int(wd / 1.5))
            if rnd(seed, q, i) < .85:
                M.box('room', F, u - .7, u + .7, z0 + .7, z0 + .75, w - q - .35, w - q + .35, '#d8cfc0', aux=aux); M.box('room', F, u - .28, u + .28, z0 + .9, z0 + 1.24, w - q - .06, w - q - .02, '#20262c', aux=aux)
                M.quad('glow', P(u - .26, z0 + .92, w - q - .015), P(u + .26, z0 + .92, w - q - .015), P(u + .26, z0 + 1.22, w - q - .015), P(u - .26, z0 + 1.22, w - q - .015), pick([(.75, .85, 1.), (.9, .95, 1.), (.55, .75, .95)], rnd(seed, i, q, 's')), None, (no, 1.6 * on, .1))
                M.box('room', F, u - .22, u + .22, z0 + .45, z0 + 1., w - q + .45, w - q + .52, pick(CLOTH, rnd(seed, i, q, 'h')), aux=aux)
    if rnd(seed, 'plant') < .4:
        M.ball('room', P(u1 - .45, z0 + 1.2, w - .8), (.3, .3, .5), '#4a6b3a', 8, 5, aux)
    return no


def blind(M, F, u0, u1, z0, z1, w, col, no, on=None):
    """A roller shade: pale by day, and lit through from behind when the room behind it is on."""
    on = ROOMS[int(no) - 1]['on'] if on is None else on; M.quad('glow', F.at(u0, z0, w), F.at(u1, z0, w), F.at(u1, z1, w), F.at(u0, z1, w), col, None, (no, .5 if on else -.5, 1.1))


def store(M, F, u0, u1, z0, z1, w, seed, D, goods='bags', back='#cdb79a'):
    """A shop inside: shelves with a line of light under each, bags or bottles on them, and somebody made of plaster in the window."""
    P, b, wd = F.at, w - D, u1 - u0; no = number(M, F, (u0 + u1) / 2, 2., w, seed, True); aux = (.45, .85, no); k = (.45, .55, no)
    R = lambda v, c, uv, a=k: M.add('room', v, [(0, 1, 2, 3)], c, uv, a)
    R([P(u0, z0, b), P(u1, z0, b), P(u1, z1, b), P(u0, z1, b)], back, [(.6, .2), (.6, .2), (.6, 1), (.6, 1)]); R([P(u0, z0, b), P(u0, z0, w), P(u1, z0, w), P(u1, z0, b)], '#8d8174', [(.7, .7)] * 4)
    R([P(u0, z1, w), P(u0, z1, b), P(u1, z1, b), P(u1, z1, w)], '#e6dccb', [(.6, .9)] * 4)
    for u, e in ((u0, 1), (u1, -1)):
        v = [P(u, z0, w), P(u, z0, b), P(u, z1, b), P(u, z1, w)]; R(v if e > 0 else v[::-1], '#c2ab8d', [(.5, .5)] * 4)
    n = max(1, int(wd / 2.4))
    for i in range(n):
        a, e = u0 + wd * i / n + .15, u0 + wd * (i + 1) / n - .15
        for q in range(4):
            z = .75 + q * .62; M.box('room', F, a, e, z, z + .04, b + .02, b + .42, '#8a6a48', aux=aux); M.box('glow', F, a, e, z - .03, z, b + .36, b + .4, (1., .8, .55), 'bt', (no, 14., .3))
            for j in range(int((e - a) / .16) if goods == 'bottles' else 0):
                if rnd(seed, i, q, j) < .8:
                    u = a + .1 + j * .16; h = .12 + .12 * rnd(seed, i, q, j, 'h'); M.box('room', F, u - .04, u + .04, z + .04, z + .04 + h, b + .2, b + .28, pick(['#e8dcc0', '#b98a4c', '#6a4a2a', '#dfe3df', '#8a5a34'], rnd(seed, i, q, j, 'c')), aux=aux)
            for j in range(int((e - a) / .42) if goods == 'bags' else 0):
                if rnd(seed, i, q, j) < .72:
                    s = .09 + .07 * rnd(seed, i, q, j, 's'); u = a + .22 + j * .42; M.box('room', F, u - s, u + s, z + .04, z + .04 + s * 1.8, b + .12, b + .32, pick(['#6b1f22', '#22302a', '#c69a62', '#e3d8c4', '#2a2523', '#8a4a2c'], rnd(seed, i, q, j, 'c')), aux=aux)
        u = (a + e) / 2 + (rnd(seed, i, 'm') - .5) * .8; M.ball('glow', P(u, z1 - .35, w - 1.6), .09, (1., .74, .46), 8, 5, (no, 30., .3))
        if goods != 'bags':
            continue
        M.tube('room', P(u, .95, w - .75), P(u, 1.52, w - .75), .16, .21, pick(['#0f6a4c', '#b43a32', '#d8c9ad', '#26303c', '#c98fa0'], rnd(seed, i, 'd')), 8, aux=aux); M.tube('room', P(u, z0, w - .75), P(u, .95, w - .75), .12, .2, '#3a332c', 8, aux=aux); M.ball('room', P(u, 1.72, w - .75), (.09, .09, .13), '#e8dfd0', 8, 6, aux)


def write(M, F, text, u, z, size, w, col, glow=0., day=.0, mat='glow', thick=.06, slant=0., squeeze=1.):
    """A sign: capitals as tall as `size`, centred on u, standing off the wall at w. glow is its strength at night."""
    c = bpy.data.curves.new('sign', 'FONT'); c.body, c.size, c.extrude, c.resolution_u, c.shear = text, 1., 0., 3, slant
    o = bpy.data.objects.new('sign', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); c2 = bpy.data.curves.new('H', 'FONT'); c2.body = 'H'; o2 = bpy.data.objects.new('H', c2); bpy.context.scene.collection.objects.link(o2); bpy.context.view_layer.update()
    k = size / o2.dimensions.y; V = [(v.co.x, v.co.y) for v in me.vertices]; mid = (min(v[0] for v in V) + max(v[0] for v in V)) / 2; at = lambda v, q: F.at(u + (v[0] - mid) * k * squeeze, z + v[1] * k, q)
    faces, no = [tuple(f.vertices) for f in me.polygons], sign_number(M, F, u, z + size / 2, w + thick, text) if mat == 'glow' and glow >= .5 else 0.; aux = (no, glow, day); n = {}
    for f in faces:                                     # the outer edges are the ones only one face uses
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]; n[(a, b)] = n.get((a, b), 0) + 1
    M.add(mat, [at(v, w + thick) for v in V], faces, col, aux=aux); side = [(a, b) for a, b in n if (b, a) not in n]; m = len(V)
    M.add(mat, [at(v, w) for v in V] + [at(v, w + thick) for v in V], [(a, b, b + m, a + m) for a, b in side], shade(col, .7), aux=(no, glow * .4, day))
    e.to_mesh_clear(); wide = (max(v[0] for v in V) - min(v[0] for v in V)) * k * squeeze
    if mat == 'glow' and glow >= .5:
        SIGNS.append(dict(text=text, where=M.obj, color=[round(float(q), 3) for q in lin(col)], at=[[round(float(q), 2) for q in F.at(u + a * wide / 2, z + b * size, w + thick)] for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1))]))
    for q in (o, o2):
        d = q.data; bpy.data.objects.remove(q); bpy.data.curves.remove(d)
    return wide


def window(M, F, u0, u1, z0, z1, w=-.26, frame='#1f2322', lights=2, sash=.52, seed='', rm=None, lod=0, shop=False, bars=.045, always=None, kind='home', glazing='glass'):
    """Frame, panes that each lean a hair differently, blinds, and a room."""
    q = .06
    if lod:
        on = (rnd(seed, 'on') < (.2 if lod > 1 else .36) if always is None else always)
        M.quad('glassfar', F.at(u0, z0, w), F.at(u1, z0, w), F.at(u1, z1, w), F.at(u0, z1, w), pick(WARM, rnd(seed, 'w')), None, (rnd(seed), (.12 + .75 * rnd(seed, 'k') ** 2) * (1 if on else -1), 0))
        if rnd(seed, 'bl') < .45:
            h = (z1 - z0) * (.2 + .5 * rnd(seed, 'bh'))
            M.quad('paint', F.at(u0, z1 - h, w + .01), F.at(u1, z1 - h, w + .01), F.at(u1, z1, w + .01), F.at(u0, z1, w + .01), '#a8a290')
        if lod < 2:
            m = (u0 + u1) / 2
            M.box('iron', F, m - .03, m + .03, z0, z1, w, w + .05, frame, 'bdt')
            M.box('iron', F, u0, u1, z0 + (z1 - z0) * sash - .03, z0 + (z1 - z0) * sash + .03, w, w + .05, frame, 'bs')
        return
    for a, b, c, d in ((u0, u1, z1 - q, z1), (u0, u1, z0, z0 + q)):
        M.box('iron', F, a, b, c, d, w - .02, w + .08, frame, 'bs')
    n = lights
    for i in range(n + 1):
        x = u0 + (u1 - u0) * i / n
        M.box('iron', F, max(u0, x - bars), min(u1, x + bars), z0, z1, w - .02, w + .07, frame, 'btd')
    zm = z0 + (z1 - z0) * sash if sash else z1
    if sash:
        M.box('iron', F, u0, u1, zm - .035, zm + .035, w - .02, w + .075, frame, 'bs')
    for i in range(n):
        a, b = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
        for j, (c, d) in enumerate(((z0, zm), (zm, z1))):
            if d - c < .05:
                continue
            t = [(rnd(seed, i, j, e) - .5) * .011 * max(1., b - a) for e in 'xyz']
            M.quad(glazing, F.at(a, c, w + t[0]), F.at(b, c, w - t[0]), F.at(b, d, w - t[0] + t[1]), F.at(a, d, w + t[0] + t[1]), (1, 1, 1))
    if rm is False:                                     # the caller builds one room behind several windows
        return
    r = rnd(seed, 'blind'); no = (number(M, F, (u0 + u1) / 2, (z0 + z1) / 2, w, seed, shop), 0., 0.); lit = shop or (rnd(seed, 'on') < (.5 if kind == 'office' else .46) if always is None else always)
    if kind == 'office':
        r += .32
    if not shop and r < .5:
        for i in range(n):
            a, b = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
            h = (z1 - z0) * (.12 + .62 * rnd(seed, 'bh', i if rnd(seed, 'same') < .3 else 0))
            blind(M, F, a, b, z1 - h, z1, w - .1, pick(['#d9d2c0', '#cfc6b2', '#e2ddd0', '#b8ad98'], rnd(seed, 'bc')), no[0], lit)
    elif not shop and kind != 'office' and r < .72:
        c = pick(['#b9a98a', '#8d9aa0', '#a8604a', '#d8d0c0'], rnd(seed, 'cc')); g = (u1 - u0) * (.12 + .14 * rnd(seed, 'cw'))
        for a, b in ((u0, u0 + g), (u1 - g, u1)):
            M.quad('cloth', F.at(a, z0, w - .14), F.at(b, z0, w - .14), F.at(b, z1, w - .14), F.at(a, z1, w - .14), c, None, no)
    ru0, ru1, rz0, rz1 = rm or (u0 - .3, u1 + .3, z0 - .8, z1 + .35)
    room(M, F, ru0, ru1, rz0, rz1, w - .16, seed, shop, always, kind)


def arch(M, mat, F, u0, u1, z0, z1, r0, r1, sp, w, col, deep=.45, flat=1., K=14):
    """Wall with a round-headed opening cut in it, and the thickness of the opening."""
    P, c, r = F.at, (r0 + r1) / 2, (r1 - r0) / 2
    q = lambda a, b, d, e: M.quad(mat, P(a[0], a[1], w), P(b[0], b[1], w), P(d[0], d[1], w), P(e[0], e[1], w), col, (a, b, d, e))
    q((u0, z0), (r0, z0), (r0, z1), (u0, z1)); q((r1, z0), (u1, z0), (u1, z1), (r1, z1))
    e = lambda i: (c - math.cos(math.pi * i / K) * r, sp + math.sin(math.pi * i / K) * r * flat)
    for i in range(K):
        a, b = e(i), e(i + 1)
        q(a, b, (b[0], z1), (a[0], z1))
        M.quad(mat, P(a[0], a[1], w - deep), P(b[0], b[1], w - deep), P(b[0], b[1], w), P(a[0], a[1], w), shade(col, .9), ((a[0], 0), (b[0], 0), (b[0], deep), (a[0], deep)))
    for x, s in ((r0, 1), (r1, -1)):
        v = [P(x, z0, w), P(x, z0, w - deep), P(x, sp, w - deep), P(x, sp, w)]
        M.quad(mat, *(v if s > 0 else v[::-1]), shade(col, .95), ((0, z0), (deep, z0), (deep, sp), (0, sp)))


def moulding(M, mat, F, l, z, h, out, col, teeth=.75, wrap=0.):
    """A cornice: bed, dentils or brackets, crown."""
    c = lin(col)
    M.box(mat, F, -.05, l + .05, z, z + h * .18, 0, out * .25, c, 'b')
    M.box(mat, F, 0, l, z + h * .18, z + h * .62, 0, out * .16, shade(c, .97), 'b')
    M.box(mat, F, -out * wrap * .7, l + out * wrap * .7, z + h * .62, z + h * .8, 0, out * .82, c, 'b')
    M.box(mat, F, -out * wrap * .85, l + out * wrap * .85, z + h * .8, z + h * .9, 0, out * .92, shade(c, 1.03), 'b')
    M.box(mat, F, -out * wrap, l + out * wrap, z + h * .9, z + h, 0, out, shade(c, 1.05), 'b')
    n = max(1, round(l / teeth))
    for i in range(n):
        x = (i + .5) * l / n
        M.box(mat, F, x - teeth * .17, x + teeth * .17, z + h * .22, z + h * .62, 0, out * .6, c, 'b')


def shopfront(M, F, l, base, s, seed, lod=0):
    n = max(1, round(l / s.get('shop', 5))); bw = l / n
    mat, stone, dark = s.get('bmat', 'stone'), s.get('stone', '#b9a98c'), s.get('front', '#1b1c1c')
    for i in range(n):
        a, b, sd = i * bw, (i + 1) * bw, f'{seed}-g{i}'
        M.box(mat, F, a, a + .4, 0, base, -.5, .14, stone, 'bd'); M.box(mat, F, b - .4, b, 0, base, -.5, .14, stone, 'bd')
        M.box('iron', F, a + .4, b - .4, base - 1.15, base, -.5, .05, dark, 'bs'); M.box('iron', F, a + .4, b - .4, 0, .42, -.5, -.02, dark, 'bs')
        window(M, F, a + .4, b - .4, .42, base - 1.15, -.24, '#151718', 3, .76, sd, (a, b, 0, base - .5), 1 if lod else 0, True)
        if s.get('awn') and rnd(sd, 'aw') < .75:
            awning(M, F, a + .45, b - .45, base - 1.95, base - 1.1, 1.5, s['awn'])
        if not lod:
            x, y, z = F.at(a + bw / 2, 2.5, .5); SPILL.append((x, y, z, F.n[0], F.n[1], bw * .7, 1.))


def awning(M, F, u0, u1, z0, z1, out, col, stripe=None):
    P, n = F.at, max(2, int((u1 - u0) / .32)) if stripe else 1
    for i in range(n):
        a, b = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
        c = stripe if stripe and i % 2 else col
        M.quad('cloth', P(a, z0, out), P(b, z0, out), P(b, z1, .06), P(a, z1, .06), c)
        M.quad('cloth', P(a, z0 - .26, out), P(b, z0 - .26, out), P(b, z0, out), P(a, z0, out), c)
    for u in (u0, u1):
        M.add('cloth', [P(u, z0, .06), P(u, z0, out), P(u, z1, .06)], [(0, 1, 2)], shade(col, .85))


def facade(M, F, l, H, s, seed, lod=0):
    """A whole front from a short description."""
    n = max(1, round(l / s.get('bay', 4))); bw, pw, pr = l / n, s.get('pier', 1.), s.get('proj', .16)
    base, crown = s.get('base', 5.), s.get('crown', 1.6); top = H - crown
    if top - base < 2.4:                                # a one-storey shop
        c = lin(s['c']); shopfront(M, F, l, base - .35, s, seed, lod); M.box(s.get('mat', 'brick'), F, 0, l, base - .35, top + .02, -.45, .1, c, 'b')
        moulding(M, s.get('trim', 'stone'), F, l, top, crown, s.get('over', .4), s.get('stone', '#b9a98c')); return
    fl = max(1, round((top - base) / s.get('floor', 3.7))); fh = (top - base) / fl
    mat, col, sp, stone, tr = s.get('mat', 'brick'), lin(s['c']), lin(s.get('sp', s['c'])), lin(s.get('stone', '#b9a98c')), s.get('trim', 'stone')
    for i in range(n + 1):
        x = i * bw; M.box(mat, F, x - pw / 2 if i else 0, x + pw / 2 if i < n else l, base, H - .15, -.45, pr, col, 'bd')
    for k in range(fl):
        z, last = base + k * fh, k == fl - 1; sill, head = s.get('sill', .85), s.get('head', .5)
        if last and s.get('attic'):
            sill, head = fh * .42, fh * .18
        ar = s.get('arched') and k == fl - 1 - s.get('attic', 0)
        for i in range(n):
            a, b = i * bw + pw / 2, (i + 1) * bw - pw / 2; w0, w1 = z + sill, z + fh - head
            if b - a < .3:
                continue
            M.box(mat, F, a, b, z - (head if k else 0), w0, -.45, 0, sp, 'bs')
            if last:
                M.box(mat, F, a, b, w1, top + .1, -.45, 0, sp, 'bs')
            M.box(tr, F, a - .06, b + .06, w0 - .14, w0, -.3, .1, stone, 'b')
            if s.get('lintel'):
                M.box(tr, F, a - .1, b + .1, w1, w1 + .24, -.3, .05, stone, 'b')
            g = [(a, b)]
            if s.get('pair') and b - a > 2.:
                m, h = (a + b) / 2, s['pair'] / 2; g = [(a, m - h), (m + h, b)]; M.box(mat, F, m - h, m + h, w0, w1, -.45, 0, sp, 'btd')
            for j, (c, d) in enumerate(g):
                sd = f'{seed}-{k}-{i}-{j}'
                if ar:
                    arch(M, mat, F, c, d, w0, w1 + .02, c + .02, d - .02, w1 - (d - c) / 2 * s['arched'], 0, sp, .26, s['arched'])
                window(M, F, c, d, w0, w1, -.26, s.get('frame', '#23272a'), s.get('lights', 2), s.get('sash', .52), sd, (c - .3, d + .3, z, z + fh - .3), lod)
    for q in s.get('belt', ()):
        z = base + fh * q; M.box(tr, F, 0, l, z - .2, z + .16, 0, pr + .14, stone, 'b')
    M.box(tr, F, 0, l, base - .35, base + .05, 0, pr + .16, stone, 'b')
    if s.get('plainbase'):
        M.box(mat, F, 0, l, 0, base - .3, -.45, 0, sp, 'bd')
    elif s.get('arches'):
        arcade(M, F, l, base - .35, s, seed)
    else:
        shopfront(M, F, l, base - .35, s, seed, lod)
    if crown:
        M.box(mat, F, 0, l, top, H, -.45, 0, sp, 'bds')
        moulding(M, tr, F, l, top, crown, s.get('over', .7), s.get('cor', s.get('stone', '#b9a98c')), s.get('teeth', .75))


def arcade(M, F, l, base, s, seed):
    n = max(1, round(l / s.get('shop', 5))); bw = l / n; stone = lin(s.get('stone', '#b9a98c'))
    for i in range(n):
        a, b, r = i * bw, (i + 1) * bw, (bw - 1.5) / 2
        arch(M, 'stone', F, a, b, 0, base, a + .75, b - .75, base - .8 - r, .18, stone, .55)
        window(M, F, a + .7, b - .7, .4, base - .6, -.34, '#151718', 4, .5, f'{seed}-a{i}', (a, b, 0, base - .3), 0, True)
        M.box('iron', F, a + .7, b - .7, 0, .42, -.4, -.12, '#191b1b', 'b')
        x, y, z = F.at((a + b) / 2, 3., .6); SPILL.append((x, y, z, F.n[0], F.n[1], bw * .7, 1.1))


def blank(M, F, l, H, col, seed, some=0., mat='brick', z0=0., lod=1, u0=0.):
    M.quad(mat, F.at(u0, z0), F.at(l, z0), F.at(l, H), F.at(u0, H), col, ((u0, z0), (l, z0), (l, H), (u0, H)))
    if some:
        z = max(5.5, z0 + 1)
        while z < H - 3:
            u = u0 + 1.8
            while u < l - 2:
                if rnd(seed, round(z, 1), round(u, 1)) < some:
                    small_window(M, F, u, z, 1.1, 1.85, f'{seed}{z:.0f}{u:.0f}', lod)
                u += 3.1
            z += 3.6


def small_window(M, F, u, z, w, h, seed, lod=1, frame='#2c2a27', sill='#a3957c'):
    """A sash window set in a plain wall: dark reveal, sill, lintel."""
    M.box('matte', F, u - .02, u + w + .02, z - .02, z + h + .02, 0, .012, '#1a1714', 'bds')
    window(M, F, u, u + w, z, z + h, .03, frame, 2 if w > .9 else 1, .5, seed, None, max(1, lod))
    M.box('stone', F, u - .12, u + w + .12, z - .14, z, 0, .13, sill, 'b'); M.box('stone', F, u - .1, u + w + .1, z + h, z + h + .18, 0, .06, sill, 'b')


# ---------------------------------------------------------------- ornament
def sweep(M, mat, path, profile, col, caps=True):
    """Drag a cross-section along a line on the ground. profile: (out from the wall, height), bottom to top. The wall faces right of the way we walk."""
    n = []
    for a, b in zip(path, path[1:]):
        l = math.dist(a, b); n.append(((b[1] - a[1]) / l, -(b[0] - a[0]) / l))
    P, s = [], 0.
    for i, p in enumerate(path):
        a, b = n[max(0, i - 1)], n[min(len(n) - 1, i)]; k = 1 + a[0] * b[0] + a[1] * b[1]; m = ((a[0] + b[0]) / k, (a[1] + b[1]) / k)      # a corner reaches out further
        s += math.dist(path[i - 1], p) if i else 0; P.append((s, [(p[0] + m[0] * w, p[1] + m[1] * w, z) for w, z in profile]))
    d = [0.]
    for a, b in zip(profile, profile[1:]):
        d.append(d[-1] + math.dist(a, b))
    d = [profile[0][1] + v for v in d]
    for (s0, A), (s1, B) in zip(P, P[1:]):
        for j in range(len(profile) - 1):
            M.quad(mat, A[j], B[j], B[j + 1], A[j + 1], col, ((s0, d[j]), (s1, d[j]), (s1, d[j + 1]), (s0, d[j + 1])))
    if caps:
        k = tuple(range(len(profile))); M.add(mat, P[0][1], [k[::-1]], col); M.add(mat, P[-1][1], [k], col)


def along(path, step):
    """Frames spaced evenly along a line, each centred on its own spot; and the spacing."""
    L = sum(math.dist(a, b) for a, b in zip(path, path[1:])); n = max(1, round(L / step)); at = [(i + .5) * L / n for i in range(n)]; s, out = 0., []
    for a, b in zip(path, path[1:]):
        l = math.dist(a, b); F, _ = wall(a, b)
        while at and at[0] <= s + l + 1e-9:
            out.append(Frame(F.at(at.pop(0) - s, 0)[:2], F.t, F.n))
        s += l
    return out, L / n


def stud(M, mat, F, u, z, w, r, col, h=None):
    """A bead: a small pyramid, which is all a bead is from across the street."""
    P = F.at; M.add(mat, [P(u - r, z, w), P(u, z - r, w), P(u + r, z, w), P(u, z + r, w), P(u, z, w + (h or r))], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], col)


def pierced(M, mat, F, u0, u1, z0, z1, holes, w0, w1, col):
    """A wall with openings, all in one row: holes are (left, right, bottom, top)."""
    u = u0
    for a, b, c, d in sorted(holes):
        M.box(mat, F, u, a, z0, z1, w0, w1, col, 'bd'); M.box(mat, F, a, b, z0, c, w0, w1, col, 'bs'); M.box(mat, F, a, b, d, z1, w0, w1, col, 'bs'); u = b
    M.box(mat, F, u, u1, z0, z1, w0, w1, col, 'bd')


def inset(pts, d):
    """An anticlockwise outline pulled in by d."""
    p, out = ccw(pts), []
    for i in range(len(p)):
        a, b = wall(p[i - 1], p[i])[0].n, wall(p[i], p[(i + 1) % len(p)])[0].n; k = 1 + a[0] * b[0] + a[1] * b[1]; out.append((p[i][0] - (a[0] + b[0]) / k * d, p[i][1] - (a[1] + b[1]) / k * d))
    return out


def front_at(F, s, w):
    """A frame facing sideways out of another, w metres out from it: for signs that hang from an arm."""
    x, y, z = F.at(0, 0, w); t, n = (F.n, tuple(-v for v in F.t)) if s > 0 else (tuple(-v for v in F.n), F.t); return Frame((x, y), t[:2], n[:2], z)


def ring(M, mat, F, c, sp, r, rise, r2, rise2, w0, w1, col, K=14):
    """A raised band that follows an arch, from one half-oval to a bigger one."""
    e = lambda i, a, b: (c - math.cos(math.pi * i / K) * a, sp + math.sin(math.pi * i / K) * b); P = F.at
    for i in range(K):
        a, b, d, f = e(i, r, rise), e(i + 1, r, rise), e(i + 1, r2, rise2), e(i, r2, rise2)
        M.quad(mat, P(*a, w1), P(*b, w1), P(*d, w1), P(*f, w1), col, (a, b, d, f)); M.quad(mat, P(*f, w1), P(*d, w1), P(*d, w0), P(*f, w0), shade(col, 1.03)); M.quad(mat, P(*a, w0), P(*b, w0), P(*b, w1), P(*a, w1), shade(col, .92))


def loft(M, mat, F, rings, col, N=12, aux=(0., 0., 0.)):
    """A body from a stack of ovals: (height, across, out, half width, half depth), bottom to top."""
    V = [F.at(u + math.cos(2 * math.pi * i / N) * a, z, w + math.sin(2 * math.pi * i / N) * b) for z, u, w, a, b in rings for i in range(N)]; n = len(rings)
    M.add(mat, V, [(j * N + (i + 1) % N, j * N + i, (j + 1) * N + i, (j + 1) * N + (i + 1) % N) for j in range(n - 1) for i in range(N)], col, aux=aux, smooth=True); M.add(mat, V, [tuple(range(N)), tuple(reversed(range((n - 1) * N, n * N)))], col, aux=aux)


def lines(M, mat, F, pts, t, w0, w1, col, o=(0., 0.), k=1.):
    """Raised strips, upright and level only: pts are the corners of one unbroken line."""
    for a, b in zip(pts, pts[1:]):
        x, y = sorted((o[0] + a[0] * k, o[0] + b[0] * k)), sorted((o[1] + a[1] * k, o[1] + b[1] * k)); M.box(mat, F, x[0] - t / 2, x[1] + t / 2, y[0] - t / 2, y[1] + t / 2, w0, w1, col, 'b')


def panel(M, mat, F, u0, u1, z0, z1, w, col, rim=.05, up=.05):
    """A raised panel: a rim, and a field inside it."""
    for a, b, c, d in ((u0, u1, z0, z0 + rim), (u0, u1, z1 - rim, z1), (u0, u0 + rim, z0 + rim, z1 - rim), (u1 - rim, u1, z0 + rim, z1 - rim)):
        M.box(mat, F, a, b, c, d, w, w + up, col, 'b')
    g = rim * 2.1; M.box(mat, F, u0 + g, u1 - g, z0 + g, z1 - g, w, w + up * .6, shade(col, 1.08), 'b')


# ---------------------------------------------------------------- roofs
def roof(M, pts, H, col, seed, busy=1., wallc='#8a7a68', coping='#a9a59a'):
    p = ccw(pts); M.poly('roof', p, H - .85, col)
    E = list(edges(p))
    for F, l, a, b in E:
        M.box('roof', F, 0, l, H - .85, H - .06, -.32, .0, shade(wallc, .9), 'df'); M.box('stone', F, -.04, l + .04, H - .06, H + .04, -.38, .06, coping, 'd')
    xs, ys = [q[0] for q in p], [q[1] for q in p]
    F0 = max(E, key=lambda e: e[1])[0]; an = math.atan2(F0.n[1], F0.n[0]); zz = H - .85
    n = round((max(xs) - min(xs)) * (max(ys) - min(ys)) / 60 * busy)
    for i in range(n):
        x, y = min(xs) + (max(xs) - min(xs)) * rnd(seed, 'x', i), min(ys) + (max(ys) - min(ys)) * rnd(seed, 'y', i)
        s = 3. if not i else .6 + rnd(seed, 's', i) * 1.2; k = rnd(seed, 'k', i)
        if not all(inside(p, x + a * s * 1.35, y + b * s * 1.35) for a in (-1, 1) for b in (-1, 1)):
            continue
        G = stand(x, y, an, zz); c = pick(['#a9acab', '#8f9492', '#b9b6ad', '#7f8583'], rnd(seed, 'c', i))
        if not i:                                       # stair and lift house
            M.box('brick', G, -2.3, 2.3, 0, 3.1, -1.7, 1.7, shade(wallc, .95), 'd'); M.box('roof', G, -2.5, 2.5, 3.1, 3.3, -1.9, 1.9, '#77736b'); M.box('iron', G, -.5, .5, 0, 2.1, 1.7, 1.74, '#3c4140', 'b')
        elif k < .42:                                   # air handler: legs, louvres, fan
            M.box('roof', G, -s * 1.1, s * 1.1, .12, .3, -s * .8, s * .8, '#55524c'); M.box('iron', G, -s, s, .3, .5 + s, -s * .7, s * .7, c, 'd')
            for q in range(int(s * 6)):
                M.box('iron', G, -s * .9, s * .9, .42 + q * .14, .47 + q * .14, s * .7, s * .7 + .03, shade(c, .5), 'b')
            M.tube('iron', G.at(0, .5 + s), G.at(0, .62 + s), s * .46, s * .46, '#2d3031', 14)
        elif k < .7:
            M.tube('iron', G.at(0, 0), G.at(0, .5 + s * .5), .13, .13, '#6d6f6f', 8); M.tube('iron', G.at(0, .5 + s * .5), G.at(0, .6 + s * .5), .24, .1, '#7d7f7f', 8)
        elif k < .86:                                   # a run of duct
            M.box('iron', G, -s * 1.9, s * 1.9, .3, .85, -.28, .28, c)
        else:                                           # skylight
            M.box('roof', G, -.8, .8, 0, .35, -.6, .6, '#8f8b82', 'd'); M.box('carglass', G, -.72, .72, .35, .4, -.52, .52, (0, 0, 0), 'd')
    if busy > .8:                                       # pipes and walking pads
        for i in range(3):
            x, y = min(xs) + (max(xs) - min(xs)) * (.2 + .6 * rnd(seed, 'px', i)), min(ys) + (max(ys) - min(ys)) * (.2 + .6 * rnd(seed, 'py', i)); G = stand(x, y, an + (i % 2) * math.pi / 2, zz); L = 3 + 5 * rnd(seed, 'pl', i)
            if inside(p, *G.at(L, 0)[:2]) and inside(p, *G.at(-L, 0)[:2]):
                M.tube('iron', G.at(-L, .16), G.at(L, .16), .05, .05, '#8a8478', 6)
                for q in range(int(L)):
                    M.box('matte', G, -L + q * 2, -L + q * 2 + .3, 0, .13, -.12, .12, '#6d5a42', 'd')


def fire_escape(M, F, u, z0, z1, fh=3.6, w=2.8):
    c, z, k = '#1c1b1a', z0, 0
    while z < z1:
        M.box('iron', F, u, u + w, z, z + .05, .05, 1.15, c)
        for q in range(8):
            M.tube('iron', F.at(u + w * q / 7, z, 1.13), F.at(u + w * q / 7, z + 1., 1.13), .014, .014, c, 4, False)
        for h in (.5, 1.):
            M.tube('iron', F.at(u, z + h, 1.13), F.at(u + w, z + h, 1.13), .02, .02, c, 4, False)
        if z + fh < z1 + 1:
            a, b = (u + .3, u + w - .3) if k % 2 else (u + w - .3, u + .3)
            for o in (.35, .85):
                M.tube('iron', F.at(a, z, o), F.at(b, z + fh, o), .03, .03, c, 4, False)
            for q in range(1, 13):
                t = q / 13; M.box('iron', F, a + (b - a) * t - .1, a + (b - a) * t + .1, z + fh * t, z + fh * t + .02, .35, .85, c)
        z += fh; k += 1
