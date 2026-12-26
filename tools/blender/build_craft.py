#!/usr/bin/env python3
"""Créations originales du jeu, modelées ici puis cuites en textures.

    python tools/blender/build_craft.py SOURCES SORTIE [nom ...]

Formes, noms et couleurs propres à Mistral. Les matières scannées sont CC0.
Repère de travail : Blender, Z vers le haut, face avant vers +Y (donc -Z en jeu).
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import common as C  # noqa: E402

ROOT = Path(sys.argv[1])
MATS = {}
# matière : (scan, couleur ou None, métal, usure des arêtes, taille du motif en m, rugosité)
STYLE = {
    'creme': ('rusty_painted_metal', (.62, .53, .36), 0, .8, 1.6, .5), 'sarcelle': ('rusty_painted_metal', (.055, .23, .24), 0, .9, 1.6, .42), 'corail': ('rusty_painted_metal', (.52, .11, .055), 0, .9, 1.6, .42),
    'safran': ('rusty_painted_metal', (.60, .30, .035), 0, .9, 1.6, .5), 'nuit': ('blue_metal_plate', (.035, .06, .11), 0, .8, 1.4, .5), 'olive': ('green_metal_rust', (.12, .14, .065), 0, .9, 1.4, .6),
    'acier': ('metal_plate_02', (.30, .30, .29), 1, .5, 1.2, .42), 'fonte': ('metal_plate_02', (.075, .075, .078), 1, .6, 1.2, .55), 'chrome': ('metal_plate_02', (.62, .61, .58), 1, .2, 2., .18), 'laiton': ('metal_plate_02', (.52, .34, .11), 1, .5, 1.2, .30),
    'rouille': ('rusty_metal', None, .4, .2, 1.2, .85), 'gomme': ('rubber_tiles', (.022, .021, .020), 0, .1, .8, .85), 'cuir': ('brown_leather', None, 0, .3, .6, .55), 'bois': ('wood_planks_grey', None, 0, .4, 1.4, .8), 'planche': ('weathered_brown_planks', None, 0, .4, 1.4, .75),
    'toile': ('hessian_230', (.42, .34, .20), 0, 0, .5, .95), 'bache': ('caban', (.13, .16, .11), 0, 0, .5, .9), 'bache_r': ('caban', (.36, .075, .045), 0, 0, .5, .9), 'bache_b': ('caban', (.06, .13, .24), 0, 0, .5, .9), 'beton': ('dirty_concrete', None, 0, .4, 2., .9),
    'drap': ('caban', (.50, .46, .36), 0, 0, .5, .9), 'terre': ('dirty_concrete', (.44, .17, .075), 0, .2, 1., .75), 'email': ('dirty_concrete', (.035, .17, .15), 0, .3, 1., .22), 'email_j': ('dirty_concrete', (.52, .30, .04), 0, .3, 1., .25), 'calcaire': ('dirty_concrete', (.52, .46, .35), 0, .2, 1.6, .85), 'papier': (None, (.56, .50, .37), 0, 0, 1, .9), 'cire': (None, (.75, .62, .42), 0, 0, 1, .45), 'corde': ('hessian_230', (.36, .25, .12), 0, 0, .3, .95),
    'tole': ('corrugated_iron', None, .5, .2, 1.6, .6), 'verre': (None, (.02, .035, .035), 0, 0, 1, .06), 'ecran': (None, (.015, .06, .045), 0, 0, 1, .12), 'lampe': (None, (.85, .62, .28), 0, 0, 1, .3), 'lampe_v': (None, (.22, .75, .55), 0, 0, 1, .3), 'blanc': ('rusty_painted_metal', (.60, .58, .52), 0, .7, 1.6, .5), 'os': ('tiger_rock', (.55, .48, .36), 0, .2, .8, .7),
}


def style(name):
    if name in MATS:
        return MATS[name]
    scan, color, metal, wear, size, rough = STYLE[name]
    m = bpy.data.materials.new(name)
    t = m.node_tree
    n, L = t.nodes, t.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Metallic'].default_value, b.inputs['Roughness'].default_value = metal, rough
    bevel = n.new('ShaderNodeBevel')
    bevel.samples, bevel.inputs['Radius'].default_value = 6, .012

    def math_(op, *v, clamp=True):
        q = n.new('ShaderNodeMath')
        q.operation, q.use_clamp = op, clamp
        for i, x in enumerate(v):
            if isinstance(x, (int, float)):
                q.inputs[i].default_value = x
            else:
                L.new(x, q.inputs[i])
        return q.outputs[0]

    def mix(f, a, c):
        q = n.new('ShaderNodeMix')
        q.data_type = 'RGBA'
        for i, x in ((0, f), (6, a), (7, c)):
            if hasattr(x, 'links') or hasattr(x, 'is_linked'):
                L.new(x, q.inputs[i])
            else:
                q.inputs[i].default_value = x if i == 0 else (*x, 1)
        return q.outputs[2]

    if not scan:
        b.inputs['Base Color'].default_value = (*color, 1)
        L.new(bevel.outputs[0], b.inputs['Normal'])
        MATS[name] = m
        return m
    co, mp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / size,) * 3
    L.new(co.outputs['Object'], mp.inputs[0])

    def scanned(kind, data=True):
        q = n.new('ShaderNodeTexImage')
        q.image = bpy.data.images.load(str(ROOT / 'textures' / scan / f'{kind}.jpg'), check_existing=True)
        q.projection, q.projection_blend = 'BOX', .25
        if data:
            q.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs[0], q.inputs[0])
        return q.outputs[0]

    diff = scanned('diff', False)
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = 3.2, 9
    L.new(co.outputs['Object'], noise.inputs[0])
    if color:
        bw = n.new('ShaderNodeRGBToBW')
        L.new(diff, bw.inputs[0])
        px = np.asarray(Image.open(ROOT / 'textures' / scan / 'diff.jpg').convert('RGB').resize((64, 64)), 'f4') / 255
        mean = float((px ** 2.2 @ [.2126, .7152, .0722]).mean())
        k = math_('ADD', math_('MULTIPLY', bw.outputs[0], .40 / mean, clamp=False), .60, clamp=False)
        q = n.new('ShaderNodeVectorMath')
        q.operation, q.inputs[0].default_value = 'SCALE', color
        L.new(k, q.inputs['Scale'])
        col = q.outputs[0]
    else:
        col = diff
    # Arêtes : là où la normale arrondie s'écarte de la vraie, la peinture est partie.
    geo, dot = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeVectorMath')
    wide = n.new('ShaderNodeBevel')
    wide.samples, wide.inputs['Radius'].default_value = 6, .03
    dot.operation = 'DOT_PRODUCT'
    L.new(wide.outputs[0], dot.inputs[0])
    L.new(geo.outputs['Normal'], dot.inputs[1])
    edge = math_('MULTIPLY', math_('SUBTRACT', 1, dot.outputs['Value']), 7)
    chips = math_('MULTIPLY', math_('SUBTRACT', math_('ADD', math_('MULTIPLY', edge, .55 * wear), noise.outputs[0]), .70), 9)
    bare = (.16, .072, .032) if not metal else (.22, .20, .18)
    if wear:
        col = mix(chips, col, bare)
    # Crasse : creux et bas des volumes.
    ao = n.new('ShaderNodeAmbientOcclusion')
    ao.samples, ao.inputs['Distance'].default_value = 8, .22
    dirt = math_('MULTIPLY', math_('SUBTRACT', math_('ADD', 1, math_('MULTIPLY', noise.outputs[0], .35), clamp=False), ao.outputs['AO'], clamp=False), .85)
    col = mix(dirt, col, (.055, .042, .028))
    L.new(col, b.inputs['Base Color'])
    L.new(math_('ADD', math_('MULTIPLY', scanned('rough'), .35), math_('ADD', rough - .20, math_('MULTIPLY', dirt, .3))), b.inputs['Roughness'])
    if metal:
        L.new(math_('SUBTRACT', metal, math_('MULTIPLY', dirt, .9)), b.inputs['Metallic'])
    # La projection en boîte n'a pas de tangente : le relief passe par la hauteur.
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = .55, .008
    L.new(scanned('disp'), bump.inputs['Height'])
    L.new(bevel.outputs[0], bump.inputs['Normal'])
    L.new(bump.outputs[0], b.inputs['Normal'])
    MATS[name] = m
    return m


def put(o, mat, smooth=40):
    o.data.materials.clear()
    o.data.materials.append(style(mat))
    if smooth:
        C.only([o])
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth))
    return o


def box(at, size, mat, rot=(0, 0, 0), bevel=.02, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m = o.modifiers.new('b', 'BEVEL')
        m.width, m.segments = min(bevel, min(size) * .45), seg
        bpy.ops.object.modifier_apply(modifier='b')
    return put(o, mat)


def cyl(at, r, h, mat, rot=(0, 0, 0), n=24, r2=None, bevel=.012):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=at, rotation=rot)
    o = bpy.context.object
    if bevel:
        m = o.modifiers.new('b', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit = min(bevel, r * .4, h * .3), 2, 'ANGLE', .8
        bpy.ops.object.modifier_apply(modifier='b')
    return put(o, mat)


def ball(at, size, mat, rot=(0, 0, 0), n=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=n // 2, radius=.5, location=at, rotation=rot)
    bpy.context.object.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return put(bpy.context.object, mat, 80)


def ring(at, R, r, mat, rot=(0, 0, 0), n=28):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=n, minor_segments=10, location=at, rotation=rot)
    return put(bpy.context.object, mat, 80)


def tube(points, r, mat, n=8, taper=None):
    cu = bpy.data.curves.new('t', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps, cu.resolution_u = '3D', r, max(1, n // 4), True, 5
    s = cu.splines.new('BEZIER')
    s.bezier_points.add(len(points) - 1)
    for i, (p, q) in enumerate(zip(s.bezier_points, points)):
        p.co, p.handle_left_type, p.handle_right_type = q, 'AUTO', 'AUTO'
        p.radius = taper[i] if taper else 1
    o = bpy.data.objects.new('t', cu)
    bpy.context.collection.objects.link(o)
    C.only([o])
    bpy.ops.object.convert(target='MESH')
    return put(bpy.context.object, mat, 80)


def loft(sections, mat, n=28, power=2.6, axis='x'):
    """Carrosserie : ellipses arrondies (position, centre z, demi-largeur, demi-hauteur) reliées puis lissées."""
    V, F = [], []
    for x, z, w, h in sections:
        for k in range(n):
            a = k / n * 2 * math.pi
            c, s = math.cos(a), math.sin(a)
            y = math.copysign(abs(c) ** (2 / power), c) * w
            q = math.copysign(abs(s) ** (2 / power), s) * h + z
            V.append((x, y, q) if axis == 'x' else (y, x, q))
    m = len(sections)
    for i in range(m - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            F.append((a, b, b + n, a + n))
    F += [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]
    me = bpy.data.meshes.new('l')
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('l', me)
    bpy.context.collection.objects.link(o)
    C.only([o])
    s = o.modifiers.new('s', 'SUBSURF')
    s.levels = 1
    bpy.ops.object.modifier_apply(modifier='s')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    return put(o, mat, 50)


def text(body, at, size, mat, rot=(math.pi / 2, 0, math.pi), depth=.02):
    cu = bpy.data.curves.new('x', 'FONT')
    cu.body, cu.size, cu.extrude, cu.align_x, cu.align_y, cu.resolution_u = body, size, depth, 'CENTER', 'CENTER', 3
    o = bpy.data.objects.new('x', cu)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    C.only([o])
    bpy.ops.object.convert(target='MESH')
    return put(bpy.context.object, mat)


def wheel(x, y, z, r, w):
    a = (math.pi / 2, 0, 0)
    ring((x, y, z), r * .74, r * .26, 'gomme', a)
    cyl((x, y, z), r * .62, w * .7, 'creme', a)
    ball((x, y + math.copysign(w * .30, y), z), (r * .7, w * .5, r * .7), 'chrome')


# ---------------------------------------------------------------- créations
def cigalophone():
    """Boîte à musique de comptoir : une cigale de laiton aux élytres de verre."""
    box((0, 0, .10), (.98, .62, .20), 'fonte', bevel=.05)
    loft([(-.27, .84, .40, .66), (-.22, .84, .45, .72), (.18, .84, .45, .72), (.25, .84, .38, .64)], 'sarcelle', axis='y', power=3.2)
    for s in (-1, 1):
        ball((s * .20, .27, .98), (.34, .10, .86), 'lampe', (0, s * .24, 0))
        for k in range(5):
            tube([(s * .05, .335, .62 + k * .16), (s * .20, .345, .66 + k * .165), (s * .37, .315, .60 + k * .15)], .008, 'laiton')
        tube([(s * .02, .33, .50), (s * .10, .345, .95), (s * .24, .33, 1.38), (s * .36, .30, 1.10), (s * .37, .29, .72), (s * .20, .33, .52)], .018, 'laiton')
        ball((s * .30, .20, 1.58), (.20, .20, .20), 'lampe_v')
        ring((s * .30, .20, 1.58), .105, .018, 'laiton', (math.pi / 2, 0, 0))
        tube([(s * .13, .10, 1.62), (s * .22, .16, 1.84), (s * .42, .20, 1.93)], .012, 'laiton', taper=(1.3, 1, .5))
    ball((0, .10, 1.52), (.56, .42, .30), 'sarcelle')
    box((0, .33, .38), (.62, .06, .16), 'fonte')
    for k in range(9):
        box((-.24 + k * .06, .375, .38), (.035, .03, .07), 'creme' if k % 3 else 'corail', bevel=.008)
    for k in range(4):
        tube([(-.33 + k * .22, .36, .24), (-.33 + k * .22, .365, .29)], .012, 'chrome')


def mistralette():
    """Micro-voiture à pile : goutte d'eau à trois roues, porte frontale en hublot."""
    loft([(-1.38, .62, .10, .10), (-1.22, .64, .34, .27), (-.8, .66, .58, .36), (-.1, .66, .70, .39), (.65, .64, .69, .36), (1.12, .60, .54, .28), (1.32, .58, .28, .14)], 'corail')
    loft([(-.72, 1.00, .26, .10), (-.45, 1.10, .47, .27), (.10, 1.14, .54, .33), (.55, 1.08, .50, .28), (.88, .98, .28, .10)], 'verre')
    for x, w in ((-.42, .50), (.08, .565), (.58, .505)):
        ring((x, 0, 1.08), 1, .028, 'creme', (0, math.pi / 2, 0)).scale = (.36, w, 1)
    box((.05, 0, 1.485), (1.05, .30, .035), 'creme', bevel=.015)
    for s in (-1, 1):
        wheel(.72, s * .66, .30, .30, .20)
        ball((1.16, s * .33, .74), (.20, .24, .24), 'lampe')
        ring((1.20, s * .33, .74), .125, .025, 'chrome', (0, math.pi / 2, 0))
        tube([(-1.1, s * .30, .80), (-.6, s * .62, .74), (.3, s * .725, .70), (.95, s * .63, .68)], .016, 'chrome')
        tube([(.42, s * .56, 1.02), (.52, s * .78, 1.10)], .012, 'chrome')
        ball((.52, s * .80, 1.12), (.07, .11, .13), 'chrome')
        ball((-1.18, s * .22, .72), (.09, .10, .09), 'corail')
    ring((-.85, 0, .30), .22, .08, 'gomme', (math.pi / 2, 0, 0))
    cyl((-.85, 0, .30), .17, .10, 'creme', (math.pi / 2, 0, 0))
    cyl((-1.02, 0, .98), .15, .34, 'laiton', (0, .5, 0))
    for k in range(5):
        ring((-1.08 + k * .035, 0, .88 + k * .062), .165, .014, 'acier', (0, .5, 0))
    tube([(1.36, -.44, .44), (1.44, 0, .42), (1.36, .44, .44)], .035, 'chrome')
    box((-.05, 0, .36), (1.9, 1.05, .12), 'fonte')


