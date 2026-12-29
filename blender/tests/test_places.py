"""What makes each place recognizable is really there. The counts are kept by the code as it builds."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy

from kit import Mesh


def built(name, season='summer'):
    """A place module after building, and the points of each object it made."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mod, M = __import__(name), Mesh()
    mod.make(M, season)
    pts = {}
    for (obj, mat), d in M.g.items():
        pts.setdefault(obj, []).extend(d['v'])
    return mod, pts


class Fronts(unittest.TestCase):
    def test_sweep_keeps_its_distance_round_a_corner(self):
        import fronts
        M = Mesh()
        fronts.sweep(M, 'stone', [(0, 0), (10, 0), (10, 10)], [(0, 5), (1, 5), (1, 6), (0, 6)], '#ffffff')
        v = [p for d in M.g.values() for p in d['v']]
        self.assertAlmostEqual(max(p[0] for p in v), 11)         # 1 m out of the wall that faces east
        self.assertAlmostEqual(min(p[1] for p in v), -1)         # and 1 m out of the one that faces south
        self.assertIn((11., -1.), {(round(p[0], 6), round(p[1], 6)) for p in v})


class Corner(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod, cls.pts = built('corner')

    def test_facts(self):
        self.assertEqual(self.mod.FACTS, {'1274': dict(floors=6, bays=(4, 6), arches=10, attic=10), '1260': dict(floors=4, arches=2), '1250': dict(floors=6, groups=3, arches=3)})

    def test_1274_is_as_tall_as_the_real_one(self):
        self.assertTrue(27. <= max(p[2] for p in self.pts['corner/1274']) <= 28.)

    def test_each_building_stands_on_the_ground(self):
        for k in ('corner/1274', 'corner/1260', 'corner/1250', 'corner/vicente'):
            self.assertLess(min(p[2] for p in self.pts[k]), .2, k)

    def test_patio_umbrellas_stand_on_the_sidewalk(self):
        from place import LIBRARY_ST, front
        F, l = front('1250', LIBRARY_ST)
        self.assertGreaterEqual(len(self.mod.UMBRELLAS), 3)
        for x, y, colors in self.mod.UMBRELLAS:
            u, w = (x - F.o[0]) * F.t[0] + (y - F.o[1]) * F.t[1], (x - F.o[0]) * F.n[0] + (y - F.o[1]) * F.n[1]
            self.assertTrue(0 < u < l and 1.2 < w < 4.5, (u, w))


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
