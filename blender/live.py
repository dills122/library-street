"""What the live painting needs besides pictures: the light at street level, where people can walk, and the shapes that move. From Capitol Park.

  blender -b build/summer.blend --python-exit-code 1 -P live.py -- light a         (light on a person's front, back, sides and top, every metre; a, b, w, s0 to s5 as in parts.py)
  blender -b build/summer.blend --python-exit-code 1 -P live.py -- ground          (what is in the way, every 25 cm)
  blender -b build/summer.blend --python-exit-code 1 -P live.py -- shadows         (what blocks the sun)
  blender -b build/winter.blend --python-exit-code 1 -P live.py -- light a winter  (another season's own, into live/data/winter/; also shadows autumn: only the trees differ there)
  blender -b build/summer.blend --python-exit-code 1 -P live.py -- track           (the train's way, and where it is out of sight)
  blender -b --factory-startup --python-exit-code 1 -P live.py -- cars             (cars, and the two cars of the train)
  blender -b --factory-startup --python-exit-code 1 -P live.py -- deck             (the garage's roof: what stands there, and which spaces are free)
  blender -b build/summer.blend --python-exit-code 1 -P live.py -- decklight a     (the light up there, into the file light has made; for every part light is run for, and again after it)
  blender -b --factory-startup --python-exit-code 1 -P live.py -- floors           (the garage's floors: where cars drive and what stands there)
  blender -b build/summer.blend --python-exit-code 1 -P live.py -- floorlight a    (the light on them, kept like the roof's)
"""
import gzip
import json
import math
import os
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = f'{HERE}/../live/data'
import bpy
import numpy as np

X0, Y0, NX, NY = -80, -48, 172, 190         # metres; one probe each
DIRS = ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1))
OWN = dict(winter=dict(light=True, walls=True, trees=True), spring=dict(light=False, walls=False, trees=True), autumn=dict(light=False, walls=False, trees=True))       # what a season cannot borrow from summer; the page has the same list in season.js
STANDING = ('city', 'corner', 'garage', 'library', 'around', 'street', 'plants', 'parked')        # everything that stays where it is
CORNER = [('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4)]          # one corner of a car's triangle: place, direction, color (square root) and what it is made of
MADE = dict(carglass=2, glass=2, chrome=3, room=6)                  # 0 plain, 1 paint, 2 glass, 3 chrome, 4 tail lamp, 5 head lamp, 6 lit inside
HALF_TRAIN = 14.                             # metres from the middle of the train to beyond either end


def save(name, data, season='summer'):
    folder = OUT if season == 'summer' else f'{OUT}/{season}'; os.makedirs(folder, exist_ok=True)
    with open(f'{folder}/{name}', 'wb') as f:
        f.write(data if isinstance(data, bytes) else json.dumps(data).encode())


def rows(a):
    """Light by (side, y, x) as one wide picture, the five sides next to each other in every row; the page reads it as such."""
    return a.transpose(1, 0, 2, 3).astype(np.float16).tobytes()


def measure(part, season, at, nx, ny, samples):
    """The light at nx times ny places, given row by row, on the five sides of a tiny cube there: (side, row, column, color)."""
    import parts, scene
    bpy.context.scene.world = bpy.data.worlds['sky']; scene.setup('empty-noon', 'view', '64x36', 1, f'{tempfile.gettempdir()}/light-{part}'); parts.state(part, season); sc = bpy.context.scene; s = .03; V, F, U = [], [], []
    for d, n in enumerate(DIRS):
        t = (0, 1, 0) if n[0] else (1, 0, 0); b = (n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0])
        for j in range(ny):
            for i in range(nx):
                p = tuple(q + .02 * e for q, e in zip(at[j * nx + i], n)); k = len(V)
                for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    V.append(tuple(p[q] + s * (u * t[q] + v * b[q]) for q in range(3))); U.append(((d * nx + i + .5 + .5 * u) / (5 * nx), (j + .5 + .5 * v) / ny))
                F.append((k, k + 1, k + 2, k + 3))
    me = bpy.data.meshes.new('probes'); me.from_pydata(V, [], F); uv = me.uv_layers.new(); uv.data.foreach_set('uv', np.array(U, np.float32)[np.array(F).ravel()].ravel()); me.update()
    n = np.zeros(len(F) * 3); me.polygons.foreach_get('normal', n); n = n.reshape(-1, 3); assert all(np.dot(n[d * nx * ny], DIRS[d]) > .9 for d in range(5)), 'the probes face the wrong way'
    o = bpy.data.objects.new('probes', me); sc.collection.objects.link(o); o.visible_diffuse = o.visible_glossy = o.visible_transmission = o.visible_shadow = o.visible_volume_scatter = False
    im = bpy.data.images.new('probes', 5 * nx, ny, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('probe'); m.use_nodes = True; q = m.node_tree.nodes.new('ShaderNodeTexImage'); q.image = im; m.node_tree.nodes.active = q; me.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True); c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = False; c.use_adaptive_sampling = False; c.sample_clamp_indirect = 4; sc.render.bake.margin = 0
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if part[0] == 's' else {'DIRECT', 'INDIRECT'}, margin=0); a = np.array(im.pixels[:], np.float32).reshape(ny, 5, nx, 4)[..., :3].transpose(1, 0, 2, 3)
    bpy.data.objects.remove(o); return a


