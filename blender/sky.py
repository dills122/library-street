"""The clear sky's color for every height of the sun, from Blender's own sky model. From Capitol Park.

  blender -b --factory-startup --python-exit-code 1 -P sky.py       writes ../live/data/sky.bin and sky.json

Rows: height above the horizon (squeezed toward it). Columns: bearing away from the sun, 0 to 180 degrees.
"""
import json
import math
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); OUT = f'{HERE}/../live/data'
import bpy
import numpy as np
import OpenImageIO as oi

E = [-18, -12, -9, -7, -5.5, -4.5, -3.5, -2.5, -1.5, -.5, .5, 2, 4, 7, 11, 16, 22, 30, 40, 50, 60, 72]; W, H = 24, 24; TMP = f'{tempfile.gettempdir()}/library-street-sky.exr'; os.makedirs(OUT, exist_ok=True)
sc = bpy.context.scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o.rotation_euler = (math.pi / 2, 0, 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); s = t.nodes.new('ShaderNodeTexSky'); s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_disc = False; b = t.nodes.new('ShaderNodeBackground'); g = t.nodes.new('ShaderNodeOutputWorld'); t.links.new(s.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], g.inputs[0])
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = 360, 180, 100; sc.cycles.samples = 4; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = TMP; s.sun_rotation = 0.
T = np.zeros((len(E), H, W, 3), np.float32)
for i, e in enumerate(E):
    s.sun_elevation = math.radians(e); bpy.ops.render.render(write_still=True); a = oi.ImageBuf(TMP).get_pixels(oi.FLOAT)[..., :3]
    for y in range(H):
        el = 90 * ((y + .5) / H) ** 2
        for x in range(W):
            d = 180 * (x + .5) / W; row = 90 - el; p = []
            for q in (-1, 1):                              # the picture's middle column looks north; the sun is there
                p.append(a[int(min(179, row)), int((180 + q * d) % 360)])
            T[i, y, x] = np.mean(p, 0)
    print('sky', e, T[i, 2].mean(0).round(4), T[i, -3].mean(0).round(4), 'left/right', p[0].round(4), p[1].round(4), flush=True)
T.astype(np.float16).tofile(f'{OUT}/sky.bin'); os.remove(TMP)
with open(f'{OUT}/sky.json', 'w') as f:
    json.dump(dict(heights=E, w=W, h=H), f)