def cabanon():
    """Refuge de trottoir : un bathyscaphe debout, scellé dans le quai."""
    cyl((0, 0, .09), .92, .18, 'beton', n=32, bevel=.04)
    loft([(-.74, 1.30, .32, .66), (-.60, 1.32, .56, .96), (-.2, 1.32, .72, 1.12), (.25, 1.32, .72, 1.12), (.60, 1.32, .54, .94), (.72, 1.30, .34, .70)], 'safran', axis='y', power=2.5)
    box((0, .66, 1.18), (.78, .16, 1.72), 'fonte', bevel=.07, seg=4)
    box((0, .75, 1.18), (.64, .08, 1.56), 'creme', bevel=.06, seg=4)
    ring((0, .80, 1.55), .18, .035, 'laiton', (math.pi / 2, 0, 0))
    cyl((0, .79, 1.55), .16, .05, 'verre', (math.pi / 2, 0, 0))
    ring((0, .86, .98), .13, .018, 'corail', (math.pi / 2, 0, 0))
    for k in range(4):
        a = k * math.pi / 4
        tube([(-.13 * math.cos(a), .86, .98 - .13 * math.sin(a)), (.13 * math.cos(a), .86, .98 + .13 * math.sin(a))], .010, 'corail')
    for s in (-1, 1):
        tube([(s * .50, .52, .2), (s * .70, .40, 1.2), (s * .52, .30, 2.25), (0, .28, 2.58)], .035, 'fonte')
        cyl((s * .70, 0, 1.55), .20, .16, 'laiton', (0, math.pi / 2, 0))
        cyl((s * .775, 0, 1.55), .15, .05, 'verre', (0, math.pi / 2, 0))
        tube([(s * .55, -.45, .1), (s * .62, -.42, 1.1), (s * .30, -.40, 2.2)], .05, 'acier')
    cyl((0, 0, 2.52), .30, .22, 'fonte')
    tube([(0, 0, 2.6), (0, 0, 2.95), (0, .22, 3.05)], .05, 'laiton')
    ball((0, .30, 3.02), (.2, .2, .2), 'lampe_v')
    text('CABANON', (0, .80, 1.86), .115, 'corail')


