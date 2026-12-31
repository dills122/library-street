"""Packs the pieces of light for the browser, into live/data. From Capitol Park.

  python3 with bpy: pack.py parts summer-view 8       (then 4, 2, 1; the sizes can run side by side, 2 and 1 need the sharper pieces rendered)
  python3 with bpy: pack.py parts autumn-view 8 summer-view       (a season made out of another by parts.py vary: what is the same is not written twice)
  python3 with bpy: pack.py colors                    (winter without its snow: colors, and how the light changes)
  python3 with bpy: pack.py looks                     (the color recipe)

Each piece becomes six pictures, one after another in one file (each begins with RIFF and its own length; whatever opens the file shows the first):
  k surface color   s sky light: overhead, sunset side, sunrise side   l south sky, street lamps, shop doors
  w every room, sign and colored light on   d distance, brush, sway   n which way it faces, which window
Uses the program cwebp if it is there, which keeps small colored things a little crisper, and Pillow if not.
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = f'{HERE}/../live/data'
import bpy
import numpy as np
import PyOpenColorIO as ocio
from PIL import Image

import finish as F
from place import TERRACE

CWEBP = shutil.which('cwebp')
C, TOP = 60., 16.                      # light x is stored as log2(1 + 60 x) / log2(1 + 60 * 16)
Z0, ZS = 16., 8.                       # distance z is stored as log2(z / 16) / 8, so 16 m to 4 km
SKYC, SKYT, LAMC, LAMT = 30., 4., 60., 64.
STREET = (.8625, -.506, 0)             # which way the brush goes on the ground: along Library Street
log = lambda x, c, top: np.log2(1 + c * x.clip(0, top)) / math.log2(1 + c * top)
half = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, -1).mean((1, 3))


def picture(path, a, exact=False, q=88):
    """Save bytes as a webp: exactly, or nearly and much smaller."""
    im = Image.fromarray(np.ascontiguousarray(a))
    if CWEBP:
        im.save(path + '.png', compress_level=1); subprocess.run([CWEBP, '-quiet', *(('-lossless',) if exact else ('-q', str(q), '-sharp_yuv')), '-exact', '-m', '4', path + '.png', '-o', path], check=True); os.remove(path + '.png')
    else:
        im.save(path, 'WEBP', lossless=exact, quality=80 if exact else q, method=4, exact=True)


# ---------------------------------------------------------------- one piece
def prepare(L, cam, q, i, j):
    """Where this piece is sky, and which way each pixel looks."""
    h, w = L['z'].shape; x = ((np.arange(w) + .5) / w + i) / q * 2 - 1; y = 1 - ((np.arange(h) + .5) / h + j) / q * 2
    x, y = x[None, :] * cam['tan'], (y * 9 / 16)[:, None] * cam['tan'] + 2 * cam['shift'] * cam['tan']; R = np.array(cam['turn'], np.float32); sky = (L['z'] > 1e5) & (R[2, 0] * x + R[2, 1] * y - R[2, 2] > 0)
    L['z'] = np.where((L['z'] > 1e5) & ~sky, 9e4, L['z']); return sky, x, y


def brush(L, sky, x, y, cam, q, i, j):
    """Which way the paint goes: along walls, along the street on the ground, in slow curves in the sky. 0 to 1 is half a turn; 0 is anywhere."""
    h, w = L['z'].shape; soft = F.blur(L['n'], max(2., w * q / 420)); steady = np.sqrt((soft ** 2).sum(-1)); up = soft[..., 2]; R = np.array(cam['turn'], np.float32)
    wall = np.stack([-soft[..., 1], soft[..., 0], 0 * up], -1); street = np.array(STREET, np.float32) * np.ones((h, w, 1), np.float32)
    d = np.where((up > .6)[..., None], street, wall) @ R; a = np.arctan2(d[..., 1] + y * d[..., 2], d[..., 0] + x * d[..., 2]) % np.pi
    ys, xs = ((np.arange(h) / h + j) / q)[:, None], ((np.arange(w) / w + i) / q)[None, :] * 16 / 9; air = (.10 + .16 * np.sin(xs * 2.3 + 1.1 * np.sin(ys * 5.1)) + .10 * np.sin(ys * 9 - xs * 3.1)) % np.pi
    return np.where(sky, air / np.pi, np.where(steady > .78, a / np.pi, 0))


def numbers(L, sky, g):
    """The two pictures that hold numbers, at half the size: distance, brush, sway; which way it faces and which window it is."""
    h, w = L['z'].shape; z = np.where(sky, 1, (np.log2(np.maximum(L['z'], Z0) / Z0) / ZS).clip(0, 1))[::2, ::2]; k = (z * 8191 + .5).astype(int); g = g[::2, ::2]; leaf = (L['mat'] == 1)[::2, ::2] & (L['z'][::2, ::2] <= 260)
    c = np.pad(L['code'], 1); c = np.max([c[1 + a:1 + a + h, 1 + b:1 + b + w] for a in (-1, 0, 1) for b in (-1, 0, 1)], 0) * (L['code'] == 0) + L['code']; c = c[::2, ::2]                  # a window's number covers its soft edge too
    v = L['n'][::2, ::2]; v = v / np.maximum(np.abs(v).sum(-1, keepdims=True), 1e-6); s = np.where(v[..., :2] >= 0, 1, -1); f = np.where(v[..., 2:] < 0, (1 - np.abs(v[..., 1::-1])) * s, v[..., :2]); f = ((f * .5 + .5) * 255 + .5).astype(int)
    return np.stack([k >> 5, (k & 31) * 8 + (c >> 8), np.where(g > 0, 1 + np.round(g * 61).astype(int), 0) + 64 * leaf], -1).astype(np.uint8), np.stack([f[..., 0], f[..., 1], c & 255], -1).astype(np.uint8)


def cutout(L, sky):
    """How much of each pixel is city rather than sky; and the city's colors carried a little way past its edge, so no sky is baked into the skyline."""
    h, w = sky.shape; p = np.pad(~sky, 1, mode='edge').astype(np.float32); near = [p[1 + a:1 + a + h, 1 + b:1 + b + w] for a in (-1, 0, 1) for b in (-1, 0, 1)]; cover = sum(near) / 9; good = cover > .999
    if good.all() or not good.any():
        return L, cover
    ys = np.where(~good.all(1))[0]; y0, y1 = max(0, ys[0] - 8), min(h, ys[-1] + 9); X = np.concatenate([L[k][y0:y1] for k in ('K', 's', 'l')], -1); g = good[y0:y1].copy(); X[~g] = 0
    for _ in range(7):
        P, G = np.pad(X, ((1, 1), (1, 1), (0, 0))), np.pad(g, 1).astype(np.float32); H, W = g.shape; s = sum(P[1 + a:1 + a + H, 1 + b:1 + b + W] for a in (-1, 0, 1) for b in (-1, 0, 1)); n = sum(G[1 + a:1 + a + H, 1 + b:1 + b + W] for a in (-1, 0, 1) for b in (-1, 0, 1)); new = ~g & (n > 0); X[new] = s[new] / n[new][:, None]; g |= new
    out = dict(L)
    for i, k in enumerate(('K', 's', 'l')):
        out[k] = L[k].copy(); out[k][y0:y1] = X[..., i * 3:i * 3 + 3]
    return out, cover


