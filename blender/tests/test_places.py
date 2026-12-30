"""What makes each place recognizable is really there. The counts are kept by the code as it builds."""
import math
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
        area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
        flat = self.mod.FLAT
        self.assertTrue(all(inside(self.mod.EAVE, x, y) for x, y in flat))
        turn = [(b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) for a, b, c in zip(flat, flat[1:] + flat[:1], flat[2:] + flat[:2])]
        self.assertGreater(min(turn), -1e-6)                    # it never folds back over itself
        self.assertGreater(area(flat), 300)

    def test_lincoln_faces_the_street(self):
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


def corners(car):
    """Nine points of a car seen from above: corners, middles of the sides, center."""
    x, y, a, kind = car[:4]
    l, w = {'truck': (2.8, 1.), 'van': (2.55, .99)}.get(kind, (2.4, .95))
    return [(x + math.cos(a) * i * l - math.sin(a) * j * w, y + math.sin(a) * i * l + math.cos(a) * j * w) for i in (-1, 0, 1) for j in (-1, 0, 1)]


def level(car):
    """How high a car stands: 0 on the street, its deck's height in the garage."""
    return car[6] if len(car) > 6 else 0


def gap(car, other):
    """Metres between a car and another car or a person (x, y), measured square to a side of one of them. 0 or less: they touch."""
    A, B = corners(car), corners(other) if len(other) > 2 else [other]
    apart = []
    for a in (car[2], car[2] + math.pi / 2) + ((other[2], other[2] + math.pi / 2) if len(other) > 2 else ()):
        p, q = ([x * math.cos(a) + y * math.sin(a) for x, y in S] for S in (A, B))
        apart.append(max(min(p) - max(q), min(q) - max(p)))
    return max(apart)


class Gap(unittest.TestCase):
    def test_a_car_parked_into_another(self):
        a = (0, 0, .3, 'car')
        self.assertLessEqual(gap(a, (2.45 * math.cos(.3), 2.45 * math.sin(.3), .3, 'car')), 0)
        self.assertLessEqual(gap(a, (1., 1., 1.8, 'truck')), 0)

    def test_someone_inside_a_car(self):
        self.assertLessEqual(gap((0, 0, 0, 'car'), (1.2, .45)), 0)

    def test_side_by_side_and_nose_to_tail(self):
        self.assertAlmostEqual(gap((0, 0, 0, 'car'), (0, 2.5, 0, 'car')), .6)
        self.assertAlmostEqual(gap((0, 0, 0, 'car'), (5.3, 0, 0, 'car')), .5)
        self.assertAlmostEqual(gap((0, 0, 0, 'car'), (0, 1.45)), .5)


class Street(unittest.TestCase):
    """Nobody walks through a wall, and nothing stands where something else already does."""
    @classmethod
    def setUpClass(cls):
        import numpy as np
        import corner
        import garage
        import ground
        import library
        import around
        import street
        cls.np, cls.ground, cls.street = np, ground, street
        for m in (corner, garage, library, around):
            m.make(Mesh(), 'summer')
        cls.deck = street.decked()
        cls.seasons = {}
        for season in ('summer', 'autumn', 'winter'):
            M = Mesh()
            Q = street.make(M, season)
            cls.seasons[season] = dict(people=list(street.PEOPLE), cars=street.cars(season), posts=list(street.POSTS), shut=list(street.SHUT), mesh=M, crowd=Q)

    def road(self, x, y):
        one = lambda v: self.np.array([[float(v)]])
        return float(self.ground.road_sdf(one(x), one(y))[0, 0])

    def solid(self, x, y):
        from kit import inside
        from place import PLAN
        return next((b['name'] or b['id'] for b in PLAN['buildings'] if not b['part'] and inside(b['pts'], x, y)), None)

    def crossing(self, x, y):
        from place import PLAN
        one = lambda v: self.np.array([[float(v)]])
        return min(float(self.ground.seg(one(x), one(y), a, b)[0][0, 0]) for c in PLAN['crossings'] for a, b in zip(c, c[1:]))

    def test_a_lively_street(self):
        self.assertGreaterEqual(len(self.seasons['summer']['people']), 45)
        self.assertGreaterEqual(len(self.seasons['winter']['people']), 15)
        self.assertGreaterEqual(len(self.seasons['summer']['cars']), 18)

    def test_nothing_is_inside_a_building(self):
        for name, s in self.seasons.items():
            for p in s['people']:
                self.assertIsNone(self.solid(p['x'], p['y']), (name, p['x'], p['y']))
            for x, y, *_ in s['posts']:
                self.assertIsNone(self.solid(x, y), (name, x, y))
            for c in s['cars']:
                for x, y in corners(c):
                    self.assertIsNone(self.solid(x, y), (name, c))

    def test_cars_on_roads_people_off_them(self):
        for name, s in self.seasons.items():
            for c in s['cars']:
                self.assertLess(max(self.road(x, y) for x, y in corners(c)), .05, (name, c))
            for x, y, *_ in s['posts']:
                self.assertGreater(self.road(x, y), .3, (name, x, y))
            for p in s['people']:
                self.assertTrue(self.road(p['x'], p['y']) > .25 or self.crossing(p['x'], p['y']) < 1.6 or p['at'] == 'bike', (name, p['x'], p['y']))

    def test_nobody_stands_in_anybody(self):
        import around
        for name, s in self.seasons.items():
            P = [(p['x'], p['y']) for p in s['people']]
            for i, a in enumerate(P):
                for b in P[i + 1:]:
                    self.assertGreaterEqual(math.dist(a, b), .45, (name, a, b))
                for x, y, r in s['posts']:
                    self.assertGreater(math.dist(a, (x, y)), r + .2, (name, a, (x, y)))
                for c in around.COLUMNS:
                    self.assertGreater(math.dist(a, c), 1., (name, a, c))

    def test_cars_do_not_touch(self):
        for name, s in self.seasons.items():
            C = s['cars'] + self.deck
            for i, a in enumerate(C):
                for b in C[i + 1:]:
                    if math.dist(a[:2], b[:2]) < 7 and abs(level(a) - level(b)) < 1:
                        self.assertGreater(gap(a, b), .1, (name, a, b))
            for c in s['cars']:
                for p in s['people']:
                    self.assertGreater(gap(c, (p['x'], p['y'])), .3, (name, c, p['x'], p['y']))
        self.assertGreater(len(self.deck), 60)

    def test_winter_shuts_the_patios(self):
        self.assertFalse(any(p['at'] == 'table' for p in self.seasons['winter']['people']))
        self.assertTrue(all(self.seasons['winter']['shut']) and self.seasons['winter']['shut'])
        self.assertFalse(any(self.seasons['summer']['shut']))
        self.assertGreater(sum(p['at'] == 'table' for p in self.seasons['summer']['people']), 15)

    def test_made_twice_it_is_the_same(self):
        M = Mesh()
        Q = self.street.make(M, 'autumn')
        for a, b in ((M, self.seasons['autumn']['mesh']), (Q, self.seasons['autumn']['crowd'])):
            self.assertEqual(a.g.keys(), b.g.keys())
            for k in a.g:
                self.assertEqual(a.g[k]['v'], b.g[k]['v'])


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
