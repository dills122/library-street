"""What the moving painting needs from the scene: things that move are apart, and every light knows whose it is."""
import math
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy
import numpy as np


def fresh():
    """Empty Blender, and empty lists of rooms and signs."""
    import fronts
    from kit import Mesh
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fronts.forget(); return Mesh()


def curb(x, y):
    """How far a spot is from the nearest roadway; under 0 is in it."""
    from ground import road_sdf
    return float(road_sdf(np.array([[float(x)]]), np.array([[float(y)]]))[0, 0])


class Apart(unittest.TestCase):
    def test_every_lit_sign_has_a_number_of_its_own(self):
        import fronts
        from kit import stand
        M = fresh(); M.obj = 'shops/test'; F = stand(0, 0, 0)
        fronts.write(M, F, 'PIZZA', 0, 3., 1., .1, '#ff2000', 2.); fronts.write(M, F, 'OPEN', 0, 5., 1., .1, '#ff2000', 2.); fronts.write(M, F, 'PIZZA', 9, 3., 1., .1, '#ff2000', 2.)
        aux = {a[0] for a in M.g['shops/test', 'glow']['a']}; signs = [r for r in fronts.ROOMS if r.get('kind') == 'sign']
        self.assertEqual(aux, {1., 2., 3.})
        self.assertEqual([(r['text'], r['where']) for r in signs], [('PIZZA', 'test'), ('OPEN', 'test'), ('PIZZA', 'test')])

    def test_a_sign_that_is_not_lit_has_no_number(self):
        import fronts
        from kit import stand
        M = fresh(); M.obj = 'shops/test'; fronts.write(M, stand(0, 0, 0), 'LE LABO', 0, 3., 1., .1, '#17181a', mat='iron')
        self.assertEqual(fronts.ROOMS, [])

    def test_a_shops_own_bulbs_go_dark_with_it(self):
        import corner, fronts, garage
        for mod, obj in ((garage, 'shops/mootz'), (corner, 'corner/vicente')):
            M = fresh(); mod.make(M, 'summer'); d = M.g[obj, 'glow']
            self.assertTrue(all(a[0] > .5 for a in d['a']), obj)
            self.assertTrue(any(r.get('kind') == 'sign' and r['text'] == 'bulbs' for r in fronts.ROOMS), obj)

    def test_an_empty_look_has_no_train_people_cars_or_lit_signals(self):
        import scene
        fresh(); root = bpy.context.scene.collection
        for n in scene.LIVING:
            root.children.link(bpy.data.collections.new(n))
        for n in ('street/signals.glow', 'street/signals.iron', 'mover/beam.paint'):
            root.objects.link(bpy.data.objects.new(n, None))
        self.assertEqual(set(scene.LIVING), {'people', 'traffic', 'train'})
        for on in (True, False):
            scene.empties(on)
            self.assertEqual({c.name: c.hide_render for c in root.children}, {n: on for n in scene.LIVING})
            self.assertEqual({o.name: o.hide_render for o in root.objects}, {'street/signals.glow': on, 'street/signals.iron': False, 'mover/beam.paint': False})

    def test_the_train_is_apart_from_the_track(self):
        import around, mats, scene
        M = fresh(); around.make(M, 'summer'); c = scene.collection('around'); M.build(mats.make(), c); scene.apart(c, 'mover/train', 'train')
        self.assertTrue(bpy.data.collections['train'].objects)
        self.assertTrue(all(o.name.startswith('mover/train') for o in bpy.data.collections['train'].objects))
        self.assertFalse([o.name for o in c.objects if o.name.startswith('mover/train')])

    def test_one_car_of_the_train_can_be_built_by_itself(self):
        import around
        M = fresh(); M.obj = 'train'; around.carriage(M, 0, 0, 0, 0); v = np.array([p for d in M.g.values() for p in d['v']])
        self.assertTrue(12 < np.ptp(v[:, 0]) < 13.2 and 2.2 < np.ptp(v[:, 1]) < 3.2, np.ptp(v, axis=0))
        self.assertLess(abs(v[:, 0].max() + v[:, 0].min()), .2)

    def test_what_is_on_a_table_goes_with_the_people_who_ordered_it(self):
        import street
        M = fresh(); Q = street.make(M, 'summer'); at = [s for s in street.SEATS if s['at'] == 'table']
        self.assertTrue(all(math.dist(s['table'], (s['x'], s['y'])) < 1 and s['food'] for s in at)); self.assertEqual({s['food'] for s in at if s['food'] == 'pizza'}, {'pizza'})
        self.assertFalse([k for k in M.g if k[0].startswith('street/patio') and k[1] in ('glow', 'carglass')])      # candles and glasses
        top = lambda m: max((p[2] for k, d in m.g.items() if k[1] == 'paint' for p in d['v'] if any(math.dist(p[:2], s['table']) < .38 for s in at)), default=0)
        self.assertLess(top(M), .751); self.assertGreater(top(Q), .76)

    def test_signals_say_where_their_lamps_are_and_which_street_they_stop(self):
        import street
        street.make(fresh(), 'summer')
        self.assertEqual({s['street'] for s in street.SIGNALS}, {'grand', 'library', 'gratiot'})
        ways = dict(grand=math.radians(45), library=math.atan2(-.506, .8625), gratiot=math.atan2(24, 15))
        for s in street.SIGNALS:
            for *lamps, a in s['heads']:
                self.assertEqual(len(lamps), 3)
                self.assertTrue(5 < lamps[2][2] < lamps[1][2] < lamps[0][2] < 6.4)              # green lowest, red on top
                self.assertGreater(abs(math.cos(a + math.pi / 2 - ways[s['street']])), .7, s['street'])      # they face the drivers

    def test_no_tree_or_post_stands_in_a_roadway(self):
        import ground, library, street
        street.make(fresh(), 'summer')
        for x, y in [t[:2] for t in library.TREES] + street.PITS + [p[:2] for p in street.POSTS]:
            self.assertGreater(curb(x, y), .1, (x, y))
        for x, y in street.far_trees():                             # these may stand in the strip down the middle of Broadway, where nothing drives
            for line in (ground.LIBRARY, ground.FARMER, ground.GRAND_N[:-1], ground.GRAND_S):
                self.assertGreater(min(float(ground.seg(np.array([[x]]), np.array([[y]]), a, b)[0][0, 0]) for a, b in zip(line, line[1:])), 7., (x, y))
        self.assertEqual(len(street.trees()), len(library.TREES) + len(street.PITS) + len(street.far_trees()))

    def test_a_signal_does_not_poke_into_the_beam(self):
        import around, street
        around.make(fresh(), 'summer'); street.make(fresh(), 'summer')
        for s in street.SIGNALS:
            for *lamps, a in s['heads']:
                x, y, _ = lamps[0]; self.assertGreater(min(math.dist((x, y), p) for i in range(1200) for p in [around.at(i / 4)[:2]]), 2.2, (s['street'], x, y))


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
