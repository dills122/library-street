"""Checks a built scene: everything the design promises can still be seen from the terrace, and nothing has slipped in front of it.

  blender -b --python-exit-code 1 -P check.py -- build/summer.blend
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
    """(share of the place in plain sight, what is most in the way)."""
    _, prefix, points = next(m for m in MUST_SEE if m[0] == name)
    sc, dg = bpy.context.scene, bpy.context.evaluated_depsgraph_get()
    if not any(group(o).startswith(prefix) for o in sc.objects):
        return 0., 'nothing: it is not in the scene'
    ok, own, block, eye = 0, 0, collections.Counter(), Vector(TERRACE)
    for p in points:
        d = Vector(p) - eye; hit, at, _, _, o, _ = sc.ray_cast(dg, eye, d.normalized(), distance=d.length + 3)
        own += bool(hit and group(o).startswith(prefix))
        if not hit or group(o).startswith(prefix) or (at - eye).length > d.length - .3:
            ok += 1
        else:
            block[group(o)] += 1
    if not own and not block:
        return 0., 'nothing: it is not where it should be'
    return ok / len(points), block.most_common(1)[0][0] if block else None


def report():
    bad = 0
    for name, _, _ in MUST_SEE:
        share, blocker = seen(name); fine = share >= ENOUGH; bad += not fine
        print(f"{'ok  ' if fine else 'BAD '} {name:28s} {share:4.0%} in sight{f', behind {blocker}' if blocker else ''}")
    return bad


# ---------------------------------------------------------------- signs, in a finished picture
HIDDEN = {'QUEENS': "behind the Hudson's block"}         # signs that this spot cannot show, and why


def sign(im, clear=None):
    """Of the pixels in plain sight: (share of the lit part that is burnt out to pure white, how far the letters stand off their ground in brightness, how colorful the lit part is)."""
    im = im[clear] if clear is not None else im.reshape(-1, 3); l = im @ np.array((.3, .59, .11), np.float32); lo, hi = np.percentile(l, 25), np.percentile(l, 95); lit = im[l > max(.45, (lo + hi) / 2)]
    if not len(lit):
        return 0., float(hi - lo), 1.
    return float((lit.min(-1) > .985).mean()), float(hi - lo), float(np.median(np.ptp(lit, -1) / lit.max(-1)))


def faded(colorful, color):
    """Has a colored sign turned nearly white? White ones may stay white."""
    own = (max(color) - min(color)) / max(color); return own > .3 and colorful < .2 * own


def covered(z, far):
    """Does something nearer hide more than a third of a sign that is this far off?"""
    return float((z < far - 1.5).mean()) > .35


def judge(s, info, im, depth):
    """('ok', 'BAD', 'skip' or 'out', why) for one sign in a finished picture. 'out': it faces away or is not in the frame."""
    h, w = im.shape[:2]; cam = info['cam']; eye = (CAMS[cam] if isinstance(cam, str) else cam)[0]; a, b = s['at'][:2]; out = ((b[1] - a[1]), -(b[0] - a[0])); p = [project(cam, q, w / h) for q in s['at']]
    if out[0] * (eye[0] - a[0]) + out[1] * (eye[1] - a[1]) <= 0 or any(q is None or not (0 < q[0] < 1 and 0 < q[1] < 1) for q in p):
        return 'out', ''
    x0, x1, y0, y1 = min(q[0] for q in p) * w, max(q[0] for q in p) * w, min(q[1] for q in p) * h, max(q[1] for q in p) * h
    if y1 - y0 < 9 or x1 - x0 < 9:
        return 'skip', f'too small to read here, {x1 - x0:.0f} by {y1 - y0:.0f} pixels'
    box = slice(int(y0), int(y1) + 1), slice(int(x0), int(x1) + 1); ahead = [-r[2] for r in info['turn']]; far = min(sum(f * (v - e) for f, v, e in zip(ahead, q, eye)) for q in s['at'])
    if covered(depth[box], far):
        return ('skip', 'covered, as expected: ' + HIDDEN[s['text']]) if s['text'] in HIDDEN else ('BAD', 'covered by something nearer')
    white, contrast, colorful = sign(im[box], depth[box] >= far - 1.5); pale = faded(colorful, s['color'])
    return 'ok' if white <= .1 and contrast >= .2 and not pale else 'BAD', f"{white:4.0%} burnt out, contrast {contrast:.2f}{', its color is gone' if pale else ''}"


def tally(verdicts):
    """How many things are wrong. A picture without one sign that could be judged proves nothing, so that is wrong too."""
    return verdicts.count('BAD') or int('ok' not in verdicts)


def signs(path):
    """Look at every lit sign in a picture made by scene.py and finish.py."""
    import OpenImageIO as oi
    from finish import layers
    depth = layers(path + '.exr')['z']; info = json.load(open(path + '.json')); im = oi.ImageBuf(path + '.jpg').get_pixels(oi.FLOAT)[..., :3]; found = []
    season = {'autumn': 'autumn', 'snow': 'winter'}.get(info['look'], 'summer')
    for s in json.load(open(f'{HERE}/build/{season}-place.json'))['signs']:
        verdict, why = judge(s, info, im, depth)
        if verdict != 'out':
            found.append(verdict); print(f"{verdict:4s} {os.path.basename(path):14s} {s['text']:18s} {why}")
    if 'ok' not in found and 'BAD' not in found:
        print(f'BAD  {os.path.basename(path):14s} no lit sign here is big enough to judge: render it larger, or closer')
    return tally(found)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if a and a[0] == 'signs':
        raise SystemExit(1 if sum(signs(p) for p in a[1:]) or not a[1:] else 0)
    if a and a[0].endswith('.blend'):
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a[0]))
    bpy.context.view_layer.update()
    if report():
        raise SystemExit(1)
