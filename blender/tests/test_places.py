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


class Garage(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod, cls.pts = built('garage')

    def test_shops_in_order(self):
        self.assertEqual(self.mod.SHOPS, [('Le Labo', 2, 14), ('Mootz', 14.6, 29), ('patio', 29.4, 38), ('yoga', 38, 48), ('7 Greens', 48, 56), ('corner shop', 56, 60)])
        self.assertEqual(self.mod.STAIR, (60, 67.6))

    def test_every_shop_has_its_sign(self):
        for name, u0, u1 in self.mod.SHOPS:
            if name != 'patio':
                self.assertTrue(self.mod.SIGNS.get(name), name)
                for text, a, b in self.mod.SIGNS[name]:
                    self.assertTrue(u0 - .1 <= a < b <= u1 + .1, (name, text, a, b))         # and no sign runs over into the shop next door

    def test_deck_is_where_the_real_one_is(self):
        self.assertAlmostEqual(self.mod.DECK, 33.2, 1)
        self.assertTrue(any(abs(p[2] - 33.2) < .05 for p in self.pts['garage/deck']))

    def test_parked_cars_stand_on_a_floor_inside(self):
        from kit import inside
        from place import outline
        p = outline('garage')
        self.assertGreater(len(self.mod.CARS), 60)
        for x, y, z, a in self.mod.CARS:
            self.assertTrue(inside(p, x, y), (x, y))
            self.assertLess(abs((z - 5) / self.mod.FLOOR - round((z - 5) / self.mod.FLOOR)), .01)

    def test_patio_umbrellas(self):
        self.assertEqual(len(self.mod.UMBRELLAS), 4)


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
