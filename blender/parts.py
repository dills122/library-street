"""Renders the empty street's light in parts, so the live painting can mix any hour of any day. From Capitol Park.

  blender -b build/summer.blend --python-exit-code 1 -P parts.py -- view summer first,rest,sharp [samples] [parts, such as s0,s1]

After a small change, one patch can be rendered again and set into every finished piece that shows it (left, top, right, bottom as shares of the picture):
  blender -b build/summer.blend --python-exit-code 1 -P parts.py -- patch view summer .285,.604,.300,.621 [samples]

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


def state(part):
    """Set the scene's switches for one part. Everything not named is off."""
    sc = bpy.context.scene; knobs = dict(night=0., street=0., all=0., pure=0., dayglow=0., roomday=0., farlit=0.); sc.world = dome((None, None, None))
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
    tag = part == 't'
    for m in bpy.data.materials:
        if tag and m.node_tree and 'tag' not in m.node_tree.nodes:      # everything without a number is black there, or numbers would shine on it
            t = m.node_tree; e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); o = t.nodes.new('ShaderNodeOutputMaterial'); o.name = 'tag'; t.links.new(e.outputs[0], o.inputs['Surface'])
        for n in m.node_tree.nodes if m.node_tree else ():
            if n.label.startswith('knob:') and n.label[5:] in knobs:
                n.outputs[0].default_value = knobs[n.label[5:]]
            if n.type == 'OUTPUT_MATERIAL' and 'tag' in m.node_tree.nodes:
                n.is_active_output = (n.name == 'tag') == tag
    y = sc.cycles; y.pixel_filter_type = 'BOX' if tag else 'BLACKMAN_HARRIS'; y.filter_width = .01 if tag else 1.5; y.max_bounces = 0 if tag else 6; y.diffuse_bounces = y.glossy_bounces = y.transmission_bounces = 0 if tag else 3; y.use_adaptive_sampling = not tag and part[0] != 's'; y.use_denoising = not tag and part[0] != 's'


def go(view, season, sets, samples, only='', folder=f'{HERE}/build/parts', width=W):
    os.makedirs(folder, exist_ok=True); sc = bpy.context.scene
    for name in sets.split(','):
        for q, i, j in [(1, 0, 0)] * (name == 'first') + SETS[name] if name in SETS else [tuple(map(int, name.split('-')))]:
            for part in only.split(',') if only else ('s0', 's1', 's2', 's3', 's4', 's5') if q == 1 else ('a', 'b', 'w', 't'):
                out = f'{folder}/{season}-{view}-{q}-{i}-{j}{part}'; sun = part[0] == 's'
                if os.path.exists(out + '.exr') or sun and q > 1:
                    continue
                w = width // 4 if sun else width; n = 1 if part == 't' else 512 if sun else max(16, samples // 2) if part == 'w' else samples; t0 = time.time(); sc.world = bpy.data.worlds['sky']
                scene.setup('empty-noon', view, f'{w * q}x{w * q * 9 // 16}' + (f'/{i},{j},{q},{q}' if q > 1 else ''), n, out + '.part'); state(part)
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


def patch(view, season, box, samples=64, folder=f'{HERE}/build/parts', width=W):
    import OpenEXR
    sc = bpy.context.scene; h = width * 9 // 16
    for name in sorted(os.listdir(folder)):
        m = re.fullmatch(rf'{season}-{view}-(\d+)-(\d+)-(\d+)([abwt])\.exr', name); at = m and inside(box, *map(int, m.groups()[:3]), width, h)
        if not at:
            continue
        q, i, j, part = *map(int, m.groups()[:3]), m[4]; x0, y0, x1, y1 = at; t0 = time.time(); bit = f'{folder}/patch'; sc.world = bpy.data.worlds['sky']
        scene.setup('empty-noon', view, f'{width * q}x{h * q}', 1 if part == 't' else samples, bit); state(part); v = sc.view_layers[0]; v.use_pass_glossy_color = v.use_pass_diffuse_indirect = True
        r = sc.render; r.use_border = r.use_crop_to_border = True; e = .25; r.border_min_x, r.border_max_x = (i * width + x0 + e) / (width * q), (i * width + x1 + e) / (width * q); r.border_min_y, r.border_max_y = 1 - (j * h + y1 - e) / (h * q), 1 - (j * h + y0 - e) / (h * q)
        bpy.ops.render.render(write_still=True)
        with OpenEXR.File(f'{folder}/{name}', separate_channels=True) as f, OpenEXR.File(bit + '.exr', separate_channels=True) as g:
            for a, b in zip(f.parts, g.parts, strict=True):
                for k, c in a.channels.items():
                    n = b.channels[k].pixels; assert n.shape == (y1 - y0, x1 - x0), (n.shape, at); c.pixels = paste(c.pixels, n, x0, y0, 12 if any(s in k for s in ('Combined', 'Diffuse', 'Glossy')) and part != 't' else 0)
            f.write(f'{folder}/{name}.new')
        os.replace(f'{folder}/{name}.new', f'{folder}/{name}'); print('patched', name, at, round(time.time() - t0, 1), 's', flush=True)
    for e in ('.exr', '.json'):
        os.path.exists(f'{folder}/patch{e}') and os.remove(f'{folder}/patch{e}')


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    if a[0] == 'patch':
        patch(a[1], a[2], tuple(map(float, a[3].split(','))), int(a[4]) if len(a) > 4 else 64); sys.exit()
    go(a[0], a[1], a[2], int(a[3]) if len(a) > 3 else 32, a[4] if len(a) > 4 else '', *([a[5], int(a[6])] if len(a) > 6 else []))
