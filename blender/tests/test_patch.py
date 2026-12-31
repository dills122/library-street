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


class Vary(unittest.TestCase):
    """One season made out of another: only what differs is rendered again."""

    def looks(self, **more):
        rng = np.random.default_rng(3); a = dict(K=rng.random((180, 320, 3)).astype(np.float32), z=np.full((180, 320), 80., np.float32), light=np.ones((45, 80, 3), np.float32)); return a, {**{k: v.copy() for k, v in a.items()}, **more}

    def test_boxes_cover_every_changed_spot_and_little_else(self):
        a, b = self.looks(); blobs = [(40, 60, 12), (120, 240, 9), (20, 300, 5)]; hit = np.zeros((180, 320), bool)
        for y, x, r in blobs:
            hit[y - r:y + r, x - r:x + r] = True
        b['K'][hit] += .2; m = parts.differs(a, b, 40); B = parts.boxes(m, 0); inside = np.zeros((180, 320), bool)
        for x0, y0, x1, y1 in B:
            inside[round(y0 * 180):round(y1 * 180), round(x0 * 320):round(x1 * 320)] = True
        self.assertTrue(inside[hit].all()); self.assertLess(inside.mean(), .12); self.assertEqual(len(B), 3)

    def test_the_same_scene_twice_has_no_differences_even_with_a_little_noise_in_the_light(self):
        a, b = self.looks(); self.assertFalse(parts.differs(a, b, 40).any()); b['light'] *= 1 + .02 * np.random.default_rng(1).normal(size=b['light'].shape).astype(np.float32); self.assertFalse(parts.differs(a, b, 40).any())

    def test_a_shadow_that_is_gone_counts_as_a_difference(self):
        a, b = self.looks(); b['light'][20:26, 30:40] = 1.4; m = parts.differs(a, b, 40); self.assertTrue(m[10:13, 15:20].all()); self.assertLess(m.mean(), .1)

    def test_other_light_is_no_difference_where_only_colors_are_wanted(self):
        a, b = self.looks(); b['light'][20:26, 30:40] = 1.4; self.assertFalse(parts.differs(a, b, 40, lit=False).any()); b['K'][40:60, 40:60] += .2; self.assertTrue(parts.differs(a, b, 40, lit=False).any())

    def test_boxes_close_together_become_one_and_far_ones_do_not(self):
        m = np.zeros((20, 40), bool); m[2:5, 2:5] = m[2:5, 7:10] = True; self.assertEqual(len(parts.boxes(m, 0)), 2); self.assertEqual(parts.boxes(m, 8), [(2 / 40, 2 / 20, 10 / 40, 5 / 20)]); m[15:18, 30:35] = True; self.assertEqual(len(parts.boxes(m, 8)), 2)

    def test_only_the_boxes_of_a_piece_are_rendered_for_it(self):
        m = np.zeros((16, 32), bool); m[1, 1] = m[14, 30] = True
        self.assertEqual(parts.within(m, 2, 0, 0).sum(), 1); self.assertEqual(parts.within(m, 2, 1, 0).sum(), 0); self.assertEqual(parts.within(m, 2, 1, 1).sum(), 1); self.assertEqual(parts.within(m, 1, 0, 0).sum(), 2)


if __name__ == '__main__':
    unittest.main()