def station():
    """Station Cigale : auvent en aile, mât-hélice, deux bornes à cellules."""
    box((0, 0, .06), (6.4, 4.2, .12), 'beton', bevel=.04)
    V = [(-3.3, 2.95, 1.7, .06), (-2.2, 3.15, 2.0, .12), (0, 3.42, 2.15, .17), (2.2, 3.75, 2.0, .12), (3.4, 4.05, 1.6, .06)]
    loft(V, 'creme', power=5)
    loft([(x, z + .005, w + .05, h * .45) for x, z, w, h in V], 'sarcelle', power=5)
    for x, z in ((-1.6, 3.2), (1.6, 3.55)):
        tube([(x, 0, .1), (x + .1, 0, 1.6), (x, 0, z)], .10, 'acier', n=16)
        for k in range(3):
            tube([(x, 0, z - .8), (x + (k - 1) * .5, .6 if k % 2 else -.5, z - .05)], .035, 'acier')
    for s in (-1, 1):
        x = s * .95
        box((x, .55, .24), (.78, .56, .26), 'beton')
        loft([(.32, 1.12, .24, .74), (.38, 1.12, .30, .80), (.72, 1.12, .30, .80), (.78, 1.12, .24, .74)], 'corail', axis='y', power=3.5).location.x = x
        cyl((x, .80, 1.45), .19, .06, 'verre', (math.pi / 2, 0, 0))
        ring((x, .80, 1.45), .20, .028, 'chrome', (math.pi / 2, 0, 0))
        box((x, .80, 1.02), (.34, .05, .16), 'ecran')
        for k in range(3):
            cyl((x - .16 + k * .16, .80, .66), .055, .16, 'lampe_v', (math.pi / 2, 0, 0))
        tube([(x + .29, .6, 1.2), (x + .56, .75, .9), (x + .50, .8, .42), (x + .36, .72, .7)], .028, 'gomme')
    tube([(2.75, -1.2, .1), (2.75, -1.2, 5.9)], .11, 'acier', n=16)
    for k in range(3):
        a = k * 2 * math.pi / 3 + .3
        box((2.75 + math.sin(a) * .62, -1.04, 5.7 + math.cos(a) * .62), (.24, .05, 1.2), 'safran', (0, a, 0), bevel=.02)
    ball((2.75, -1.0, 5.7), (.34, .3, .34), 'laiton')
    box((2.75, -1.1, 4.45), (1.9, .16, .66), 'sarcelle', bevel=.07, seg=4)
    text('CIGALE', (2.75, -1.01, 4.45), .46, 'creme', depth=.03)
    box((-2.2, -1.0, .95), (1.7, 1.2, 1.7), 'tole', bevel=.03)
    box((-2.2, -1.0, 1.86), (1.95, 1.45, .10), 'fonte')
    box((-2.2, -.38, 1.15), (1.1, .06, .75), 'verre')


def gabian():
    """Le Gabian : planeur à deux turbines carénées, ailes de goéland repliées."""
    loft([(-3.6, 1.95, .10, .10), (-2.6, 1.90, .28, .26), (-1.2, 1.62, .72, .62), (.5, 1.52, .95, .78), (1.9, 1.45, .82, .66), (2.7, 1.38, .46, .38), (3.0, 1.36, .16, .14)], 'blanc')
    loft([(1.0, 1.95, .42, .14), (1.5, 1.98, .60, .30), (2.1, 1.82, .54, .28), (2.6, 1.60, .30, .14)], 'verre')
    ball((3.02, 0, 1.33), (.50, .26, .22), 'safran')
    for s in (-1, 1):
        for a, b, t in (((.35, .8, 2.0), (-.1, 2.3, 2.95), .16), ((-.1, 2.3, 2.95), (-.9, 4.3, 2.55), .10)):
            d = np.array(b) - np.array(a)
            m = (np.array(a) + np.array(b)) / 2
            box((m[0], s * m[1], m[2]), (1.35 if t > .12 else 1.0, math.hypot(d[1], d[2]) + .12, t), 'blanc' if t > .12 else 'nuit', (s * math.atan2(d[2], d[1]), 0, s * math.atan2(d[0], d[1]) * -1), bevel=.05, seg=3)
        ring((-.1, s * 2.35, 2.95), .66, .13, 'sarcelle', (0, .15, 0), 36)
        for k in range(5):
            box((-.1, s * 2.35, 2.95), (1.20, .12, .025), 'fonte', (.25, .15, k * math.pi / 5), bevel=.006)
        ball((-.1, s * 2.35, 2.97), (.3, .3, .3), 'laiton')
        tube([(1.2, s * .55, .95), (1.3, s * .95, .30), (1.3, s * 1.0, .08)], .055, 'acier')
        box((1.35, s * 1.0, .05), (.75, .20, .08), 'gomme')
        tube([(-1.0, s * .5, 1.1), (-1.1, s * .85, .35), (-1.1, s * .9, .08)], .055, 'acier')
        box((-1.05, s * .9, .05), (.6, .18, .08), 'gomme')
        box((-3.2, s * .62, 2.15), (.62, 1.15, .06), 'nuit', (s * .45, 0, 0), bevel=.02)
        box((.0, s * .915, 1.55), (1.15, .06, 1.0), 'sarcelle', (s * .02, 0, 0), bevel=.03)
        cyl((-.55, s * .86, 1.55), .14, .08, 'verre', (math.pi / 2, 0, 0))


def portique():
    """Le Grand Portique : grue de quai devenue gardien, à l'arrêt, un genou au sol."""
    for s in (-1, 1):
        box((0, s * 2.1, .35), (3.0, 1.1, .7), 'fonte', bevel=.10)
        for x in (-1.0, 0, 1.0):
            cyl((x, s * 2.1, .32), .32, 1.2, 'acier', (math.pi / 2, 0, 0))
        for x in (-.75, .75):
            tube([(x * 1.4, s * 2.1, .6), (x * 1.0, s * 1.9, 3.2), (x * .75, s * 1.45, 5.6)], .20, 'safran', n=12)
        for k in range(4):
            z = 1.1 + k * 1.15
            tube([(-1.0 + k * .08, s * (2.05 - k * .13), z), (1.0 - k * .08, s * (1.98 - k * .13), z + 1.0)], .07, 'safran')
        cyl((0, s * 1.75, 6.1), .62, .9, 'fonte', (math.pi / 2, 0, 0), n=28)
        tube([(0, s * 2.2, 6.2), (1.0, s * 2.75, 5.2), (1.6, s * 2.7, 3.9)], .26, 'acier', n=12)
        cyl((1.6, s * 2.7, 3.6), .42, .7, 'safran')
        for k in range(3):
            a = k * 2.1 + .4
            tube([(1.6 + math.cos(a) * .3, s * 2.7 + math.sin(a) * .3, 3.3), (1.6 + math.cos(a) * .72, s * 2.7 + math.sin(a) * .72, 2.7), (1.6 + math.cos(a) * .30, s * 2.7 + math.sin(a) * .30, 2.15)], .11, 'fonte', taper=(1.2, 1, .5))
    box((0, 0, 6.2), (2.0, 3.0, 1.5), 'safran', bevel=.14, seg=3)
    box((1.02, 0, 6.25), (.12, 1.7, .9), 'fonte')
    for k in range(5):
        box((1.09, -.64 + k * .32, 6.25), (.06, .16, .72), 'corail', bevel=.02)
    cyl((0, 0, 7.15), .7, .4, 'fonte')
    loft([(-.9, 7.85, .55, .45), (-.6, 7.85, .74, .56), (.5, 7.85, .74, .56), (.95, 7.80, .52, .40)], 'creme', power=5)
    cyl((.98, 0, 7.86), .30, .24, 'fonte', (0, math.pi / 2, 0))
    cyl((1.09, 0, 7.86), .23, .08, 'lampe', (0, math.pi / 2, 0))
    tube([(-.2, .3, 8.35), (-1.8, .3, 9.3), (2.9, .3, 9.0)], .10, 'safran')
    tube([(-.2, -.3, 8.35), (-1.8, -.3, 9.3), (2.9, -.3, 9.0)], .10, 'safran')
    tube([(2.6, 0, 9.0), (2.6, 0, 7.4)], .025, 'fonte')
    ring((2.6, 0, 7.2), .16, .05, 'fonte', (math.pi / 2, 0, 0))


def sardinette():
    """Mascotte de la Conserverie du Large : une sardine debout, bonnet de laine et lanterne."""
    cyl((0, 0, .12), .52, .24, 'beton', n=28, bevel=.04)
    text('LA SARDINETTE', (0, .53, .12), .10, 'laiton', depth=.01)
    o = loft([(.24, 0, .05, .05), (.34, 0, .16, .13), (.70, 0, .33, .24), (1.10, 0, .37, .27), (1.45, 0, .31, .25), (1.72, .03, .20, .18), (1.86, .06, .08, .07)], 'acier', power=2.2, axis='y')
    o.rotation_euler = (math.pi / 2, 0, math.pi)
    ball((0, .17, 1.0), (.50, .32, 1.0), 'creme')
    for s in (-1, 1):
        ball((s * .20, .20, 1.50), (.15, .10, .15), 'creme')
        ball((s * .205, .245, 1.50), (.07, .05, .07), 'fonte')
        box((s * .24, 0, .25), (.42, .07, .20), 'nuit', (0, s * -.5, 0), bevel=.03)
        tube([(s * .32, .05, 1.05), (s * .52, .16, .92), (s * .50, .32, 1.10)], .05, 'acier', taper=(1.2, 1, .7))
    ball((0, -.02, 1.80), (.50, .46, .34), 'corail')
    ring((0, -.01, 1.72), .235, .05, 'creme', (0, 0, 0))
    ball((0, -.04, 2.0), (.14, .14, .14), 'creme')
    tube([(.50, .34, 1.08), (.50, .36, .96)], .010, 'fonte')
    cyl((.50, .36, .84), .075, .16, 'lampe')
    cyl((.50, .36, .94), .09, .04, 'laiton')
    tube([(-.09, .29, 1.36), (0, .305, 1.32), (.09, .29, 1.36)], .012, 'fonte')


