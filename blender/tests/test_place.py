"""Where things are: run with a Python that has bpy, or inside Blender. See blender/README.md."""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))


class Place(unittest.TestCase):
    def test_fronts_have_their_real_widths(self):
        from place import GRAND, LIBRARY_ST, front
        for name, facing, width, slack in (('1274', LIBRARY_ST, 21.1, 1), ('1274', GRAND, 31.3, 1), ('1260', LIBRARY_ST, 13.5, 1), ('1250', LIBRARY_ST, 16.3, 1), ('garage', LIBRARY_ST, 67.6, 1.5)):
            self.assertLess(abs(front(name, facing)[1] - width), slack, f'{name} {facing}')

    def test_everything_named_is_in_the_picture(self):
        from place import MUST_SEE, project
        self.assertGreaterEqual(len(MUST_SEE), 10)
        for name, _, points in MUST_SEE:
            for p in points:
                self.assertTrue(all(-.005 < v < 1.01 for v in project('view', p)), (name, p, project('view', p)))

    def test_what_is_behind_us_is_not_in_the_picture(self):
        from place import project
        self.assertIsNone(project('view', (2, -60, 40)))

    def test_sun_over_detroit(self):
        from place import sun
        bearing, height = sun('2026-06-21T13:34:00-04:00')          # local noon at midsummer
        self.assertLess(abs(bearing - 180), 2)
        self.assertLess(abs(height - 71.1), .5)
        self.assertLess(sun('2026-06-20T21:28:00-04:00')[1], 0)

    def test_fetch_stops_when_a_named_building_is_gone(self):
        import osm
        with self.assertRaisesRegex(SystemExit, '1274'):
            osm.convert([])

    def elements(self, change=lambda name, b: b):
        """What OpenStreetMap would answer for the buildings and the track we depend on, after some change to them."""
        import math
        import osm
        from place import PLAN
        out, k = [], 1
        keep = {i: n for n, i in osm.NAMED.items()} | {i: 'tower' for i in osm.TOWER}
        lines = [(keep[b['id']], b['id'], dict(b['tags'] if 'tags' in b else {'building:part' if b['part'] else 'building': 'yes'}, height=str(b['height'] or '')), b['pts']) for b in PLAN['buildings'] if b['id'] in keep]
        lines += [('track', 7000 + i, {'railway': 'light_rail'}, r) for i, r in enumerate(PLAN['rails'])]
        for name, i, tags, pts in lines:
            tags, pts = change(name, (tags, [tuple(q) for q in pts]))
            ids = []
            for x, y in pts:
                out.append(dict(type='node', id=k, lat=osm.LAT + y / 111132, lon=osm.LON + x / 111320 / math.cos(math.radians(osm.LAT)))); ids.append(k); k += 1
            out.append(dict(type='way', id=i, tags=tags, nodes=ids + ids[:1] if name != 'track' else ids))
        return out

    def test_fetch_accepts_the_map_as_it_is(self):
        import osm
        plan, _ = osm.convert(self.elements())
        self.assertEqual(sum(b['id'] in osm.NAMED.values() for b in plan['buildings']), len(osm.NAMED))

    def test_fetch_stops_when_something_was_redrawn(self):
        import osm
        only = lambda who, f: lambda name, b: f(*b) if name == who else b
        for who, what in (('1274', 'moved'), ('garage', 'moved'), ('tower', 'moved')):
            with self.assertRaisesRegex(SystemExit, f'{who}.*{what}'):
                osm.convert(self.elements(only(who, lambda t, q: (t, [(x + 40, y) for x, y in q]))))
        with self.assertRaisesRegex(SystemExit, '1274.*m²'):
            osm.convert(self.elements(only('1274', lambda t, q: (t, q[:3]))))
        with self.assertRaisesRegex(SystemExit, '1274.*not a building'):
            osm.convert(self.elements(only('1274', lambda t, q: ({}, q))))
        with self.assertRaisesRegex(SystemExit, 'People Mover'):
            osm.convert(self.elements(only('track', lambda t, q: (t, [(x + 1, y) for x, y in q]))))

    def test_map_holds_the_street(self):
        from place import PLAN as plan
        names = {r['name'] for r in plan['roads']}
        self.assertTrue({'Library Street', 'Grand River Avenue', 'Farmer Street', 'Gratiot Avenue', 'Broadway Street'} <= names, names)
        for k in ('buildings', 'greens', 'trees', 'rails', 'crossings'):
            self.assertTrue(plan[k], k)


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
