"""Build the block, or render a built one.

  blender -b --factory-startup -P scene.py -- build summer
  blender -b build/summer.blend -P scene.py -- render dusk view 1920x1080 64 build/dusk-view
  python3 scene.py -- render ...        the same, where Python has the bpy package

A clock time after the look tries another hour (noon@10:45). empty- before it leaves out people, moving cars and the train.
"""
import importlib
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Vector

import garlands
import ground
import mats
from kit import Mesh, instance
from place import CAMS, sun

LIVING = ('people', 'traffic', 'train')                      # collections the live painting draws itself; empty- looks leave them out
PLACES = [m for m in ('city', 'corner', 'garage', 'library', 'around') if os.path.exists(f'{HERE}/{m}.py')]
LOOKS = {   # when, sunlight, sky, cloud cover, night lights, how many far windows lit, wet streets, snow
    'noon': dict(season='summer', when='2026-06-20T16:20:00-04:00', sun=36., sky=1., cloud=.42, night=0., farlit=0., wet=0.),
    'dusk': dict(season='summer', when='2026-06-20T21:28:00-04:00', sun=0., sky=1.5, cloud=.5, cloudlight=(1.35, 1.0, 1.05), night=1., farlit=.13, wet=0.),
    'autumn': dict(season='autumn', when='2026-10-18T11:00:00-04:00', sun=32., sky=1., cloud=.3, night=0., farlit=0., wet=0.),
    'snow': dict(season='winter', when='2026-12-28T17:20:00-05:00', sun=0., sky=3.4, cloud=1.25, cloudlight=(1., 1., 1.08), night=1., farlit=.17, wet=.3, snow=1.),
    'bare': dict(season='bare', when='2027-01-14T13:20:00-05:00', sun=30., sky=1., cloud=.34, night=0., farlit=0., wet=0.),
    'spring': dict(season='spring', when='2026-05-05T10:40:00-04:00', sun=33., sky=1., cloud=.36, night=0., farlit=0., wet=0.)}
LAWN = {'spring': (1.35, 1.3, 1.1), 'autumn': (1.25, 1.02, .9), 'bare': (2.9, 1.34, 1.8)}          # the grass beside summer's


def collection(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    return c


def apart(c, name, to):
    """Move what is called name from one collection into another of its own."""
    d = collection(to)
    for o in [o for o in c.objects if o.name.startswith(name)]:
        c.objects.unlink(o); d.objects.link(o)


def empties(on):
    """Leave out everything that moves, and the lamps of the traffic signals, or put it back."""
    for n in LIVING:
        bpy.data.collections[n].hide_render = on
    for o in bpy.data.objects:
        if o.name.startswith('street/signals.glow'):
            o.hide_render = on


def sky():
    """Blender's own sky with soft clouds over it, both turned by setup()."""
    sc = bpy.context.scene
    w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); N = t.nodes.new; ln = t.links.new
    sky = N('ShaderNodeTexSky'); sky.name = 'sky'; sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_disc = False
    co = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); ln(co.outputs['Generated'], sep.inputs[0])
    m = lambda op, a, b: (lambda n: ([(ln(v, n.inputs[i]) if hasattr(v, 'is_output') else setattr(n.inputs[i], 'default_value', v)) for i, v in enumerate((a, b))], setattr(n, 'operation', op), n.outputs[0])[2])(N('ShaderNodeMath'))
    z = m('ADD', m('MAXIMUM', sep.outputs[2], 0.), .11); cb = N('ShaderNodeCombineXYZ'); ln(m('DIVIDE', sep.outputs[0], z), cb.inputs[0]); ln(m('DIVIDE', sep.outputs[1], z), cb.inputs[1])
    no = N('ShaderNodeTexNoise'); ln(cb.outputs[0], no.inputs['Vector']); no.inputs['Scale'].default_value = .62; no.inputs['Detail'].default_value = 7; no.inputs['Roughness'].default_value = .57; no.inputs['Distortion'].default_value = .35
    mr = N('ShaderNodeMapRange'); mr.name = 'cover'; mr.interpolation_type = 'SMOOTHSTEP'; ln(no.outputs['Fac'], mr.inputs['Value'])
    cl = N('ShaderNodeMix'); cl.data_type = 'RGBA'; cl.name = 'cloud'; ln(mr.outputs[0], cl.inputs[0]); ln(sky.outputs[0], cl.inputs[6]); bg = N('ShaderNodeBackground'); bg.name = 'bg'
    bw = N('ShaderNodeRGBToBW'); ln(sky.outputs[0], bw.inputs[0]); lit = N('ShaderNodeVectorMath'); lit.operation = 'SCALE'; lit.name = 'lit cloud'; ln(bw.outputs[0], lit.inputs['Scale']); ln(lit.outputs[0], cl.inputs[7])
    ln(cl.outputs[2], bg.inputs[0]); o = N('ShaderNodeOutputWorld'); ln(bg.outputs[0], o.inputs[0])