def benne():
    loft([(-.95, .62, .52, .50), (-1.08, .66, .58, .52), (1.08, .66, .58, .52), (.95, .62, .52, .50)][1:3], 'olive', power=9)
    for k in range(5):
        box((-.88 + k * .44, .60, .66), (.07, .05, .86), 'olive', bevel=.015)
    for s in (-1, 1):
        box((s * .55, -.02, 1.24), (1.06, 1.24, .07), 'fonte', (.06, 0, 0), bevel=.03)
        cyl((s * .85, .45, .10), .10, .07, 'gomme', (0, math.pi / 2, 0))
        cyl((s * .85, -.45, .10), .10, .07, 'gomme', (0, math.pi / 2, 0))
        tube([(s * 1.14, -.3, .9), (s * 1.24, 0, .9), (s * 1.14, .3, .9)], .03, 'acier')


def etal():
    for x in (-1.7, 1.7):
        for y in (-.85, .85):
            tube([(x, y, 0), (x, y, 2.35 + (.25 if y < 0 else 0))], .045, 'planche')
    box((0, .1, .92), (3.3, 1.15, .06), 'planche', bevel=.015)
    box((0, .62, .50), (3.2, .05, .72), 'bois', bevel=.01)
    n = 11
    for k in range(n):
        x = -1.9 + (k + .5) * 3.8 / n
        box((x, 0, 2.50 - .05 * math.sin(k / (n - 1) * math.pi)), (3.8 / n + .01, 2.15, .02), 'bache_r' if k % 2 else 'toile', (-.13, 0, 0), bevel=.004)
        ball((x, 1.07, 2.30), (3.8 / n * .98, .05, .22), 'bache_r' if k % 2 else 'toile', n=12)
    for i, (x, m) in enumerate(((-1.2, 'corail'), (-.4, 'safran'), (.4, 'olive'), (1.2, 'os'))):
        box((x, .12, 1.02), (.72, .72, .14), 'bois', bevel=.01)
        rng = np.random.default_rng(i)
        for _ in range(16):
            ball((x + rng.uniform(-.27, .27), .12 + rng.uniform(-.27, .27), 1.11 + rng.uniform(0, .05)), (.13, .13, .12), m, n=10)


def palette():
    for y in (-.5, 0, .5):
        for x in (-1.1, 0, 1.1):
            box((x, y, .07), (.2, .14, .12), 'bois', bevel=.008)
        box((0, y, .145), (2.45, .14, .025), 'bois', bevel=.006)
    for k in range(8):
        box((-1.12 + k * .32, 0, .17), (.22, 1.2, .028), 'bois', (0, 0, (k % 3 - 1) * .015), bevel=.006)


def sacs():
    rng = np.random.default_rng(4)
    for row in range(3):
        for i in range(5 - row):
            o = loft([(-.40, 0, .06, .05), (-.33, 0, .20, .095), (0, 0, .235, .115), (.33, 0, .20, .095), (.40, 0, .06, .05)], 'toile', n=16, power=3)
            o.location = ((i - (4 - row) / 2) * .73, row * .05 + rng.uniform(-.02, .02), .12 + row * .205)
            o.rotation_euler = (rng.uniform(-.05, .05), rng.uniform(-.06, .06), rng.uniform(-.09, .09))


def casiers():
    for i in range(4):
        x = -1.65 + i * 1.1
        box((x, 0, 1.15), (1.06, .72, 2.26), 'olive' if i % 2 else 'sarcelle', bevel=.02)
        box((x, .375, 1.15), (.96, .03, 2.12), 'olive' if i % 2 else 'sarcelle', bevel=.012)
        for k in range(5):
            for z in (1.85, .45):
                box((x, .395, z + k * .06), (.46, .012, .022), 'fonte', (.4, 0, 0), bevel=.004)
        box((x + .36, .405, 1.15), (.05, .04, .20), 'chrome', bevel=.01)


def poteau():
    tube([(0, 0, 0), (.02, .01, 3.2), (0, 0, 6.5)], .13, 'bois', n=16, taper=(1.15, 1, .8))
    for z, w in ((5.95, 2.9), (5.35, 2.1)):
        box((0, .12, z), (w, .10, .13), 'bois')
        for k in (-1, -.45, .45, 1):
            x = k * w * .44
            cyl((x, .12, z + .13), .018, .16, 'acier', n=10)
            for j in range(3):
                cyl((x, .12, z + .17 + j * .045), .058 - j * .010, .038, 'sarcelle', n=14)
    cyl((.32, .05, 4.6), .24, .72, 'acier')
    for a in (0, 1, 2, 3):
        cyl((.32 + math.cos(a * 1.57) * .25, .05 + math.sin(a * 1.57) * .25, 4.6), .035, .62, 'acier', n=8)
    for k in range(9):
        box((.14 if k % 2 else -.14, 0, 1.2 + k * .38), (.16, .025, .025), 'rouille', bevel=.004)


def kiosque():
    cyl((0, 0, .10), 1.02, .20, 'beton', n=8, bevel=.03)
    cyl((0, 0, 1.25), .86, 2.1, 'sarcelle', n=8, bevel=.02)
    for k in range(8):
        a = (k + .5) * math.pi / 4 + math.pi / 8
        tube([(math.cos(a) * .88, math.sin(a) * .88, .2), (math.cos(a) * .88, math.sin(a) * .88, 2.35)], .035, 'laiton')
    box((0, .80, 1.55), (.62, .10, .72), 'fonte')
    box((0, .86, 1.55), (.52, .04, .62), 'ecran')
    box((0, .92, 1.10), (.70, .34, .05), 'planche')
    cyl((0, 0, 2.62), 1.18, .55, 'corail', n=8, r2=.35, bevel=.02)
    cyl((0, 0, 3.0), .22, .30, 'laiton', n=16, r2=.06)
    ball((0, 0, 3.2), (.16, .16, .2), 'laiton')


def barque():
    loft([(-2.45, .72, .05, .20), (-2.2, .62, .42, .42), (-1.2, .52, .88, .46), (.4, .50, .95, .46), (1.7, .62, .58, .50), (2.45, .88, .08, .36)], 'bache_b', power=2.3)
    box((-.05, 0, .93), (4.0, 1.5, .03), 'planche', bevel=.01)
    for s in (-1, 1):
        tube([(-2.35, s * .20, .94), (-1.2, s * .90, .96), (.4, s * .97, .97), (1.7, s * .60, 1.08), (2.45, 0, 1.28)], .045, 'corail')
    box((-.7, 0, 1.40), (1.25, 1.05, .95), 'creme', bevel=.04)
    box((-.7, 0, 1.92), (1.5, 1.3, .07), 'corail')
    box((-.05, 0, 1.58), (.04, .82, .42), 'verre')
    for s in (-1, 1):
        box((-.7, s * .53, 1.58), (.8, .03, .40), 'verre')
        ring((.3, s * .98, .66), .17, .055, 'gomme', (math.pi / 2, 0, 0))
    tube([(.9, 0, .9), (.9, 0, 3.0)], .045, 'planche')
    tube([(.9, 0, 2.9), (2.4, 0, 1.25)], .010, 'fonte')
    rng = np.random.default_rng(2)
    for k in range(9):
        ball((1.2 + rng.uniform(-.25, .3), rng.uniform(-.3, .3), 1.0 + rng.uniform(0, .12)), (.36, .36, .18), 'toile' if k % 2 else 'bache', n=12)


def fenetre():
    """Encadrement, appui et persiennes ; le vitrage reste la pièce d'origine, éclairée ou non."""
    for s_ in (-1, 1):
        box((s_ * .63, .05, 0), (.13, .14, 1.08), 'beton', bevel=.012)
        box((s_ * .545, .045, 0), (.05, .07, .92), 'planche', bevel=.008)
        for z in (-.50, 0, .50):
            box((s_ * .98, .075, z), (.54, .045, .07), 'sarcelle', bevel=.008)
        for e in (-1, 1):
            box((s_ * .98 + e * .245, .075, 0), (.06, .05, 1.07), 'sarcelle', bevel=.008)
        for k in range(16):
            z = -.445 + k * .059
            if abs(z) > .04:
                box((s_ * .98, .075, z), (.44, .010, .058), 'sarcelle', (.55, 0, 0), bevel=0)
        for z in (-.36, .36):
            box((s_ * .70, .10, z), (.12, .02, .03), 'fonte', bevel=.004)
    box((0, .06, .555), (1.42, .16, .12), 'beton', bevel=.014)
    box((0, .10, -.55), (1.50, .24, .09), 'beton', bevel=.018)
    box((0, .045, 0), (.045, .06, .92), 'planche', bevel=.006)
    for z in (-.44, .15, .44):
        box((0, .045, z), (1.10, .05, .04), 'planche', bevel=.006)


def porte():
    """Porte de rue à panneaux, imposte vitrée et seuil."""
    for s_ in (-1, 1):
        box((s_ * .70, .06, 1.12), (.16, .20, 2.30), 'beton', bevel=.015)
        box((s_ * .305, .03, .93), (.59, .07, 1.80), 'planche', bevel=.010)
        for z, h in ((.42, .52), (1.18, .80)):
            box((s_ * .305, .07, z), (.40, .03, h), 'planche', bevel=.014)
        ball((s_ * .07, .10, .98), (.05, .05, .05), 'laiton', n=12)
    box((0, .07, 2.33), (1.72, .24, .16), 'beton', bevel=.018)
    box((0, .035, 1.88), (1.24, .08, .06), 'planche', bevel=.008)
    box((0, .02, 2.07), (1.20, .03, .34), 'verre', bevel=0)
    for k in range(5):
        cyl((-.48 + k * .24, .05, 2.07), .011, .34, 'fonte', n=8, bevel=0)
    box((0, .16, .04), (1.62, .42, .08), 'beton', bevel=.015)


