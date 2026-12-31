"""Renders the empty street's light in parts, so the live painting can mix any hour of any day. From Capitol Park.

  blender -b build/summer.blend --python-exit-code 1 -P parts.py -- view summer first,rest,sharp [samples] [parts, such as s0,s1]

After a small change, one patch can be rendered again and set into every finished piece that shows it (left, top, right, bottom as shares of the picture; several with / between them):
  blender -b build/summer.blend --python-exit-code 1 -P parts.py -- patch view summer .285,.604,.300,.621 [samples]

A season that differs little from another is made out of that one's finished pieces, about two fifths of the work. First what each of the two looks like, then the pieces:
  blender -b build/summer.blend --python-exit-code 1 -P parts.py -- look view summer           (and the same with autumn)
  blender -b build/autumn.blend --python-exit-code 1 -P parts.py -- vary view autumn first,rest summer [samples]

The sets are lists of pieces, each 2560 x 1440 (see SETS): first is the whole picture as if 5120 wide, and the street and the
library at 10240; rest is the skyline at 10240; sharp is the street front and the lawn as if 20480 wide. A piece that is there already is skipped.
Each piece is in build/parts/<season>-<view>-<size>-<i>-<j>, in these parts:
  a  sky light from three sides at once: from overhead in red, sunset side in green, sunrise side in blue (plus surface color, direction, distance)
  b  sky light from the south in red, street lamps in green, shop doors in blue
  w  every room lit, with every sign, bulb and lamp that has a color of its own
  t  which room or sign, and which far window, each pixel shows
  s0 to s5  sunlight after it has bounced once or more, for six places of the sun, each in its true color (whole picture only, 640 x 360)
"""
import math
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
import scene
from place import LIBRARY_ST, front, project

W, H = 2560, 1440
SIDES = (300., 60., 180.)               # bearings the three low sky lights come from: summer sunset, sunrise, south
SUNS = ((75, 18), (112, 40), (178, 62), (178, 26), (245, 45), (285, 18))      # one white sun at a time: colored suns can share a picture, but red brick hardly returns a blue one
GREEN, BLUE = (0, 1, 0), (0, 0, 1)
WEATHER = {'winter': dict(snow=1., wet=.3)}
PARTS = f'{HERE}/build/parts'


def strip(q=8):
    """The pieces that hold the street front from 1274 to the garage's glass stair, up to 10 m, its sidewalk, and the lawn."""
    spots = [(-7 + a * .5, 47 + b * .5, z) for a in range(-8, 9) for b in range(-8, 9) for z in (0., 4.6)]
    for name, end in (('1274', None), ('1260', None), ('1250', None), ('garage', 67.6)):
        F, l = front(name, LIBRARY_ST); l = end or l; n = int(l * 2)
        spots += [F.at(l * i / n, z, 0) for i in range(n + 1) for z in range(11)] + [F.at(l * i / n, 0, w) for i in range(n + 1) for w in (1.5, 3., 4.5, 5.2)]
    return sorted({(q, int(p[0] * q), int(p[1] * q)) for p in (project('view', s) for s in spots)})


SETS = dict(first=[(2, 0, 0), (2, 1, 0)] + [(4, i, j) for j in (2, 3) for i in range(4)], rest=[(4, i, 1) for i in range(4)], sharp=strip())


