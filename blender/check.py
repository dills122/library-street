"""Checks a built scene: everything the design promises can still be seen from the terrace, and nothing has slipped in front of it.

  blender -b build/summer.blend --python-exit-code 1 -P check.py
"""
import collections
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Vector
from place import MUST_SEE, TERRACE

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


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if a and a[0].endswith('.blend'):
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a[0]))
    bpy.context.view_layer.update()
    if report():
        raise SystemExit(1)
