"""Turns a raw render into a picture: distance haze, glow around lights, exposure, film-like tones.

  blender -b --factory-startup -P finish.py -- build/dusk-stott[,exposure[,haze]] ...
"""
import json, os
import sys

import numpy as np
import OpenEXR
import OpenImageIO as oi
import PyOpenColorIO as ocio
import bpy

HAZE = {'noon': ((.62, .72, .86), 4700), 'golden': ((1.0, .78, .56), 2600), 'dusk': ((.42, .42, .62), 1250), 'rain': ((.40, .42, .58), 760), 'autumn': ((.74, .78, .86), 3800), 'spring': ((.68, .75, .86), 3600), 'snow': ((.46, .52, .74), 420), 'bare': ((.72, .79, .90), 3600)}


def layers(path):
    with OpenEXR.File(path, separate_channels=True) as f:
        ch = {k: v for i in range(len(f.parts)) for k, v in f.channels(i).items()}; g = lambda k: np.array(ch[k].pixels, np.float32)
        find = lambda *w: [k for k in ch if all(q in k if not q.startswith('.') else k.endswith(q) for q in w)]
        rgb = lambda name: np.stack([g(find(name, '.' + c)[0]) for c in 'RGB'], -1); names = sorted({k.split('.')[1] for k in ch})
        z = g(find('Depth')[0]); n = np.stack([g(find('.Normal', '.' + c)[0] if find('.Normal', '.' + c) else next(k for k in ch if k.split('.')[1] == 'Normal' and k.endswith('.' + c))) for c in 'XYZ'], -1)
        dc = [k for k in ch if 'Diffuse Color' in k or 'DiffCol' in k]
        ix = lambda w: (lambda k: g(k[0]) if k else None)([q for q in ch if w in q])
        return dict(mat=ix('Material Index') if ix('Material Index') is not None else ix('IndexMA'), obj=ix('Object Index') if ix('Object Index') is not None else ix('IndexOB'), rgb=rgb('Combined'), z=z, n=n, albedo=np.stack([g(next(k for k in dc if k.endswith('.' + c))) for c in 'RGB'], -1))


