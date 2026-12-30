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


class Measured(unittest.TestCase):
    def test_light_is_written_row_by_row_as_the_page_reads_it(self):
        import live
        a = np.zeros((5, live.NY, live.NX, 3)); a[3, 7, 21] = (1, 2, 4)
        b = np.frombuffer(live.rows(a), np.float16); at = (7 * 5 * live.NX + 3 * live.NX + 21) * 3
        self.assertEqual(b.size, a.size); self.assertEqual(b[at:at + 3].tolist(), [1, 2, 4]); self.assertEqual(b.sum(), 7)

    def test_a_season_keeps_its_files_apart_and_only_those_that_are_its_own(self):
        """The page looks for them where live/season.js says."""
        import re, tempfile

        import live
        src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../live/season.js')).read(); OUT = live.OUT
        with tempfile.TemporaryDirectory() as d:
            live.OUT = d
            try:
                live.save('light-a.bin', b'june'); live.save('light-a.bin', b'snow', 'winter'); live.save('shade.json', {'put': 1}, 'spring')
            finally:
                live.OUT = OUT
            self.assertEqual(open(f'{d}/light-a.bin').read(), 'june'); self.assertEqual(open(f'{d}/winter/light-a.bin').read(), 'snow'); self.assertTrue(os.path.exists(f'{d}/spring/shade.json'))
        own = {k: v for k, v in re.findall(r"(winter|spring|summer|autumn): \{ name.*?own: (.*?) \}", src)}
        self.assertEqual({k: (live.OWN[k]['light'], live.OWN[k]['walls'], live.OWN[k]['trees']) for k in live.OWN}, {k: ('LIGHT' in own[k], 'shade-v' in own[k], 'TREES' in own[k]) for k in ('winter', 'spring', 'autumn')})

    def test_grid_covers_every_street_we_can_see(self):
        import ground, live
        from place import project
        for line in (ground.LIBRARY, ground.FARMER, ground.GRAND_N, ground.GRAND_S):
            for a, b in zip(line, line[1:]):
                for k in range(21):
                    x, y = (a[q] + (b[q] - a[q]) * k / 20 for q in (0, 1)); p = project('view', (x, y, 0))
                    if p and 0 < p[0] < 1 and 0 < p[1] < 1 and math.dist((x, y), (0, 0)) < 130:
                        self.assertTrue(live.X0 + 8 < x < live.X0 + live.NX - 8 and live.Y0 + 8 < y < live.Y0 + live.NY - 8, (x, y))

    def test_nobody_walks_through_a_building(self):
        import live
        from place import LIBRARY_ST, front
        a = live.indoors(.5); at = lambda x, y: bool(a[int((y - live.Y0) / .5), int((x - live.X0) / .5)])
        for name, u in (('1274', 10), ('1260', 6), ('1250', 6), ('garage', 12.75), ('garage', 58), ('ymca', 13.5)):
            F, _ = front(name, LIBRARY_ST)
            self.assertTrue(at(*F.at(u, 0, -8.)[:2]), name); self.assertFalse(at(*F.at(u, 0, .8)[:2]), name)

    def test_what_stands_in_the_way_is_blocked_and_what_hangs_above_is_not(self):
        import live, scene
        from kit import stand
        import mats
        M = fresh(); K = mats.make(); M.obj = 'street/box'; at = {n: (10.1 + 6 * i, 60.1) for i, n in enumerate(('post', 'beam', 'mat', 'wall'))}
        for n, (z0, z1, r) in dict(post=(0, 3, .15), beam=(2.4, 3, 1.), mat=(0, .1, 1.), wall=(0, 9, 2.)).items():
            M.box('paint', stand(*at[n], 0), -r, r, z0, z1, -r, r, '#ffffff')
        M.build(K, scene.collection('street')); M.obj = 'mover/train'; M.box('paint', stand(40, 60, 0), -2, 2, 0, 3, -2, 2, '#ffffff'); M.build(K, scene.collection('train')); bpy.context.view_layer.update()
        a = live.blocked(['street'], posts=[(30.1, 65.1, .3)]); cell = lambda x, y: (int((y - live.Y0) / .25), int((x - live.X0) / .25)); hit = lambda x, y, r: (lambda j, i: 1 in a[j - r:j + r + 1, i - r:i + r + 1])(*cell(x, y))
        self.assertEqual({n: hit(*p, 9) for n, p in at.items()}, dict(post=True, beam=False, mat=False, wall=True)); self.assertEqual((hit(30.1, 65.1, 0), hit(40, 60, 9)), (True, False))
        self.assertEqual((a[cell(5.5, 57.5)], a[cell(*__import__('street').lib(3.6, 8.7))]), (2, 0))                  # the roadway, and the sidewalk

    def test_the_train_is_two_cars_with_light_inside(self):
        import live
        fresh(); head, blob = live.shapes(); r = np.frombuffer(blob, live.CORNER); self.assertEqual(set(head), {'sedan', 'suv', 'van', 'hatch', 'truck', 'train0', 'train1'})
        for k, h in head.items():
            c = r[h['start']:h['start'] + h['count']]; self.assertEqual(h['count'] % 3, 0); kinds = set(c['c'][:, 3].tolist()); size = np.ptp(c['p'], axis=0)
            if k.startswith('train'):
                self.assertTrue({0, 1, 2, 4, 5, 6} >= kinds >= {0, 2, 6}, kinds); self.assertTrue(12 < size[0] < 13.2, size); self.assertTrue(8.2 < c['p'][:, 2].min() < 8.7)
            else:
                self.assertTrue(kinds >= {0, 1, 2, 4, 5}, (k, kinds)); self.assertTrue(4 < size[0] < 6.5 and c['p'][:, 2].min() < .1)
        self.assertLess(len(blob), 6e6)

    def test_the_train_comes_and_goes_where_nobody_sees_it(self):
        import around, live
        around.make(fresh(), 'summer'); t = live.track(lambda x, y: 100 < y < 150)            # say it could only be seen between those
        s = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(t['points'], t['points'][1:])]; self.assertAlmostEqual(sum(s), t['length'], 0); self.assertLess(max(s), 20)
        self.assertTrue(around.at(t['from'] + 14)[1] < 100 and around.at(t['to'] - 14)[1] > 150)