def light(part, season='summer', samples=160, z=1.15):
    samples = int(samples); assert season == 'summer' or OWN[season]['light'], f'{season} borrows the light of summer'
    t0 = time.time(); a = measure(part, season, [(X0 + i, Y0 + j, z) for j in range(NY) for i in range(NX)], NX, NY, samples)
    bad = a.sum((0, 3)) < 1e-5                            # inside walls: borrow from next door
    for _ in range(6):
        w = np.pad((~bad).astype(np.float32), 1); s_ = sum(np.pad(np.where(bad[None, ..., None], 0, a), ((0, 0), (1, 1), (1, 1), (0, 0)))[:, 1 + dy:1 + dy + NY, 1 + dx:1 + dx + NX] for dy in (-1, 0, 1) for dx in (-1, 0, 1)); k = sum(w[1 + dy:1 + dy + NY, 1 + dx:1 + dx + NX] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        a = np.where((bad & (k > 0))[None, ..., None], s_ / np.maximum(k, 1)[None, ..., None], a); bad &= k == 0
    save(f'light-{part}.bin', rows(a), season); save('light.json', dict(x0=X0, y0=Y0, nx=NX, ny=NY)); print('light', part, round(time.time() - t0, 1), 's; mean by side', a.mean((1, 2, 3)).round(4), flush=True)


# ---------------------------------------------------------------- where people can walk
def triangles(o):
    """Every triangle of an object where it stands."""
    me, w = o.data, np.array(o.matrix_world); v = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]
    me.calc_loop_triangles(); t = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); return v, t.reshape(-1, 3)


def indoors(step=.25):
    """The same map, of what lies inside a building."""
    nx, ny = int((NX - 1) / step), int((NY - 1) / step); Y, X = np.mgrid[0:ny, 0:nx]; X, Y = X0 + (X + .5) * step, Y0 + (Y + .5) * step; a = np.zeros((ny, nx), bool)
    from place import PLAN
    for b in (b for b in PLAN['buildings'] if not b['part']):
        p = b['pts']; odd = np.zeros((ny, nx), bool)
        for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]):
            if y0 != y1:
                odd ^= ((y0 > Y) != (y1 > Y)) & (X < x0 + (Y - y0) * (x1 - x0) / (y1 - y0))
        a |= odd
    return a


