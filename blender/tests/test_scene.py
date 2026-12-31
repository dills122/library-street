"""The scene builds the same every time, renders anywhere, and notices when something gets in the way."""
import hashlib
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy


def fingerprint(make, season='summer'):
    import fronts
    from kit import Mesh
    M = Mesh(); fronts.forget()
    make(M, season)
    h = hashlib.sha256()
    for k in sorted(M.g):
        d = M.g[k]
        h.update(repr((k, [tuple(round(float(q), 4) for q in v) for v in d['v']], d['i'], [tuple(round(float(q), 4) for q in c) for c in d['c']], [tuple(round(float(q), 4) for q in a) for a in d['a']])).encode())
    return h.hexdigest()


class Scene(unittest.TestCase):
    def test_device_falls_back_to_processors(self):
        import scene
        self.assertEqual(scene.device([]), 'CPU')
        self.assertEqual(scene.device(['CPU']), 'CPU')
        self.assertEqual(scene.device(['CPU', 'METAL']), 'METAL')

    def test_same_scene_twice(self):
        import scene
        self.assertTrue(scene.PLACES)
        for m in scene.PLACES:
            mod = __import__(m)
            self.assertEqual(fingerprint(mod.make), fingerprint(mod.make), m)

    def test_check_names_what_is_in_the_way(self):
        import check
        from kit import Mesh, stand
        import mats
        from place import TERRACE
        bpy.ops.wm.read_factory_settings(use_empty=True)
        K, M = mats.make(), Mesh()
        M.obj = 'lawn/Lincoln'
        M.box('iron', stand(-7, 47, 0), -.4, .4, 0, 4.4, -.4, .4, '#444444')
        M.build(K, bpy.context.scene.collection)
        self.assertEqual(check.seen('Lincoln'), (1., None))
        M.obj = 'test/box'
        t = .8
        M.box('stone', stand(TERRACE[0] + (-7 - TERRACE[0]) * t, TERRACE[1] + (47 - TERRACE[1]) * t, 0), -1.5, 1.5, 0, 16, -1.5, 1.5, '#888888')
        M.build(K, bpy.context.scene.collection)
        share, blocker = check.seen('Lincoln')
        self.assertLess(share, .5)
        self.assertEqual(blocker, 'test/box')

    def test_a_place_that_is_missing_or_moved_is_not_fine(self):
        import check
        from kit import Mesh, stand
        import mats
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.assertEqual(check.seen('Lincoln')[0], 0)
        self.assertGreaterEqual(check.report(), 14)
        K, M = mats.make(), Mesh()
        M.obj = 'lawn/Lincoln'
        M.box('iron', stand(200, 200, 0), -.4, .4, 0, 4.4, -.4, .4, '#444444')
        M.build(K, bpy.context.scene.collection)
        self.assertEqual(check.seen('Lincoln')[0], 0)

    def test_a_board_on_the_same_wall_is_noticed(self):
        import check
        import garage
        from kit import Mesh
        import mats
        from place import LIBRARY_ST, front
        bpy.ops.wm.read_factory_settings(use_empty=True)
        K, M = mats.make(), Mesh()
        garage.make(M, 'summer')
        F, _ = front('garage', LIBRARY_ST)
        M.obj = 'shops/banner'
        M.box('cloth', F, 14, 29.5, 0, 9, 4.6, 4.7, '#884444')
        M.build(K, bpy.context.scene.collection)
        share, blocker = check.seen('Mootz')
        self.assertLess(share, .3)
        self.assertEqual(blocker, 'shops/banner')

    def test_everything_the_design_calls_fully_visible_is_checked(self):
        from place import MUST_SEE
        self.assertTrue({'the train', 'the track', 'the copper roof'} <= {m[0] for m in MUST_SEE})

    def test_a_sign_does_not_keep_its_daytime_glow_after_dark(self):
        import scene
        self.assertEqual({k: scene.knobs(k)['dayglow'] for k in scene.LOOKS}, dict(noon=1., dusk=0., autumn=1., snow=0., bare=1., spring=1.))

    def test_build_says_when_the_ground_was_never_drawn(self):
        import tempfile
        import scene
        with tempfile.TemporaryDirectory() as d, self.assertRaisesRegex(SystemExit, 'ground.py'):
            scene.ground_pictures(d)

    def test_letters_are_as_tall_as_asked(self):
        import fronts
        from kit import Mesh, stand
        bpy.ops.wm.read_factory_settings(use_empty=True)
        M = Mesh()
        fronts.write(M, stand(0, 0, 0), 'HILL', 0, 3., 1., .1, '#ffffff')
        v = [p for d in M.g.values() for p in d['v']]
        self.assertAlmostEqual(min(p[2] for p in v), 3., 1)
        self.assertAlmostEqual(max(p[2] for p in v), 4., 1)
        self.assertAlmostEqual(min(p[1] for p in v) + max(p[1] for p in v), 0, 1)       # centred
        self.assertGreater(min(p[0] for p in v), .05)                                    # and stands off the wall


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