def channels(path):
    import OpenEXR
    with OpenEXR.File(path, separate_channels=True) as f:
        ch = {k: np.array(v.pixels, np.float32) for i in range(len(f.parts)) for k, v in f.channels(i).items()}
    return lambda n: np.stack([ch[next(k for k in ch if f'.{n}.' in k and k.endswith('.' + q))] for q in 'RGB'], -1), ch


normals = lambda c: np.stack([c[next(k for k in c if '.Normal.' in k and k.endswith('.' + v))] for v in 'XYZ'], -1)


def behind(z, K):
    """Glass is there for some pixels and not for others. A pane would stand in the sun with its room in the dark, as white specks, so a pixel of
    the same color as those around it takes the distance most of them have. A bar or a frame has a color of its own and stays."""
    r = [(y, x) for y in range(-2, 3) for x in range(-2, 3)]; h, w = z.shape; Z, C = np.pad(z, 2, 'edge'), np.pad(K.mean(-1), 2, 'edge'); far = near = z
    for y, x in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        q = Z[2 + y:2 + y + h, 2 + x:2 + x + w]; far, near = np.maximum(far, q), np.minimum(near, q)
    a, b = np.nonzero(far > near * 1.003); out = z.copy()
    for s in range(0, len(a), 400000):
        y, x = a[s:s + 400000], b[s:s + 400000]; g = lambda P: np.stack([P[y + 2 + dy, x + 2 + dx] for dy, dx in r]); d, c = g(Z), g(C); m = np.partition(d, 12, 0)[12]; same = np.abs(d - m) < m * .002
        k = (c * same).sum(0) / np.maximum(same.sum(0), 1); own = C[y + 2, x + 2]; take = (np.abs(z[y, x] - m) > m * .003) & (np.abs(z[y, x] - m) < 9) & (np.abs(own - k) < .15 * k + .01); out[y[take], x[take]] = m[take]
    return out