def blocked(names=STANDING, posts=(), step=.25):
    """A map of the ground, a square every 25 cm: 0 open, 1 something stands there between shin and head, 2 roadway."""
    import ground as G
    nx, ny = int((NX - 1) / step), int((NY - 1) / step); a = np.zeros((ny, nx), bool)
    for name in names:
        for o in bpy.data.collections[name].objects:
            if o.type != 'MESH' or o.name.startswith('ground/'):
                continue
            v, t = triangles(o)
            if v[:, 0].max() < X0 or v[:, 0].min() > X0 + NX or v[:, 1].max() < Y0 or v[:, 1].min() > Y0 + NY or v[:, 2].min() > 1.9:
                continue
            q = v[t]; z = q[..., 2]; q = q[(z.min(1) < 1.9) & (z.max(1) > .28)]
            if not len(q):
                continue
            size = np.maximum(np.linalg.norm(q[:, 1] - q[:, 0], axis=1), np.linalg.norm(q[:, 2] - q[:, 0], axis=1)); n = np.clip(np.ceil(size / .11), 1, 700).astype(int)      # sprinkle points over every triangle, no two further apart than 11 cm
            for k in np.unique(n):
                i, j = np.mgrid[0:k + 1, 0:k + 1]; m = i + j <= k; u, vv = (i[m] / k).astype(np.float32), (j[m] / k).astype(np.float32); g = q[n == k]
                for part in np.array_split(g, max(1, len(g) * len(u) // 4000000)):
                    p = part[:, None, 0] + (part[:, None, 1] - part[:, None, 0]) * u[None, :, None] + (part[:, None, 2] - part[:, None, 0]) * vv[None, :, None]; p = p.reshape(-1, 3); p = p[(p[:, 2] > .28) & (p[:, 2] < 1.9)]
                    x, y = ((p[:, 0] - X0) / step).astype(int), ((p[:, 1] - Y0) / step).astype(int); ok = (p[:, 0] >= X0) & (p[:, 1] >= Y0) & (x < nx) & (y < ny); a[y[ok], x[ok]] = True
    Y, X = np.mgrid[0:ny, 0:nx]; X, Y = X0 + (X + .5) * step, Y0 + (Y + .5) * step
    for x, y, r in posts:
        a |= np.hypot(X - x, Y - y) < r
    return np.where(a, 1, np.where(G.road_sdf(X, Y) < -.05, 2, 0)).astype(np.uint8)


def ground(step=.25):
    t0 = time.time(); posts = json.load(open(f'{HERE}/build/summer-place.json'))['posts']; c = blocked(STANDING, posts, step); c[indoors(step)] = 1; save('ground.bin', c.tobytes()); save('ground.json', dict(x0=X0, y0=Y0, step=step, nx=c.shape[1], ny=c.shape[0])); print('ground', c.shape, 'blocked', (c == 1).mean().round(3), round(time.time() - t0, 1), 's')


# ---------------------------------------------------------------- shapes that move
def shape(M, body=None, skip=()):
    """A mesh as plain triangles, each corner with its direction, color and what it is made of."""
    P, N, C = [], [], []
    for (_, mat), d in M.g.items():
        if mat in skip:
            continue
        v = np.array(d['v'], np.float32); at = 0; tri, col, sm = [], [], []
        for n, c, s in zip(d['n'], d['c'], d['s']):
            f = d['i'][at:at + n]; at += n
            for q in range(1, n - 1):
                tri.append((f[0], f[q], f[q + 1])); col.append(c); sm.append(s)
        t = np.array(tri); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); vn = np.zeros_like(v)
        for q in range(3):
            np.add.at(vn, t[:, q], fn)
        nn = np.where(np.array(sm)[:, None, None], vn[t], fn[:, None, :]); nn = nn / np.maximum(np.linalg.norm(nn, axis=-1, keepdims=True), 1e-9); P.append(v[t]); N.append(nn)
        lamp = lambda c: 4 if c[1] < .1 else 6 if c[2] > .97 else 5                                 # red, the train's white ceiling light, warm
        C += [(*(int(255 * min(1, max(0, q)) ** .5) for q in c), 1 if mat == 'carpaint' and body and abs(c[0] - body[0]) < 1e-3 else lamp(c) if mat == 'glow' else MADE.get(mat, 0)) for c in col]
    P, N = np.concatenate(P).reshape(-1, 3), np.concatenate(N).reshape(-1, 3); r = np.zeros(len(P), CORNER); r['p'] = P; r['n'][:, :3] = (N * 127).round(); r['c'] = np.repeat(np.array(C, np.uint8), 3, 0); return r


def shapes():
    """The five kinds of car, and the two cars of a train around a spot on the ground under its middle. The train's windows are left open, so its inside shows."""
    import around, street
    from kit import Mesh
    body = (.123, .456, .789); made = {k: shape(street.car(k, body, True), body) for k in ('sedan', 'suv', 'van', 'hatch', 'truck')}
    for i in (0, 1):
        M = Mesh(); M.obj = 'train'; around.carriage(M, 0, 0, 0, i); made[f'train{i}'] = shape(M, skip=('glass',))
    head, blob = {}, b''
    for k, r in made.items():
        head[k] = dict(start=len(blob) // r.itemsize, count=len(r)); blob += r.tobytes()
    return head, blob


def cars():
    head, blob = shapes(); save('cars.bin', blob); save('cars.json', head); print('cars', head, len(blob))


def track(seen=None):
    """The train's way as points, and the two places on it, in metres along, where all of it is out of sight. seen(x, y): could anyone see a train there?"""
    import around
    P = around.TRACK; total = sum(math.dist(a, b) for a, b in zip(P, P[1:])); s = [q for q in range(int(total) + 1) if seen(*around.at(q)[:2])]
    return dict(points=[[round(float(q), 3) for q in p[:2]] for p in P], length=round(total, 2), **{'from': max(0., s[0] - HALF_TRAIN - 1), 'to': min(total, s[-1] + HALF_TRAIN + 1)})


def in_sight():
    """Asks the scene itself: from the terrace, is there a clear line to a train on this spot?"""
    from mathutils import Vector
    from place import TERRACE, project
    for o in bpy.data.objects:
        o.hide_viewport = o.hide_viewport or not o.visible_camera or o.name.startswith('mover/train')
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); eye = Vector(TERRACE)

    def seen(x, y):
        for dx, dy in ((0, 0), (1.2, 0), (-1.2, 0), (0, 1.2), (0, -1.2)):
            for z in (8.8, 10., 11.2):
                p = project('view', (x + dx, y + dy, z)); d = Vector((x + dx, y + dy, z)) - eye
                if p and -.01 < p[0] < 1.01 and -.01 < p[1] < 1.01 and not bpy.context.scene.ray_cast(dg, eye, d.normalized(), distance=d.length - .6)[0]:
                    return True
        return False
    return seen


def tracks():
    import around, fronts
    from kit import Mesh
    fronts.forget(); around.make(Mesh(), 'summer'); t = track(in_sight()); save('track.json', t); print('track', len(t['points']), 'points', t['length'], 'm; out of sight before', t['from'], 'and after', t['to'])


# ---------------------------------------------------------------- the garage's roof
def deck():
    """The front half of the garage's roof, in metres along Library Street (u) and out toward it (w, so everything up there is below 0): what is in the way of a car, and which spaces are free."""
    import fronts, garage, street
    from kit import Mesh
    from place import LIBRARY_ST, front
    fronts.forget(); garage.make(Mesh(), 'summer'); F = front('garage', LIBRARY_ST)[0]; D = garage.DECK
    flat = lambda x, y: ((x - F.o[0]) * F.t[0] + (y - F.o[1]) * F.t[1], (x - F.o[0]) * F.n[0] + (y - F.o[1]) * F.n[1]); r = lambda *v: [round(float(q), 2) for q in v]
    parked = [(*flat(c[0], c[1]), c[3]) for c in street.decked() if c[-1] == D]; parked = [c for c in parked if -1 < c[0] < 69 and c[1] > -31.5]
    free = [(u + 1.37, m) for m in (-3.8, -15.8, -21.) for u in (1.6 + 2.75 * i for i in range(20)) if all(math.dist((u + 1.37, m), c[:2]) > 1.2 for c in parked)]
    save('roof.json', dict(o=r(*F.o), t=[round(q, 6) for q in F.t], n=[round(q, 6) for q in F.n], z=D, parked=[[*r(*c[:2]), c[2]] for c in parked], free=[r(*q) for q in free], stay=[i for i, c in enumerate(parked) if min(math.dist(c[:2], q) for q in garage.SNOWED_IN) < .5], lamps=[[9, -12], [27, -12], [45, -12], [18, -28.5], [48, -28.5]], door=[58.95, -8.], ramp=dict(u=[14, 34], w=[-27.8, -24.3], drop=round(garage.FLOOR / 20, 4)),
        walls=[[0, 68, -.4, 0], [0, .4, -31.7, 0], [67.8, 68.1, -31.7, 0], [26, 68, -31.7, -31.3], [5, 46, -18.52, -18.28], [14, 34, -24.3, -24.1], [13.9, 14.1, -27.8, -24.1], [57.4, 65.8, -14.4, -8.], [56.9, 67, -15.2, -14.6], [59.2, 68, -7, 0], [55.6, 56.3, -1, 0]])); print('roof', len(parked), 'parked', len(free), 'free')


def above():
    """The metres of the light map that lie under the front half of the garage's roof, well inside its walls: nobody down in the street needs those, so they hold the light up on the roof. (row, column) of each."""
    from place import LIBRARY_ST, front
    F = front('garage', LIBRARY_ST)[0]; out = []
    for j in range(NY):
        for i in range(NX):
            x, y = X0 + i - F.o[0], Y0 + j - F.o[1]; u, w = x * F.t[0] + y * F.t[1], x * F.n[0] + y * F.n[1]
            if 1 < u < 66 and -31 < w < -2.2:
                out.append((j, i))
    return out


def decklight(part, season='summer', samples=160):
    """The light on the roof, a metre above the deck, written into the light map where the building is."""
    import garage
    folder = OUT if season == 'summer' else f'{OUT}/{season}'; C = above(); t0 = time.time(); a = measure(part, season, [(X0 + i, Y0 + j, garage.DECK + 1.) for j, i in C], len(C), 1, int(samples))[:, 0]
    bad = a.sum((0, 2)) < 1e-5; good = np.array(C)[~bad]                  # inside a parked car or the stair house: what the nearest open spot has
    for k in np.flatnonzero(bad):
        a[:, k] = a[:, np.flatnonzero(~bad)[np.hypot(*(good - C[k]).T).argmin()]]
    with gzip.open(f'{folder}/light-{part}.bin.gz') as f:
        g = np.frombuffer(f.read(), np.float16).reshape(NY, 5, NX, 3).copy()
    for k, (j, i) in enumerate(C):
        g[j, :, i] = a[:, k]
    save(f'light-{part}.bin', g.tobytes(), season); print('roof light', part, season, len(C), 'spots', int(bad.sum()), 'covered', round(time.time() - t0, 1), 's; mean by side', a.mean((1, 2)).round(4), flush=True)


# ---------------------------------------------------------------- inside the garage
AT, ROW, REACH = (-80, -10), 48, 1.25          # the floors' light lies in the light map under the Hudson's block, where nobody walks: a row for each strip of floor, a spot every 1.25 m


def strips():
    """Where the light inside is measured: which wing, floor, and how far in. One row of the light map each, in this order."""
    return [('front', k, -3.6) for k in range(8)] + [('back', k, w) for k in range(3, 8) for w in (-9., -3.9)]


def wings():
    import garage
    from place import LIBRARY_ST, front
    return dict(front=front('garage', LIBRARY_ST)[0], back=garage.second())


def floors():
    """The garage's floors, in metres along each of its two long walls (u) and out through it (w, so inside is below 0): the cars that are parked in the picture, what else a car must not touch, and the windows."""
    import fronts, garage, street
    from kit import Mesh
    fronts.forget(); garage.make(Mesh(), 'summer'); r = lambda *v: [round(float(q), 2) for q in v]; W = {}
    for name, F in wings().items():
        flat = lambda x, y: ((x - F.o[0]) * F.t[0] + (y - F.o[1]) * F.t[1], (x - F.o[0]) * F.n[0] + (y - F.o[1]) * F.n[1]); C = [(round((c[-1] - garage.BASE) / garage.FLOOR), *flat(*c[:2]), c[3]) for c in street.decked() if c[-1] < garage.DECK - 1]
        W[name] = dict(o=r(*F.o), t=[round(q, 6) for q in F.t], n=[round(q, 6) for q in F.n], parked=[[k, *r(u, w), kind] for k, u, w, kind in C if 0 < u < 60 and -6 < w < 0])
    W['front'].update(walls=[[4.6 + i * 8, 4.9 + i * 8, -9.3, -8.9] for i in range(8)] + [[4, 60, -17.4, -17], [0, 60, -.95, 0], [59.3, 60.3, -7, 0]], windows=[r(*q) for q in garage.WINDOWS]); W['back'].update(walls=[[8.4, 55, -12.05, -11.95], [3, 50, -17.4, -17], [0, 55, -.42, 0], [0, .42, -32, 0]])
    save('inside.json', dict(base=garage.BASE, floor=garage.FLOOR, **W, light=dict(x=AT[0], y=AT[1], step=REACH, n=ROW, rows=strips()))); print('floors', {k: len(W[k]['parked']) for k in W})


def floorlight(part, season='summer', samples=160):
    import garage
    folder = OUT if season == 'summer' else f'{OUT}/{season}'; W, R, t0 = wings(), strips(), time.time(); at = [W[n].at(i * REACH + .6, garage.BASE + k * garage.FLOOR + 1., w) for n, k, w in R for i in range(ROW)]
    a = measure(part, season, at, ROW, len(R), int(samples)); bad = a.sum((0, 3)) < 1e-5
    for j in range(len(R)):                             # inside a parked car or a wall: what the nearest open spot of the strip has
        good = np.flatnonzero(~bad[j])
        for i in np.flatnonzero(bad[j]):
            a[:, j, i] = a[:, j, good[np.abs(good - i).argmin()]]
    with gzip.open(f'{folder}/light-{part}.bin.gz') as f:
        g = np.frombuffer(f.read(), np.float16).reshape(NY, 5, NX, 3).copy()
    y, x = AT[1] - Y0, AT[0] - X0; g[y:y + len(R), :, x:x + ROW] = a.transpose(1, 0, 2, 3); save(f'light-{part}.bin', g.tobytes(), season)
    print('light inside', part, season, len(at), 'spots', int(bad.sum()), 'covered', round(time.time() - t0, 1), 's; mean by side', a.mean((1, 2, 3)).round(4), flush=True)


# ---------------------------------------------------------------- shadows
def shadows(season='summer'):
    """Everything that blocks the sun, small: walls and things as plain triangles, trees as a few shapes and where each stands."""
    if season == 'summer' or OWN[season]['walls']:
        walls(season)
    trees(season)


def walls(season):
    P = []; skip = {'glass', 'room', 'glow', 'soil', 'glassfar', 'ground', 'bark', 'leaf'}; bpy.context.view_layer.update()
    for name in STANDING:
        for o in bpy.data.collections[name].objects:
            if o.type != 'MESH' or o.name.startswith('ground/') or name == 'plants':
                continue
            v, t = triangles(o); mi = np.zeros(len(t), np.int32); o.data.loop_triangles.foreach_get('material_index', mi); ok = np.array([m.name not in skip for m in o.data.materials])[mi]; q = v[t[ok]]
            if not len(q):
                continue
            a = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1) / 2; far = np.hypot(q[:, 0, 0] - 14, q[:, 0, 1] - 56); q = q[a > np.where(far < 85, .004, np.where(far < 200, .06, .5))]; P.append(q)
    # the ground by itself catches light but blocks none
    P = np.concatenate(P); u, ix = np.unique((P.reshape(-1, 3) / .02).round().astype(np.int32), axis=0, return_inverse=True)
    save('shade-v.bin', (u * .02).astype(np.float32).tobytes(), season); save('shade-i.bin', ix.astype(np.uint32).tobytes(), season); print('walls', len(P), 'triangles', len(u), 'corners')


def trees(season):
    bpy.context.view_layer.update(); V, head, put = [], {}, {}
    for o in bpy.data.collections['plants'].objects:
        if o.type != 'MESH':
            continue
        if o.data.name not in head:
            me = o.data; x = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', x); me.calc_loop_triangles(); t = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); q = x.reshape(-1, 3)[t]; head[me.name] = [sum(map(len, V)), len(q)]; V.append(q)
        put.setdefault(o.data.name, []).append([round(float(q), 3) for r in o.matrix_world.col for q in r[:3]])
    save('shade-trees.bin', np.concatenate(V).astype(np.float16).tobytes(), season); save('shade.json', dict(shapes=head, put=put), season); print('plants', {k: len(v) for k, v in put.items()}, sum(map(len, V)))


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; dict(light=light, ground=ground, cars=cars, shadows=shadows, track=tracks, deck=deck, decklight=decklight, floors=floors, floorlight=floorlight)[a[0]](*a[1:])