def dome(pick):
    """Sky that shines in red, green, blue from different sides. pick: which of (up, A, B, C) goes to r, g, b."""
    w = bpy.data.worlds.get('parts') or bpy.data.worlds.new('parts'); w.use_nodes = True; t = w.node_tree; t.nodes.clear(); N, ln = t.nodes.new, t.links.new
    def m(op, a, b=0.):
        n = N('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b)):
            ln(v, n.inputs[i]) if hasattr(v, 'is_output') else setattr(n.inputs[i], 'default_value', v)
        return n.outputs[0]
    co = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); ln(co.outputs['Generated'], s.inputs[0]); x, y, z = s.outputs; up = m('MAXIMUM', z, 0.); flat = m('MAXIMUM', m('SQRT', m('ADD', m('MULTIPLY', x, x), m('MULTIPLY', y, y))), 1e-4); g = []
    for b in SIDES:
        a = math.radians(b); c = m('DIVIDE', m('ADD', m('MULTIPLY', x, math.sin(a)), m('MULTIPLY', y, math.cos(a))), flat); c = m('MAXIMUM', m('ADD', c, .5), 0.); g.append(m('MULTIPLY', c, c))
    all_ = m('ADD', m('ADD', g[0], g[1]), g[2]); lobes = [up] + [m('MULTIPLY', m('DIVIDE', q, all_), m('SUBTRACT', 1., up)) for q in g]
    c = N('ShaderNodeCombineXYZ'); [ln(lobes[k], c.inputs[i]) for i, k in enumerate(pick) if k is not None]; bg = N('ShaderNodeBackground'); ln(c.outputs[0], bg.inputs[0]); o = N('ShaderNodeOutputWorld'); ln(bg.outputs[0], o.inputs[0]); return w


def kind(name, color):
    """Street lamps and plain warm shop doors can be colored later. Every other light keeps the color it has."""
    r, g, b = color
    return 'street' if name.startswith('lamp') else 'shop' if name.startswith('shop') and abs(g / r - .75) < .06 and b / r < .6 else 'own'


def state(part, season='summer'):
    """Set the scene's switches for one part. Everything not named is off, but for the snow of the season."""
    sc = bpy.context.scene; knobs = dict(night=0., street=0., all=0., pure=0., dayglow=0., roomday=0., farlit=0., **WEATHER.get(season, dict(snow=0., wet=0.))); sc.world = dome((None, None, None))
    if part == 'a':
        sc.world = dome((0, 1, 2))
    elif part == 'b':
        sc.world = dome((3, None, None))
    elif part == 'w':
        knobs.update(night=1., street=1., all=1., farlit=1.)
    for o in bpy.data.collections['lights'].objects:
        L = o.data; own = L['own'] = tuple(L.get('own') or L.color); L['full'] = L.get('full') or L.energy; k = kind(L.name, own); L.energy = L['full']
        o.hide_render = part not in ('b', 'w') or (k == 'own') != (part == 'w'); L.color = own if k == 'own' else BLUE if k == 'shop' else GREEN
    for o in bpy.data.objects:
        if o.name.startswith('part sun') or o.name == 'sun':
            o.hide_render = True
    if part[0] == 's':
        (az, el), n = SUNS[int(part[1])], 'part sun'; o = bpy.data.objects.get(n)
        if not o:
            L = bpy.data.lights.new(n, 'SUN'); L.angle = math.radians(.6); o = bpy.data.objects.new(n, L); sc.collection.objects.link(o)
        o.data.energy = math.pi; o.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az)); o.hide_render = False
    tag = part == 't'; flat = part in 'tk'          # k: a's colors and distances alone, in the dark, which takes a fraction of the time
    for m in bpy.data.materials:
        if tag and m.node_tree and 'tag' not in m.node_tree.nodes:      # everything without a number is black there, or numbers would shine on it
            t = m.node_tree; e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); o = t.nodes.new('ShaderNodeOutputMaterial'); o.name = 'tag'; t.links.new(e.outputs[0], o.inputs['Surface'])
        for n in m.node_tree.nodes if m.node_tree else ():
            if n.label.startswith('knob:') and n.label[5:] in knobs:
                n.outputs[0].default_value = knobs[n.label[5:]]
            if n.type == 'OUTPUT_MATERIAL' and 'tag' in m.node_tree.nodes:
                n.is_active_output = (n.name == 'tag') == tag
    y = sc.cycles; y.pixel_filter_type = 'BOX' if tag else 'BLACKMAN_HARRIS'; y.filter_width = .01 if tag else 1.5; y.max_bounces = 0 if flat else 6; y.diffuse_bounces = y.glossy_bounces = y.transmission_bounces = 0 if flat else 3; y.use_adaptive_sampling = not flat and part[0] != 's'; y.use_denoising = not flat and part[0] != 's'


