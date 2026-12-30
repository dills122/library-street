"""How far a picture of the live view is from the finished still that was approved, in steps of 255.

  blender -b --factory-startup --python-exit-code 1 -P against.py -- stills/snow-view.jpg winter.jpg      (more pictures may follow)

Take the live picture at the same moment, with live/look.mjs. Colors are compared patch by patch, a 32nd of the width each, so brushstrokes
and people that stand elsewhere hardly count. Fails above 12. The live view was 7.8 to 11.7 away in December 2026.
"""
import os
import sys

import numpy as np
import OpenImageIO as oi

LIMIT = 12


def patches(path, across=32, down=18, size=16):
    im = oi.ImageBufAlgo.resize(oi.ImageBuf(path), roi=oi.ROI(0, across * size, 0, down * size, 0, 1, 0, 3))
    return im.get_pixels(oi.FLOAT)[..., :3].reshape(down, size, across, size, 3).mean((1, 3)) * 255


def apart(still, live):
    return float(np.abs(patches(still) - patches(live)).mean())


if __name__ == '__main__':
    still, *live = sys.argv[sys.argv.index('--') + 1:]; far = 0
    for p in live:
        d = apart(still, p); far += d > LIMIT; print(f'{os.path.basename(p)}: {d:.1f} from {os.path.basename(still)}' + (' TOO FAR' if d > LIMIT else ''))
    sys.exit(far > 0)
