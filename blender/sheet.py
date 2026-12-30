"""Puts pictures side by side, to compare them at a glance.

  blender -b --factory-startup -P sheet.py -- build/sheet.jpg 2 build/noon-view-painted.png build/dusk-view-painted.png ...      (2 = how many across)
"""
import os
import sys

import numpy as np
import OpenImageIO as oi

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from finish import save

GAP = 8


def sheet(out, paths, across=2, wide=960):
    tall = round(wide * 9 / 16); rows = -(-len(paths) // across)
    S = np.full((rows * (tall + GAP) + GAP, across * (wide + GAP) + GAP, 3), .09, np.float32)
    for i, p in enumerate(paths):
        a = oi.ImageBufAlgo.resize(oi.ImageBuf(p), roi=oi.ROI(0, wide, 0, tall, 0, 1, 0, 3)).get_pixels(oi.FLOAT)
        y, x = GAP + i // across * (tall + GAP), GAP + i % across * (wide + GAP); S[y:y + tall, x:x + wide] = a[..., :3]
    save(out, S)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    sheet(a[0], a[2:], int(a[1]))
