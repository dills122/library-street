"""Surfaces, all worked out by formula: no image files needed except the ground plan."""
import bpy

KNOBS = {}          # name -> value nodes shared by every material (night, wet, ...)


class N:
    """A short way to write Blender shader nodes."""

    def __init__(s, name, sampling=None):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.t.nodes.clear()
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
        if sampling:
            s.m.cycles.emission_sampling = sampling

    def link(s, v, sock):
        if hasattr(v, 'is_output'):
            s.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == 'RGBA':
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    def node(s, kind, ins=None, **props):
        n = s.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (ins or {}).items():
            s.link(v, n.inputs[k])
        return n

    def math(s, op, a, b=0., c=None, clamp=False):
        n = s.node('Math', {0: a, 1: b}, operation=op, use_clamp=clamp)
        if c is not None:
            s.link(c, n.inputs[2])
        return n.outputs[0]

    def add(s, a, b): return s.math('ADD', a, b)
    def sub(s, a, b): return s.math('SUBTRACT', a, b)
    def mul(s, a, b): return s.math('MULTIPLY', a, b)

    def ramp(s, v, a, b, x=0., y=1.):
        return s.node('MapRange', {'Value': v, 'From Min': a, 'From Max': b, 'To Min': x, 'To Max': y}, interpolation_type='SMOOTHSTEP').outputs[0]

    def mix(s, k, a, b, mode='MIX'):
        n = s.t.nodes.new('ShaderNodeMix')
        n.data_type, n.blend_type = 'RGBA', mode
        s.link(k, n.inputs[0]); s.link(a, n.inputs[6]); s.link(b, n.inputs[7])
        return n.outputs[2]

    def tone(s, col, k):
        """Colour times a number."""
        n = s.node('VectorMath', {0: col}, operation='SCALE')
        s.link(k, n.inputs['Scale'])
        return n.outputs[0]

    def attr(s, name, which='Color'):
        return s.node('Attribute', attribute_name=name).outputs[which]

    def pos(s):
        return s.node('NewGeometry').outputs['Position']

    def scaled(s, v, x, y, z):
        return s.node('VectorMath', {0: v, 1: (x, y, z)}, operation='MULTIPLY').outputs[0]

    def noise(s, v, scale, detail=3., rough=.55, dist=0.):
        return s.node('TexNoise', {'Vector': v, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': dist}).outputs['Fac']

    def knob(s, name, start=0.):
        n = s.node('Value')
        n.outputs[0].default_value = start
        KNOBS.setdefault(name, []).append(n)
        return n.outputs[0]

    def bump(s, h, k=.3, d=.01):
        return s.node('Bump', {'Height': h, 'Strength': k, 'Distance': d}).outputs['Normal']

    def surf(s, **ins):
        p = s.node('BsdfPrincipled')
        for k, v in ins.items():
            s.link(v, p.inputs[k.replace('_', ' ')])
        return p.outputs[0]

    def done(s, shader, tag=None, clear=False):
        """tag: numbers this surface gives itself in the tag picture (room number, far-window number). clear: see through it there."""
        s.t.links.new(shader, s.out.inputs['Surface'])
        if tag or clear:
            o = s.t.nodes.new('ShaderNodeOutputMaterial'); o.name = 'tag'; o.is_active_output = False; s.out.is_active_output = True
            s.link(s.node('BsdfTransparent').outputs[0] if clear else s.node('Emission', {'Color': s.node('CombineXYZ', {0: tag[0], 1: tag[1], 2: 0.}).outputs[0]}).outputs[0], o.inputs['Surface'])
        return s.m


def turn(name, v):
    for n in KNOBS.get(name, []):
        n.outputs[0].default_value = v


def snowed(n, col, lo=.55, hi=.8):
    """Snow settles on whatever faces up: none below lo, all of it above hi."""
    up = n.node('SeparateXYZ', {0: n.node('NewGeometry').outputs['Normal']}).outputs[2]
    k = n.mul(n.ramp(n.add(up, n.mul(n.sub(n.noise(n.pos(), 1.7), .5), .5)), lo, hi), n.knob('snow'))
    return n.mix(k, col, (.78, .82, .88)), k


def weather(n, amount=1.):
    """Broad staining and long vertical streaks, as on any old wall."""
    p = n.pos()
    big = n.ramp(n.noise(p, .16, 4), .3, .7, 1 - .26 * amount, 1 + .14 * amount)
    streak = n.ramp(n.noise(n.scaled(p, .55, .55, .05), 1., 5, .62), .3, .7, 1 - .15 * amount, 1 + .06 * amount)
    return n.mul(big, streak)


def make(ground=None, lawn=None):
    M = {}
    # brick, laid in courses along each wall
    n = N('brick'); uv, tint = n.attr('uvm', 'Vector'), n.attr('tint')
    b = n.node('TexBrick', {'Vector': uv, 'Color1': (1, 1, 1), 'Color2': (.42, .42, .42), 'Mortar': (.62, .62, .62), 'Scale': 1., 'Mortar Size': .007, 'Mortar Smooth': .3, 'Bias': -.25, 'Brick Width': .225, 'Row Height': .0762})
    each = n.ramp(n.node('SeparateColor', {0: b.outputs[0]}).outputs[0], .4, 1., .66, 1.12)
    warm = n.mix(n.noise(n.scaled(uv, 4.4, 13., 1.), 1., 1), n.tone(tint, .92), n.mix(.25, tint, (.52, .24, .12)))
    col = n.mix(b.outputs[1], n.tone(warm, each), n.mix(.55, tint, (.36, .33, .29)))
    col = n.tone(col, weather(n)); col, k = snowed(n, col)
    M['brick'] = n.done(n.surf(Base_Color=col, Roughness=.88, Specular_IOR_Level=.25, Normal=n.bump(n.math('SUBTRACT', 1., b.outputs[1]), .35, .006)))
    # dressed stone and terracotta in big blocks
    n = N('stone'); uv, tint = n.attr('uvm', 'Vector'), n.attr('tint')
    b = n.node('TexBrick', {'Vector': uv, 'Color1': (1, 1, 1), 'Color2': (.8, .8, .8), 'Mortar': (.5, .5, .5), 'Scale': 1., 'Mortar Size': .006, 'Mortar Smooth': .4, 'Brick Width': 1.15, 'Row Height': .56})
    grain = n.ramp(n.noise(n.pos(), 9., 4, .65), .3, .7, .88, 1.08)
    col = n.tone(n.mix(1., tint, b.outputs[0], 'MULTIPLY'), n.mul(grain, weather(n, .85))); col, k = snowed(n, col)
    M['stone'] = n.done(n.surf(Base_Color=col, Roughness=.8, Specular_IOR_Level=.3, Normal=n.bump(n.noise(n.pos(), 14., 3), .25, .01)))
    # painted wall, plaster, trim
    n = N('paint'); tint = n.attr('tint')
    col = n.tone(tint, weather(n, .55)); col, k = snowed(n, col)
    M['paint'] = n.done(n.surf(Base_Color=col, Roughness=.68, Specular_IOR_Level=.35, Normal=n.bump(n.noise(n.pos(), 5., 3), .12, .01)))
    # iron, lamp posts, window frames
    n = N('iron'); col, k = snowed(n, n.tone(n.attr('tint'), n.ramp(n.noise(n.pos(), 3., 4), .3, .7, .9, 1.08)))
    M['iron'] = n.done(n.surf(Base_Color=col, Roughness=.42, Specular_IOR_Level=.6, Metallic=.25))
    # cloth: awnings, umbrellas, banners, clothes
    n = N('cloth', 'NONE'); tint = n.attr('tint'); col, k = snowed(n, tint); room = n.node('SeparateXYZ', {0: n.attr('aux', 'Vector')}).outputs[0]
    d = n.node('BsdfDiffuse', {'Color': col}).outputs[0]; t = n.node('BsdfTranslucent', {'Color': n.tone(tint, .8)}).outputs[0]
    M['cloth'] = n.done(n.node('MixShader', {0: .3, 1: d, 2: t}).outputs[0], (room, 0.))
    n = N('matte'); M['matte'] = n.done(n.surf(Base_Color=n.attr('tint'), Roughness=.75, Specular_IOR_Level=.3))
    # roofs: seams, ponding, patches
    n = N('roof'); p, tint = n.pos(), n.attr('tint')
    seam = n.node('TexBrick', {'Vector': p, 'Color1': (1, 1, 1), 'Color2': (.86, .86, .86), 'Mortar': (.55, .55, .55), 'Scale': 1., 'Mortar Size': .035, 'Mortar Smooth': .6, 'Brick Width': 9., 'Row Height': 1.9}).outputs[0]
    pond = n.ramp(n.noise(p, .22, 5, .62, .6), .42, .62, .58, 1.08)
    grit = n.ramp(n.noise(p, 5., 4, .7), .3, .7, .86, 1.1)
    col = n.tone(n.mix(1., tint, seam, 'MULTIPLY'), n.mul(pond, grit)); col, k = snowed(n, col)
    M['roof'] = n.done(n.surf(Base_Color=col, Roughness=n.ramp(pond, .58, 1., .5, .85), Specular_IOR_Level=.4))
    # window glass: you see the sky in it or the room behind it, depending on the angle
    n = N('glass'); fr = n.node('Fresnel', {'IOR': 1.62}).outputs[0]
    wav = n.bump(n.noise(n.pos(), .9, 2), .05, .05)
    n.link(wav, fr.node.inputs['Normal'])
    g = n.node('BsdfGlossy', {'Color': (.93, .97, 1.), 'Roughness': .015, 'Normal': wav}, distribution='GGX').outputs[0]
    tr = n.node('BsdfTransparent', {'Color': (.84, .89, .87)}).outputs[0]
    M['glass'] = n.done(n.node('MixShader', {0: n.math('ADD', n.mul(fr, 1.35), .05, clamp=True), 1: tr, 2: g}).outputs[0], clear=True)
    # strength of a room's light: unlit ones carry it as a minus, so 'all' can switch every room on
    def power(n, v, off):
        return n.node('Mix', {0: n.math('GREATER_THAN', v, 0.), 2: n.node('Mix', {0: n.knob('all'), 2: off, 3: n.math('ABSOLUTE', v)}).outputs[0], 3: v}).outputs[0]
    # distant glass: dark, shiny, with a glow of its own when lit
    n = N('glassfar'); g = n.knob('night'); a = n.node('SeparateXYZ', {0: n.attr('aux', 'Vector')}).outputs
    M['glassfar'] = n.done(n.surf(Base_Color=n.tone((.03, .04, .05), 1.), Roughness=.06, Specular_IOR_Level=.9, Emission_Color=n.attr('tint'), Emission_Strength=n.mul(n.mul(power(n, a[1], 0.), g), 1.35)), (0., n.add(n.math('FLOOR', n.mul(a[0], 253.)), 1.)))
    n.m.cycles.emission_sampling = 'NONE'
    # the rooms behind the glass; aux = random, how lit, height for shading
    n = N('room', 'NONE'); g, day = n.knob('night'), n.knob('roomday', .22); a = n.node('SeparateXYZ', {0: n.attr('aux', 'Vector')}).outputs
    uv = n.node('SeparateXYZ', {0: n.attr('uvm', 'Vector')}).outputs
    fall = n.mul(n.ramp(uv[0], 0., 1., .45, 1.25), n.ramp(uv[1], 0., 1., .55, 1.2))
    lamp = n.mix(1., n.attr('tint'), n.mix(a[0], (1., .80, .56), (1., .60, .30)), 'MULTIPLY')
    e1 = n.node('Emission', {'Color': lamp, 'Strength': n.mul(fall, n.mul(g, power(n, a[1], .02)))}).outputs[0]; e2 = n.node('Emission', {'Color': n.attr('tint'), 'Strength': n.mul(fall, n.mul(day, .5))}).outputs[0]
    e = n.node('AddShader', {0: e1, 1: e2}).outputs[0]
    M['room'] = n.done(n.node('AddShader', {0: e, 1: n.node('BsdfDiffuse', {'Color': n.attr('tint')}).outputs[0]}).outputs[0], (a[2], 0.))
    # lights and bulbs; aux.x = its room, if any, aux.y = strength at night, aux.z = strength by day
    n = N('glow', 'NONE'); g = n.knob('night'); a = n.node('SeparateXYZ', {0: n.attr('aux', 'Vector')}).outputs
    inside = n.math('GREATER_THAN', a[0], .5); s = n.node('Mix', {0: inside, 2: n.mul(n.knob('street'), a[1]), 3: n.mul(g, power(n, a[1], 0.))}).outputs[0]
    pure = n.knob('pure'); tint = n.attr('tint'); hue = n.mix(pure, tint, n.node('CombineXYZ', {0: 0., 1: n.node('RGBToBW', {0: tint}).outputs[0], 2: 0.}).outputs[0])
    e = n.node('Emission', {'Color': hue, 'Strength': n.add(s, n.mul(a[2], n.knob('dayglow', 1.)))}).outputs[0]
    M['glow'] = n.done(n.node('AddShader', {0: e, 1: n.node('BsdfDiffuse', {'Color': n.tone(n.attr('tint'), .7)}).outputs[0]}).outputs[0], (a[0], 0.))
    # mirror panels: the street comes back in pieces, over a dark room
    n = N('mirror'); tint = n.attr('tint'); col, k = snowed(n, n.tone(tint, .35))
    d = n.surf(Base_Color=col, Roughness=.35, Specular_IOR_Level=.5); g = n.node('BsdfGlossy', {'Color': tint, 'Roughness': .03}, distribution='GGX').outputs[0]
    M['mirror'] = n.done(n.node('MixShader', {0: n.ramp(n.node('LayerWeight', {'Blend': .5}).outputs[1], 0., 1., .62, .95), 1: d, 2: g}).outputs[0])
    # old copper: green, paler where rain runs, brown where it is sheltered
    n = N('copper'); p, tint = n.pos(), n.attr('tint'); run = n.ramp(n.noise(n.scaled(p, .5, .5, .5), 1., 5, .62), .3, .7)
    col = n.mix(n.mul(n.ramp(n.noise(p, .7, 5, .65), .6, .8), .4), n.mix(run, n.tone(tint, .86), n.mix(.14, tint, (.42, .62, .54))), (.16, .13, .09)); col, k = snowed(n, col, .32, .62)
    M['copper'] = n.done(n.surf(Base_Color=col, Roughness=.62, Specular_IOR_Level=.4, Metallic=.12, Normal=n.bump(n.noise(p, 6., 3), .15, .01)))
    # leaves let light through
    n = N('leaf'); tint = n.attr('tint'); a = n.node('SeparateXYZ', {0: n.attr('aux', 'Vector')}).outputs
    ob = n.node('ObjectInfo').outputs['Random']
    hue = n.node('HueSaturation', {'Hue': n.ramp(ob, 0., 1., .475, .515), 'Saturation': n.ramp(ob, 0, 1, .92, 1.08), 'Value': n.ramp(n.math('FRACT', n.mul(ob, 7.3)), 0., 1., .82, 1.16), 'Color': tint}).outputs[0]
    d = n.node('BsdfDiffuse', {'Color': hue}).outputs[0]
    t = n.node('BsdfTranslucent', {'Color': n.mix(1., n.tone(hue, 1.45), (1., 1., .5), 'MULTIPLY')}).outputs[0]
    gl = n.node('BsdfGlossy', {'Color': (.5, .55, .5), 'Roughness': .55}).outputs[0]
    body = n.node('MixShader', {0: .36, 1: d, 2: t}).outputs[0]
    M['leaf'] = n.done(n.node('MixShader', {0: .03, 1: body, 2: gl}).outputs[0])
    n = N('bark'); col, k = snowed(n, n.tone(n.attr('tint'), n.ramp(n.noise(n.scaled(n.pos(), 9., 9., 1.6), 1., 4), .3, .7, .6, 1.25)))
    M['bark'] = n.done(n.surf(Base_Color=col, Roughness=.9))
    # cars
    n = N('carpaint'); col, k = snowed(n, n.attr('tint'))
    M['carpaint'] = n.done(n.surf(Base_Color=col, Roughness=.38, Metallic=.35, Coat_Weight=1., Coat_Roughness=.03))
    n = N('carglass'); M['carglass'] = n.done(n.surf(Base_Color=(.012, .016, .018), Roughness=.03, Specular_IOR_Level=.8, Coat_Weight=.5, Coat_Roughness=.01))
    n = N('chrome'); M['chrome'] = n.done(n.surf(Base_Color=n.attr('tint'), Roughness=.25, Metallic=.9))
    # far walls: a grid of windows drawn on. uvm in metres, aux = seed, bay width, floor height
    n = N('farwall', 'NONE'); g = n.knob('night'); uv = n.node('SeparateXYZ', {0: n.attr('uvm', 'Vector')}).outputs
    a = n.node('SeparateXYZ', {0: n.attr('aux', 'Vector')}).outputs; tint = n.attr('tint')
    cu, cv = n.math('DIVIDE', uv[0], a[1]), n.math('DIVIDE', uv[1], a[2])
    fu, fv = n.math('FRACT', cu), n.math('FRACT', cv); iu, iv = n.math('FLOOR', cu), n.math('FLOOR', cv)
    inu = n.mul(n.math('GREATER_THAN', fu, .25), n.math('LESS_THAN', fu, .75)); inv = n.mul(n.math('GREATER_THAN', fv, .28), n.math('LESS_THAN', fv, .8))
    mid = n.math('GREATER_THAN', n.math('ABSOLUTE', n.sub(fu, .5)), .025); rail = n.math('GREATER_THAN', n.math('ABSOLUTE', n.sub(fv, .56)), .018)
    win = n.mul(n.mul(inu, inv), n.math('GREATER_THAN', uv[1], 5.))
    rr = n.node('TexWhiteNoise', {'Vector': n.node('CombineXYZ', {0: iu, 1: iv, 2: a[0]}).outputs[0]}, noise_dimensions='3D')
    lit = n.math('LESS_THAN', rr.outputs[0], n.knob('farlit', .3)); r3 = n.node('SeparateColor', {0: rr.outputs[1]}).outputs
    sill = n.mul(inu, n.mul(n.math('GREATER_THAN', fv, .23), n.math('LESS_THAN', fv, .28)))
    wallc = n.tone(n.mix(n.mul(sill, .6), tint, (.6, .56, .5)), weather(n))
    pane = n.mix(n.ramp(r3[0], .55, .75), (.035, .045, .055), (.2, .2, .185))
    col = n.mix(win, wallc, n.mix(n.mul(mid, rail), n.tone(tint, .35), pane))
    warm = n.mix(r3[1], (1., .58, .26), (1., .82, .56))
    M['farwall'] = n.done(n.surf(Base_Color=col, Roughness=n.mix(win, (.85,) * 3, (.12,) * 3), Specular_IOR_Level=.45, Emission_Color=warm, Emission_Strength=n.mul(n.mul(n.mul(win, lit), g), n.math('POWER', n.ramp(r3[2], 0., 1., .35, 1.25), 2.))), (0., n.mul(win, n.add(n.math('FLOOR', n.mul(rr.outputs[0], 253.)), 1.))))
    # ground, from the drawn plan
    if ground:
        n = N('ground'); p = n.pos(); xy = n.node('SeparateXYZ', {0: p}).outputs; x0, y0, w, h = ground['rect']
        uv = n.node('CombineXYZ', {0: n.math('DIVIDE', n.sub(xy[0], x0), w), 1: n.math('DIVIDE', n.sub(xy[1], y0), h)}).outputs[0]
        im = n.node('TexImage', {'Vector': uv}, image=ground['col'], interpolation='Cubic', extension='EXTEND'); r = n.node('TexImage', {'Vector': uv}, image=ground['rough'], interpolation='Linear', extension='EXTEND')
        rr = n.node('SeparateColor', {0: r.outputs[0]}).outputs
        wet = n.knob('wet'); fine = n.ramp(n.noise(p, 22., 4, .7), .3, .7, .88, 1.12); wide = n.ramp(n.noise(p, .11, 4), .3, .7, .86, 1.1)
        pud = n.mul(wet, n.ramp(n.add(n.noise(p, .34, 5, .6, .8), n.mul(n.sub(rr[1], .5), .35)), .43, .6))
        plan = im.outputs[0]
        if lawn:                                        # the grass in the color of the season; nothing else out there is greener than it is red
            c = n.node('SeparateColor', {0: plan}).outputs; plan = n.mix(n.ramp(n.sub(c[1], c[0]), .008, .03), plan, n.mix(1., plan, lawn, 'MULTIPLY'))
        col = n.tone(plan, n.mul(fine, wide)); col = n.tone(col, n.sub(1., n.mul(wet, .42)))
        up = n.mul(n.knob('snow'), n.mul(n.ramp(rr[2], .05, .6, .12, 1.), n.ramp(n.noise(p, .5, 5, .6), .24, .42, .6, 1.))); col = n.mix(up, col, (.74, .79, .86))
        ro = n.sub(rr[0], n.mul(wet, .3)); ro = n.node('Mix', {0: pud, 2: ro, 3: .04}).outputs[0]
        nb = n.bump(n.mul(n.noise(p, 30., 3), n.sub(1., pud)), .25, .01)
        M['ground'] = n.done(n.surf(Base_Color=col, Roughness=ro, Specular_IOR_Level=.45, Normal=nb))
    n = N('soil'); col = n.tone(n.attr('tint'), n.ramp(n.noise(n.pos(), 3., 5, .7), .3, .7, .55, 1.3)); col, k = snowed(n, col)
    M['soil'] = n.done(n.surf(Base_Color=col, Roughness=.95))
    return M