def lights(street, fronts):
    li = collection('lights')

    def light(kind, loc, watts, c, size, name, rot=None, shape=None):
        L = bpy.data.lights.new(name, kind); L.energy, L.color = watts, c
        if kind == 'AREA':
            L.shape, L.size, L.size_y, L.spread = 'RECTANGLE', shape[0], shape[1], 2.4
        elif kind == 'SPOT':                             # a hooded lamp: down and out, never up the walls
            L.spot_size, L.spot_blend, L.shadow_soft_size = math.radians(150), .55, size
        else:
            L.shadow_soft_size = size
        o = bpy.data.objects.new(name, L); o.location = loc; li.objects.link(o); o.visible_camera = False
        if rot:
            o.rotation_euler = rot
    for x, y, z, k in getattr(street, 'LAMPS', ()):
        light('SPOT', (x, y, z), 380 * k, (1, .78, .52), .2, 'lamp')
    for x, y, z, k, c in fronts.SMALL:
        light('POINT', (x, y, z), 26 * k, c, .12, 'small')
    for x, y, z, nx, ny, w, k, *c in fronts.SPILL:
        light('AREA', (x, y, z), 80 * k, c[0] if c else (1, .75, .48), 0, 'shop', (math.radians(62), 0, math.atan2(ny, nx) + math.pi / 2), (w, 1.6))
    return li


def ground_pictures(folder):
    """The two pictures ground.py draws, or a word about how to get them."""
    paths = [f'{folder}/ground-{n}.png' for n in ('color', 'surface')]
    if not all(map(os.path.exists, paths)):
        raise SystemExit('The ground has not been drawn yet. Run ground.py first; it takes two or three minutes.')
    return paths


def build(season):
    pictures = ground_pictures(f'{HERE}/build'); t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; root = sc.collection
    im, ro = (bpy.data.images.load(p) for p in pictures); ro.colorspace_settings.name = 'Non-Color'
    mats.KNOBS.clear(); K = mats.make(dict(col=im, rough=ro, rect=(ground.X0, ground.Y0, ground.X1 - ground.X0, ground.Y1 - ground.Y0)), LAWN.get(season))
    import fronts; fronts.forget()
    for m in PLACES:
        M = Mesh(); importlib.import_module(m).make(M, season); M.build(K, collection(m)); print(m, round(time.time() - t0, 1), flush=True)
    for o in bpy.data.objects:                          # the tower we stand on throws its shadow and shows in glass, but its corner is not in our way
        o.visible_camera = not o.name.startswith('around/tower')
    M = Mesh(); M.obj = 'ground/plan'; M.poly('ground', [(ground.X0, ground.Y0), (ground.X1, ground.Y0), (ground.X1, ground.Y1), (ground.X0, ground.Y1)], 0, '#808080')
    M.obj = 'ground/beyond'; M.poly('paint', [(-9000, -9000), (9000, -9000), (9000, 9000), (-9000, 9000)], -.06, '#6e6a63')
    M.obj = 'ground/curbs'
    from kit import wall
    for a, b in ground.curbs():
        F, l = wall(a, b); M.box('stone', F, -.01, l + .01, 0, .13, -.17, 0, '#bdb4a4', 'dbs')
    M.build(K, collection('ground')); street = None
    if os.path.exists(f'{HERE}/street.py'):
        street = importlib.import_module('street'); street.dress(K, season, collection, instance)
    print('street', round(time.time() - t0, 1), flush=True)
    if 'around' in bpy.data.collections:
        apart(bpy.data.collections['around'], 'mover/train', 'train')
    for n in LIVING:
        if n not in bpy.data.collections:
            collection(n)
    lights(street, fronts); sky()
    S = bpy.data.lights.new('sun', 'SUN'); S.angle = math.radians(.6); root.objects.link(bpy.data.objects.new('sun', S))
    c = bpy.data.cameras.new('camera'); c.clip_end = 6000; c.clip_start = .3; ob = bpy.data.objects.new('camera', c); root.objects.link(ob); sc.camera = ob
    json.dump(dict(rooms=fronts.ROOMS, signs=fronts.SIGNS, lamps=getattr(street, 'LAMPS', []), seats=getattr(street, 'SEATS', []), signals=getattr(street, 'SIGNALS', []), posts=getattr(street, 'POSTS', []), trees=street.trees() if street else [], garlands=garlands.places()), open(f'{HERE}/build/{season}-place.json', 'w'))
    K['leaf'].pass_index = 1
    for name, nodes in mats.KNOBS.items():              # so a saved scene can still be turned from day to night
        for q in nodes:
            q.label = f'knob:{name}'
    print('faces', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name in root.all_objects), 'objects', len(bpy.data.objects))
    bpy.ops.wm.save_as_mainfile(filepath=f'{HERE}/build/{season}.blend', compress=False); print('saved', round(time.time() - t0, 1), 's')


