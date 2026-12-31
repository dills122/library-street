"""The street's light comes apart cleanly, so any hour can be put together from the pieces."""
import os
import sys
import unittest
from types import SimpleNamespace

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy

WARM, NEON = (1, .75, .48), (1., .3, .16)


def lit_scene():
    """One lamp, one wall light, one plain shop door and one neon one, with every material."""
    import mats, scene
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.KNOBS.clear(); mats.make()
    for name, nodes in mats.KNOBS.items():
        for q in nodes:
            q.label = f'knob:{name}'
    scene.sky(); scene.lights(SimpleNamespace(LAMPS=[(0, 0, 6, 1.)]), SimpleNamespace(SMALL=[(1, 0, 3, 1., (.2, .5, 1.))], SPILL=[(2, 0, 2, 0, 1, 3., 1.), (3, 0, 2, 0, 1, 3., 1., NEON)]))
    sun = bpy.data.lights.new('sun', 'SUN'); bpy.context.scene.collection.objects.link(bpy.data.objects.new('sun', sun))
    for o in bpy.data.collections['lights'].objects:            # what scene.setup leaves behind for a daytime look
        o.data['full'] = o.data.energy; o.data.energy = 0.; o.hide_render = True
    return {round(o.location.x): o for o in bpy.data.collections['lights'].objects}


def knob(name):
    return {round(n.outputs[0].default_value, 3) for m in bpy.data.materials if m.node_tree for n in m.node_tree.nodes if n.label == f'knob:{name}'}


class Parts(unittest.TestCase):
    def test_neon_and_deck_lights_keep_their_own_color(self):
        from parts import kind
        self.assertEqual([kind('lamp', (1, .78, .52)), kind('shop', WARM), kind('shop.003', WARM), kind('shop', (1., .74, .42)), kind('shop', (.7, .8, 1.)), kind('shop', NEON), kind('small', (1., .82, .6))],
                         ['street', 'shop', 'shop', 'shop', 'own', 'own', 'own'])

    def test_each_part_switches_on_only_its_own_light(self):
        import parts
        L = lit_scene(); on = lambda: {k for k, o in L.items() if not o.hide_render}; full = {k: o.data['full'] for k, o in L.items()}
        parts.state('b')
        self.assertEqual(on(), {0, 2}); self.assertEqual([tuple(L[k].data.color) for k in (0, 2)], [(0, 1, 0), (0, 0, 1)])
        self.assertEqual((knob('street'), knob('night')), ({0.}, {0.}))            # no bulb and no sign shines in the pure colors
        parts.state('w')
        self.assertEqual(on(), {1, 3}); self.assertEqual([round(v, 2) for v in L[3].data.color], [1., .3, .16])
        self.assertEqual((knob('street'), knob('night'), knob('all'), knob('pure'), knob('dayglow')), ({1.}, {1.}, {1.}, {0.}, {0.}))
        for k in (1, 3):
            self.assertAlmostEqual(L[k].data.energy, full[k], 2)
        for part in ('a', 's0', 't'):
            parts.state(part); self.assertEqual(on(), set(), part)
            self.assertEqual((knob('street'), knob('night'), knob('dayglow')), ({0.}, {0.}, {0.}), part)

    def test_the_part_for_colors_alone_sees_what_part_a_sees_and_follows_no_light(self):
        import parts
        L = lit_scene(); parts.state('a', 'bare'); y = bpy.context.scene.cycles; a = (y.filter_width, y.pixel_filter_type); self.assertGreater(y.max_bounces, 0)
        parts.state('k', 'bare'); self.assertEqual((y.filter_width, y.pixel_filter_type), a); self.assertEqual((y.max_bounces, y.diffuse_bounces, y.use_adaptive_sampling, y.use_denoising), (0, 0, False, False))
        self.assertTrue(all(o.hide_render for o in L.values())); self.assertEqual(knob('snow'), {0.})

    def test_snow_lies_in_winter_and_only_then(self):
        import parts
        lit_scene()
        for part in ('a', 'w', 's3'):
            parts.state(part, 'winter'); self.assertEqual((knob('snow'), knob('wet')), ({1.}, {.3}) if knob('wet') else ({1.}, set()))
            parts.state(part, 'summer'); self.assertEqual(knob('snow'), {0.})

    def test_only_the_number_picture_shows_numbers(self):
        import parts
        lit_scene(); shown = lambda: {n.name for m in bpy.data.materials if m.node_tree for n in m.node_tree.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output}
        parts.state('t'); self.assertEqual(shown(), {'tag'})
        parts.state('w'); self.assertNotIn('tag', shown())

    def test_a_piece_holds_every_channel_the_packer_reads(self):
        import tempfile
        import parts, scene
        import OpenEXR
        from finish import layers
        lit_scene(); [scene.collection(n) for n in scene.LIVING]; c = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o
        with tempfile.TemporaryDirectory() as d:
            parts.go('view', 'summer', '2-0-1', 1, 'a,t', d, 64); self.assertEqual(sorted(f for f in os.listdir(d) if f.endswith('.exr')), ['summer-view-2-0-1a.exr', 'summer-view-2-0-1t.exr'])
            with OpenEXR.File(f'{d}/summer-view-2-0-1a.exr', separate_channels=True) as f:
                names = ' '.join(k for i in range(len(f.parts)) for k in f.channels(i))
            for n in ('Combined.R', 'Diffuse Color.R', 'Glossy Color.R', 'Depth.Z', 'Normal.X', 'Material Index'):
                self.assertIn(n, names)
            self.assertEqual(layers(f'{d}/summer-view-2-0-1a.exr')['z'].shape, (36, 64))

    def test_first_set_covers_the_whole_picture_at_level_two(self):
        from parts import SETS
        first = set(SETS['first'])
        for i in range(2):
            for j in range(2):
                self.assertTrue((2, i, j) in first or all((4, 2 * i + a, 2 * j + b) in first for a in (0, 1) for b in (0, 1)), (i, j))

    def test_sharp_set_covers_the_street_up_to_ten_metres_and_the_lawn(self):
        from kit import rnd
        from parts import SETS
        from place import LIBRARY_ST, front, project
        sharp = {(i, j) for q, i, j in SETS['sharp'] if q == 8}; spots = [(-7 + 6 * (rnd('a', k) - .5), 47 + 6 * (rnd('b', k) - .5), 4 * rnd('c', k)) for k in range(200)]
        for name, end in (('1274', None), ('1260', None), ('1250', None), ('garage', 67.6)):
            F, l = front(name, LIBRARY_ST); spots += [F.at((end or l) * rnd(name, k), 10 * rnd(name, k, 'z')) for k in range(400)] + [F.at((end or l) * rnd(name, k), 0, 5 * rnd(name, k, 'w')) for k in range(200)]
        for p in spots:
            x, y = project('view', p)[:2]
            self.assertIn((int(x * 8), int(y * 8)), sharp, p)
        self.assertLess(len(sharp), 24)

    def test_no_piece_is_rendered_twice(self):
        from parts import SETS
        every = [p for s in SETS.values() for p in s]
        self.assertEqual(len(every), len(set(every)))


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
