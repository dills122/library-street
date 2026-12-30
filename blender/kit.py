"""Building blocks for the scene. Metres; x east, y north, z up."""
import math
import bpy
import numpy as np


def lin(h):
    """'#rrggbb' (or an already-linear triple) to linear light."""
    if not isinstance(h, str):
        return tuple(h[:3])
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def rnd(*k):
    """A fixed random number 0..1 for this name, so the scene builds the same every time."""
    h = 2166136261
    for ch in '|'.join(str(q) for q in k):
        h = ((h ^ ord(ch)) * 16777619) & 0xffffffff
    h ^= h >> 15
    h = (h * 2246822507) & 0xffffffff
    h ^= h >> 13
    h = (h * 3266489909) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffffffff) / 4294967296


def pick(a, r):
    return a[min(len(a) - 1, int(r * len(a)))]


def shade(c, k):
    return tuple(v * k for v in lin(c))


def mixc(a, b, k):
    a, b = lin(a), lin(b)
    return tuple(p + (q - p) * k for p, q in zip(a, b))


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def ccw(p):
    return list(p) if area(p) > 0 else list(reversed(p))


def inside(p, x, y):
    c, j = False, len(p) - 1
    for i in range(len(p)):
        a, b = p[i], p[j]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
        j = i
    return c


class Frame:
    """A wall to build on: u runs along it, z up, w out of it."""

    def __init__(s, o, t, n, z=0.):
        s.o, s.t, s.n, s.z = o, t, n, z

    def at(s, u, z, w=0.):
        return (s.o[0] + s.t[0] * u + s.n[0] * w, s.o[1] + s.t[1] * u + s.n[1] * w, s.z + z)


def wall(a, b):
    """The outward wall from a to b of an anticlockwise outline."""
    l = math.hypot(b[0] - a[0], b[1] - a[1])
    t = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
    return Frame(a, t, (t[1], -t[0])), l


def stand(x, y, ang, z=0.):
    """Something standing at x, y and facing ang (0 = east, anticlockwise)."""
    n = (math.cos(ang), math.sin(ang))
    return Frame((x, y), (-n[1], n[0]), n, z)


