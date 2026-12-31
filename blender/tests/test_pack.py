"""What is packed for the browser comes out again as it went in. The reading here is what live/stage.js does."""
import io
import json
import math
import os
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from PIL import Image

import pack
from place import CAMS, TERRACE, project


def camera():
    from mathutils import Vector
    p, q, fov, sh = CAMS['view']; R = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_matrix()
    return dict(turn=[list(v) for v in R], tan=math.tan(math.radians(fov) / 2), shift=sh)


def layers(h, w, **k):
    """A flat gray wall, or whatever else is asked for."""
    L = dict(K=np.full((h, w, 3), .5), s=np.full((h, w, 3), .3), l=np.full((h, w, 3), .1), w=np.zeros((h, w, 3)), code=np.zeros((h, w), int), z=np.full((h, w), 100.), n=np.zeros((h, w, 3)) + (0, 0, 1), mat=np.zeros((h, w)))
    return {**{a: (b if a == 'code' else b.astype(np.float32)) for a, b in L.items()}, **k}


def apart(b):
    """The pictures in one packed piece: each begins with RIFF and its own length."""
    out = []
    while b:
        assert b[:4] == b'RIFF' and b[8:12] == b'WEBP'; n = 8 + int.from_bytes(b[4:8], 'little'); out.append(b[:n]); b = b[n:]
    return out


def decoded(d, n):
    d, n = d.astype(int), n.astype(int); k = d[..., 0] * 32 + d[..., 1] // 8
    return 16 * 2 ** (k / 8191 * 8), d[..., 1] % 8 * 256 + n[..., 2], d[..., 2] % 64, d[..., 2] // 64