def genoise():
    """Deux rangs de tuiles canal sous l'égout du toit, module de deux mètres."""
    box((0, .10, .02), (2.0, .20, .05), 'beton', bevel=.006)
    for row in range(2):
        for k in range(10):
            cyl((-.9 + k * .2, .13 + row * .11, -.06 + row * .13), .088, .26 + row * .06, 'rouille', (math.pi / 2, 0, 0), n=12, bevel=0)
    box((0, .20, .16), (2.0, .42, .04), 'beton', bevel=.006)


def volet():
    """Fenêtre aux persiennes fermées, pour les murs sans ouverture dessinée."""
    for s_ in (-1, 1):
        box((s_ * .63, .05, 0), (.13, .14, 1.30), 'beton', bevel=.012)
        for e in (-1, 1):
            box((s_ * .285 + e * .245, .06, 0), (.06, .05, 1.20), 'sarcelle', bevel=.008)
        for z in (-.57, 0, .57):
            box((s_ * .285, .06, z), (.54, .045, .07), 'sarcelle', bevel=.008)
        for k in range(18):
            z = -.51 + k * .06
            if abs(z) > .045:
                box((s_ * .285, .06, z), (.44, .010, .058), 'sarcelle', (.55, 0, 0), bevel=0)
        box((s_ * .52, .095, .40), (.10, .02, .03), 'fonte', bevel=.004)
        box((s_ * .52, .095, -.40), (.10, .02, .03), 'fonte', bevel=.004)
    cyl((0, .10, -.05), .014, .34, 'fonte', n=8, bevel=0)
    box((0, .06, .68), (1.42, .16, .12), 'beton', bevel=.014)
    box((0, .10, -.68), (1.50, .24, .09), 'beton', bevel=.018)


def descente():
    """Descente d'eau pluviale : tronçon d'un mètre, collier compris."""
    cyl((0, .09, .5), .05, 1.0, 'fonte', n=32, bevel=0)
    cyl((0, .09, .06), .062, .10, 'fonte', n=32, bevel=.004)
    box((0, .05, .55), (.15, .10, .035), 'fonte', bevel=.004)


def tourne(profil, at, mat, n=20):
    """Pièce de tour : profil (rayon, hauteur) en révolution autour de Z."""
    V = [(r * math.cos(k / n * 2 * math.pi), r * math.sin(k / n * 2 * math.pi), z) for r, z in profil for k in range(n)]
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(profil) - 1) for k in range(n)]
    F += [tuple(range(n))[::-1], tuple(range((len(profil) - 1) * n, len(profil) * n))]
    me = bpy.data.meshes.new('v')
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('v', me)
    bpy.context.collection.objects.link(o)
    o.location = at
    return put(o, mat, 50)


def linge(x, top, w, h, mat, phase=0, large=lambda v: 1, nx=14, nz=12):
    """Tissu pendu : plis plus profonds vers le bas, largeur variable selon la hauteur."""
    V, F = [], []
    for j in range(nz + 1):
        v = j / nz
        for i in range(nx + 1):
            u = i / nx - .5
            V.append((u * w * large(v), math.sin(u * 15 + phase) * (.012 + .05 * v) + .02 * math.sin(v * 5 + phase), -v * h - .03 * (1 - (2 * u) ** 2) * (1 - v)))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            F.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new('l')
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('l', me)
    bpy.context.collection.objects.link(o)
    o.location = (x, 0, top)
    C.only([o])
    m = o.modifiers.new('e', 'SOLIDIFY')
    m.thickness, m.offset = .012, 0
    bpy.ops.object.modifier_apply(modifier='e')
    return put(o, mat, 80)


def roue(x, y, z, r, mat='bois', rayons=10):
    """Roue à rayons, essieu selon X."""
    a = (0, math.pi / 2, 0)
    ring((x, y, z), r * .90, r * .10, mat, a)
    ring((x, y, z), r * .99, r * .035, 'fonte', a)
    cyl((x, y, z), r * .17, .14, mat, a, n=14)
    cyl((x, y, z), r * .08, .20, 'fonte', a, n=10)
    for k in range(rayons):
        t = k / rayons * 2 * math.pi
        box((x, y + math.cos(t) * r * .5, z + math.sin(t) * r * .5), (.035, .04, r * .78), mat, (math.pi / 2 - t, 0, 0), bevel=.006)


def panneau():
    for x in (-1.5, 1.5):
        box((x, 0, 1.38), (.14, .14, 2.76), 'planche', bevel=.015)
        box((x, 0, .06), (.30, .30, .12), 'beton', bevel=.02)
    for k in range(8):
        box((0, 0, .86 + k * .235), (2.92, .05, .225), 'bois', bevel=.006)
    for z in (.72, 2.66):
        box((0, .03, z), (3.02, .12, .10), 'planche', bevel=.012)
    for s_ in (-1, 1):
        box((0, s_ * .17, 2.84), (3.5, .44, .035), 'tole', (-s_ * .42, 0, 0), bevel=.004)
    rng = np.random.default_rng(7)
    for i, (x, z, w, h, m) in enumerate(((-1.08, 2.10, .52, .72, 'papier'), (-.42, 2.22, .62, .42, 'bache_r'), (.32, 2.05, .58, .80, 'papier'), (1.06, 2.20, .60, .44, 'email_j'), (-1.06, 1.25, .60, .46, 'email_j'), (-.34, 1.38, .56, .74, 'papier'), (.36, 1.18, .60, .42, 'papier'), (1.08, 1.32, .50, .70, 'bache_b'))):
        r = rng.uniform(-.05, .05)
        box((x, .034, z), (w, .008, h), m, (0, r, 0), bevel=0)
        if m == 'papier':
            box((x, .040, z + h * .32), (w * .72, .006, h * .10), 'corail', (0, r, 0), bevel=0)
            for k in range(4):
                box((x, .040, z + h * (.12 - k * .13)), (w * (.74 - .12 * (k % 2)), .005, .018), 'nuit', (0, r, 0), bevel=0)
        ball((x, .046, z + h * .43), (.035, .02, .035), 'laiton', n=8)


def bitte():
    cyl((0, 0, .03), .20, .06, 'fonte', n=20)
    tourne([(.150, .05), (.115, .16), (.105, .58), (.12, .66), (.185, .72), (.20, .80), (.175, .88), (.09, .93), (.02, .94)], (0, 0, 0), 'fonte', 20)
    cyl((0, 0, .50), .112, .09, 'creme', n=20, bevel=.003)
    for k in range(4):
        a = k * math.pi / 2 + .78
        cyl((.155 * math.cos(a), .155 * math.sin(a), .07), .018, .03, 'rouille', n=6, bevel=0)


def amarrage():
    box((0, 0, .06), (2.2, .60, .12), 'fonte', bevel=.02)
    for x in (-.72, .72):
        tourne([(.20, .10), (.16, .18), (.15, .62), (.16, .70), (.225, .76), (.235, .84), (.19, .90), (.04, .93)], (x, 0, 0), 'fonte', 20)
        for k in range(5):
            ring((x, 0, .24 + k * .062), .185, .032, 'corde', (.05 * math.sin(k * 2), .05 * math.cos(k * 3), 0), n=22)
    for k in range(3):
        tube([(-.72, .18 - k * .02, .30 + k * .1), (0, .02, .34 + k * .1), (.72, -.18 + k * .02, .30 + k * .1)], .030, 'corde')
    for k, r in enumerate((.42, .36, .30, .24)):
        ring((1.35, .60, .04 + k * .035), r, .034, 'corde', n=26)
    tube([(.72, .20, .30), (1.0, .50, .16), (1.35, .98, .05), (1.72, .72, .06)], .030, 'corde')
    for x in (-1.0, 1.0):
        for y in (-.22, .22):
            cyl((x, y, .13), .03, .03, 'rouille', n=6, bevel=0)


def peche():
    for x in (-1.0, 1.0):
        tube([(x, 0, .18), (x, 0, 1.95)], .035, 'planche')
    tube([(-1.12, 0, 1.92), (1.12, 0, 1.92)], .03, 'planche')
    for d in (-1, 1):
        for k in range(-3, 15):
            a, b = [(-.96 + k * .16 + d * t * .62, t) for t in (0, 1)]
            pts = [(x, z) for x, z in (a, ((a[0] + b[0]) / 2, .5), b) if -1 <= x <= 1]
            if len(pts) > 1:
                tube([(x, .10 * math.sin(z * 3.1) + .02 * d, 1.90 - z * 1.42) for x, z in pts], .008, 'email', n=4)
    for i in range(7):
        ball((-.9 + i * .3, .06, .46 + .03 * (i % 2)), (.17, .15, .17), 'corail' if i % 2 else 'safran', n=14)
    box((.62, .30, .36), (.80, .46, .05), 'bois', bevel=.008)
    for y in (.08, .52):
        for z in (.30, .45):
            box((.62, y, z), (.80, .025, .11), 'bois', bevel=.006)
    for x in (.24, 1.0):
        box((x, .30, .37), (.025, .46, .28), 'bois', bevel=.006)
    rng = np.random.default_rng(3)
    for _ in range(9):
        o = loft([(-.15, 0, .01, .045), (-.11, 0, .012, .012), (-.02, 0, .028, .042), (.08, 0, .025, .036), (.13, 0, .008, .012)], 'chrome', n=10, power=2)
        o.location, o.rotation_euler = (.62 + rng.uniform(-.2, .2), .30 + rng.uniform(-.12, .12), .43 + rng.uniform(0, .05)), (1.4, 0, rng.uniform(-3, 3))
    for k, r in enumerate((.30, .26, .22, .18)):
        ring((-.62, .34, .21 + k * .05), r, .028, 'corde', n=22)
    tourne([(.13, .18), (.15, .42), (.155, .44), (.135, .44), (.125, .24), (.02, .23)], (-.05, .42, 0), 'tole', 18)