def piece(src, q, i, j):
    """Read what parts.py rendered: each light by itself, divided by the color of what it falls on."""
    (a, c), (b, _), (w, _), (t, _) = (channels(f'{src}-{q}-{i}-{j}{k}.exr') for k in 'abwt'); K = a('Diffuse Color') + .5 * a('Glossy Color') + .02; t = t('Combined'); whole = np.abs(t - t.round()) < 1e-3
    code = np.where((t[..., 0] > .5) & whole[..., 0], t[..., 0].round(), np.where((t[..., 1] > .5) & whole[..., 1], 1024 + t[..., 1].round(), 0)).astype(int); ix = lambda n: next(c[k] for k in c if n in k)
    return dict(K=K, s=a('Combined') / K, l=b('Combined') / K, w=w('Combined'), code=code, z=behind(ix('Depth.Z'), K), n=normals(c), mat=ix('Material Index'))


def shrink(four):
    """Four pieces of a big picture, a b / c d, as one of half the scale. The light is averaged, not its share of the color."""
    weigh = lambda L: {**L, 's': L['s'] * L['K'], 'l': L['l'] * L['K']}; four = [weigh(L) for L in four]; out = {}
    for k in four[0]:
        a = np.concatenate([np.concatenate([four[0][k], four[1][k]], 1), np.concatenate([four[2][k], four[3][k]], 1)], 0); out[k] = half(a) if k in ('K', 's', 'l', 'w', 'n') else a[::2, ::2]
    return {**out, 's': out['s'] / out['K'], 'l': out['l'] / out['K']}


def emit(dst, L, cam, q, i, j):
    with tempfile.TemporaryDirectory() as t:
        six(t, L, cam, q, i, j); new = Path(dst, f'{q}-{i}-{j}.webp.part'); new.write_bytes(b''.join(Path(t, k + '.webp').read_bytes() for k in 'kslwdn')); new.rename(f'{dst}/{q}-{i}-{j}.webp')


def six(dst, L, cam, q, i, j):
    sky, x, y = prepare(L, cam, q, i, j); L, cover = cutout(L, sky); h, w = L['z'].shape; n = np.random.default_rng(1).random((h, w, 3)) - .5; put = lambda k, a, m: picture(f'{dst}/{k}.webp', (a * 255 + .5 + m).clip(0, 255).astype(np.uint8))
    put('k', np.dstack([L['K'].clip(0, 1) ** .5, cover]), np.dstack([n, 0 * cover])); put('s', log(L['s'], SKYC, SKYT), n); put('l', np.stack([log(L['l'][..., 0], SKYC, SKYT), log(L['l'][..., 1], LAMC, LAMT), log(L['l'][..., 2], LAMC, LAMT)], -1), n); put('w', log(L['w'], C, TOP), n)
    for k, a in zip('dn', numbers(L, sky, brush(L, sky, x, y, cam, q, i, j))):
        picture(f'{dst}/{k}.webp', a, exact=True)


# ---------------------------------------------------------------- the whole picture
def bounce(src, dst):
    """Sunlight after its first bounce: smooth it without crossing edges, then store small."""
    for s in ('s0', 's1', 's2', 's3', 's4', 's5'):
        a, c = channels(f'{src}-1-0-0{s}.exr'); N, z = normals(c), np.log2(next(c[k] for k in c if 'Depth.Z' in k).clip(1, 1e5)); x = np.minimum(a('Diffuse Indirect'), 3.)
        for step in (1, 2, 4, 2, 1):
            tot, wt = np.zeros_like(x), np.zeros(x.shape[:2] + (1,), np.float32)
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    g = lambda a: np.roll(a, (dy * step, dx * step), (0, 1)); w = math.exp(-(dx * dx + dy * dy) / 4) * np.exp(-((g(N) - N) ** 2).sum(-1) * 5 - ((g(z) - z) * 9) ** 2)[..., None]; tot += g(x) * w; wt += w
            x = tot / wt
        picture(f'{dst}/{s}.webp', ((x / 2).clip(0, 1) ** .5 * 255 + .5).astype(np.uint8), q=92)