def blur(a, s):
    """Gaussian blur by shrinking, then a small kernel."""
    k = max(1, int(s / 3)); h, w = a.shape[:2]; ph, pw = -h % k, -w % k
    b = np.pad(a, ((0, ph), (0, pw), (0, 0)), 'edge').reshape((h + ph) // k, k, (w + pw) // k, k, -1).mean((1, 3)); q = s / k; r = int(q * 3) + 1
    x = np.exp(-.5 * (np.arange(-r, r + 1) / q) ** 2); x /= x.sum()
    for ax in (0, 1):
        p = np.pad(b, [(r, r) if i == ax else (0, 0) for i in range(3)], 'edge'); b = sum(x[i] * np.take(p, range(i, i + b.shape[ax]), ax) for i in range(2 * r + 1))
    y, xx = (np.arange(h) + .5) / k - .5, (np.arange(w) + .5) / k - .5
    y0, x0 = np.clip(np.floor(y).astype(int), 0, b.shape[0] - 1), np.clip(np.floor(xx).astype(int), 0, b.shape[1] - 1); y1, x1 = np.minimum(y0 + 1, b.shape[0] - 1), np.minimum(x0 + 1, b.shape[1] - 1)
    fy, fx = np.clip(y - y0, 0, 1)[:, None, None].astype(np.float32), np.clip(xx - x0, 0, 1)[None, :, None].astype(np.float32)
    return (b[y0][:, x0] * (1 - fx) + b[y0][:, x1] * fx) * (1 - fy) + (b[y1][:, x0] * (1 - fx) + b[y1][:, x1] * fx) * fy


def develop(L, mood, ev=None, haze=1., cam=None, look=None, bloom=.10):
    day = mood in ('noon', 'autumn', 'spring', 'bare'); ev = (ev or 0.) + (.35 if day else 0.); look = look or ('AgX - High Contrast' if day else 'AgX - Medium High Contrast')          # clear air and strong sun by day
    c = L['rgb'].copy(); lum = lambda a: a @ np.array((.2126, .7152, .0722), np.float32); sky = L['z'] > 1e5; h, w = sky.shape
    if cam:                                         # where the ground runs out before the horizon, treat it as far, hazy ground
        R = np.array(cam['turn'], np.float32); x = ((np.arange(w) + .5) / w * 2 - 1)[None, :] * cam['tan']; y = ((1 - (np.arange(h) + .5) / h * 2) * h / w)[:, None] * cam['tan'] + 2 * cam['shift'] * cam['tan']
        sky = sky & (R[2, 0] * x + R[2, 1] * y - R[2, 2] > 0); L['z'] = np.where((L['z'] > 1e5) & ~sky, 9e4, L['z'])
    hc, dist = HAZE[mood]; base = np.array(hc, np.float32); ref = np.percentile(lum(c[sky]), 40) if sky.mean() > .002 else np.percentile(lum(c), 85)
    k = (1 - np.exp(-np.maximum(L['z'] - 70, 0) / dist * haze)) * ~sky
    c = c * (1 - k[..., None]) + base / lum(base) * ref * .8 * k[..., None]
    if mood in ('noon', 'autumn', 'spring', 'bare', 'golden'):       # as if through a graduated filter: a real sky is far brighter than the street
        g = lum(c)[..., None]; c = np.where(sky[..., None], (g + (c - g) * 1.5).clip(0) * (.5 if mood != 'golden' else .62), c)
    key = np.exp(np.mean(np.log(np.maximum(lum(c[~sky]), 1e-5)))); auto = np.log2(.135 / key); ev_ = auto + (ev or 0.); c *= 2 ** ev_
    w = c.shape[1]; hot = np.minimum(np.maximum(c - 1.1, 0), 14.)
    c += bloom * (.55 * blur(hot, w / 640) + .3 * blur(hot, w / 180) + .15 * blur(hot, w / 50))
    cfg = ocio.Config.CreateFromFile(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles/colormanagement/config.ocio')); t = ocio.DisplayViewTransform('scene_linear', 'sRGB', 'AgX')
    g = ocio.LegacyViewingPipeline(); g.setDisplayViewTransform(t); g.setLooksOverrideEnabled(True); g.setLooksOverride(look)
    p = g.getProcessor(cfg).getDefaultCPUProcessor(); out = np.ascontiguousarray(c.astype(np.float32)); p.applyRGB(out)
    g = out @ np.array((.3, .59, .11), np.float32); out = g[..., None] + (out - g[..., None]) * 1.16
    return np.clip(out, 0, 1), ev_


def guide(L, cam):
    """Which way a painter's hand would go: along the floors on walls, along the street on the ground, long easy sweeps in the sky. 0 = let the brush decide."""
    h, w = L['z'].shape; n = L['n']; soft = blur(n, max(2., w / 420)); steady = np.sqrt((soft ** 2).sum(-1)); up = soft[..., 2]; R = np.array(cam['turn'], np.float32)
    x = ((np.arange(w) + .5) / w * 2 - 1)[None, :] * cam['tan'] * np.ones((h, 1)); y = ((1 - (np.arange(h) + .5) / h * 2) * h / w)[:, None] * cam['tan'] * np.ones((1, w)) + 2 * cam['shift'] * cam['tan']
    wall = np.stack([-soft[..., 1], soft[..., 0], 0 * up], -1); street = np.array((.8625, -.506, 0), np.float32) * np.ones((h, w, 1), np.float32)
    d = np.where((up > .6)[..., None], street, wall) @ R; a = np.arctan2(d[..., 1] + y * d[..., 2], d[..., 0] + x * d[..., 2]) % np.pi
    ys, xs = np.mgrid[0:h, 0:w] / h; air = (.10 + .16 * np.sin(xs * 2.3 + 1.1 * np.sin(ys * 5.1)) + .10 * np.sin(ys * 9 - xs * 3.1)) % np.pi
    out = np.where(steady > .78, a / np.pi, 0); return np.where(L['z'] > 1e5, air / np.pi, out).clip(0, 1) * .996 + .004 * (out > 0)


def palette(im, mood):
    """From photograph to paint box: open shadows leaning violet, lights leaning cream, a little more color."""
    S = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); W = np.array((.3, .59, .11), np.float32); l = (im @ W)[..., None]; dark = mood in ('dusk', 'rain', 'snow')
    s, hi = 1 - S(0., .46, l), S(.5, 1., l); im = im ** (1 - (.17 if dark else .24) * s) + s * np.array((.018, .004, .062) if dark else (.026, .010, .066), np.float32)
    im = im * (1 + hi * np.array((.02, 0., -.05), np.float32)); l = (im @ W)[..., None]; return np.clip(l + (im - l) * 1.17, 0, 1)


def flakes(im, L, seed=3):
    rng = np.random.default_rng(seed); h, w = im.shape[:2]; out = im.copy(); u = w / 1920
    for _ in range(2600):
        k = rng.random() ** 4; r = (.7 + 3.6 * k) * u; x, y = rng.random() * w, rng.random() * h; q = int(r * 2.2 + 2); x0, x1, y0, y1 = max(0, int(x) - q), min(w, int(x) + q), max(0, int(y) - q), min(h, int(y) + q)
        if x1 > x0 and y1 > y0:
            Y, X = np.mgrid[y0:y1, x0:x1]; a = np.clip(1.4 - np.hypot(X + .5 - x + .35 * (Y - y), (Y + .5 - y) * .75) / r, 0, 1)[..., None] * (.35 + .5 * rng.random()); out[y0:y1, x0:x1] = out[y0:y1, x0:x1] * (1 - a) + np.array((.90, .92, .97), np.float32) * a
    return out


def save(path, a, q=95):
    b = oi.ImageBuf(np.ascontiguousarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))); b.specmod().attribute('CompressionQuality', q); b.write(path)


if __name__ == '__main__':
    for job in sys.argv[sys.argv.index('--') + 1:]:     # each job: path/without/extension[,exposure[,haze]]; writes .jpg, and -art.png with -guide.png for the brushwork
        p, *v = job.split(','); mood = next(m for m in HAZE if m in os.path.basename(p)); v = [float(q) for q in v]; L = layers(p + '.exr')
        cam = json.load(open(p + '.json')) if os.path.exists(p + '.json') else None; im, ev = develop(L, mood, v[0] if v else 0., v[1] if len(v) > 1 else 1., cam); plain = flakes(im, L) if mood == 'snow' else im; save(p + '.jpg', plain); print('finished', p, im.shape, 'exposure', round(float(ev), 2))
        if cam:
            art = palette(im, mood); save(p + '-art.png', flakes(art, L) if mood == 'snow' else art); g = guide(L, cam); save(p + '-guide.png', np.repeat(g[..., None], 3, -1))