def etendoir():
    for x in (-2.4, 2.4):
        cyl((x, 0, 1.5), .04, 3.0, 'fonte', n=14, bevel=.004)
        box((x, 0, 2.72), (.06, .70, .05), 'fonte', bevel=.008)
        cyl((x, 0, .05), .16, .10, 'beton', n=18)
        tube([(x, 0, 2.4), (x, .28, 2.70)], .012, 'fonte')
    line = lambda x: 2.70 - .13 * (1 - (x / 2.4) ** 2)
    for y in (-.28, 0, .28):
        tube([(x, y, line(x)) for x in (-2.4, -1.2, 0, 1.2, 2.4)], .009, 'corde', n=6)
    chemise = lambda v: 1.0 if v < .10 else 1.55 if v < .36 else .92
    for x, w, h, m, y, ph, f in ((-1.72, .62, .92, 'bache_b', 0, 0, chemise), (-.62, 1.05, 1.42, 'drap', .28, 1, None), (.52, .60, .88, 'bache_r', 0, 2, chemise), (1.55, .95, 1.10, 'toile', -.28, 3, None), (-1.45, .85, .72, 'drap', -.28, 5, None), (1.70, .40, .85, 'bache', .28, 4, None)):
        o = linge(x, line(x) + .01, w, h, m, ph, f or (lambda v: 1))
        o.location.y = y
        for s_ in (-1, 1):
            box((x + s_ * w * .42, y, line(x) + .01), (.022, .035, .10), 'bois', bevel=.003)


def jarres():
    for z in (.45, 1.40, 2.35):
        for y in (-.27, 0, .27):
            box((0, y, z), (3.3, .25, .05), 'planche', bevel=.008)
        box((0, .40, z - .03), (3.3, .03, .10), 'bois', bevel=.006)
    for x in (-1.6, 0, 1.6):
        for y in (-.36, .36):
            box((x, y, 1.36), (.09, .09, 2.72), 'planche', bevel=.01)
    for s_ in (-1, 1):
        box((s_ * .8, -.40, 1.38), (2.45, .025, .08), 'planche', (0, s_ * .83, 0), bevel=.005)
    jarre = [(.11, 0), (.17, .10), (.20, .26), (.17, .42), (.10, .50), (.10, .54), (.135, .58), (.115, .58), (.08, .54), (.02, .50)]
    plat = [(.10, 0), (.12, .02), (.27, .12), (.28, .135), (.26, .135), (.11, .04), (.01, .035)]
    cruche = [(.09, 0), (.15, .08), (.16, .22), (.09, .36), (.07, .46), (.095, .52), (.08, .52), (.055, .46), (.02, .40)]
    tian = [(.17, 0), (.22, .03), (.29, .22), (.32, .24), (.30, .255), (.27, .23), (.19, .05), (.01, .04)]
    forms, glaze = (jarre, cruche, tian, jarre, plat), ('terre', 'email', 'email_j', 'terre', 'calcaire')
    for r, z in enumerate((.48, 1.43, 2.38)):
        for i in range(4):
            f, k = forms[(i + r * 2) % 5], (i * 2 + r) % 5
            x = -1.18 + i * .78
            tourne(f, (x, .05, z), glaze[k], 22)
            if f is plat:
                for q in range(1, 5):
                    tourne(plat, (x, .05, z + q * .045), glaze[(k + q) % 5], 22)
            if f is cruche:
                tube([(x + .08, .05, z + .46), (x + .21, .05, z + .40), (x + .15, .05, z + .18)], .018, glaze[k])


def outils():
    box((0, -.03, 1.55), (3.0, .05, 2.6), 'sarcelle', bevel=.01)
    for z in (.27, 2.83):
        box((0, 0, z), (3.06, .10, .07), 'fonte', bevel=.01)
    for x in (-1.5, 1.5):
        box((x, 0, 1.55), (.07, .10, 2.62), 'fonte', bevel=.01)
    for x in (-1.35, 1.35):
        box((x, -.02, .14), (.08, .3, .28), 'fonte', bevel=.01)
    y = .06
    for i in range(7):  # clés plates, de la plus grande à la plus petite
        x, h = -1.28 + i * .17, .62 - i * .06
        box((x, y, 2.42 - h / 2), (.045 - i * .003, .018, h), 'chrome', bevel=.006)
        for z in (2.42, 2.42 - h):
            ring((x, y, z), .042 - i * .003, .015, 'chrome', (math.pi / 2, 0, 0), n=14)
    for i, m in enumerate(('acier', 'gomme')):  # marteaux
        x = .15 + i * .42
        cyl((x, y, 2.05), .02, .66, 'bois', n=10, bevel=0)
        cyl((x, y, 2.40), .045, .24, m, (0, math.pi / 2, 0), n=14)
    box((1.18, y, 2.22), (.52, .012, .15), 'chrome', (0, -.18, 0), bevel=.002)  # scie
    box((.86, y, 2.28), (.16, .04, .20), 'bois', (0, -.18, 0), bevel=.03)
    for i in range(6):  # tournevis
        x = -1.28 + i * .15
        cyl((x, y, 1.46), .026, .16, ('corail', 'safran', 'nuit')[i % 3], n=10)
        cyl((x, y, 1.26), .009, .26, 'chrome', n=8, bevel=0)
    for s_ in (-1, 1):  # pince coupante
        tube([(-.12 + s_ * .02, y, 1.62), (-.12 + s_ * .07, y, 1.40), (-.12 + s_ * .09, y, 1.02)], .022, 'corail')
        box((-.12 + s_ * .03, y, 1.68), (.05, .03, .16), 'acier', (0, -s_ * .15, 0), bevel=.01)
    ring((.52, y, 1.38), .23, .032, 'gomme', (math.pi / 2, 0, 0))
    ring((.52, y + .04, 1.38), .20, .032, 'gomme', (math.pi / 2, 0, 0))
    ring((1.12, y, 1.42), .20, .024, 'corde', (math.pi / 2, 0, 0))
    ring((1.12, y + .03, 1.42), .18, .024, 'corde', (math.pi / 2, 0, 0))
    box((0, .16, .66), (2.7, .34, .03), 'fonte', bevel=.006)
    box((0, .32, .72), (2.7, .02, .12), 'fonte', bevel=.004)
    for i, m in enumerate(('corail', 'laiton', 'acier', 'safran', 'olive', 'corail')):
        box((-1.12 + i * .45, .15, .78), (.32, .24, .20), m, bevel=.015)


def signal():
    cyl((0, 0, .08), .30, .16, 'beton', n=20)
    cyl((0, 0, 2.4), .075, 4.6, 'acier', n=18, bevel=0)
    box((0, 0, 4.35), (.92, .30, 1.62), 'nuit', bevel=.10, seg=4)
    box((0, .155, 4.35), (.80, .02, 1.50), 'fonte', bevel=.008)
    for z in (3.88, 4.35, 4.82):
        ring((0, .175, z), .155, .022, 'fonte', (math.pi / 2, 0, 0))
        for k in range(9):
            a = math.pi * (k / 8)
            box((.17 * math.cos(a), .30, z + .17 * math.sin(a)), (.074, .26, .012), 'fonte', (0, math.pi / 2 - a, 0), bevel=0)
    for k in range(15):
        z = .55 + k * .29
        tube([(-.17, -.24, z), (.17, -.24, z)], .012, 'fonte', n=6)
    for x in (-.17, .17):
        tube([(x, -.24, .3), (x, -.24, 5.0)], .016, 'fonte', n=6)
        for z in (1.2, 2.8, 4.4):
            tube([(x, -.24, z), (x * .3, -.05, z)], .012, 'fonte', n=6)
    box((0, .14, 1.35), (.34, .20, .48), 'olive', bevel=.02)
    box((0, .10, 2.55), (.38, .03, .24), 'creme', bevel=.01)
    text('A 13', (0, .125, 2.55), .15, 'nuit', depth=.006)
    tube([(.05, .10, 1.55), (.12, .12, 2.6), (.10, .06, 3.6)], .018, 'gomme')


def bride(x, y, z, r):
    a = (0, math.pi / 2, 0)
    for d in (-.022, .022):
        cyl((x + d, y, z), r * 1.55, .034, 'fonte', a, n=20, bevel=.005)
    for k in range(6):
        t = k * math.pi / 3
        cyl((x, y + r * 1.28 * math.cos(t), z + r * 1.28 * math.sin(t)), .012, .11, 'acier', a, n=6, bevel=0)