def dimmer(bare, snow):
    """How much of the light is left where no snow throws it back: from the sky overhead, from its sides, and from lamps and shops. Two looks from parts.py, smoothed without crossing edges."""
    of = lambda L: np.stack([L['light'][..., 0], L['light'][..., 1:4].mean(-1), L['light'][..., 4:6].mean(-1)], -1).astype(np.float32); a, b = of(bare), of(snow); h, w = b.shape[:2]; s = bare['z'].shape[1] // w; z = np.log2(np.maximum(bare['z'][s // 2::s, s // 2::s][:h, :w], 1))[..., None]
    for step in (1, 2, 4, 2, 1):
        A, B, W = np.zeros_like(a), np.zeros_like(b), 0
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                g = lambda v: np.roll(v, (dy * step, dx * step), (0, 1)); k = math.exp(-(dx * dx + dy * dy) / 4) * np.exp(-((g(z) - z) * 9) ** 2); A += g(a) * k; B += g(b) * k; W = W + k
        a, b = A / W, B / W
    e = .004; return ((a + e) / (b + e)).clip(0, 1)


def colored(load, have, q, i, j):
    """The colors and distances of a piece, put together from the sharpest there are, as the whole pieces are."""
    r = recipe(have, q, i, j)
    if len(r) == 1:
        return load(*r[0])
    a = [colored(load, have, *p) for p in r]; join = lambda k: np.concatenate([np.concatenate([a[0][k], a[1][k]], 1), np.concatenate([a[2][k], a[3][k]], 1)], 0); return dict(K=half(join('K')), z=join('z')[::2, ::2])


def colors(only='', name='bare-view', base='summer-view', under='winter-view'):
    """Winter without its snow: only the colors, for every piece the snowy picture has, and how the light changes. The page mixes the two (live/stage.js). only: 'pieces' or 'light', to do one half."""
    src, dst = f'{HERE}/build/parts', f'{OUT}/{name}'; os.makedirs(dst, exist_ok=True); cam = json.load(open(f'{src}/{name}-1-0-0s0.json')); have = {tuple(map(int, m.groups())) for f in os.listdir(src) if (m := re.fullmatch(re.escape(name) + r'-(\d+)-(\d+)-(\d+)(?:k\.exr|\.same)', f))}

    def load(q, i, j):
        own = f'{src}/{name}-{q}-{i}-{j}k.exr'; f, c = channels(own if os.path.exists(own) else f'{src}/{base}-{q}-{i}-{j}a.exr'); return dict(K=f('Diffuse Color') + .5 * f('Glossy Color') + .02, z=next(c[k] for k in c if 'Depth.Z' in k))
    for q, i, j in sorted(json.load(open(f'{OUT}/{under}/plate.json'))['tiles'] if only != 'light' else (), reverse=True):
        L = colored(load, have, q, i, j); sky, _, _ = prepare(L, cam, q, i, j); L, _ = cutout({**L, 's': L['K'], 'l': L['K']}, sky); n = np.random.default_rng(1).random(L['K'].shape) - .5
        picture(f'{dst}/{q}-{i}-{j}.webp', (L['K'].clip(0, 1) ** .5 * 255 + .5 + n).clip(0, 255).astype(np.uint8)); print('colors', q, i, j, os.path.getsize(f'{dst}/{q}-{i}-{j}.webp') >> 10, 'KB', flush=True)
    if only == 'pieces':
        return
    bounce(f'{src}/{name}', dst); looks_ = [np.load(f'{src}/{s}-look.npz') for s in (name, under)]; picture(f'{dst}/light.webp', (dimmer(*looks_) * 255 + .5).astype(np.uint8), q=95)


def recipe(have, q, i, j):
    """Which rendered or packed pieces a piece is made from: itself, or the four sharper ones it covers, or nothing."""
    ok = lambda q, i, j: bool(recipe(have, q, i, j)); four = [(2 * q, 2 * i + a, 2 * j + b) for b in (0, 1) for a in (0, 1)]
    return four if q < 4 and all(ok(*p) for p in four) else [(q, i, j)] if (q, i, j) in have else []


def raw(have, q, i, j):
    """Every rendered piece that a packed one is made from in the end."""
    r = recipe(have, q, i, j); return {(q, i, j)} if r == [(q, i, j)] else set().union(*(raw(have, *p) for p in r)) if r else set()