class Pack(unittest.TestCase):
    def test_a_window_number_comes_back_whole(self):
        for no in (1, 200, 255, 256, 700, 1023, 1024 + 1, 1024 + 253):
            c = np.zeros((8, 8), int); c[2:6, 2:6] = no; d, n = pack.numbers(layers(8, 8, code=c), np.zeros((8, 8), bool), np.zeros((8, 8)))
            self.assertEqual(set(decoded(d, n)[1][1:3, 1:3].ravel()), {no}); self.assertEqual(d.shape, (4, 4, 3))

    def test_distance_comes_back_within_half_a_percent(self):
        z = np.geomspace(16, 4000, 64 * 64).reshape(64, 64).astype(np.float32); d, n = pack.numbers(layers(64, 64, z=z), np.zeros((64, 64), bool), np.zeros((64, 64)))
        self.assertLess(np.abs(decoded(d, n)[0] / z[::2, ::2] - 1).max(), .005)

    def test_leaves_are_marked_and_far_ones_hold_still(self):
        z = np.full((4, 4), 100., np.float32); z[:, 2:] = 400; d, n = pack.numbers(layers(4, 4, z=z, mat=np.ones((4, 4))), np.zeros((4, 4), bool), np.zeros((4, 4)))
        self.assertEqual(decoded(d, n)[3].tolist(), [[1, 0], [1, 0]])

    def test_exact_pictures_are_exact_and_colors_nearly(self):
        rng = np.random.default_rng(1); a = rng.integers(0, 256, (32, 48, 3), np.uint8); y, x = np.mgrid[:64, :64] / 63.; b = (np.dstack([x, y, x * y]) * 255).astype(np.uint8)
        with tempfile.TemporaryDirectory() as t:
            pack.picture(t + '/a.webp', a, exact=True); self.assertTrue((np.array(Image.open(t + '/a.webp')) == a).all())
            pack.picture(t + '/b.webp', b); self.assertLess(np.abs(np.array(Image.open(t + '/b.webp')).astype(int) - b).mean(), 3)
            for tool in (pack.CWEBP, None):                     # with and without the cwebp program
                old, pack.CWEBP = pack.CWEBP, tool; pack.picture(t + '/c.webp', a, exact=True); pack.CWEBP = old; self.assertTrue((np.array(Image.open(t + '/c.webp')) == a).all())
            self.assertEqual(sorted(os.listdir(t)), ['a.webp', 'b.webp', 'c.webp'])

    def test_brush_follows_the_street_on_the_ground(self):
        cam = camera(); h, w = 90, 160; L = layers(h, w); sky, x, y = pack.prepare(L, cam, 1, 0, 0); g = pack.brush(L, sky, x, y, cam, 1, 0, 0) * math.pi
        for at in ((-20, 74), (10, 56), (45, 36)):
            a, b = project('view', (*at, 0))[:2], project('view', (at[0] + .8625, at[1] - .506, 0))[:2]; want = math.atan2(-(b[1] - a[1]) * 9 / 16, b[0] - a[0]) % math.pi
            off = abs(g[int(a[1] * h), int(a[0] * w)] - want); self.assertLess(min(off, math.pi - off), .03, at)

    def test_a_softer_piece_is_made_from_its_four_sharper_ones_where_they_are_all_there(self):
        have = {(2, 0, 0), (2, 1, 0)} | {(4, i, j) for i in range(4) for j in (2, 3)} | {(8, 3, 5)}
        self.assertEqual(pack.recipe(have, 2, 0, 0), [(2, 0, 0)]); self.assertEqual(pack.recipe(have, 2, 1, 1), [(4, 2, 2), (4, 3, 2), (4, 2, 3), (4, 3, 3)])
        self.assertEqual(pack.recipe(have, 1, 0, 0), [(2, 0, 0), (2, 1, 0), (2, 0, 1), (2, 1, 1)]); self.assertEqual(pack.recipe(have, 4, 0, 1), [])

    def test_shrinking_keeps_the_light_and_the_numbers(self):
        four = [layers(8, 8, K=np.full((8, 8, 3), k, np.float32), code=np.full((8, 8), no)) for k, no in ((.2, 3), (.4, 1030), (.6, 0), (.8, 9))]; one = pack.shrink(four)
        self.assertEqual(one['code'].tolist(), [[3] * 4 + [1030] * 4] * 4 + [[0] * 4 + [9] * 4] * 4); self.assertEqual(one['K'].shape, (8, 8, 3))
        self.assertAlmostEqual(float((one['K'] * one['s'])[0, 0, 0]), .06, 5); self.assertAlmostEqual(float((one['K'] * one['s'])[7, 7, 0]), .24, 5)
        half = layers(8, 8); half['K'][::2] = .1; half['s'][::2] = 2.; one = pack.shrink([half] * 4)                     # dark but brightly lit rows next to pale dim ones
        self.assertAlmostEqual(float((one['K'] * one['s'])[0, 0, 0]), (.1 * 2 + .5 * .3) / 2, 5)

    def test_a_pane_that_shows_now_and_then_takes_the_depth_of_the_room_behind_it(self):
        r = np.random.default_rng(3); z = np.full((60, 60), 88., np.float32); K = np.full((60, 60, 3), .2, np.float32); pane = r.random((60, 60)) < .18; z[pane] = 84.
        z[:, 30:32] = 84.; K[:, 30:32] = .6; z[40:, :] = 60.; K[40:, :] = .21           # a white bar in front, and a wall of nearly the room's color nearer to us
        out = pack.behind(z, K); self.assertLess((out[2:38, 2:28] < 87).mean(), .002); self.assertTrue((out[2:38, 30:32] == 84).all()); self.assertTrue((out[42:] == 60).all())
        self.assertTrue((pack.behind(np.full((9, 9), 70., np.float32), K[:9, :9]) == 70).all())

    def test_plate_says_where_we_stand_and_which_pieces_there_are(self):
        with tempfile.TemporaryDirectory() as t:
            for f in ('1-0-0.webp', '8-3-5.webp', 's0.webp', '8-1-1.webp.part'):
                open(f'{t}/{f}', 'w').close()
            pack.plate(t, camera()); p = json.loads(pathlib.Path(t, 'plate.json').read_text())
        self.assertEqual(p['eye'], list(TERRACE)); self.assertEqual(p['tiles'], [[1, 0, 0], [8, 3, 5]]); self.assertAlmostEqual(p['tan'], math.tan(math.radians(40)))

    def test_a_piece_is_one_file_with_six_pictures_in_it(self):
        for tool in (pack.CWEBP, None):
            with tempfile.TemporaryDirectory() as t:
                old, pack.CWEBP = pack.CWEBP, tool; code = np.zeros((36, 64), int); code[8:20, 8:20] = 700; pack.emit(t, layers(36, 64, code=code), camera(), 1, 0, 0); pack.CWEBP = old
                self.assertEqual(os.listdir(t), ['1-0-0.webp']); self.assertEqual(Image.open(f'{t}/1-0-0.webp').size, (64, 36)); six = [np.array(Image.open(io.BytesIO(b))) for b in apart(pathlib.Path(t, '1-0-0.webp').read_bytes())]
            self.assertEqual([a.shape[:2] for a in six], [(36, 64)] * 4 + [(18, 32)] * 2); self.assertEqual(decoded(six[4], six[5])[1][6, 6], 700); self.assertAlmostEqual((six[0][5, 5, 0] / 255) ** 2, .5, 1)

    def test_a_season_is_not_there_until_its_whole_view_is(self):
        with tempfile.TemporaryDirectory() as t:
            pathlib.Path(t, '8-3-5.webp').write_bytes(b'')
            self.assertEqual(pack.plate(t, camera()), [[8, 3, 5]]); self.assertFalse(pathlib.Path(t, 'plate.json').exists())

    def test_an_unchanged_piece_is_borrowed_and_not_written_twice(self):
        whole = {(2, 0, 0), (2, 1, 0)} | {(4, i, j) for i in range(4) for j in (2, 3)}; own, same = {(4, 0, 2)}, (whole - {(4, 0, 2)}) | {(8, 3, 5), (8, 7, 7)}
        out = pack.borrowed(own, same, {(1, 0, 0), (2, 0, 0), (2, 1, 0), (2, 0, 1), (2, 1, 1), (8, 3, 5)} | whole)
        self.assertEqual(out, {(2, 0, 0), (2, 1, 0), (2, 1, 1), (8, 3, 5)} | (whole - {(4, 0, 2)}))         # not the whole picture and the quarter that hold the changed piece, nor one the other season has not packed
        with tempfile.TemporaryDirectory() as t:
            pathlib.Path(t, '1-0-0.webp').write_bytes(b'')
            made = pack.plate(t, camera(), {(8, 3, 5)}, 'summer-view'); p = json.loads(pathlib.Path(t, 'plate.json').read_text())
        self.assertEqual(made, [[1, 0, 0], [8, 3, 5]]); self.assertEqual(p['tiles'], made); self.assertEqual(p['same'], {'8-3-5': 'summer-view'})

    def test_how_much_darker_it_is_without_snow_is_kept_smooth_and_never_guessed_in_the_dark(self):
        z = np.full((360, 640), 90., np.float32); z[:, 320:] = 300.; snow = np.ones((90, 160, 9), np.float32); bare = snow.copy(); bare[:, :80, 0] = .5; bare[:, 80:, 1:4] = .8; bare[..., 4:6] = .25; snow[:44], bare[:44] = 1e-5, 0
        r = pack.dimmer(dict(light=bare, z=z), dict(light=snow, z=z)); self.assertEqual(r.shape, (90, 160, 3)); at = lambda x: r[67, x]
        self.assertAlmostEqual(float(at(20)[0]), .5, 2); self.assertAlmostEqual(float(at(140)[1]), .8, 2); self.assertAlmostEqual(float(at(20)[2]), .25, 2); self.assertAlmostEqual(float(at(77)[0]), .5, 1); self.assertAlmostEqual(float(at(83)[0]), 1., 1)
        self.assertGreater(r[21:23].min(), .9); self.assertLessEqual(r.max(), 1.)

    def test_colors_come_from_the_new_piece_or_from_the_season_it_is_like(self):
        have = {(2, 0, 0), (2, 1, 0)} | {(4, i, j) for i in range(4) for j in (2, 3)}; got = {}
        def load(q, i, j):
            got[q, i, j] = 1; k = np.full((8, 8, 3), (q + i + j) / 20, np.float32); return dict(K=k, z=np.full((8, 8), 90., np.float32))
        one = pack.colored(load, have, 1, 0, 0); self.assertEqual(one['K'].shape, (8, 8, 3)); self.assertEqual(set(got), have); self.assertAlmostEqual(float(one['K'][0, 0, 0]), 2 / 20, 5); self.assertAlmostEqual(float(one['K'][7, 7, 0]), (4 + 3 + 3) / 20, 5)

    def test_color_recipe_is_the_one_the_finished_pictures_use(self):
        import finish
        with tempfile.TemporaryDirectory() as t:
            old, pack.OUT = pack.OUT, t; pack.looks(); pack.OUT = old; cube = {n: np.array(Image.open(f'{t}/color-{n}.png')).astype(float) / 255 for n in ('dark', 'day')}
        for x in (.02, .18, 1.5):
            at = round((math.log2(x) + 12.5) / 17 * 32); near = 2 ** (at / 32 * 17 - 12.5)
            for mood, look, name in (('dusk', 'AgX - Medium High Contrast', 'dark'), ('noon', 'AgX - High Contrast', 'day')):
                L = dict(rgb=np.full((40, 40, 3), near, np.float32), z=np.full((40, 40), 50., np.float32)); plain = -math.log2(.135 / near) - (.35 if mood == 'noon' else 0); im, _ = finish.develop(L, mood, plain, look=look, bloom=0)
                self.assertLess(np.abs(finish.palette(im, mood)[20, 20] - cube[name][at, at * 33 + at]).max(), .02, (mood, x))


if __name__ == '__main__':
    unittest.main(argv=sys.argv[:1])
