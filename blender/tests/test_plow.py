"""Which snow goes first: the tracks, then the lanes, the bank at the curb last, and what is no street never."""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import ground as G
import plow as P

WAYS = P.lanes()
V = P.order(WAYS)


def at(x, y):
    return float(V[int((y - G.Y0) / P.STEP), int((x - G.X0) / P.STEP)])


class Plow(unittest.TestCase):
    def test_tracks_then_lane_then_bank(self):
        (x0, y0), (x1, y1) = min((s for w in WAYS for s in zip(w, w[1:])), key=lambda s: np.hypot(s[0][0] - 28, s[0][1] - 30))       # on Library Street, before the shops
        l = np.hypot(x1 - x0, y1 - y0); n = (-(y1 - y0) / l, (x1 - x0) / l)
        for side in (-1, 1):
            assert at(x0 + n[0] * .82 * side, y0 + n[1] * .82 * side) > .85
        assert .6 < at(x0, y0) < .85
        across = [at(x0 + n[0] * d, y0 + n[1] * d) for d in np.arange(-12, 12, .1)]
        assert min(across) < .05, 'a bank of snow at the curb'

    def test_what_is_no_street_keeps_its_snow(self):
        X, Y = np.meshgrid(G.X0 + (np.arange(V.shape[1]) + .5) * P.STEP, G.Y0 + (np.arange(V.shape[0]) + .5) * P.STEP)
        off = G.road_sdf(X, Y) > .3
        walked = V[off] > .05
        assert walked.mean() < .03, 'only the shovelled walk and the crossings are clear beside the streets'
        assert V[off].max() < .8, 'and no car drives there'

    def test_every_lane_is_plowed(self):
        for w in WAYS:
            inside = [(x, y) for x, y in w if G.X0 + 6 < x < G.X1 - 6 and G.Y0 + 6 < y < G.Y1 - 6]
            assert np.mean([at(x, y) > .55 for x, y in inside]) > .97


class Hold(unittest.TestCase):
    """How long snow lies at each spot of the ground, for the days on which it melts."""
    H = P.holds(V, np.zeros(V.shape, bool))

    def test_lanes_go_first_then_the_walks_and_the_bank_along_the_curb_last(self):
        X, Y = np.meshgrid(G.X0 + (np.arange(V.shape[1]) + .5) * P.STEP, G.Y0 + (np.arange(V.shape[0]) + .5) * P.STEP); curb = -G.road_sdf(X, Y); H = self.H
        assert H[V > .9].max() < .16; assert .4 < np.median(H[curb < -1.5]) < .6; assert H[(np.abs(curb + .15) < .5) & (V < .2)].min() > .85, 'but for the crossings'; assert (H[np.abs(curb + .15) < .5] > .85).mean() > .92; assert np.abs(np.diff(H, axis=1))[(np.abs(curb + .15) < 1.4)[:, 1:] & (V < .05)[:, 1:]].max() < .3, 'no staircase along its edge'; assert np.median(H[(curb < -.8) & (V > .6)]) < .4, 'a shovelled walk is clear early'

    def test_grass_keeps_it_longer_than_stone(self):
        lawn = np.zeros(V.shape, bool); lawn[495:510, 480:495] = True; assert P.holds(V, lawn)[lawn].min() > .7

    def test_both_come_out_of_the_file_as_they_went_in(self):
        import tempfile
        from PIL import Image
        with tempfile.TemporaryDirectory() as t:
            P.save(V, self.H, t + '/a.webp'); a = np.flipud(np.asarray(Image.open(t + '/a.webp').convert('RGB'), np.float32) / 255); assert os.path.getsize(t + '/a.webp') < 260e3, os.path.getsize(t + '/a.webp')
        for k, v in enumerate((V, self.H)):
            assert np.abs(a[..., k] - v).mean() < .012 and np.percentile(np.abs(a[..., k] - v), 99.5) < .09, (k, np.abs(a[..., k] - v).mean())

if __name__ == '__main__':
    unittest.main()