class Roof(unittest.TestCase):
    def test_the_page_has_the_roof_as_the_scene_has_it(self):
        import json
        import live
        fresh(); got = {}; real = live.save; live.save = lambda name, data, *_: got.update({name: data})
        try:
            live.deck()
        finally:
            live.save = real
        with open(f'{live.OUT}/roof.json') as f:
            self.assertEqual(json.loads(json.dumps(got['roof.json'])), json.load(f))

    def test_whatever_stands_on_the_roof_is_on_the_list_of_things_to_drive_round(self):
        import json
        import garage, live
        M = fresh(); garage.make(M, 'summer')
        with open(f'{live.OUT}/roof.json') as f:
            R = json.load(f)
        solid = R['walls'] + [[u - .1, u + .1, w - .1, w + .1] for u, w in R['lamps']]
        for (obj, mat), d in M.g.items():
            V = np.array(d['v'], float).reshape(-1, 3); V = V[(V[:, 2] > R['z'] + .3) & (V[:, 2] < R['z'] + 1.9)]; x = V[:, :2] - R['o'][:2]; u, w = x @ R['t'], x @ R['n']
            on = (u > .5) & (u < 67.5) & (w > -31.2) & (w < -.5)
            for a, b in zip(u[on], w[on]):
                self.assertTrue(any(q[0] - .35 < a < q[1] + .35 and q[2] - .35 < b < q[3] + .35 for q in solid), f'{obj} {mat} at {a:.1f} {b:.1f}')

    def test_in_winter_only_those_nobody_dug_out_stay_on_the_roof_and_the_rest_of_the_picture_is_as_it_was(self):
        import json
        import garage, live, street
        M = fresh(); garage.make(M, 'summer'); full = street.decked(); M = fresh(); garage.make(M, 'winter'); left = street.decked()
        up = [c for c in left if c[-1] > garage.DECK - 1]; self.assertEqual(len(up), len(garage.SNOWED_IN)); self.assertTrue(set(left) <= set(full), 'the others keep their kind and color')
        self.assertEqual([c for c in left if c[-1] < garage.DECK - 1], [c for c in full if c[-1] < garage.DECK - 1])
        with open(f'{live.OUT}/roof.json') as f:
            R = json.load(f)
        self.assertEqual(len(R['stay']), 2)


class Inside(unittest.TestCase):
    def test_the_page_has_the_garages_floors_as_the_scene_has_them(self):
        import json
        import live
        fresh(); got = {}; real = live.save; live.save = lambda name, data, *_: got.update({name: data})
        try:
            live.floors()
        finally:
            live.save = real
        with open(f'{live.OUT}/inside.json') as f:
            self.assertEqual(json.loads(json.dumps(got['inside.json'])), json.load(f))

    def test_nobody_is_parked_where_cars_drive_up(self):
        import garage, live, street
        M = fresh(); garage.make(M, 'summer'); W = live.wings()
        for name, clear in (('front', lambda u, w: u > garage.LANE and w > -14.5), ('back', lambda u, w: -12 < w < -6.6)):
            F = W[name]
            for x, y, _, _, _, _, z in street.decked():
                u, w = (x - F.o[0]) * F.t[0] + (y - F.o[1]) * F.t[1], (x - F.o[0]) * F.n[0] + (y - F.o[1]) * F.n[1]
                self.assertFalse(z < garage.DECK - 1 and 0 < u < 58 and w < 0 and clear(u, w), f'{name} {u:.1f} {w:.1f} {z:.1f}')

    def test_the_light_inside_lies_where_nobody_walks_and_beside_the_roofs(self):
        import live
        from kit import inside
        from place import PLAN
        houses = [b['pts'] for b in PLAN['buildings'] if not b['part']]; roof = set(live.above())
        for j in range(len(live.strips())):
            for i in range(live.ROW):
                x, y = live.AT[0] + i, live.AT[1] + j; self.assertNotIn((y - live.Y0, x - live.X0), roof); self.assertTrue(any(inside(p, x, y) for p in houses), f'{x} {y}')


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