def go(view, season, sets, samples, only='', folder=PARTS, width=W):
    os.makedirs(folder, exist_ok=True); sc = bpy.context.scene
    for name in sets.split(','):
        for q, i, j in [(1, 0, 0)] * (name == 'first') + SETS[name] if name in SETS else [tuple(map(int, name.split('-')))]:
            for part in only.split(',') if only else ('s0', 's1', 's2', 's3', 's4', 's5') if q == 1 else ('a', 'b', 'w', 't'):
                out = f'{folder}/{season}-{view}-{q}-{i}-{j}{part}'; sun = part[0] == 's'
                if os.path.exists(out + '.exr') or sun and q > 1:
                    continue
                w = width // 4 if sun else width; n = 1 if part == 't' else 512 if sun else max(16, samples // 2) if part == 'w' else samples; t0 = time.time(); sc.world = bpy.data.worlds['sky']
                scene.setup('empty-noon', view, f'{w * q}x{w * q * 9 // 16}' + (f'/{i},{j},{q},{q}' if q > 1 else ''), n, out + '.part'); state(part, season)
                v = sc.view_layers[0]; v.use_pass_glossy_color = v.use_pass_diffuse_indirect = True
                bpy.ops.render.render(write_still=True); os.replace(out + '.part.exr', out + '.exr'); os.replace(out + '.part.json', out + '.json'); print('part', part, q, i, j, round(time.time() - t0, 1), 's', flush=True)


def inside(box, q, i, j, w, h):
    """The part of a box that piece i, j of q by q shows, in its pixels: left, top, right, bottom. None if it shows none of it."""
    x0, y0, x1, y1 = (round(v * q * s - o * s) for v, s, o in zip(box, (w, h, w, h), (i, j, i, j))); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, w), min(y1, h)
    return (x0, y0, x1, y1) if x1 > x0 and y1 > y0 else None


def paste(old, new, x, y, soft):
    """Set a patch into a picture, fading in over so many pixels, except along the picture's own edge."""
    h, w = new.shape; H, W_ = old.shape; ramp = lambda n, a, b: np.minimum(1 if a else (np.arange(n) + .5) / soft, 1 if b else (n - np.arange(n) - .5) / soft).clip(0, 1) * np.ones(n) if soft else np.ones(n)
    k = ramp(h, y == 0, y + h == H)[:, None] * ramp(w, x == 0, x + w == W_)[None]; out = old.copy(); out[y:y + h, x:x + w] = old[y:y + h, x:x + w] * (1 - k) + new * k; return out


def redo(path, out, view, season, piece, at, samples, width=W):
    """Render some boxes of a finished piece again and set them in. path: the piece as it is, out: where to put the new one. piece: size, column, row, part. at: the boxes, in the piece's pixels."""
    import OpenEXR
    q, i, j, part = piece; sc = bpy.context.scene; h = width * 9 // 16; bit = os.path.join(os.path.dirname(out), f'patch-{season}'); sc.world = bpy.data.worlds['sky']
    scene.setup('empty-noon', view, f'{width * q}x{h * q}', 1 if part == 't' else samples, bit); state(part, season); v = sc.view_layers[0]; v.use_pass_glossy_color = v.use_pass_diffuse_indirect = True
    r = sc.render; r.use_border = r.use_crop_to_border = r.use_persistent_data = True; e = .25; new = []
    for x0, y0, x1, y1 in at:
        r.border_min_x, r.border_max_x = (i * width + x0 + e) / (width * q), (i * width + x1 + e) / (width * q); r.border_min_y, r.border_max_y = 1 - (j * h + y1 - e) / (h * q), 1 - (j * h + y0 - e) / (h * q)
        bpy.ops.render.render(write_still=True)
        with OpenEXR.File(bit + '.exr', separate_channels=True) as g:
            new.append({k: c.pixels.copy() for b in g.parts for k, c in b.channels.items()})
    r.use_persistent_data = False
    with OpenEXR.File(path, separate_channels=True) as f:
        for (x0, y0, x1, y1), g in zip(at, new):
            for a in f.parts:
                for k, c in a.channels.items():
                    if part == 'k' and k not in g:          # what only the denoiser needed
                        continue
                    n = g[k]; assert n.shape == (y1 - y0, x1 - x0), (n.shape, at); c.pixels = paste(c.pixels, n, x0, y0, 12 if any(s in k for s in ('Combined', 'Diffuse', 'Glossy')) and part != 't' else 0)
        f.write(out + '.new')
    os.replace(out + '.new', out)
    for e in ('.exr', '.json'):
        os.path.exists(bit + e) and os.remove(bit + e)