def device(kinds):
    """The best thing to render on, out of the kinds this machine has."""
    return next((k for k in ('METAL', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI') if k in kinds), 'CPU')


def found():
    out = []; pr = bpy.context.preferences.addons['cycles'].preferences
    for kind, *_ in pr.get_device_types(bpy.context):
        if kind != 'NONE':
            pr.compute_device_type = kind; pr.get_devices(); out += [d.type for d in pr.devices if d.type == kind]
    return out


def knobs(look):
    """What a look sets on every material."""
    s = dict(LOOKS[look]); s.update(street=s['night'], all=0., pure=0., dayglow=1. - s['night']); s.setdefault('snow', 0.)
    return s


def setup(look, cam, res, samples, out, noise=.02):
    sc = bpy.context.scene; empty = look.startswith('empty-'); look = look.removeprefix('empty-')
    empties(empty)
    res, _, part = str(res).partition('/'); look, _, clock = look.partition('@'); s = knobs(look)
    if clock:
        s['when'] = s['when'][:11] + clock + s['when'][16:]
    az, el = sun(s['when']); k = s['night']
    for m in bpy.data.materials:
        for n in m.node_tree.nodes if m.node_tree else ():
            if n.label.startswith('knob:') and n.label[5:] in s:
                n.outputs[0].default_value = s[n.label[5:]]
            elif n.label == 'knob:roomday':
                n.outputs[0].default_value = 1.8 if k < .5 else .04
    done = set()
    for o in list(bpy.data.collections['lights'].objects) + [q for q in bpy.data.collections['traffic'].objects if q.type == 'LIGHT']:
        o.hide_render = k < .05
        if o.data.name not in done:
            done.add(o.data.name); e = o.data.get('full') or o.data.energy; o.data['full'] = e; o.data.energy = e * k
    w = sc.world.node_tree.nodes; q = w['sky']; q.sun_elevation = math.radians(max(el, -4.5)); q.sun_rotation = math.radians(az)
    c = s['cloud']; w['cover'].inputs['From Min'].default_value = .72 - .5 * c; w['cover'].inputs['From Max'].default_value = .9 - .42 * c; w['cover'].inputs['To Max'].default_value = .86
    w['bg'].inputs[1].default_value = s['sky']; w['lit cloud'].inputs[0].default_value = s.get('cloudlight', (2.3, 2.3, 2.4))
    S = bpy.data.objects['sun']; S.data.energy = s['sun']; S.hide_render = s['sun'] <= 0; S.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az)); S.data.color = (1, .95, .87) if el > 25 else (1, .62, .32) if el < 14 else (1, .88, .74)
    p, q, fov, sh = CAMS[cam]; ob = sc.camera; ob.location = p; ob.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); ob.data.angle = math.radians(fov); ob.data.shift_y = sh
    bpy.context.view_layer.update()
    with open(out + '.json', 'w') as f:
        json.dump(dict(turn=[list(v) for v in ob.matrix_world.to_3x3()], tan=math.tan(ob.data.angle / 2), shift=sh, cam=cam, look=look), f)
    r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = map(int, res.split('x')); r.use_border = r.use_crop_to_border = bool(part)
    if part:                                        # one piece of a bigger picture: column,row,columns,rows from the top left
        i, j, nx, ny = map(int, part.split(',')); r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = i / nx, (i + 1) / nx, 1 - (j + 1) / ny, 1 - j / ny
    r.resolution_percentage = 100; r.film_transparent = False; r.use_persistent_data = True; y = sc.cycles; kind = device(found()); pr = bpy.context.preferences.addons['cycles'].preferences
    if kind == 'CPU':
        y.device = 'CPU'
    else:
        pr.compute_device_type = kind; pr.get_devices(); y.device = 'GPU'
        for d in pr.devices:
            d.use = d.type == kind
    y.samples = samples; y.use_adaptive_sampling = True; y.adaptive_threshold = noise; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    y.max_bounces, y.diffuse_bounces, y.glossy_bounces, y.transmission_bounces, y.transparent_max_bounces = 6, 3, 3, 3, 10; y.sample_clamp_indirect = 6.; y.sample_clamp_direct = 0; y.use_light_tree = True; y.caustics_reflective = y.caustics_refractive = False
    v = sc.view_layers[0]; v.use_pass_z = v.use_pass_normal = v.use_pass_diffuse_color = v.use_pass_material_index = v.use_pass_object_index = True
    r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; r.filepath = os.path.abspath(out); r.use_file_extension = True


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    if a[0] == 'build':
        for season in a[1:]:
            build(season)
    else:
        i, now = 1, os.path.basename(bpy.data.filepath)
        while i + 5 <= len(a):      # any number of pictures, each from the season its look belongs to
            look, cam, res, n, out = a[i:i + 5]; i += 5; t0 = time.time(); need = LOOKS[look.removeprefix('empty-').partition('@')[0]]['season'] + '.blend'
            if now != need:
                bpy.ops.wm.open_mainfile(filepath=f'{HERE}/build/{need}'); now = need
            setup(look, cam, res, int(n), out); bpy.ops.render.render(write_still=True); print('rendered', out, round(time.time() - t0, 1), 's', flush=True)
