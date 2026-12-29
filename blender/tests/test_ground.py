"""Tyre tracks in the snow."""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import ground


class Ruts(unittest.TestCase):
    def test_wheels_clear_two_lines_in_each_lane(self):
        gone = ground.ruts(np.full(4, 20.), np.array((0., .95, 2.6, 5.)), 40., 1.)
        self.assertLess(gone[0], .1); self.assertGreater(gone[1], .5); self.assertGreater(gone[2], .5); self.assertLess(gone[3], .01)

    def test_both_lanes_alike(self):
        v = np.linspace(0, 4, 9)
        np.testing.assert_allclose(ground.ruts(np.full(9, 20.), v, 40., 1.), ground.ruts(np.full(9, 20.), -v, 40., 1.))

    def test_tracks_never_curl_around_the_end_of_a_street(self):
        self.assertEqual(ground.ruts(np.array((-.6, 40.6)), np.array((.95, .95)), 40., 1.).max(), 0)


if __name__ == '__main__':
    unittest.main()
