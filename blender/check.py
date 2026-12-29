"""Checks a built scene: everything the design promises can still be seen from the terrace, and nothing has slipped in front of it.

  blender -b build/summer.blend --python-exit-code 1 -P check.py
  blender -b --python-exit-code 1 -P check.py -- signs build/dusk-view build/dusk-mootz ...      are the lit signs still legible in these pictures?
"""
import collections
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import Vector
from place import CAMS, MUST_SEE, TERRACE, project

ENOUGH = .7         # share of a place that must be in plain sight; trees and lamps may cross the rest


def group(o):
    return o.name.split('.')[0]


def seen(name):
    """(share of the place in plain sight, what is most in the way). The share is None if the place is not in the scene."""
    _, prefix, points = next(m for m in MUST_SEE if m[0] == name)
    sc, dg = bpy.context.scene, bpy.context.evaluated_depsgraph_get()
    if not any(group(o).startswith(prefix) for o in sc.objects):
        return None, None
    ok, block, eye = 0, collections.Counter(), Vector(TERRACE)
    for p in points:
        d = Vector(p) - eye; hit, at, _, _, o, _ = sc.ray_cast(dg, eye, d.normalized(), distance=d.length + 3)
        if not hit or group(o).startswith(prefix) or (at - eye).length > d.length - .3:
            ok += 1
        else:
            block[group(o)] += 1
    return ok / len(points), block.most_common(1)[0][0] if block else None


def report():
    bad = 0
    for name, _, _ in MUST_SEE:
        share, blocker = seen(name); fine = share is None or share >= ENOUGH; bad += not fine
        print(f"{'ok  ' if fine else 'BAD '} {name:28s} {'not built yet' if share is None else f'{share:4.0%} in sight'}{f', behind {blocker}' if blocker else ''}")
    return bad


# ---------------------------------------------------------------- signs, in a finished picture
def sign(im, clear=None):
    """(share of the lit part that is burnt out to pure white, how far the letters stand off their ground in brightness), of the pixels in plain sight."""
    im = im[clear] if clear is not None else im.reshape(-1, 3); l = im @ np.array((.3, .59, .11), np.float32); lo, hi = np.percentile(l, 25), np.percentile(l, 95); lit = l > max(.45, (lo + hi) / 2)
    return float((im.min(-1)[lit] > .985).mean()) if lit.any() else 0., float(hi - lo)


def covered(z, far):
    """Does something nearer hide more than a third of a sign that is this far off?"""
    return float((z < far - 1.5).mean()) > .35


def signs(path):
    """Look at every lit sign that is in plain sight and big enough to read in a picture made by scene.py and finish.py."""
    import OpenImageIO as oi
    from finish import layers
    depth = layers(path + '.exr')['z']
    info = json.load(open(path + '.json')); im = oi.ImageBuf(path + '.jpg').get_pixels(oi.FLOAT)[..., :3]; h, w = im.shape[:2]; bad = 0; eye = CAMS[info['cam']][0]
    season = {'autumn': 'autumn', 'snow': 'winter'}.get(info['look'], 'summer')
    for s in json.load(open(f'{HERE}/build/{season}-place.json'))['signs']:
        a, b, _, d = s['at']; out = ((b[1] - a[1]), -(b[0] - a[0])); p = [project(info['cam'], q, w / h) for q in s['at']]
        if out[0] * (eye[0] - a[0]) + out[1] * (eye[1] - a[1]) <= 0 or any(q is None or not (0 < q[0] < 1 and 0 < q[1] < 1) for q in p):
            continue                                        # faces away, or is not in this picture
        x0, x1, y0, y1 = min(q[0] for q in p) * w, max(q[0] for q in p) * w, min(q[1] for q in p) * h, max(q[1] for q in p) * h
        if y1 - y0 < 9 or x1 - x0 < 9:
            continue
        box = slice(int(y0), int(y1) + 1), slice(int(x0), int(x1) + 1); ahead = [-r[2] for r in info['turn']]; far = min(sum(f * (v - e) for f, v, e in zip(ahead, q, eye)) for q in s['at'])
        if covered(depth[box], far):
            continue
        white, contrast = sign(im[box], depth[box] >= far - 1.5); fine = white <= .1 and contrast >= .2; bad += not fine
        print(f"{'ok  ' if fine else 'BAD '} {os.path.basename(path):14s} {s['text']:18s} {white:4.0%} burnt out, contrast {contrast:.2f}")
    return bad


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if a and a[0] == 'signs':
        raise SystemExit(1 if sum(signs(p) for p in a[1:]) else 0)
    if a and a[0].endswith('.blend'):
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a[0]))
    bpy.context.view_layer.update()
    if report():
        raise SystemExit(1)
