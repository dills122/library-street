"""Which snow goes from the streets, and in what order, for the live painting: wheel tracks first, then the lanes, the gutters hardly ever, lawns and islands never.

  python3 with bpy: plow.py        after ground.py. Writes ../live/data/winter/road.webp (the ground without snow) and clear.webp (red: how readily the plow clears each spot; green: how long snow holds there when it melts)
"""
import json
import math
import os
import subprocess

import numpy as np

import ground as G

STEP = .2                                              # metres a pixel of clear.webp
HERE = os.path.dirname(os.path.abspath(__file__))


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lanes():
    return json.loads(subprocess.run(['node', f'{HERE}/lanes.mjs'], capture_output=True, check=True, text=True).stdout)


def order(ways, step=STEP):
    """1: clear at once, 0: snow stays all winter. First row is the south end."""
    W, H = round((G.X1 - G.X0) / step), round((G.Y1 - G.Y0) / step)
    X, Y = np.meshgrid(G.X0 + (np.arange(W) + .5) * step, G.Y0 + (np.arange(H) + .5) * step)
    curb = -G.road_sdf(X, Y)                           # metres in from the curb
    v = .5 * smooth(.45, 1.7, curb)                    # the plow leaves a bank along the curb
    lane = np.full((H, W), 99.)                        # how far to the middle of the nearest lane
    for pts in ways:
        pts = np.array(pts)
        for (x, y) in pts:
            i0, i1, j0, j1 = int((x - 3 - G.X0) / step), int((x + 3 - G.X0) / step) + 1, int((y - 3 - G.Y0) / step), int((y + 3 - G.Y0) / step) + 1
            if i1 <= 0 or j1 <= 0 or i0 >= W or j0 >= H:
                continue
            w = (slice(max(0, j0), min(H, j1)), slice(max(0, i0), min(W, i1)))
            lane[w] = np.minimum(lane[w], np.hypot(X[w] - x, Y[w] - y))
    inside = smooth(-.1, .5, curb)
    v = np.maximum(v, .68 * smooth(2., 1.2, lane) * inside)
    v = np.maximum(v, .97 * smooth(.62, .3, np.abs(lane - .82)) * inside)
    walk = np.zeros((H, W))                            # where people have trodden and shovelled
    for pts in G.PLAN['crossings']:
        for a, b in zip(pts, pts[1:]):
            if math.dist(a, b) > .5:
                d, _ = G.seg(X, Y, a, b)
                walk = np.maximum(walk, .64 * smooth(1.6, .8, d))
    a, b = np.array(G.LIBRARY[2]), np.array(G.LIBRARY[3]); t = (b - a) / math.dist(a, b)
    shops, on = np.abs(((X - a[0]) * G.U_[0] + (Y - a[1]) * G.U_[1]) - 9.2), (X - a[0]) * t[0] + (Y - a[1]) * t[1]
    walk = np.maximum(walk, .74 * smooth(1.5, .8, shops) * (curb < -.4) * smooth(-3, 0, on) * smooth(math.dist(a, b) + 1, math.dist(a, b) - 3, on))
    v = np.maximum(v, walk)
    edge = np.minimum.reduce([X - G.X0, G.X1 - X, Y - G.Y0, G.Y1 - Y])
    return np.clip(v * smooth(.5, 3., edge), 0, 1).astype(np.float32)


def holds(clear, grass):
    """How long snow lies on each spot of the ground when it goes by itself, 0 to 1: driven lanes first, then the walks, then the grass, and the bank the plow has pushed up along the curb last."""
    H, W = clear.shape; X, Y = np.meshgrid(G.X0 + (np.arange(W) + .5) * STEP, G.Y0 + (np.arange(H) + .5) * STEP); curb = -G.road_sdf(X, Y)
    v = np.where(curb > 0, 1 - .95 * clear, np.where(grass, .8, .5 - .3 * clear)); bank = smooth(1., .5, np.abs(curb + .15)) * smooth(.4, .2, clear); return (v * (1 - bank) + .93 * bank).astype(np.float32)          # with soft edges, or its outline would be a staircase


def save(clear, hold, path):
    from PIL import Image
    a = np.stack([clear, hold, hold * 0], -1); Image.fromarray((np.flipud(a) * 255 + .5).astype(np.uint8)).save(path, lossless=True, quality=100, method=6)


if __name__ == '__main__':
    from PIL import Image
    out = f'{HERE}/../live/data/winter'
    v = order(lanes())
    Image.MAX_IMAGE_PIXELS = None
    im = Image.open(f'{HERE}/build/ground-color.png').convert('RGB'); c = np.flipud(np.asarray(im.resize(v.shape[::-1], Image.BOX), np.float32))
    save(v, holds(v, c[..., 1] > 1.25 * c[..., 2]), f'{out}/clear.webp')
    im.resize((im.width * 2 // 5, im.height * 2 // 5), Image.LANCZOS).save(f'{out}/road.webp', quality=62, method=6)
    print({f: os.path.getsize(f'{out}/{f}') for f in ('clear.webp', 'road.webp')}, 'clear at once', float((v > .9).mean()), 'never', float((v < .05).mean()))
