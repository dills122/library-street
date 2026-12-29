"""A patch rendered again lands in every piece that shows it, where it belongs, with no seam."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np

import parts


class Patch(unittest.TestCase):
    def test_a_box_is_found_in_the_pieces_that_show_it_and_in_no_other(self):
        box = (.24, .10, .26, .12)                       # fractions of the whole picture, from the top left
        self.assertEqual(parts.inside(box, 1, 0, 0, 1000, 500), (240, 50, 260, 60))
        self.assertEqual(parts.inside(box, 4, 0, 0, 1000, 500), (960, 200, 1000, 240))
        self.assertEqual(parts.inside(box, 4, 1, 0, 1000, 500), (0, 200, 40, 240))
        self.assertIsNone(parts.inside(box, 4, 2, 0, 1000, 500)); self.assertIsNone(parts.inside(box, 4, 0, 1, 1000, 500))

    def test_light_fades_in_at_the_edge_and_distances_do_not(self):
        old, new = np.zeros((40, 60), np.float16), np.ones((20, 30), np.float16)
        soft = parts.paste(old, new, 10, 5, 4); hard = parts.paste(old, new, 10, 5, 0)
        self.assertEqual(hard.sum(), 600); self.assertEqual((hard[5:25, 10:40]).min(), 1); self.assertEqual(soft.dtype, np.float16)
        self.assertEqual(soft[15, 25], 1); self.assertTrue(0 < soft[15, 10] < soft[15, 11] < soft[15, 13] < 1); self.assertEqual(soft[4].max(), 0); self.assertEqual(old.max(), 0)

    def test_at_the_edge_of_a_piece_it_does_not_fade_or_the_next_piece_would_show_a_line(self):
        soft = parts.paste(np.zeros((40, 60), np.float32), np.ones((40, 30), np.float32), 30, 0, 4); self.assertEqual(soft[0, 59], 1); self.assertEqual(soft[39, 45], 1); self.assertLess(soft[20, 30], 1)


if __name__ == '__main__':
    unittest.main()