def conduites():
    a = (0, math.pi / 2, 0)
    for y, z, m in ((-.48, .55, 'rouille'), (0, 1.05, 'acier'), (.48, 1.55, 'olive')):
        cyl((0, y, z), .115, 4.2, m, a, n=22, bevel=0)
        for x in (-2.05, -.7, .8, 2.05):
            bride(x, y, z, .115)
    for x in (-1.75, 1.75):
        for y, z in ((-.48, .55), (0, 1.05), (.48, 1.55)):
            box((x, y, z / 2 - .05), (.07, .10, z - .16), 'fonte', bevel=.008)
            box((x, y, .02), (.24, .24, .04), 'fonte', bevel=.006)
            ring((x, y, z), .125, .018, 'fonte', a)
    x = -1.15
    cyl((x, 0, 1.05), .17, .34, 'corail', a, n=20)
    cyl((x, 0, 1.24), .055, .22, 'corail', n=14)
    cyl((x, 0, 1.38), .016, .16, 'chrome', n=10, bevel=0)
    ring((x, 0, 1.45), .24, .022, 'corail')
    for k in range(3):
        t = k * math.pi / 3
        box((x, 0, 1.45), (.46, .03, .016), 'corail', (0, 0, t), bevel=.004)
    cyl((.1, .48, 1.72), .02, .18, 'laiton', n=10, bevel=0)
    cyl((.1, .52, 1.88), .10, .05, 'laiton', (math.pi / 2, 0, 0), n=20)
    cyl((.1, .55, 1.88), .085, .01, 'papier', (math.pi / 2, 0, 0), n=20, bevel=0)
    box((.115, .558, 1.90), (.008, .006, .07), 'nuit', (0, .5, 0), bevel=0)


def conduites_abri():
    a = (0, math.pi / 2, 0)
    for z, m in ((.55, 'rouille'), (1.15, 'creme'), (1.75, 'sarcelle')):
        cyl((0, 0, z), .11, 5.2, m, a, n=22, bevel=0)
        for x in (-2.5, -.9, .9, 2.5):
            bride(x, 0, z, .11)
        for x in (-1.7, 0, 1.7):
            cyl((x, 0, z), .114, .10, 'safran', a, n=22, bevel=0)
    for x in (-2.1, 2.1):
        box((x, -.14, 1.05), (.09, .06, 2.1), 'fonte', bevel=.008)
        for z in (.55, 1.15, 1.75):
            ring((x, 0, z), .122, .018, 'fonte', a)
            box((x, -.09, z - .13), (.09, .16, .03), 'fonte', bevel=.004)
    box((.45, .10, 1.15), (.34, .22, .30), 'nuit', bevel=.02)
    cyl((.45, .22, 1.15), .10, .03, 'papier', (math.pi / 2, 0, 0), n=20, bevel=0)
    ring((.45, .23, 1.15), .105, .014, 'chrome', (math.pi / 2, 0, 0))


def couchettes():
    for x in (-1.72, 1.72):
        for y in (-.60, .60):
            cyl((x, y, 1.25), .038, 2.5, 'sarcelle', n=14, bevel=.004)
        for z in (.50, .95, 1.80, 2.25):
            tube([(x, -.60, z), (x, .60, z)], .024, 'sarcelle')
    for i, z in enumerate((.55, 1.85)):
        for y in (-.62, .62):
            box((0, y, z), (3.44, .05, .11), 'sarcelle', bevel=.01)
        for k in range(11):
            box((-1.55 + k * .31, 0, z), (.07, 1.22, .02), 'fonte', bevel=.004)
        o = loft([(-1.64, 0, .50, .06), (-1.55, 0, .57, .095), (0, 0, .57, .085), (1.55, 0, .57, .095), (1.64, 0, .50, .06)], 'toile', n=24, power=5)
        o.location.z = z + .13
        o = loft([(-.24, 0, .20, .03), (-.18, 0, .36, .08), (0, 0, .38, .10), (.18, 0, .36, .08), (.24, 0, .20, .03)], 'drap', n=20, power=3)
        o.location = (1.34, 0, z + .28)
        o = loft([(-1.50, 0, .60, .07), (-1.35, 0, .625, .13), (-.4, 0, .625, .12), (.35, 0, .62, .13), (.42, 0, .60, .10)], 'bache_b' if i else 'bache', n=24, power=5)
        o.location = (-.12, 0, z + .135)
    for y in (-.22, .22):
        tube([(.7, .68 , .1), (.7, .66, 2.2)] if y > 0 else [(.28, .68, .1), (.28, .66, 2.2)], .018, 'sarcelle')
    for k in range(6):
        tube([(.28, .675, .35 + k * .32), (.7, .675, .35 + k * .32)], .015, 'sarcelle')


def valise(at, size, mat, r=0):
    box(at, size, mat, (0, 0, r), bevel=.04, seg=3)
    x, y, z = at
    w, d, h = size
    for s_ in (-1, 1):
        box((x + s_ * w * .27, y, z), (.045, d + .02, h + .015), 'cuir' if mat != 'cuir' else 'fonte', (0, 0, r), bevel=.004)
    tube([(x - .09, y + d / 2 + .005, z + .03), (x, y + d / 2 + .055, z + .03), (x + .09, y + d / 2 + .005, z + .03)], .012, 'fonte')


def bagages():
    box((0, 0, .47), (3.1, 1.16, .07), 'planche', bevel=.01)
    for y in (-.58, .58):
        box((0, y, .47), (3.16, .05, .13), 'olive', bevel=.012)
    for x in (-1.2, 1.2):
        tube([(x, -.60, .22), (x, .60, .22)], .025, 'fonte')
        for y in (-.52, .52):
            wheel(x, y, .22, .22, .10)
            box((x, y * .85, .34), (.10, .05, .22), 'fonte', bevel=.008)
    for y in (-.46, .46):
        tube([(1.52, y, .5), (1.60, y, 1.2), (1.68, y * .8, 1.72)], .026, 'olive')
    tube([(1.68, -.37, 1.72), (1.70, 0, 1.76), (1.68, .37, 1.72)], .028, 'gomme')
    tube([(1.58, -.46, 1.0), (1.58, .46, 1.0)], .02, 'olive')
    valise((-.95, 0, .70), (.86, .66, .36), 'cuir')
    valise((.05, .08, .66), (.94, .58, .28), 'email', .06)
    valise((.98, -.02, .74), (.66, .70, .44), 'corail', -.05)
    valise((-.90, .02, 1.02), (.72, .52, .24), 'nuit', .12)
    valise((.02, .02, .94), (.70, .48, .24), 'cuir', -.10)
    o = loft([(-.42, 0, .08, .08), (-.36, 0, .19, .17), (0, 0, .21, .19), (.36, 0, .19, .17), (.42, 0, .08, .08)], 'bache', n=20, power=2.2)
    o.location = (.95, 0, 1.14)
    tube([(-1.45, .56, .52), (-.9, .33, 1.17), (-.1, .26, 1.09), (.95, .20, 1.30), (1.45, .56, .52)], .014, 'corde')


def enrouleur():
    box((0, 0, 1.15), (1.7, .10, 2.1), 'corail', bevel=.03)
    for x in (-.82, .82):
        box((x, .10, 1.15), (.05, .22, 2.1), 'corail', bevel=.012)
    for z in (.12, 2.18):
        box((0, .10, z), (1.7, .22, .05), 'corail', bevel=.012)
    f = (math.pi / 2, 0, 0)
    cyl((0, .22, 1.25), .22, .28, 'fonte', f, n=28)
    for y in (.09, .36):
        ring((0, y, 1.25), .60, .022, 'corail', f, n=36)
        for k in range(5):
            t = k * 2 * math.pi / 5
            box((.32 * math.cos(t), y, 1.25 + .32 * math.sin(t)), (.58, .018, .06), 'corail', (0, -t, 0), bevel=.004)
    for i in range(5):
        for k in range(4 if i < 4 else 2):
            ring((0, .125 + k * .063, 1.25), .255 + i * .062, .031, 'gomme', f, n=34)
    cyl((0, .39, 1.25), .08, .05, 'laiton', f, n=18)
    tube([(-.50, .24, 1.25), (-.56, .30, .8), (-.60, .26, .55), (-.50, .30, .34)], .031, 'gomme')
    cyl((-.47, .31, .30), .045, .26, 'laiton', (0, .35, 0), n=14, r2=.028)
    text('INCENDIE', (0, .06, 2.02), .16, 'creme', depth=.006)
    cyl((.62, .16, .42), .035, .5, 'laiton', n=12, bevel=0)
    ring((.62, .24, .50), .075, .014, 'corail', f, n=18)


def charrette():
    for k in range(6):
        box((-.83 + k * .333, 0, .60), (.32, 1.18, .035), 'bois', bevel=.006)
    for x in (-.70, .70):
        box((x, -.45, .53), (.08, 2.7, .10), 'planche', bevel=.012)
        cyl((x, -1.92, .56), .038, .36, 'planche', (math.pi / 2, 0, 0), n=12)
    for y, h in ((-.58, .82), (.58, .40)):
        for k in range(int(h / .17)):
            box((0, y, .72 + k * .18), (2.0, .03, .165), 'bois', bevel=.006)
        for x in (-.94, 0, .94):
            box((x, y * 1.045, .60 + h / 2), (.07, .035, h), 'planche', bevel=.006)
    for s_ in (-1, 1):
        for k in range(2):
            box((s_ * .99, 0, .72 + k * .18), (.03, 1.16, .165), 'bois', bevel=.006)
        roue(s_ * 1.13, .20, .46, .46)
    tube([(-1.2, .20, .46), (1.2, .20, .46)], .028, 'fonte')
    for x in (-.70, .70):
        box((x, -1.15, .27), (.06, .06, .54), 'planche', bevel=.008)
    for i in range(3):
        o = loft([(-.36, 0, .06, .05), (-.30, 0, .19, .12), (0, 0, .22, .15), (.30, 0, .19, .12), (.36, 0, .06, .05)], 'toile', n=16, power=2.6)
        o.location, o.rotation_euler = ((-.45, .05, .76), (.42, -.05, .76), (0, -.02, 1.0))[i], (0, 0, (.1, 1.4, .3)[i])


