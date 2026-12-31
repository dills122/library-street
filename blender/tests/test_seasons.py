"""The same street in four seasons: only what grows, what falls and what people put away may change."""
import math
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy
import numpy as np

SEASONS = ('winter', 'spring', 'summer', 'autumn', 'bare')          # bare: winter without its snow
COLD = ('winter', 'bare')


def srgb(c):
    c = np.clip(np.asarray(c, float), 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def colors(M, mat='leaf'):
    return srgb(np.array([c[:3] for (o, m), d in M.g.items() if m == mat for c in d['c']]).reshape(-1, 3))


def street(season):
    """All of it but the city around, and what street.py keeps on its lists."""
    import corner, fronts, garage, library, street
    from kit import Mesh
    bpy.ops.wm.read_factory_settings(use_empty=True); fronts.forget(); M = Mesh()
    for m in (corner, garage, library):
        m.make(M, season)
    street.make(M, season)
    return M, dict(rooms=[dict(r) for r in fronts.ROOMS], signs=list(fronts.SIGNS), lamps=list(street.LAMPS), signals=str(street.SIGNALS), trees=street.trees())


class Growing(unittest.TestCase):
    def test_every_season_builds_its_plants(self):
        import plants
        for s in SEASONS:
            for M in (plants.locust(21, 6., 3., s, 'a'), plants.tree(61, 4., 1., s, 'b')):
                self.assertEqual(bool(len(colors(M))), s not in COLD, s)
            self.assertTrue(len(colors(plants.shrub(51, s, 'c'))))

    def test_young_trees_blossom_in_spring(self):
        import plants
        c = colors(plants.tree(61, 4., 1., 'spring', 'b')); petals = (c > .6).all(1)
        self.assertGreater(petals.mean(), .6); self.assertLess(petals.mean(), .97)          # with the first leaves between them

    def test_old_trees_are_thinner_in_spring_than_in_summer(self):
        import plants
        a, b = (len(colors(plants.locust(21, 6., 3., s, 'a'))) for s in ('spring', 'summer')); self.assertTrue(.3 * b < a < .7 * b, (a, b))


class Street(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.made = {s: street(s) for s in SEASONS}

    def test_the_street_is_the_same_in_every_season(self):
        for s in SEASONS:
            for k, v in self.made[s][1].items():
                self.assertEqual(v, self.made['summer'][1][k], (s, k))

    def test_winter_without_snow_has_winter_s_very_shapes(self):
        a, b = (self.made[s][0].g for s in COLD); self.assertEqual(a.keys(), b.keys())          # the page mixes the two pictures spot by spot
        for k in a:
            self.assertEqual((a[k]['v'], a[k]['i']), (b[k]['v'], b[k]['i']), k)
        import garage, plants
        for make in (lambda s: plants.locust(21, 6., 3., s, 'a'), lambda s: plants.tree(61, 4., 1., s, 'b'), lambda s: plants.shrub(51, s, 'c')):
            a, b = make('winter'), make('bare'); self.assertEqual([d['v'] for d in a.g.values()], [d['v'] for d in b.g.values()])

    def test_no_snow_lies_on_the_plants_of_a_bare_winter(self):
        import plants
        white = lambda s: (colors(plants.shrub(51, s, 'c')).min(1) > .6).mean(); self.assertGreater(white('winter'), .1); self.assertEqual(white('bare'), 0)
        import scene; g = np.array(scene.LAWN['bare']); self.assertGreater(g[0], 1.3 * g[1])          # the grass has lost its green

    def test_only_winter_shuts_the_umbrellas(self):
        wide = {s: max(math.dist(p[:2], (x, y)) for (o, m), d in self.made[s][0].g.items() if o == 'street/patio Vicente' and m == 'cloth' for p in d['v'] for x, y, _ in [min(__import__('corner').UMBRELLAS, key=lambda u: math.dist(u[:2], p[:2]))]) for s in SEASONS}
        self.assertLess(max(wide[s] for s in COLD), .5); self.assertTrue(all(wide[s] > 1. for s in SEASONS if s not in COLD), wide)

    def test_flower_boxes_follow_the_season(self):
        c = {s: np.concatenate([srgb(np.array([q[:3] for q in d['c']])) for (o, m), d in self.made[s][0].g.items() if o == 'shops/patio' and m == 'leaf']) for s in SEASONS}
        bright = {s: ((v.max(1) - v[:, 1]) > .1).mean() for s, v in c.items()}                      # anything that is not green
        self.assertEqual(bright['winter'], 0); self.assertEqual(bright['bare'], 0); self.assertGreater(bright['spring'], bright['summer'])

    def test_leaves_and_petals_lie_under_the_trees_they_fell_from(self):
        import library, street
        for s in SEASONS:
            v = np.array([p for (o, m), d in self.made[s][0].g.items() if o == 'street/fallen' for p in d['v']]).reshape(-1, 3)
            self.assertEqual(len(v) > 1000, s in ('spring', 'autumn'), s)
            if len(v):
                at = np.array([t[:2] for t in library.TREES] + street.PITS); far = np.linalg.norm(v[:, None, :2] - at[None], axis=2).min(1)
                self.assertLess(far.max(), 9.); self.assertLess(v[:, 2].max(), .25); self.assertGreater(v[:, 2].min(), 0)


class Garlands(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import garlands
        cls.all = garlands.places(); M, _ = street('winter'); from mathutils.bvhtree import BVHTree
        V, F = [], []
        for (o, m), d in M.g.items():
            if o.split('/')[0] in ('corner', 'garage', 'shops') or o == 'street/lamps':
                n, k = len(V), 0; V += d['v']
                for c in d['n']:
                    F.append(tuple(i + n for i in d['i'][k:k + c])); k += c
        cls.near = BVHTree.FromPolygons(V, F); V, F = [], []
        for (o, m), d in M.g.items():
            if o.split('/')[0] in ('corner', 'garage', 'shops', 'library') or o == 'street/lamps':
                n, k = len(V), 0; V += d['v']
                for c in d['n']:
                    F.append(tuple(i + n for i in d['i'][k:k + c])); k += c
        cls.all_there = BVHTree.FromPolygons(V, F)

    def test_garlands_hang_on_the_fronts_and_not_in_the_air(self):
        self.assertGreater(len(self.all), 30)
        for g in self.all:
            p = g['points'] if g['kind'] == 'wrap' else (g['points'][0], g['points'][-1])
            for q in p:
                self.assertLess(self.near.find_nearest(q)[3], .22, (g['kind'], q))

    def test_every_garland_can_be_seen_from_the_terrace(self):
        from mathutils import Vector
        from place import TERRACE
        eye = Vector(TERRACE)
        for i, g in enumerate(self.all):
            seen = [self.all_there.ray_cast(eye, (Vector(p) - eye).normalized(), (Vector(p) - eye).length - .06)[0] is None for p in g['points']]
            self.assertGreater(sum(seen) / len(seen), .4, (i, g['kind'], g['points'][0]))

    def test_nobody_walks_into_one(self):
        self.assertGreater(min(q[2] for g in self.all if g['kind'] == 'swag' for q in g['points']), 2.6)

    def test_a_swag_sags_between_its_ends(self):
        for g in self.all:
            if g['kind'] == 'swag':
                z = [q[2] for q in g['points']]; self.assertTrue(.25 < z[0] - min(z) < .7); self.assertAlmostEqual(z[0], z[-1], 3)

    def test_they_go_up_one_after_the_other(self):
        s = sorted(g['stage'] for g in self.all); self.assertEqual(s[0], 0); self.assertLess(s[-1], 1); self.assertLess(max(b - a for a, b in zip(s, s[1:])), .05)


if __name__ == '__main__':
    unittest.main()
