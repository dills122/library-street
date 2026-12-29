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


class Library(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod, cls.pts = built('library')

    def test_seams_are_as_close_as_real_ones(self):
        self.assertGreaterEqual(len(self.mod.SEAMS), 5)          # one list of positions for each side of the roof
        for side in self.mod.SEAMS:
            self.assertLessEqual(max((b - a for a, b in zip(side, side[1:])), default=0), .8)

    def test_roof_is_copper(self):
        M = Mesh()
        self.mod.make(M, 'summer')
        n = {mat: len(d['n']) for (obj, mat), d in M.g.items() if obj == 'library/roof'}
        self.assertEqual(max(n, key=n.get), 'copper')

    def test_roof_covers_the_walls(self):
        from kit import inside
        from place import outline
        eave = self.mod.EAVE
        for x, y in outline('library'):
            self.assertTrue(inside(eave, x, y), (x, y))

    def test_flat_part_of_the_roof_has_no_gaps(self):
        from kit import inside
        M = Mesh()
        self.mod.make(M, 'summer')
        d = M.g[('library/flat', 'roof')]
        area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
        flat = self.mod.FLAT
        self.assertTrue(all(inside(self.mod.EAVE, x, y) for x, y in flat))
        turn = [(b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) for a, b, c in zip(flat, flat[1:] + flat[:1], flat[2:] + flat[:2])]
        self.assertGreater(min(turn), -1e-6)                    # it never folds back over itself
        self.assertGreater(area(flat), 300)

    def test_lincoln_faces_the_street(self):
        import math
        x, y, a = self.mod.LINCOLN
        self.assertLess(math.dist((x, y), (-7, 47)), .5)
        away = math.atan2(y - 33, x - 5.5)                       # he has his back to the round end of the library
        self.assertGreater(math.cos(a - away), .95)
        z = [p[2] for p in self.pts['lawn/Lincoln']]
        self.assertTrue(min(z) < .1 and 4. < max(z) < 4.8)

    def test_trees_do_not_grow_in_walls(self):
        from kit import inside
        from place import outline
        for x, y, h in self.mod.TREES:
            self.assertFalse(inside(outline('library'), x, y), (x, y))


class Around(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod, cls.pts = built('around')

    def test_two_cars_to_a_train_and_it_is_in_the_picture(self):
        from place import project
        self.assertEqual(len(self.mod.TRAIN), 2)
        (x0, y0, _), (x1, y1, _) = self.mod.TRAIN
        self.assertTrue(12.5 < ((x0 - x1) ** 2 + (y0 - y1) ** 2) ** .5 < 14)
        for x, y, _ in self.mod.TRAIN:
            p = project('view', (x, y, 9.5))
            self.assertTrue(p and .02 < p[0] < .98 and .02 < p[1] < .98, p)

    def test_beam_is_high_enough_to_walk_under(self):
        self.assertAlmostEqual(min(p[2] for p in self.pts['mover/beam']), 6.6, places=2)

    def test_columns_stand_clear(self):
        import numpy as np
        import ground
        from place import PLAN
        self.assertGreater(len(self.mod.COLUMNS), 6)
        one = lambda v: np.array([[float(v)]])
        for x, y in self.mod.COLUMNS:
            self.assertGreater(min(float(ground.poly_sdf(one(x), one(y), b['pts'])[0, 0]) for b in PLAN['buildings'] if not b['part']), 4, (x, y))
            self.assertGreater(min(float(ground.seg(one(x), one(y), a, b)[0][0, 0]) for c in PLAN['crossings'] for a, b in zip(c, c[1:])), 2.2, (x, y))

    def test_the_gym_is_full_of_machines(self):
        from kit import inside
        from place import outline
        self.assertGreaterEqual(len(self.mod.MACHINES), 20)
        for kind, x, y, z in self.mod.MACHINES:
            self.assertTrue(inside(outline('ymca'), x, y), (kind, x, y))

    def test_nothing_of_the_tower_hides_the_street(self):
        from place import TERRACE
        for name, pts in self.pts.items():
            if 'tower' in name:
                self.assertFalse([p for p in pts if p[1] > TERRACE[1] + .5 and p[2] > TERRACE[2] - 1.6 and p[0] > -6], name)


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