class Mesh:
    """Collects shapes, one mesh per (object, material)."""

    def __init__(s):
        s.g, s.obj = {}, 'misc'

    def add(s, mat, verts, faces, col, uv=None, aux=(0., 0., 0.), smooth=False):
        d = s.g.setdefault((s.obj, mat), dict(v=[], uv=[], n=[], i=[], c=[], a=[], s=[]))
        b = len(d['v'])
        d['v'].extend(verts)
        d['uv'].extend(uv if uv else [(0., 0.)] * len(verts))
        many = isinstance(col, list)
        col = col if many else lin(col)
        for k, f in enumerate(faces):
            d['n'].append(len(f))
            d['i'].extend(b + q for q in f)
            d['c'].append(col[k] if many else col)
            d['a'].append(aux)
            d['s'].append(smooth)

    def quad(s, mat, a, b, c, d, col, uv=None, aux=(0., 0., 0.)):
        s.add(mat, (a, b, c, d), ((0, 1, 2, 3),), col, uv, aux)

    def box(s, mat, F, u0, u1, z0, z1, w0, w1, col, skip='', aux=(0., 0., 0.)):
        """skip: f front, b back, t top, d bottom, s both ends."""
        if u1 <= u0 or z1 <= z0:
            return
        P = F.at
        col = lin(col)
        q = lambda a, b, c, d, uv: s.add(mat, (a, b, c, d), ((0, 1, 2, 3),), col, uv, aux)
        if 'f' not in skip:
            q(P(u0, z0, w1), P(u1, z0, w1), P(u1, z1, w1), P(u0, z1, w1), ((u0, z0), (u1, z0), (u1, z1), (u0, z1)))
        if 'b' not in skip:
            q(P(u1, z0, w0), P(u0, z0, w0), P(u0, z1, w0), P(u1, z1, w0), ((u1, z0), (u0, z0), (u0, z1), (u1, z1)))
        if 't' not in skip:
            q(P(u0, z1, w1), P(u1, z1, w1), P(u1, z1, w0), P(u0, z1, w0), ((u0, w1), (u1, w1), (u1, w0), (u0, w0)))
        if 'd' not in skip:
            q(P(u0, z0, w0), P(u1, z0, w0), P(u1, z0, w1), P(u0, z0, w1), ((u0, w0), (u1, w0), (u1, w1), (u0, w1)))
        if 's' not in skip:
            q(P(u0, z0, w0), P(u0, z0, w1), P(u0, z1, w1), P(u0, z1, w0), ((w0, z0), (w1, z0), (w1, z1), (w0, z1)))
            q(P(u1, z0, w1), P(u1, z0, w0), P(u1, z1, w0), P(u1, z1, w1), ((w1, z0), (w0, z0), (w0, z1), (w1, z1)))

    def poly(s, mat, pts, z, col, aux=(0., 0., 0.)):
        p = ccw(pts)
        s.add(mat, [(q[0], q[1], z) for q in p], [tuple(range(len(p)))], col, [(q[0], q[1]) for q in p], aux)

    def tube(s, mat, a, b, r0, r1, col, seg=8, cap=True, aux=(0., 0., 0.)):
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        l = np.linalg.norm(d) or 1
        d /= l
        x = np.cross(d, (1, 0, 0) if abs(d[2]) > .9 else (0, 0, 1))
        x /= np.linalg.norm(x)
        y = np.cross(d, x)
        V, T = [], []
        for i in range(seg):
            q = i / seg * 2 * math.pi
            e = x * math.cos(q) + y * math.sin(q)
            V += [tuple(a + e * r0), tuple(b + e * r1)]
        f = [(2 * i, 2 * ((i + 1) % seg), 2 * ((i + 1) % seg) + 1, 2 * i + 1) for i in range(seg)]
        s.add(mat, V, f, col, aux=aux, smooth=True)
        if cap:
            s.add(mat, V, [tuple(2 * i + 1 for i in range(seg)), tuple(2 * i for i in reversed(range(seg)))], col, aux=aux)

    def ball(s, mat, o, r, col, N=10, M=6, aux=(0., 0., 0.)):
        r = r if isinstance(r, (tuple, list)) else (r, r, r)
        V = [(o[0], o[1], o[2] + r[2])]
        for j in range(1, M):
            t = j / M * math.pi
            for i in range(N):
                q = i / N * 2 * math.pi
                V.append((o[0] + math.sin(t) * math.cos(q) * r[0], o[1] + math.sin(t) * math.sin(q) * r[1], o[2] + math.cos(t) * r[2]))
        V.append((o[0], o[1], o[2] - r[2]))
        R = lambda j, i: 1 + (j - 1) * N + i % N
        f = [(0, R(1, i), R(1, i + 1)) for i in range(N)]
        for j in range(1, M - 1):
            f += [(R(j, i), R(j + 1, i), R(j + 1, i + 1), R(j, i + 1)) for i in range(N)]
        f += [(len(V) - 1, R(M - 1, i + 1), R(M - 1, i)) for i in range(N)]
        s.add(mat, V, f, col, aux=aux, smooth=True)

    def build(s, mats, coll, keep=False):
        """Turn everything collected into Blender objects."""
        out = {}
        for (name, mat), d in s.g.items():
            me = bpy.data.meshes.new(f'{name}.{mat}')
            n = np.array(d['n'], np.int32)
            me.vertices.add(len(d['v']))
            me.vertices.foreach_set('co', np.array(d['v'], np.float32).ravel())
            me.loops.add(len(d['i']))
            me.loops.foreach_set('vertex_index', np.array(d['i'], np.int32))
            me.polygons.add(len(n))
            me.polygons.foreach_set('loop_start', np.concatenate(([0], np.cumsum(n)[:-1])).astype(np.int32))
            me.polygons.foreach_set('use_smooth', np.array(d['s'], bool))
            uv = np.zeros((len(d['v']), 3), np.float32)
            uv[:, :2] = np.array(d['uv'], np.float32).reshape(-1, 2)
            me.attributes.new('uvm', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', uv.ravel())
            c = np.ones((len(n), 4), np.float32)
            c[:, :3] = np.array(d['c'], np.float32)
            me.attributes.new('tint', 'FLOAT_COLOR', 'FACE').data.foreach_set('color', c.ravel())
            me.attributes.new('aux', 'FLOAT_VECTOR', 'FACE').data.foreach_set('vector', np.array(d['a'], np.float32).ravel())
            me.update(calc_edges=True)
            me.validate()
            me.materials.append(mats[mat])
            o = bpy.data.objects.new(f'{name}.{mat}', me)
            coll.objects.link(o)
            out.setdefault(name, []).append(o)
        if not keep:
            s.g = {}
        return out


def instance(coll, src, name, x, y, z=0., rot=0., sc=1.):
    """Place a copy that shares the original's mesh."""
    made = []
    for o in src:
        c = bpy.data.objects.new(name, o.data)
        c.location, c.rotation_euler, c.scale = (x, y, z), (0, 0, rot), (sc, sc, sc) if not isinstance(sc, tuple) else sc
        coll.objects.link(c)
        made.append(c)
    return made
