import os
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from finish import save


class Against(unittest.TestCase):
    def measure(self, a, b):
        import against
        with tempfile.TemporaryDirectory() as d:
            save(d + '/a.png', a); save(d + '/b.png', b)
            return against.apart(d + '/a.png', d + '/b.png')

    def test_the_same_picture_is_no_distance_away(self):
        a = np.random.default_rng(1).random((90, 160, 3)); self.assertEqual(self.measure(a, a), 0)

    def test_the_distance_is_counted_in_steps_of_255(self):
        a = np.full((90, 160, 3), .4); self.assertAlmostEqual(self.measure(a, a + 20 / 255), 20, 0)

    def test_a_wrong_color_counts_even_when_it_is_as_bright(self):
        a = np.full((90, 160, 3), .5); b = a + np.array((.1, 0, -.1)); self.assertGreater(self.measure(a, b), 15)

    def test_strokes_and_people_in_other_places_hardly_count_nor_does_size(self):
        r = np.random.default_rng(2); a = .5 + .2 * (r.random((360, 640, 3)) - .5); b = .5 + .2 * (r.random((720, 1280, 3)) - .5); self.assertLess(self.measure(a, b), 2)


if __name__ == '__main__':
    unittest.main()
