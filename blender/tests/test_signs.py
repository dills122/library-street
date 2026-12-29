"""The check that lit signs keep their color and their letters."""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import check


def board(letter, ground):
    """A picture with bars of one color on another, where letters would be."""
    im = np.zeros((40, 120, 3), np.float32) + ground
    for x in range(10, 110, 12):
        im[8:32, x:x + 5] = letter
    return im


class Signs(unittest.TestCase):
    def test_green_letters_on_dark_wood_are_fine(self):
        white, contrast, _ = check.sign(board((.3, .9, .35), (.2, .1, .06)))
        self.assertEqual(white, 0)
        self.assertGreater(contrast, .4)

    def test_a_burnt_out_sign_is_caught(self):
        self.assertGreater(check.sign(board((1, 1, 1), (.3, .3, .3)))[0], .9)

    def test_a_sign_that_lost_its_color_is_caught(self):
        lime = (.35, .9, .3)
        self.assertTrue(check.faded(check.sign(board((.96, .98, .96), (.2, .1, .06)))[2], lime))
        self.assertFalse(check.faded(check.sign(board((.55, .95, .5), (.2, .1, .06)))[2], lime))
        self.assertFalse(check.faded(check.sign(board((.95, .95, .93), (.2, .1, .06)))[2], (.95, .93, .85)))        # white letters are allowed to be white

    def verdict(self, text, z=90., im=None):
        """What the check says about one sign 2 m wide, straight ahead, in a picture 1200 pixels wide."""
        s = dict(text=text, color=[.35, .9, .3], at=[[-1, 90, 0], [1, 90, 0], [1, 90, .7], [-1, 90, .7]])
        info = dict(cam=((0, 0, 0), (0, 90, 0), 12, 0), turn=[[1, 0, 0], [0, 0, -1], [0, 1, 0]])
        return check.judge(s, info, board((.4, .9, .35), (.2, .1, .06)) if im is None else im, np.full((675, 1200), z, np.float32))

    def test_every_sign_in_the_picture_gets_a_verdict(self):
        im = np.zeros((675, 1200, 3), np.float32) + (.2, .1, .06)
        for x in range(530, 670, 12):
            im[300:340, x:x + 5] = (.4, .9, .35)
        self.assertEqual(self.verdict('SEVEN GREENS', im=im)[0], 'ok')
        self.assertEqual(self.verdict('SEVEN GREENS', 40., im)[0], 'BAD')           # a board in front of it
        self.assertIn('covered', self.verdict('SEVEN GREENS', 40., im)[1])
        self.assertEqual(self.verdict('QUEENS', 40., im)[0], 'skip')                # known to be behind the Hudson's block
        small = check.judge(dict(text='OPEN', color=[1, 0, 0], at=[[-.1, 90, 0], [.1, 90, 0], [.1, 90, .05], [-.1, 90, .05]]), dict(cam=((0, 0, 0), (0, 90, 0), 12, 0), turn=[[1, 0, 0], [0, 0, -1], [0, 1, 0]]), im, np.full((675, 1200), 90., np.float32))
        self.assertEqual(small[0], 'skip')
        self.assertIn('small', small[1])

    def test_nothing_to_judge_is_not_a_pass(self):
        self.assertTrue(check.tally([]))
        self.assertTrue(check.tally(['skip', 'skip']))
        self.assertFalse(check.tally(['skip', 'ok']))
        self.assertTrue(check.tally(['ok', 'BAD']))

    def test_letters_that_drown_are_caught(self):
        self.assertLess(check.sign(board((.8, .7, .5), (.75, .7, .5)))[1], .2)

    def test_a_sign_behind_a_lamp_is_not_judged(self):
        z = np.full((40, 120), 90., np.float32); self.assertFalse(check.covered(z, 91.))
        z[:, 40:90] = 60.; self.assertTrue(check.covered(z, 91.))

    def test_a_lamp_in_front_does_not_count_as_burnt_out(self):
        im = board((.3, .9, .35), (.2, .1, .06)); im[:, 60:80] = 1.; clear = np.ones(im.shape[:2], bool); clear[:, 60:80] = False
        self.assertGreater(check.sign(im)[0], .1); self.assertEqual(check.sign(im, clear)[0], 0)

    def test_every_lit_sign_is_on_the_list(self):
        import corner
        import fronts
        import garage
        from kit import Mesh
        fronts.SIGNS.clear()
        for m in (corner, garage):
            m.make(Mesh(), 'summer')
        said = {s['text'] for s in fronts.SIGNS}
        self.assertTrue({'MOOTZ', 'SEVEN GREENS', 'VICENTE’S'} <= said, said)
        for s in fronts.SIGNS:
            self.assertEqual(len(s['at']), 4)
            self.assertEqual(len(s['color']), 3)
            self.assertGreater(s['at'][2][2], s['at'][0][2])


if __name__ == '__main__':
    unittest.main()