def borrowed(own, same, theirs):
    """The pieces another season has packed already, and that would come out the same here. own: what was rendered for this season, same: what looks as it does in the other."""
    have = own | same; return {p for p in theirs if (r := raw(have, *p)) and r <= same}


def plate(dst, cam, same=(), base=''):
    """Where we stand, and which pieces are there, or are borrowed from another season. Without the whole view, 1-0-0, it is not written: the page takes a season that has it for finished."""
    own = [[int(v) for v in f[:-5].split('-')] for f in os.listdir(dst) if re.fullmatch(r'\d+-\d+-\d+\.webp', f)]; lent = [list(p) for p in same if list(p) not in own]; made = sorted(own + lent)
    if [1, 0, 0] in made:
        Path(dst, 'plate.json').write_text(json.dumps(dict(eye=list(TERRACE), turn=cam['turn'], tan=cam['tan'], shift=cam['shift'], tiles=made, **(dict(same={'-'.join(map(str, p)): base for p in sorted(lent)}) if lent else {}))))
    return made


def parts(name, sizes='8,4,2,1', base=''):
    """base: the season this one was made out of, if any, such as summer-view."""
    src, dst = f'{HERE}/build/parts/{name}', f'{OUT}/{name}'; os.makedirs(dst, exist_ok=True); cam = json.load(open(f'{src}-1-0-0s0.json')); done, all_ = {}, os.listdir(os.path.dirname(src))
    for f in all_:
        if m := re.fullmatch(re.escape(name) + r'-(\d+)-(\d+)-(\d+)([abwt])\.exr', f):
            done.setdefault(tuple(map(int, m.groups()[:3])), set()).add(m[4])
    own = {k for k, v in done.items() if len(v) == 4}; same = {tuple(map(int, f[len(name) + 1:-5].split('-'))) for f in all_ if base and f.startswith(name + '-') and f.endswith('.same')}
    have = own | same; lent = borrowed(own, same, set(map(tuple, json.load(open(f'{OUT}/{base}/plate.json'))['tiles']))) if base else set()

    def load(q, i, j):
        r = recipe(have, q, i, j); return shrink([load(*p) for p in r]) if len(r) == 4 else piece(src if r[0] in own else f'{HERE}/build/parts/{base}', *r[0])
    for q in map(int, sizes.split(',')):
        for j in range(q):
            for i in range(q):
                if recipe(have, q, i, j) and (q, i, j) not in lent:
                    emit(dst, load(q, i, j), cam, q, i, j); print('packed', name, q, i, j, flush=True)
        if q == 1:
            bounce(src, dst)
    print('plate', name, len(plate(dst, cam, lent, base)), 'pieces,', len(lent), 'of them borrowed')


def looks():
    """The whole color recipe (film curve, saturation, paint box) as two color cubes, 33 steps a side."""
    n = 33; g = 2 ** (np.arange(n) / (n - 1) * 17 - 12.5); g[0] = 0; B, G, R = np.meshgrid(g, g, g, indexing='ij'); c = np.stack([R, G, B], -1).astype(np.float32).reshape(n, n * n, 3); os.makedirs(OUT, exist_ok=True)
    cfg = ocio.Config.CreateFromFile(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles/colormanagement/config.ocio')); t = ocio.DisplayViewTransform('scene_linear', 'sRGB', 'AgX')
    for name, mood, look in (('dark', 'dusk', 'AgX - Medium High Contrast'), ('day', 'noon', 'AgX - High Contrast')):       # the same two films as in finish.py
        v = ocio.LegacyViewingPipeline(); v.setDisplayViewTransform(t); v.setLooksOverrideEnabled(True); v.setLooksOverride(look); out = np.ascontiguousarray(c.copy()); v.getProcessor(cfg).getDefaultCPUProcessor().applyRGB(out)
        l = (out @ np.array((.3, .59, .11), np.float32))[..., None]; a = F.palette(np.clip(l + (out - l) * 1.16, 0, 1), mood).reshape(n, n, n, 3); Image.fromarray((a.transpose(1, 0, 2, 3).reshape(n, n * n, 3) * 255 + .5).astype(np.uint8)).save(f'{OUT}/color-{name}.png')      # rows green, columns blue then red
    print('looks saved')


if __name__ == '__main__':
    a = sys.argv[1:] if '--' not in sys.argv else sys.argv[sys.argv.index('--') + 1:]; looks() if a[0] == 'looks' else colors(*a[1:]) if a[0] == 'colors' else parts(*a[1:])