def abreuvoir():
    for y in (-.56, .56):
        box((0, y, .45), (3.6, .14, .90), 'calcaire', bevel=.04, seg=3)
    for x in (-1.73, 1.73):
        box((x, 0, .45), (.14, 1.24, .90), 'calcaire', bevel=.04, seg=3)
    box((0, 0, .20), (3.4, 1.1, .40), 'calcaire', bevel=0)
    for x in (-1.0, 1.0):
        box((x, 0, .05), (.40, 1.42, .10), 'calcaire', bevel=.02)
    x = 1.45
    box((x, -.46, 1.05), (.34, .26, 2.1), 'calcaire', bevel=.03, seg=3)
    tourne([(.17, 2.10), (.20, 2.14), (.12, 2.22), (.13, 2.30), (.07, 2.38), (.01, 2.42)], (x, -.46, 0), 'calcaire', 18)
    tube([(x, -.33, 1.55), (x, -.12, 1.58), (x, .02, 1.50), (x, .06, 1.36)], .034, 'laiton', n=12)
    cyl((x, -.31, 1.55), .075, .03, 'laiton', (math.pi / 2, 0, 0), n=18)
    ring((x, -.20, 1.72), .07, .013, 'laiton', n=16)
    cyl((x, -.20, 1.64), .013, .16, 'laiton', n=8, bevel=0)


def memorial():
    box((0, 0, .10), (3.9, 1.35, .20), 'calcaire', bevel=.03, seg=3)
    box((0, -.02, .30), (3.75, .70, .22), 'calcaire', bevel=.03, seg=3)
    for i, (w, h) in enumerate(((.80, 2.72), (1.05, 3.05), (1.05, 3.22), (.62, 2.60))):
        x = (-1.38, -.46, .60, 1.43)[i]
        box((x, 0, .38 + (h - .38) / 2), (w - .03, .30, h - .38), 'calcaire', bevel=.03, seg=3)
    rng = np.random.default_rng(11)
    for x, w in ((-1.38, .56), (-.46, .80), (.60, .80), (1.43, .40)):
        for k in range(8):
            box((x, .158, 1.0 + k * .17), (w * rng.uniform(.7, 1), .012, .045), 'nuit', bevel=0)
    text('NOUS', (.60, .165, 2.58), .20, 'laiton', depth=.012)
    text('ÉTIONS LÀ', (-.46, .165, 2.58), .17, 'laiton', depth=.012)
    for x, m in ((-1.35, 'papier'), (-.95, 'papier'), (.95, 'papier')):
        box((x, .44, .52), (.26, .03, .34), 'bois', (-.22, 0, 0), bevel=.008)
        box((x, .462, .522), (.20, .008, .27), m, (-.22, 0, 0), bevel=0)
    for i in range(16):
        a, x = i * 2.4, (-.55 if i < 8 else .45)
        ball((x + .13 * math.cos(a), .46 + .07 * math.sin(a), .53 + .03 * (i % 3)), (.09, .09, .07), ('corail', 'email_j', 'blanc')[i % 3], n=10)
    for x in (-.55, .45):
        tourne([(.07, .20), (.11, .44), (.12, .46), (.09, .46), (.02, .42)], (x, .46, 0), 'terre', 16)


def bougies():
    for x, y, h, r in ((0, 0, .30, .055), (-.13, .06, .20, .05), (.12, .08, .15, .06), (.02, .16, .10, .05)):
        tourne([(r * 1.25, 0), (r * 1.05, .02), (r, h * .5), (r * .96, h), (r * .6, h - .012), (.004, h - .015)], (x, y, 0), 'cire', 14)
        ball((x, y, h + .04), (.028, .028, .075), 'lampe', n=10)


def soudeuse():
    box((0, 0, 0), (.62, .66, .50), 'safran', bevel=.04, seg=3)
    box((0, .335, 0), (.54, .02, .42), 'nuit', bevel=.01)
    for i, x in enumerate((-.15, .15)):
        cyl((x, .36, -.10), .035, .05, 'laiton', (math.pi / 2, 0, 0), n=14)
    cyl((0, .36, -.02), .055, .04, 'fonte', (math.pi / 2, 0, 0), n=16)
    tube([(-.16, 0, .25), (-.14, 0, .34), (.14, 0, .34), (.16, 0, .25)], .018, 'fonte')
    for s_ in (-1, 1):
        for k in range(5):
            box((s_ * .315, 0, -.12 + k * .06), (.012, .42, .022), 'fonte', bevel=.003)
    tube([(-.15, .38, -.10), (-.22, .52, -.22), (-.55, .50, -.24), (-.80, .30, -.23), (-1.05, .38, -.20)], .018, 'gomme')
    cyl((-1.12, .40, -.19), .025, .22, 'corail', (0, math.pi / 2, .3), n=10)


CRAFT = {'panneau': (panneau, 5000, 1024), 'bitte': (bitte, 1400, 512), 'amarrage': (amarrage, 9000, 1024), 'peche': (peche, 14000, 1024), 'etendoir': (etendoir, 9000, 1024), 'jarres': (jarres, 11000, 1024), 'outils': (outils, 9000, 1024), 'signal': (signal, 6500, 1024),
         'conduites': (conduites, 9000, 1024), 'conduites_abri': (conduites_abri, 9000, 1024), 'couchettes': (couchettes, 9000, 1024), 'bagages': (bagages, 9500, 1024), 'enrouleur': (enrouleur, 11000, 1024), 'charrette': (charrette, 9000, 1024), 'abreuvoir': (abreuvoir, 3500, 1024), 'memorial': (memorial, 6500, 1024), 'bougies': (bougies, 1200, 256), 'soudeuse': (soudeuse, 3000, 512),
         'volet': (volet, 2200, 512), 'descente': (descente, 600, 256), 'fenetre': (fenetre, 3200, 512), 'porte': (porte, 2600, 512), 'genoise': (genoise, 1800, 512), 'cigalophone': (cigalophone, 16000, 1024), 'mistralette': (mistralette, 18000, 1024), 'cabanon': (cabanon, 12000, 1024), 'station': (station, 16000, 1024), 'gabian': (gabian, 18000, 1024), 'portique': (portique, 18000, 1024),
         'sardinette': (sardinette, 12000, 1024), 'benne': (benne, 5000, 1024), 'etal': (etal, 12000, 1024), 'palette': (palette, 2200, 512), 'sacs': (sacs, 6000, 512), 'casiers': (casiers, 5000, 1024), 'poteau': (poteau, 6000, 1024), 'kiosque': (kiosque, 5000, 1024), 'barque': (barque, 10000, 1024)}


def bake(o, size):
    s = bpy.context.scene
    s.render.engine, s.cycles.device, s.cycles.use_denoising = 'CYCLES', 'CPU', False
    s.render.bake.margin, s.render.bake.use_pass_direct, s.render.bake.use_pass_indirect = 6, False, False
    img = bpy.data.images.new('cuisson', size, size, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    mats = [m.material for m in o.material_slots]
    for m in mats:
        q = m.node_tree.nodes.new('ShaderNodeTexImage')
        q.image = img
        m.node_tree.nodes.active = q
    C.only([o])

    def run(kind, samples, **k):
        s.cycles.samples = samples
        bpy.ops.object.bake(type=kind, **k)
        a = np.empty(size * size * 4, 'f4')
        img.pixels.foreach_get(a)
        return a.reshape(size, size, 4)[::-1, :, :3].copy()

    rough, ao, normal = run('ROUGHNESS', 4), run('AO', 24), run('NORMAL', 4)
    metal = {}
    for m in mats:  # couleur et métal passent par l'émission : le métal n'a pas de couleur diffuse
        t = m.node_tree
        b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED')
        e, out = t.nodes.new('ShaderNodeEmission'), next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL')
        metal[m.name] = (t, b, e)
        src = b.inputs['Base Color']
        if src.is_linked:
            t.links.new(src.links[0].from_socket, e.inputs[0])
        else:
            e.inputs[0].default_value = src.default_value
        t.links.new(e.outputs[0], out.inputs[0])
    col = run('EMIT', 6)
    for t, b, e in metal.values():
        src = b.inputs['Metallic']
        for l in list(e.inputs[0].links):
            t.links.remove(l)
        if src.is_linked:
            t.links.new(src.links[0].from_socket, e.inputs[0])
        else:
            e.inputs[0].default_value = (src.default_value,) * 3 + (1,)
    met = run('EMIT', 2)
    q = lambda a: Image.fromarray(np.clip(np.round(a * 255), 0, 255).astype('u1'))
    return q(np.clip(col, 0, 1) ** (1 / 2.2)), q(normal), q(np.dstack([ao[..., 0], rough[..., 0], met[..., 0]]))


def build(name, out):
    fn, budget, size = CRAFT[name]
    C.reset()
    MATS.clear()
    fn()
    bpy.context.view_layer.update()
    o = C.join([x for x in bpy.data.objects if x.type == 'MESH'])
    C.decimate(o, budget)
    only = o.data.uv_layers
    while only:
        only.remove(only[0])
    only.new(name='atlas')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    A, N, O = bake(o, size)
    low = C.decimate(C.copy(o), max(300, C.tris(o) * .2))
    lods = []
    for q in (o, low):
        p, n, uv, t, _, _ = C.arrays(q)
        lods.append((p, n, np.stack([uv[:, 0], 1 - uv[:, 1]], 1), t))
    C.save(out, name, lods, A, N, O, {'cut': False, 'size': np.ptp(lods[0][0], 0).round(3).tolist()})


if __name__ == '__main__':
    for n in sys.argv[3:] or CRAFT:
        try:
            build(n, sys.argv[2])
        except Exception:
            import traceback
            print('!', n, traceback.format_exc()[-700:], flush=True)
