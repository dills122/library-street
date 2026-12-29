import os
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from finish import save


class Sheet(unittest.TestCase):
    def test_pictures_of_any_size_share_a_sheet(self):
        import OpenImageIO as oi
        import sheet
        with tempfile.TemporaryDirectory() as d:
            save(d + '/a.png', np.ones((90, 160, 3)) * .2); save(d + '/b.png', np.ones((180, 320, 3)) * .8); save(d + '/c.png', np.ones((90, 160, 3)) * .5)
            sheet.sheet(d + '/out.png', [d + '/a.png', d + '/b.png', d + '/c.png'], across=2, wide=100)
            im = oi.ImageBuf(d + '/out.png').get_pixels(oi.FLOAT)
        self.assertEqual(im.shape[:2], (2 * 56 + 3 * 8, 2 * 100 + 3 * 8))
        self.assertAlmostEqual(float(im[36, 58, 0]), .2, 2); self.assertAlmostEqual(float(im[36, 166, 0]), .8, 2); self.assertAlmostEqual(float(im[100, 58, 0]), .5, 2)


if __name__ == '__main__':
    unittest.main()