def patch(view, season, places, samples=64, folder=PARTS, width=W):
    for name in sorted(os.listdir(folder)):
        m = re.fullmatch(rf'{season}-{view}-(\d+)-(\d+)-(\d+)([abwt])\.exr', name); at = m and [b for b in (inside(p, *map(int, m.groups()[:3]), width, width * 9 // 16) for p in places) if b]
        if at:
            t0 = time.time(); redo(f'{folder}/{name}', f'{folder}/{name}', view, season, (*map(int, m.groups()[:3]), m[4]), at, samples, width); print('patched', name, len(at), 'boxes', round(time.time() - t0, 1), 's', flush=True)


# ---------------------------------------------------------------- one season out of another
def tiled(a, across):
    """The mean of each tile. a: rows, columns, values. The last row of tiles may hang over the edge."""
    s = a.shape[1] // across; a = np.pad(a, ((0, -a.shape[0] % s), (0, 0), (0, 0)), 'edge'); return a.reshape(a.shape[0] // s, s, across, s, -1).mean((1, 3))


def differs(a, b, across=80, lit=True):
    """Which tiles of the picture show something else in another season, with the tiles next to them, or, if lit, stand in other light."""
    seen = (np.abs(a['K'] - b['K']).max(-1) > .012) | (np.abs(a['z'] - b['z']) > .004 * np.minimum(a['z'], b['z'])); m = np.pad(tiled(seen[..., None].astype(np.float32), across)[..., 0] > .002, 1)
    m = np.max([np.roll(m, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1)], 0)[1:-1, 1:-1]
    if not lit:
        return m
    p, q = tiled(a['light'], across), tiled(b['light'], across); return m | ((np.abs(p - q) / (.5 * (p + q) + .05)).max(-1) > .08)


def boxes(m, spare=0):
    """The marked tiles in as few boxes as is worth it: two become one if that adds no more than so many tiles. Left, top, right, bottom, as shares of the picture."""
    m, B = m.copy(), []; size = lambda b: (b[2] - b[0]) * (b[3] - b[1]); both = lambda a, b: (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
    while m.any():
        todo = [tuple(np.argwhere(m)[0])]; m[todo[0]] = False; got = []
        while todo:
            y, x = todo.pop(); got.append((y, x))
            for p in [(y + a, x + b) for a in (-1, 0, 1) for b in (-1, 0, 1)]:
                if 0 <= p[0] < m.shape[0] and 0 <= p[1] < m.shape[1] and m[p]:
                    m[p] = False; todo.append(p)
        y, x = zip(*got); B.append((min(x), min(y), max(x) + 1, max(y) + 1))
    while pair := min(((size(both(a, b)) - size(a) - size(b), a, b) for k, a in enumerate(B) for b in B[k + 1:]), default=None):
        if pair[0] > spare:
            break
        B = [b for b in B if b not in pair[1:]] + [both(*pair[1:])]
    h, w = m.shape; return [(int(a) / w, int(b) / h, int(c) / w, int(d) / h) for a, b, c, d in sorted(B)]


def within(m, q, i, j):
    """Only the marked tiles that piece i, j of q by q shows."""
    h, w = m.shape; out = np.zeros_like(m); s = np.s_[int(j / q * h + 1e-6):math.ceil((j + 1) / q * h - 1e-6), int(i / q * w + 1e-6):math.ceil((i + 1) / q * w - 1e-6)]; out[s] = m[s]; return out


def look(view, season, folder=PARTS):
    """What a season looks like, only good enough to compare it with another: colors and distances sharp, light soft."""
    from pack import channels
    path = f'{folder}/{season}-{view}-look'; L = []
    for part, w, n in (('a', W, 1), ('a', W // 4, 128), ('b', W // 4, 128), ('w', W // 4, 128)):
        sc = bpy.context.scene; sc.world = bpy.data.worlds['sky']; scene.setup('empty-noon', view, f'{w}x{w * 9 // 16}', n, path); state(part, season); sc.view_layers[0].use_pass_glossy_color = True
        if n == 1:
            sc.cycles.use_denoising = sc.cycles.use_adaptive_sampling = False
        bpy.ops.render.render(write_still=True); f, ch = channels(path + '.exr'); K = f('Diffuse Color') + .5 * f('Glossy Color') + .02
        if n == 1:
            near = dict(K=K, z=np.minimum(next(ch[k] for k in ch if 'Depth.Z' in k), 1e5))
        else:
            L.append(f('Combined') if part == 'w' else f('Combined') / K)
    np.savez_compressed(path + '.npz', light=np.concatenate(L, -1), **near); os.remove(path + '.exr'); os.remove(path + '.json')


def vary(view, season, sets, base, samples=32, folder=PARTS, only='abwt'):
    """The pieces of a season made from another season's: a piece that looks the same is only marked as such, in the others the places that differ are rendered again.
    only: 'k' for the colors alone, for a season whose light the page takes from another."""
    m = differs(*(np.load(f'{folder}/{s}-{view}-look.npz') for s in (base, season)), lit=only != 'k'); print('differs in', round(float(m.mean()) * 100), '% of the picture', flush=True)
    if 'first' in sets.split(','):
        go(view, season, '1-0-0', samples, folder=folder)
    for q, i, j in [p for s in sets.split(',') for p in SETS[s]]:
        name, B = f'{view}-{q}-{i}-{j}', boxes(within(m, q, i, j), 10)
        if not B:
            open(f'{folder}/{season}-{name}.same', 'w').close(); continue
        for part in only:
            old, out = f'{folder}/{base}-{name}{"a" if part == "k" else part}', f'{folder}/{season}-{name}{part}'; at = [b for b in (inside(b, q, i, j, W, H) for b in B) if b]; t0 = time.time()
            if os.path.exists(out + '.exr'):
                continue
            redo(old + '.exr', out + '.part.exr', view, season, (q, i, j, part), at, max(16, samples // 2) if part == 'w' else samples)
            os.replace(out + '.part.exr', out + '.exr'); print('varied', part, q, i, j, len(at), 'boxes', round(sum((b[2] - b[0]) * (b[3] - b[1]) for b in at) / W / H * 100), '%', round(time.time() - t0, 1), 's', flush=True)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    if a[0] == 'look':
        look(a[1], a[2]); sys.exit()
    if a[0] == 'vary':
        vary(a[1], a[2], a[3], a[4], int(a[5]) if len(a) > 5 else 32, only=a[6] if len(a) > 6 else 'abwt'); sys.exit()
    if a[0] == 'patch':
        patch(a[1], a[2], [tuple(map(float, b.split(','))) for b in a[3].split('/')], int(a[4]) if len(a) > 4 else 64); sys.exit()
    go(a[0], a[1], a[2], int(a[3]) if len(a) > 3 else 32, a[4] if len(a) > 4 else '', *([a[5], int(a[6])] if len(a) > 6 else []))
