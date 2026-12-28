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
from mathutils import Vector
import numpy as np
from mathutils import Matrix
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import common as C  # noqa: E402

ROOT = Path(sys.argv[1])
MATS = {}
# matière : (scan, couleur ou None, métal, usure des arêtes, taille du motif en m, rugosité)
STYLE = {
    'creme': ('rusty_painted_metal', (.62, .53, .36), 0, .8, 1.6, .5), 'sarcelle': ('rusty_painted_metal', (.055, .23, .24), 0, .9, 1.6, .42), 'corail': ('rusty_painted_metal', (.52, .11, .055), 0, .9, 1.6, .42),
    'plume': (None, (.74, .74, .71), 0, 0, 1, .78), 'plume_grise': (None, (.33, .37, .41), 0, 0, 1, .74), 'plume_noire': (None, (.035, .036, .04), 0, 0, 1, .7),
    'safran': ('rusty_painted_metal', (.60, .30, .035), 0, .9, 1.6, .5), 'nuit': ('blue_metal_plate', (.035, .06, .11), 0, .8, 1.4, .5), 'olive': ('green_metal_rust', (.12, .14, .065), 0, .9, 1.4, .6),
    'acier': ('metal_plate_02', (.30, .30, .29), 1, .5, 1.2, .42), 'fonte': ('metal_plate_02', (.075, .075, .078), 1, .6, 1.2, .55), 'chrome': ('metal_plate_02', (.62, .61, .58), 1, .2, 2., .18), 'laiton': ('metal_plate_02', (.52, .34, .11), 1, .5, 1.2, .30),
    'rouille': ('rusty_metal', None, .4, .2, 1.2, .85), 'gomme': ('rubber_tiles', (.022, .021, .020), 0, .1, .8, .85), 'cuir': ('brown_leather', None, 0, .3, .6, .55), 'bois': ('wood_planks_grey', None, 0, .4, 1.4, .8), 'planche': ('weathered_brown_planks', None, 0, .4, 1.4, .75),
    'toile': ('hessian_230', (.42, .34, .20), 0, 0, .5, .95), 'bache': ('caban', (.13, .16, .11), 0, 0, .5, .9), 'bache_r': ('caban', (.36, .075, .045), 0, 0, .5, .9), 'bache_b': ('caban', (.06, .13, .24), 0, 0, .5, .9), 'beton': ('dirty_concrete', None, 0, .4, 2., .9),
    'drap': ('caban', (.50, .46, .36), 0, 0, .5, .9), 'terre': ('dirty_concrete', (.44, .17, .075), 0, .2, 1., .75), 'email': ('dirty_concrete', (.035, .17, .15), 0, .3, 1., .22), 'email_j': ('dirty_concrete', (.52, .30, .04), 0, .3, 1., .25), 'calcaire': ('dirty_concrete', (.52, .46, .35), 0, .2, 1.6, .85), 'lentille': (None, (.85, .85, .85), 0, 0, 1, .15), 'craie': (None, (.86, .82, .70), 0, 0, 1, .9), 'papier': (None, (.56, .50, .37), 0, 0, 1, .9), 'chair': (None, (.60, .36, .23), 0, 0, 1, .55), 'cire': (None, (.75, .62, .42), 0, 0, 1, .45), 'corde': ('hessian_230', (.36, .25, .12), 0, 0, .3, .95),
    'bois_rouge': ('wood_planks_grey', (.20, .075, .035), 0, .4, 1.4, .5),
    'vitre': ('dirty_concrete', (.055, .075, .075), 0, 0, 2., .62), 'brique': ('brick_wall_001', (.30, .15, .095), 0, .2, 1.6, .9), 'tuile': ('clay_roof_tiles_02', None, 0, .1, 1.6, .85),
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


def goeland(lift, bend):
    """Goéland en vol, 1,4 m d'envergure, tête vers +Y. `lift` et `bend` : angles du bras et de la main de l'aile."""
    loft([(-.27, 0, .035, .018), (-.18, .002, .062, .040), (-.04, 0, .082, .074), (.08, .002, .078, .076), (.17, .016, .052, .054), (.215, .026, .044, .046), (.265, .030, .040, .042), (.30, .026, .022, .022)], 'plume', n=18, axis='y', power=2.1)
    loft([(.285, .022, .015, .017), (.33, .017, .011, .013), (.352, .008, .004, .007)], 'safran', n=10, axis='y')
    for s in (-1, 1):
        ball((s * .034, .268, .040), (.012, .014, .014), 'nuit', n=10)
        ball((s * .022, -.16, -.035), (.022, .10, .018), 'safran', n=10)
    for k in range(5):  # queue en éventail
        a = (k - 2) * .15
        box((math.sin(a) * .13, -.24 - math.cos(a) * .07, .004 + abs(k - 2) * -.003), (.052, .17, .007), 'plume', (0, 0, a), bevel=.003)
    # Aile : profils (distance le long de l'aile, corde, avancée du bord d'attaque, épaisseur, matière).
    P = [(0, .20, .075, .034), (.12, .195, .105, .028), (.27, .175, .125, .022), (.40, .150, .095, .017), (.53, .115, .025, .012), (.64, .072, -.060, .008), (.72, .022, -.140, .004)]
    for s in (-1, 1):
        x, z, last, rows = .045, .028, 0, []
        for d, c, y, t in P:
            a = lift if d <= .271 else bend
            x, z, last = x + math.cos(a) * (d - last), z + math.sin(a) * (d - last), d
            rows.append((s * x, y, z, c, t))
        for lo, hi, mat in ((0, 5, 'plume_grise'), (4, 7, 'plume_noire')):
            V, F, n, R = [], [], 12, rows[lo:hi]
            for X, Y, Z, c, t in R:
                for k in range(n):
                    u = k / n * 2 * math.pi
                    V.append((X, Y - c * (.5 - .5 * math.cos(u)), Z + t * .5 * math.sin(u) * (1.25 - .55 * (.5 - .5 * math.cos(u)) * 2) + .10 * c * math.sin(math.pi * (.5 - .5 * math.cos(u)))))
            for j in range(len(R) - 1):
                for k in range(n):
                    q = (j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k)
                    F.append(q if s > 0 else q[::-1])
            F += [tuple(range(n))[::s], tuple(range((len(R) - 1) * n, len(R) * n))[::-s]]
            m = bpy.data.meshes.new('aile')
            m.from_pydata(V, [], F)
            m.validate()
            o = bpy.data.objects.new('aile', m)
            bpy.context.collection.objects.link(o)
            put(o, mat, 60)
            C.only([o])
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.normals_make_consistent(inside=False)
            bpy.ops.object.mode_set(mode='OBJECT')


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


def etire(o, k):
    C.only([o])
    o.scale = k
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return o


FACE, FLANC = (math.pi / 2, 0, 0), (0, math.pi / 2, 0)


def a_corps():
    """Automate : torse en chaudière émaillée. Origine au sol, teinte appliquée en jeu."""
    etire(tourne([(.15, .72), (.235, .75), (.295, .84), (.325, 1.0), (.335, 1.14), (.30, 1.27), (.20, 1.345), (.10, 1.36)], (0, 0, 0), 'blanc', 32), (1, .80, 1))
    for z, r in ((.86, .305), (1.23, .318)):
        etire(ring((0, 0, 0), r, .013, 'laiton', n=36), (1, .80, 1)).location.z = z
    box((0, .245, 1.05), (.36, .06, .30), 'fonte', bevel=.03, seg=3)
    for k in range(6):
        box((0, .282, .945 + k * .032), (.27, .022, .012), 'laiton', (.35, 0, 0), bevel=.003)
    cyl((.10, .285, 1.165), .042, .03, 'laiton', FACE, n=18)
    cyl((.10, .302, 1.165), .034, .006, 'papier', FACE, n=18, bevel=0)
    box((.106, .307, 1.175), (.006, .004, .034), 'corail', (0, .6, 0), bevel=0)
    for i, m in enumerate(('corail', 'safran', 'email')):
        cyl((-.05 - i * .045, .285, 1.165), .014, .025, m, FACE, n=10, bevel=.003)
    for k in range(10):
        a = k / 10 * 2 * math.pi
        ball((.27 * math.cos(a), .216 * math.sin(a), 1.295), (.022, .022, .016), 'laiton', n=8)
    tourne([(.145, .60), (.17, .64), (.17, .70), (.13, .74)], (0, 0, 0), 'fonte', 20)
    cyl((0, 0, .655), .075, .44, 'fonte', FLANC, n=16)
    for k in range(4):
        ring((0, 0, 1.355 + k * .018), .095 - k * .004, .012, 'gomme', n=20)
    cyl((0, 0, 1.28), .055, .72, 'fonte', FLANC, n=16)
    box((0, -.27, 1.06), (.36, .16, .40), 'blanc', bevel=.05, seg=3)
    for s_ in (-1, 1):
        cyl((s_ * .10, -.37, 1.08), .062, .40, 'fonte', n=16, bevel=.02)
        ring((s_ * .10, -.37, 1.18), .064, .008, 'laiton', n=16)
        tube([(s_ * .10, -.37, 1.28), (s_ * .13, -.30, 1.36), (s_ * .18, -.16, 1.30)], .017, 'gomme')
        tube([(s_ * .14, .20, .80), (s_ * .20, .24, .72), (s_ * .16, .10, .66)], .014, 'gomme')


def a_tete():
    """Tête en lanterne, visière horizontale. Origine au cou."""
    cyl((0, 0, .03), .085, .07, 'fonte', n=18)
    loft([(-.235, .15, .05, .06), (-.215, .15, .13, .105), (-.10, .155, .175, .135), (0, .155, .185, .142), (.10, .155, .175, .135), (.215, .15, .13, .105), (.235, .15, .05, .06)], 'blanc', n=28, power=2.8)
    box((0, .155, .165), (.37, .08, .088), 'fonte', bevel=.03, seg=3)
    box((0, .180, .165), (.32, .04, .058), 'verre', bevel=.015)
    box((0, .175, .235), (.40, .12, .022), 'blanc', (-.25, 0, 0), bevel=.008)
    for k in range(5):
        box((-.10 + k * .05, .172, .075), (.022, .03, .045), 'fonte', bevel=.004)
    for s_ in (-1, 1):
        cyl((s_ * .245, 0, .155), .072, .045, 'fonte', FLANC, n=20)
        cyl((s_ * .272, 0, .155), .036, .02, 'laiton', FLANC, n=14)
    box((0, -.02, .30), (.05, .24, .035), 'laiton', bevel=.012)
    tube([(-.19, -.05, .24), (-.19, -.07, .56), (-.19, -.09, .84)], .008, 'chrome', n=6)
    cyl((-.19, -.05, .27), .022, .06, 'fonte', n=10)
    ball((-.19, -.09, .86), (.045, .045, .045), 'corail', n=12)


def a_optique():
    box((0, .203, .165), (.28, .012, .036), 'lentille', bevel=.005)


def a_oeil():
    ball((0, 0, 0), (.20, .09, .20), 'lentille', n=20)


def a_bras():
    """Bras supérieur, pivot à l'épaule, coude à -0,33."""
    cyl((0, 0, 0), .095, .15, 'fonte', FLANC, n=20)
    o = tourne([(.150, -.07), (.158, -.03), (.150, .05), (.115, .115), (.05, .145), (.01, .15)], (0, 0, 0), 'blanc', 24)
    ring((0, 0, -.065), .150, .011, 'laiton', n=26)
    cyl((0, 0, -.17), .056, .24, 'fonte', n=16)
    box((0, .012, -.17), (.13, .10, .13), 'blanc', bevel=.03, seg=3)
    tube([(.05, -.07, -.06), (.055, -.085, -.18), (.05, -.05, -.31)], .014, 'gomme')
    cyl((-.04, -.065, -.17), .014, .22, 'chrome', n=10, bevel=0)
    cyl((0, 0, -.33), .062, .13, 'fonte', FLANC, n=18)
    for s_ in (-1, 1):
        cyl((s_ * .068, 0, -.33), .036, .015, 'laiton', FLANC, n=12)


def a_avant():
    """Avant-bras et pince, pivot au coude."""
    tourne([(.045, -.01), (.075, -.05), (.090, -.12), (.082, -.20), (.062, -.25), (.02, -.255)], (0, 0, 0), 'blanc', 22)
    ring((0, 0, -.235), .066, .012, 'laiton', n=20)
    cyl((0, 0, -.27), .046, .05, 'fonte', n=16)
    box((0, .078, -.13), (.055, .03, .12), 'fonte', bevel=.01)
    tube([(.04, -.07, -.02), (.06, -.09, -.12), (.04, -.05, -.26)], .012, 'gomme')
    for k in range(3):
        a = k * 2 * math.pi / 3 + math.pi / 2
        x, y = math.cos(a), math.sin(a)
        tube([(x * .035, y * .035, -.28), (x * .075, y * .075, -.33), (x * .062, y * .062, -.38), (x * .028, y * .028, -.415)], .018, 'acier', taper=[1, 1.1, .9, .5])
        ball((x * .075, y * .075, -.33), (.045, .045, .045), 'fonte', n=10)


def a_cuisse():
    """Cuisse, pivot à la hanche, genou à -0,28."""
    cyl((0, 0, 0), .085, .15, 'fonte', FLANC, n=20)
    cyl((0, 0, -.14), .052, .22, 'fonte', n=14)
    loft([(-.075, -.12, .05, .06), (-.065, -.125, .085, .10), (0, -.125, .10, .115), (.065, -.125, .085, .10), (.075, -.12, .05, .06)], 'blanc', n=20, power=3)
    cyl((0, 0, -.28), .060, .13, 'fonte', FLANC, n=16)
    for s_ in (-1, 1):
        cyl((s_ * .07, 0, -.28), .038, .015, 'laiton', FLANC, n=12)
        cyl((s_ * .045, -.08, -.14), .012, .22, 'chrome', n=8, bevel=0)


def a_tibia():
    """Jambe et pied, pivot au genou, sol à -0,38."""
    ball((0, .055, -.005), (.13, .09, .12), 'blanc', n=16)
    tourne([(.050, -.02), (.080, -.07), (.092, -.15), (.080, -.23), (.055, -.28), (.02, -.285)], (0, -.005, 0), 'blanc', 20)
    ring((0, -.005, -.255), .070, .010, 'laiton', n=20)
    cyl((0, 0, -.29), .050, .14, 'fonte', FLANC, n=14)
    box((0, .05, -.325), (.21, .36, .055), 'blanc', bevel=.025, seg=3)
    box((0, .05, -.362), (.225, .38, .034), 'gomme', bevel=.008)
    for s_ in (-1, 1):
        tube([(s_ * .05, -.05, -.06), (s_ * .055, -.095, -.18), (s_ * .045, -.09, -.31)], .012, 'chrome', n=6)
        box((s_ * .055, .20, -.33), (.07, .06, .05), 'fonte', bevel=.015)


def a_drone():
    """Drone : lanterne de phare portée par deux hélices carénées. Origine au centre."""
    tourne([(.05, -.36), (.16, -.33), (.29, -.20), (.36, -.03), (.36, .07), (.30, .22), (.18, .33), (.05, .37)], (0, 0, 0), 'blanc', 32)
    for z in (-.05, .09):
        ring((0, 0, z), .362, .012, 'laiton', n=36)
    for k in range(8):
        a = k * math.pi / 4 + .39
        box((.335 * math.cos(a), .335 * math.sin(a), .16), (.03, .10, .10), 'fonte', (0, -.35, a), bevel=.008)
    cyl((0, .34, .03), .17, .14, 'fonte', FACE, n=26)
    cyl((0, .415, .03), .125, .02, 'verre', FACE, n=24)
    ring((0, .41, .03), .145, .016, 'laiton', FACE, n=26)
    box((0, .43, .20), (.34, .16, .018), 'blanc', (-.3, 0, 0), bevel=.006)
    for s_ in (-1, 1):
        tube([(s_ * .30, 0, -.02), (s_ * .45, 0, -.02), (s_ * .60, 0, -.07)], .042, 'fonte', n=12)
        x = s_ * .79
        for z in (-.13, -.03):
            ring((x, 0, z), .205, .018, 'blanc', n=30)
        cyl((x, 0, -.08), .042, .14, 'fonte', n=14)
        for k in range(4):
            a = k * math.pi / 2 + .4
            box((x + .115 * math.cos(a), .115 * math.sin(a), -.13), (.17, .012, .028), 'fonte', (0, 0, a), bevel=.003)
            box((x + .205 * math.cos(a), .205 * math.sin(a), -.08), (.02, .04, .11), 'blanc', (0, 0, a), bevel=.004)
        tube([(s_ * .14, .12, -.31), (s_ * .19, .15, -.46), (s_ * .24, .30, -.50)], .012, 'acier', n=6)
        box((s_ * .25, .32, -.50), (.03, .08, .05), 'acier', bevel=.008)
    tube([(0, -.06, .35), (0, -.09, .62), (0, -.13, .86)], .009, 'chrome', n=6)
    ball((0, -.13, .88), (.055, .055, .055), 'corail', n=12)
    box((0, -.33, .02), (.30, .12, .24), 'fonte', bevel=.03)


def a_helice():
    cyl((0, 0, 0), .035, .05, 'fonte', n=12)
    for k in range(5):
        a = k * 2 * math.pi / 5
        box((.105 * math.cos(a), .105 * math.sin(a), 0), (.16, .045, .008), 'acier', (.45, 0, a), bevel=.002)


def a_tourelle():
    """Tourelle de quai : fût, collerette, tête double canon. Origine au sol."""
    cyl((0, 0, .06), .52, .12, 'beton', n=28)
    for k in range(8):
        a = k * math.pi / 4
        cyl((.42 * math.cos(a), .42 * math.sin(a), .14), .03, .05, 'rouille', n=6, bevel=0)
    tourne([(.36, .12), (.30, .22), (.26, .45), (.25, 1.05), (.30, 1.18), (.34, 1.24), (.34, 1.30), (.10, 1.31)], (0, 0, 0), 'blanc', 28)
    for z in (.50, 1.0):
        ring((0, 0, z), .258, .014, 'laiton', n=28)
    box((0, .255, .74), (.26, .04, .34), 'fonte', bevel=.02)
    tube([(.24, -.10, .2), (.32, -.14, .6), (.26, -.10, 1.2)], .03, 'gomme')
    loft([(-.34, 1.62, .20, .16), (-.30, 1.62, .34, .25), (0, 1.63, .40, .30), (.30, 1.62, .34, .25), (.34, 1.62, .20, .16)], 'blanc', n=28, power=3.2)
    box((0, .37, 1.70), (.30, .10, .16), 'fonte', bevel=.03)
    box((0, .40, 1.82), (.36, .18, .02), 'blanc', (-.2, 0, 0), bevel=.006)
    for s_ in (-1, 1):
        cyl((s_ * .42, 0, 1.60), .15, .16, 'fonte', FLANC, n=22)
        cyl((s_ * .46, .28, 1.60), .075, .62, 'fonte', FACE, n=18)
        cyl((s_ * .46, .76, 1.60), .036, .56, 'acier', FACE, n=14)
        cyl((s_ * .46, 1.03, 1.60), .052, .12, 'fonte', FACE, n=14)
        for k in range(5):
            ring((s_ * .46, .34 + k * .06, 1.60), .078, .010, 'acier', FACE, n=18)
        cyl((s_ * .46, -.14, 1.50), .13, .18, 'olive', FLANC, n=20)
    cyl((0, -.05, 1.96), .05, .10, 'fonte', n=14)
    tube([(-.16, -.2, 1.88), (-.17, -.24, 2.3)], .008, 'chrome', n=6)


def a_grue():
    """Marche-grue : cabine de portique, flèche treillis, crochet. Origine au sol."""
    box((0, -.05, 1.62), (1.30, 1.72, .62), 'safran', bevel=.07, seg=3)
    box((0, -.05, 1.28), (1.02, 1.5, .14), 'fonte', bevel=.02)
    box((0, .46, 2.06), (.96, .78, .46), 'safran', bevel=.08, seg=3)
    box((0, .84, 2.08), (.78, .05, .28), 'verre', bevel=.02)
    for x in (-.41, 0, .41):
        box((x, .86, 2.08), (.03, .04, .32), 'fonte', bevel=.006)
    for s_ in (-1, 1):
        box((s_ * .485, .46, 2.10), (.03, .46, .24), 'verre', bevel=.01)
        for k in range(6):
            box((s_ * .655, -.62 + k * .11, 1.66), (.02, .05, .34), 'fonte', bevel=.004)
        box((s_ * .52, .84, 1.60), (.16, .05, .12), 'fonte', bevel=.02)
        box((s_ * .60, .83, 1.42), (.10, .03, .10), 'nuit', (0, .78, 0), bevel=0)
    for k in range(7):
        box((-.54 + k * .18, .825, 1.37), (.09, .02, .10), 'nuit' if k % 2 else 'creme', (0, .5, 0), bevel=0)
    cyl((0, -.35, 2.04), .30, .22, 'fonte', n=28)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube([(sx * .13, -.35 + sy * .13, 2.1), (sx * .12, -.35 + sy * .12, 3.24)], .026, 'safran')
            tube([(sx * .12, -.5, 3.24 + sy * .10), (sx * .05, 1.66, 3.24 + sy * .04)], .024, 'safran')
        for k in range(6):
            z = 2.14 + k * .185
            tube([(sx * .13, -.48, z), (sx * .13, -.22, z + .185)], .013, 'safran', n=6)
            tube([(-.13, -.35 + sx * .13, z), (.13, -.35 + sx * .13, z + .185)], .013, 'safran', n=6)
        for k in range(9):
            y = -.42 + k * .23
            h = .10 - k * .007
            tube([(sx * (.12 - k * .008), y, 3.24 - h), (sx * (.112 - k * .008), y + .23, 3.24 + h)], .012, 'safran', n=6)
    box((0, -.72, 3.12), (.42, .34, .34), 'beton', bevel=.03)
    tube([(0, -.72, 3.30), (0, -.35, 3.66), (0, .6, 3.42), (0, 1.62, 3.28)], .012, 'acier', n=6)
    tube([(0, -.35, 3.24), (0, -.35, 3.66)], .03, 'safran')
    cyl((0, 1.60, 3.20), .09, .10, 'fonte', FLANC, n=18)
    for x in (-.03, .03):
        cyl((x, 1.60, 2.50), .010, 1.30, 'acier', n=6, bevel=0)
    box((0, 1.60, 1.82), (.20, .16, .22), 'safran', bevel=.03)
    tube([(0, 1.60, 1.72), (0, 1.60, 1.60), (0, 1.70, 1.50), (0, 1.62, 1.40), (0, 1.52, 1.48)], .034, 'fonte', n=10, taper=[1, 1.1, 1.2, 1, .5])


def a_patte():
    """Patte du marche-grue vers +X, pivot à la hanche, sol à -1,30."""
    cyl((0, 0, 0), .17, .34, 'fonte', FACE, n=22)
    for y in (-.13, .13):
        box((.24, y, .03), (.52, .05, .20), 'safran', bevel=.02)
    cyl((.24, 0, -.04), .035, .44, 'chrome', FLANC, n=12, bevel=0)
    cyl((.47, 0, 0), .13, .34, 'fonte', FACE, n=20)
    loft([(-1.12, .47, .085, .085), (-1.0, .47, .10, .10), (-.5, .47, .13, .13), (-.12, .47, .12, .12), (0, .47, .09, .09)], 'safran', n=16, power=4).rotation_euler = (0, 0, 0)
    o = bpy.context.object
    o.rotation_euler = (0, -math.pi / 2, 0)
    o.location = (.94, 0, 0)
    for y in (-.15, .15):
        cyl((.47, y, -.50), .026, .62, 'chrome', n=10, bevel=0)
    cyl((.47, 0, -1.12), .075, .30, 'fonte', FACE, n=16)
    tourne([(.32, -1.30), (.33, -1.25), (.26, -1.19), (.12, -1.12), (.05, -1.10)], (.47, 0, 0), 'fonte', 22)
    for k in range(6):
        a = k * math.pi / 3
        box((.47 + .30 * math.cos(a), .30 * math.sin(a), -1.26), (.12, .09, .08), 'acier', (0, 0, a), bevel=.015)


def a_rempart():
    """Machine lourde : carapace blindée basse sur six roues, deux tubes. Origine au sol."""
    loft([(-.86, .98, .34, .16), (-.78, 1.0, .52, .30), (-.40, 1.06, .60, .42), (.28, 1.02, .60, .38), (.72, .92, .52, .28), (.90, .84, .38, .14)], 'blanc', n=32, power=4.5, axis='y')
    box((0, 0, .66), (1.10, 1.56, .22), 'fonte', bevel=.03)
    for s_ in (-1, 1):
        box((s_ * .84, 0, .98), (.46, 1.74, .05), 'blanc', (0, s_ * .16, 0), bevel=.015)
        box((s_ * 1.04, 0, .87), (.035, 1.66, .20), 'blanc', bevel=.012)
        for y in (-.56, 0, .56):
            cyl((s_ * .72, y, .42), .055, .40, 'fonte', FLANC, n=12)
            tube([(s_ * .56, y, .72), (s_ * .74, y, .44)], .045, 'acier')
        box((s_ * .36, .84, .98), (.13, .07, .10), 'fonte', bevel=.02)
        cyl((s_ * .48, .22, 1.62), .125, .46, 'fonte', FACE, n=22)
        cyl((s_ * .48, .64, 1.62), .070, .56, 'acier', FACE, n=18)
        cyl((s_ * .48, .92, 1.62), .095, .12, 'fonte', FACE, n=18)
        box((s_ * .48, -.16, 1.62), (.28, .40, .30), 'blanc', bevel=.05, seg=3)
        for k in range(4):
            box((s_ * .48, -.29 + k * .07, 1.775), (.20, .03, .015), 'fonte', bevel=.003)
    tourne([(.42, 1.36), (.44, 1.42), (.40, 1.60), (.30, 1.74), (.14, 1.80), (.02, 1.81)], (0, -.04, 0), 'blanc', 30)
    ring((0, -.04, 1.40), .44, .02, 'laiton', n=34)
    cyl((0, .34, 1.56), .15, .14, 'fonte', FACE, n=22)
    ring((0, .41, 1.56), .125, .014, 'laiton', FACE, n=22)
    for k in range(7):
        box((-.24 + k * .08, .80, .74), (.045, .05, .14), 'fonte', bevel=.008)
    for k in range(6):
        box((-.25 + k * .10, -.70, 1.34), (.05, .24, .03), 'fonte', (.3, 0, 0), bevel=.005)
    tube([(.26, -.40, 1.66), (.30, -.44, 2.15)], .009, 'chrome', n=6)
    text('IX', (0, .885, .86), .16, 'corail', rot=(math.pi / 2 - .1, 0, math.pi), depth=.004)


def a_roue():
    """Roue à crampons, essieu X, rayon 0,42."""
    ring((0, 0, 0), .31, .11, 'gomme', FLANC, n=36)
    for k in range(18):
        a = k / 18 * 2 * math.pi
        for s_ in (-1, 1):
            box((s_ * .055, .405 * math.cos(a + s_ * .08), .405 * math.sin(a + s_ * .08)), (.11, .07, .035), 'gomme', (a + math.pi / 2, 0, 0), bevel=.006)
    cyl((0, 0, 0), .215, .15, 'blanc', FLANC, n=26)
    for s_ in (-1, 1):
        cyl((s_ * .08, 0, 0), .075, .05, 'fonte', FLANC, n=16)
        for k in range(6):
            a = k * math.pi / 3
            cyl((s_ * .08, .14 * math.cos(a), .14 * math.sin(a)), .016, .03, 'laiton', FLANC, n=6, bevel=0)


def a_fin():
    """Automate d'escorte : buste élancé à lames de céramique. Origine au sol."""
    etire(tourne([(.11, 1.30), (.15, 1.36), (.20, 1.52), (.26, 1.74), (.275, 1.90), (.22, 2.04), (.10, 2.10)], (0, 0, 0), 'blanc', 28), (1, .74, 1))
    tourne([(.13, .98), (.19, 1.04), (.18, 1.14), (.12, 1.20)], (0, 0, 0), 'blanc', 22)
    cyl((0, 0, 1.07), .075, .50, 'fonte', FLANC, n=16)
    for k in range(5):
        ring((0, 0, 1.17 + k * .034), .105 + .006 * (k % 2), .018, 'gomme', n=20)
    for k in range(4):
        box((0, .165 + k * .012, 1.54 + k * .115), (.26 + k * .06, .03, .095), 'creme', (-.22, 0, 0), bevel=.012)
    cyl((0, .235, 1.80), .05, .03, 'laiton', FACE, n=18)
    cyl((0, 0, 1.98), .055, .90, 'fonte', FLANC, n=14)
    for s_ in (-1, 1):
        for k in range(3):
            box((s_ * (.09 + k * .07), -.22 - k * .02, 1.76 - k * .05), (.035, .06, .44 - k * .08), 'fonte', (0, s_ * .12, 0), bevel=.01)
    cyl((0, 0, 2.12), .06, .10, 'gomme', n=16)
    loft([(-.17, 2.30, .05, .05), (-.12, 2.31, .10, .12), (.02, 2.33, .125, .16), (.14, 2.31, .10, .13), (.22, 2.28, .05, .06)], 'blanc', n=24, power=2.6, axis='y')
    box((0, .175, 2.31), (.05, .06, .20), 'fonte', bevel=.015)
    for s_ in (-1, 1):
        box((s_ * .118, -.03, 2.36), (.018, .24, .20), 'creme', (0, s_ * .15, 0), bevel=.006)
    box((0, -.06, 2.50), (.022, .26, .12), 'laiton', (.25, 0, 0), bevel=.006)


def a_borne():
    """Guichet ambulant : distributeur émaillé sur patin à galets. Origine au sol."""
    box((0, 0, .34), (.92, .74, .20), 'fonte', bevel=.05, seg=3)
    for x in (-.36, .36):
        for y in (-.26, .26):
            box((x, y, .21), (.07, .10, .16), 'acier', bevel=.01)
            cyl((x, y, .11), .11, .07, 'gomme', FLANC, n=20)
            cyl((x, y, .11), .055, .085, 'laiton', FLANC, n=14)
    tourne([(.24, .42), (.20, .48), (.20, .64), (.26, .72)], (0, 0, 0), 'gomme', 22)
    box((0, 0, 1.54), (1.02, .66, 1.70), 'blanc', bevel=.16, seg=5)
    box((0, 0, 2.46), (.86, .56, .12), 'fonte', bevel=.05, seg=3)
    box((0, .335, 1.94), (.66, .05, .40), 'fonte', bevel=.03, seg=3)
    box((0, .355, 1.94), (.56, .03, .30), 'verre', bevel=.015)
    box((0, .44, 2.24), (.86, .30, .025), 'corail', (-.32, 0, 0), bevel=.008)
    for k in range(9):
        box((-.38 + k * .095, .58, 2.165), (.09, .015, .07), 'corail' if k % 2 else 'creme', bevel=.003)
    box((.20, .345, 1.52), (.24, .03, .26), 'fonte', bevel=.012)
    for i in range(3):
        for j in range(4):
            box((.13 + i * .07, .366, 1.43 + j * .06), (.048, .02, .04), 'creme', bevel=.006)
    box((-.20, .345, 1.58), (.28, .04, .07), 'laiton', bevel=.012)
    box((-.20, .366, 1.58), (.20, .012, .016), 'nuit', bevel=0)
    box((-.20, .40, 1.50), (.15, .10, .006), 'papier', (.5, 0, 0), bevel=0)
    box((-.20, .345, 1.36), (.26, .05, .12), 'fonte', bevel=.02)
    text('GUICHET', (0, .338, 1.14), .15, 'corail', depth=.006)
    for k in range(5):
        box((0, .335, .86 + k * .035), (.60, .02, .014), 'fonte', bevel=.003)
    for s_ in (-1, 1):
        cyl((s_ * .55, 0, 2.02), .13, .10, 'fonte', FLANC, n=20)
    cyl((0, -.05, 2.56), .10, .10, 'laiton', n=20)


def a_cloche():
    """Penseur de cale : casque de scaphandre sur chenilles. Origine au sol."""
    for s_ in (-1, 1):
        x = s_ * .40
        loft([(-.62, .20, .08, .10), (-.52, .22, .10, .20), (0, .22, .10, .22), (.52, .22, .10, .20), (.62, .20, .08, .10)], 'fonte', n=18, power=3, axis='y').location.x = x
        for k in range(26):
            u = k / 26 * 2 * math.pi
            c, q = math.cos(u), math.sin(u)
            box((x, .56 * math.copysign(abs(c) ** .5, c), .225 + .215 * math.copysign(abs(q) ** .6, q)), (.26, .075, .03), 'gomme', (math.atan2(-c, q * .5) if abs(c) > .75 else 0, 0, 0), bevel=.006)
        for k in range(4):
            cyl((x + s_ * .115, -.36 + k * .24, .20), .085, .03, 'acier', FLANC, n=16)
    box((0, 0, .42), (.62, .86, .24), 'blanc', bevel=.05, seg=3)
    tourne([(.34, .52), (.38, .58), (.37, .90), (.42, 1.04), (.45, 1.14), (.40, 1.22), (.30, 1.26)], (0, 0, 0), 'blanc', 30)
    for z in (.64, .86):
        ring((0, 0, z), .378, .014, 'laiton', n=34)
    cyl((0, 0, 1.02), .06, 1.0, 'fonte', FLANC, n=14)
    ring((0, 0, 1.27), .31, .035, 'laiton', n=34)
    for k in range(12):
        a = k * math.pi / 6
        cyl((.355 * math.cos(a), .355 * math.sin(a), 1.265), .020, .05, 'laiton', n=6, bevel=0)
    tourne([(.29, 1.28), (.36, 1.40), (.385, 1.58), (.35, 1.76), (.24, 1.89), (.10, 1.95), (.02, 1.96)], (0, 0, 0), 'laiton', 32)
    for a, r in ((0, .15), (1.35, .11), (-1.35, .11)):
        x, y = math.sin(a), math.cos(a)
        cyl((x * .36, y * .36, 1.60), r, .10, 'laiton', (math.pi / 2, 0, -a), n=24)
        cyl((x * .40, y * .40, 1.60), r * .78, .04, 'verre', (math.pi / 2, 0, -a), n=22)
        for k in range(8):
            t = k * math.pi / 4
            q = r * .9 * math.cos(t)
            ball((x * .412 + y * q, y * .412 - x * q, 1.60 + r * .9 * math.sin(t)), (.022, .022, .022), 'fonte', n=8)
    for s_ in (-1, 1):
        tube([(s_ * .16, -.30, 1.74), (s_ * .30, -.52, 1.50), (s_ * .24, -.42, .92)], .035, 'gomme', n=10)
    cyl((0, -.42, .86), .13, .44, 'fonte', n=18, bevel=.03)
    cyl((0, 0, 1.99), .045, .08, 'fonte', n=12)


def phare(x, y, z, r=.10):
    ball((x, y, z), (r * 2, .10, r * 2), 'lampe', n=16)
    ring((x, y + .012, z), r, .016, 'chrome', FACE, n=22)


def pare_chocs(y, w, z=.36):
    e = 1 if y > 0 else -1
    tube([(-w, y - e * .20, z), (-w * .88, y, z), (0, y + e * .05, z), (w * .88, y, z), (w, y - e * .20, z)], .034, 'chrome')
    for q in (-.5, .5):
        box((w * q, y - e * .16, z), (.07, .36, .06), 'fonte', bevel=.01)


def arche(x, y, z, r, mat, w=.034):
    """Passage de roue : demi-cercle seulement, puits sombre derrière la roue."""
    tube([(x, y + r * math.cos(a * math.pi / 10), z + r * math.sin(a * math.pi / 10)) for a in range(11)], w, mat)
    cyl((x - math.copysign(.16, x), y, z + .02), r * .93, .16, 'nuit', FLANC, n=24)


def v_roue():
    """Roue de route, essieu X, rayon 0,32."""
    ring((0, 0, 0), .245, .078, 'gomme', FLANC, n=36)
    for k in range(3):
        ring(((k - 1) * .035, 0, 0), .312, .008, 'fonte', FLANC, n=36)
    cyl((0, 0, 0), .185, .12, 'creme', FLANC, n=28)
    for s_ in (-1, 1):
        ring((s_ * .062, 0, 0), .172, .010, 'chrome', FLANC, n=28)
        ball((s_ * .060, 0, 0), (.055, .15, .15), 'chrome', n=16)
        for k in range(6):
            a = k * math.pi / 3
            box((s_ * .062, .125 * math.cos(a), .125 * math.sin(a)), (.012, .045, .022), 'nuit', (a, 0, 0), bevel=.004)


def v_dauphine():
    """Dauphine Atomique : œuf à hublot, réacteur sous verre dans le nez. Avant +Y."""
    loft([(-1.78, .60, .28, .14), (-1.66, .62, .52, .28), (-1.15, .66, .69, .35), (-.2, .66, .72, .36), (.75, .65, .71, .35), (1.40, .62, .58, .29), (1.72, .58, .36, .18), (1.80, .56, .20, .09)], 'sarcelle', axis='y', n=32)
    loft([(-1.12, .96, .34, .10), (-.82, 1.08, .56, .28), (-.20, 1.16, .60, .35), (.38, 1.12, .57, .31), (.80, .98, .40, .12)], 'verre', axis='y', n=30)
    loft([(-.86, 1.40, .30, .045), (-.62, 1.455, .49, .06), (-.15, 1.49, .53, .06), (.22, 1.465, .48, .055), (.42, 1.42, .30, .04)], 'creme', axis='y', n=26)
    for s_ in (-1, 1):
        for a, b, c in (((.42, .86, .98), (.50, .62, 1.21), (.47, .34, 1.45)), ((.60, -.24, .94), (.60, -.22, 1.22), (.52, -.20, 1.46)), ((.40, -1.14, 1.0), (.53, -.92, 1.21), (.49, -.62, 1.44))):
            tube([(s_ * q[0], q[1], q[2]) for q in (a, b, c)], .028, 'creme')
        tube([(s_ * .20, 1.74, .74), (s_ * .55, 1.35, .84), (s_ * .705, .6, .80), (s_ * .715, -.6, .78), (s_ * .60, -1.5, .74)], .016, 'chrome')
        phare(s_ * .43, 1.60, .74, .115)
        ball((s_ * .40, -1.69, .70), (.12, .08, .16), 'corail', n=14)
        box((s_ * .725, -.02, .74), (.02, .13, .025), 'chrome', bevel=.006)
        tube([(s_ * .60, .62, .98), (s_ * .76, .66, 1.06)], .012, 'chrome', n=6)
        ball((s_ * .79, .66, 1.08), (.06, .10, .12), 'chrome', n=12)
        for y in (-1.10, 1.10):
            arche(s_ * .665, y, .36, .355, 'sarcelle', .035)
        for k in range(5):
            box((s_ * .62, -1.18 - k * .085, .93 - k * .018), (.05, .035, .11), 'fonte', (0, s_ * -.5, 0), bevel=.006)
    ball((0, 1.36, .90), (.50, .56, .26), 'lampe_v', n=22)
    ring((0, 1.36, .905), .27, .028, 'laiton', (-.22, 0, 0), n=28)
    for k in range(3):
        o = ring((0, 1.36, .99), .19, .010, 'laiton', (math.pi / 2, 0, k * math.pi / 3), n=24)
    for s_ in (-1, 1):
        cyl((s_ * .16, -1.80, .44), .055, .22, 'chrome', FACE, n=16)
        cyl((s_ * .16, -1.90, .44), .040, .04, 'nuit', FACE, n=14, bevel=0)
    pare_chocs(1.82, .52, .42)
    pare_chocs(-1.80, .54, .42)
    box((0, 0, .32), (1.10, 2.6, .10), 'fonte', bevel=.02)
    box((0, 1.90, .46), (.44, .02, .10), 'creme', bevel=.006)
    text('A-13', (0, 1.914, .46), .09, 'nuit', depth=.003)


def v_phocea():
    """Phocéa 404 : berline à ceinture chromée et poupe de voilier. Avant +Y."""
    loft([(-2.10, .74, .62, .20), (-2.02, .74, .74, .29), (-1.2, .70, .80, .34), (.2, .68, .81, .33), (1.45, .68, .79, .30), (2.00, .66, .72, .25), (2.10, .66, .62, .19)], 'corail', axis='y', n=32, power=4)
    loft([(-1.18, 1.02, .52, .10), (-.86, 1.14, .64, .28), (-.2, 1.20, .68, .34), (.42, 1.17, .65, .31), (.98, 1.00, .54, .10)], 'verre', axis='y', n=28, power=3.6)
    loft([(-1.02, 1.42, .48, .035), (-.80, 1.49, .60, .05), (-.15, 1.525, .64, .05), (.30, 1.50, .60, .05), (.50, 1.46, .50, .03)], 'corail', axis='y', n=26, power=4)
    for s_ in (-1, 1):
        for a, b, c in (((.55, 1.02, 1.0), (.62, .74, 1.24), (.59, .44, 1.48)), ((.68, -.26, .98), (.685, -.25, 1.24), (.62, -.24, 1.50)), ((.53, -1.22, 1.02), (.62, -1.06, 1.25), (.58, -.88, 1.46))):
            tube([(s_ * q[0], q[1], q[2]) for q in (a, b, c)], .032, 'corail')
        box((s_ * .80, -.05, .80), (.025, 3.7, .035), 'chrome', bevel=.008)
        box((s_ * .795, -.05, .73), (.02, 3.5, .10), 'creme', bevel=.006)
        loft([(-2.26, 1.12, .012, .05), (-2.05, 1.07, .035, .12), (-1.5, 1.00, .045, .09), (-.8, .95, .03, .04)], 'corail', axis='y', n=14).location.x = s_ * .68
        ball((s_ * .68, -2.13, .88), (.11, .09, .26), 'corail', n=14)
        ring((s_ * .68, -2.15, .88), .075, .012, 'chrome', FACE, n=18).scale = (1, 1.7, 1)
        phare(s_ * .55, 2.04, .74, .105)
        ball((s_ * .66, 2.03, .55), (.10, .06, .07), 'lampe', n=12)
        for y in (.18, -.62):
            box((s_ * .815, y, .92), (.02, .15, .025), 'chrome', bevel=.006)
        for y in (.56, -.24, -1.0):
            box((s_ * .808, y, .72), (.006, .010, .50), 'nuit', bevel=0)
        tube([(s_ * .70, .88, 1.00), (s_ * .84, .92, 1.08)], .012, 'chrome', n=6)
        ball((s_ * .87, .92, 1.10), (.06, .09, .12), 'chrome', n=12)
        for y in (-1.30, 1.32):
            arche(s_ * .745, y, .36, .365, 'corail', .030)
    box((0, 2.085, .72), (.80, .05, .22), 'fonte', bevel=.03)
    for k in range(9):
        box((-.34 + k * .085, 2.115, .72), (.022, .03, .19), 'chrome', bevel=.006)
    ring((0, 2.13, .72), .085, .014, 'laiton', FACE, n=22)
    box((0, 1.25, 1.005), (.30, .95, .035), 'corail', bevel=.015)
    tube([(0, 1.72, 1.00), (0, 1.66, 1.10), (0, 1.52, 1.13)], .016, 'chrome', taper=[1.3, 1, .4])
    pare_chocs(2.15, .74, .48)
    pare_chocs(-2.16, .74, .48)
    box((0, 0, .34), (1.25, 3.4, .10), 'fonte', bevel=.02)
    for y in (-.35, .35):
        tube([(-.56, y - .25, 1.58), (.56, y - .25, 1.58)], .016, 'chrome')
    bride_x = ((-.24, 'cuir', .62), (.27, 'olive', .40))
    for x, m, w in bride_x:
        box((x, -.26, 1.69), (w * .82, .52, .19), m, bevel=.03, seg=3)
        for q in (-.14, .14):
            box((x + q * w, -.26, 1.69), (.035, .535, .20), 'laiton', bevel=.006)


def v_fourgon():
    """Fourgon Jaune : caisse postale nervurée, museau court. Avant +Y."""
    box((0, -.42, 1.40), (1.78, 3.30, 1.92), 'email_j', bevel=.14, seg=4)
    for k in range(9):
        for s_ in (-1, 1):
            box((s_ * .895, -.42, .72 + k * .07), (.018, 3.05, .028), 'email_j', bevel=.008)
    loft([(.95, .98, .84, .62), (1.35, .96, .84, .56), (1.75, .84, .78, .42), (2.08, .76, .66, .30), (2.18, .72, .52, .18)], 'email_j', axis='y', n=28, power=4)
    box((0, 1.27, 1.72), (1.46, .05, .66), 'verre', (.20, 0, 0), bevel=.02)
    box((0, 1.285, 1.72), (.045, .06, .68), 'email_j', (.20, 0, 0), bevel=.012)
    for s_ in (-1, 1):
        box((s_ * .900, .72, 1.76), (.02, .72, .56), 'verre', bevel=.012)
        for y in (.32, 1.12):
            box((s_ * .905, y, 1.20), (.008, .012, 1.50), 'nuit', bevel=0)
        box((s_ * .915, .44, 1.22), (.025, .15, .03), 'chrome', bevel=.006)
        box((s_ * .900, -.92, 1.72), (.014, 1.66, .34), 'nuit', bevel=.012)
        phare(s_ * .52, 2.09, .82, .105)
        ball((s_ * .66, 1.95, 1.06), (.09, .10, .08), 'corail', n=12)
        tube([(s_ * .84, 1.24, 1.42), (s_ * 1.04, 1.32, 1.50), (s_ * 1.04, 1.32, 1.80)], .014, 'fonte', n=6)
        box((s_ * 1.04, 1.32, 1.70), (.15, .03, .26), 'fonte', bevel=.012)
        ball((s_ * .72, -2.08, .92), (.12, .05, .18), 'corail', n=12)
        for y in (-1.35, 1.38):
            arche(s_ * .84, y, .36, .375, 'email_j', .034)
    text('COURRIER', (.912, -.92, 1.72), .28, 'creme', (math.pi / 2, 0, math.pi / 2), .006)
    text('COURRIER', (-.912, -.92, 1.72), .28, 'creme', (math.pi / 2, 0, -math.pi / 2), .006)
    for x in (-.42, .42):
        box((x, -2.08, 1.38), (.78, .03, 1.66), 'email_j', bevel=.02)
        box((x, -2.10, 1.86), (.50, .02, .38), 'verre', bevel=.03)
        cyl((x * .16, -2.12, 1.28), .02, .26, 'chrome', n=10)
    box((0, 2.17, .72), (.62, .04, .18), 'fonte', bevel=.02)
    for k in range(4):
        box((0, 2.19, .66 + k * .045), (.58, .02, .014), 'chrome', bevel=.004)
    for y in (-1.5, -.2):
        tube([(-.70, y, 2.37), (-.70, y, 2.48), (.70, y, 2.48), (.70, y, 2.37)], .018, 'fonte')
    for x in (-.60, -.2, .2, .60):
        tube([(x, -1.7, 2.50), (x, .0, 2.50)], .014, 'fonte')
    for x, y, m in ((-.32, -1.1, 'toile'), (.30, -.95, 'cuir'), (.02, -.42, 'toile')):
        ball((x, y, 2.62), (.52, .60, .28), m, n=16)
    pare_chocs(2.26, .80)
    pare_chocs(-2.22, .80)
    box((0, 0, .42), (1.40, 3.9, .14), 'fonte', bevel=.02)


def v_draisine():
    """Draisine 13 : plateau d'inspection, treize sièges, treizième ajouté dehors. Avant +Y."""
    box((0, 0, .52), (1.62, 2.94, .10), 'planche', bevel=.015)
    for k in range(12):
        box((0, -1.35 + k * .245, .58), (1.60, .225, .03), 'bois', bevel=.006)
    for s_ in (-1, 1):
        box((s_ * .70, 0, .43), (.10, 2.9, .13), 'fonte', bevel=.015)
        for y in (-.98, .98):
            cyl((s_ * .72, y, .30), .275, .07, 'acier', FLANC, n=30)
            cyl((s_ * .675, y, .30), .305, .03, 'acier', FLANC, n=30)
            cyl((s_ * .765, y, .30), .07, .05, 'fonte', FLANC, n=14)
            box((s_ * .80, y, .38), (.06, .30, .15), 'fonte', bevel=.02)
        tube([(s_ * .76, 1.40, .58), (s_ * .76, 1.40, 1.30), (s_ * .76, 1.10, 1.36), (s_ * .76, -1.38, 1.36), (s_ * .76, -1.38, .58)], .022, 'corail')
        for y in (-.5, .4):
            tube([(s_ * .76, y, .58), (s_ * .76, y, 1.36)], .016, 'corail')
        phare(s_ * .52, 1.50, .74, .095)
        cyl((s_ * .48, 1.50, .47), .075, .14, 'fonte', FACE, n=16)
        cyl((s_ * .48, -1.52, .47), .075, .14, 'fonte', FACE, n=16)
    cyl((0, .98, .30), .035, 1.4, 'acier', FLANC, n=12)
    cyl((0, -.98, .30), .035, 1.4, 'acier', FLANC, n=12)
    for r in range(4):
        for c in range(3):
            x, y = -.46 + c * .46, .62 - r * .58
            box((x, y, .80), (.38, .36, .05), 'cuir', bevel=.02)
            box((x, y - .19, 1.02), (.38, .045, .36), 'cuir', (-.12, 0, 0), bevel=.02)
            for q in (-.14, .14):
                tube([(x + q, y + .12, .60), (x + q, y + .12, .80)], .013, 'fonte', n=6)
                tube([(x + q, y - .15, .60), (x + q, y - .19, 1.05)], .013, 'fonte', n=6)
    box((0, -1.66, .80), (.38, .32, .05), 'safran', bevel=.02)
    box((0, -1.50, 1.02), (.38, .045, .36), 'safran', bevel=.02)
    tube([(-.14, -1.45, .56), (-.14, -1.78, .78)], .014, 'acier', n=6)
    tube([(.14, -1.45, .56), (.14, -1.78, .78)], .014, 'acier', n=6)
    text('13', (0, -1.528, 1.03), .20, 'nuit', (math.pi / 2, 0, 0), .004)
    box((0, 1.22, .84), (.62, .34, .50), 'olive', bevel=.05, seg=3)
    for k in range(4):
        box((0, 1.40, .70 + k * .075), (.46, .02, .03), 'fonte', bevel=.006)
    tube([(.18, 1.10, 1.08), (.18, .98, 1.32)], .016, 'laiton')
    ball((.18, .97, 1.34), (.07, .07, .07), 'corail', n=12)
    cyl((-.18, 1.12, 1.12), .07, .05, 'laiton', (.5, 0, 0), n=18)
    cyl((.40, 1.26, 1.20), .035, .46, 'fonte', n=12)


def v_betaillere():
    """Bétaillère de Camargue : cabine ronde, caisse à claires-voies, cornes de fer. Avant +Y."""
    loft([(.72, 1.18, .82, .62), (1.05, 1.22, .90, .74), (1.55, 1.18, .88, .70), (1.86, .98, .80, .46), (2.28, .84, .66, .32), (2.48, .78, .48, .18)], 'olive', axis='y', n=30, power=3.6)
    box((0, 1.66, 1.58), (1.34, .05, .50), 'verre', (.34, 0, 0), bevel=.02)
    box((0, 1.675, 1.58), (.04, .06, .52), 'olive', (.34, 0, 0), bevel=.01)
    loft([(.78, 1.93, .76, .03), (1.1, 1.97, .84, .05), (1.5, 1.95, .80, .05), (1.72, 1.90, .60, .03)], 'olive', axis='y', n=22, power=4)
    for s_ in (-1, 1):
        box((s_ * .885, 1.22, 1.58), (.03, .56, .40), 'verre', (0, s_ * -.06, 0), bevel=.012)
        box((s_ * .905, 1.02, 1.22), (.025, .14, .03), 'chrome', bevel=.006)
        phare(s_ * .50, 2.36, .92, .105)
        tube([(s_ * .10, 2.47, 1.06), (s_ * .34, 2.52, 1.12), (s_ * .48, 2.60, 1.30), (s_ * .42, 2.66, 1.48)], .030, 'os', taper=[1.2, 1.1, .8, .3])
        tube([(s_ * .86, 1.60, 1.42), (s_ * 1.06, 1.68, 1.50), (s_ * 1.06, 1.68, 1.76)], .014, 'fonte', n=6)
        box((s_ * 1.06, 1.68, 1.68), (.15, .03, .26), 'fonte', bevel=.012)
        ball((s_ * .80, -2.48, .74), (.12, .06, .16), 'corail', n=12)
        for k in range(6):
            box((s_ * .97, -.90, 1.02 + k * .25), (.045, 3.10, .165), 'bois', bevel=.010)
        for k in range(6):
            box((s_ * 1.005, -2.40 + k * .60, 1.62), (.05, .08, 1.56), 'planche', bevel=.010)
        for y in (-1.42, 1.72):
            arche(s_ * (.88 if y < 0 else .80), y, .40, .40, 'olive' if y > 0 else 'fonte', .036)
    for k in range(6):
        for y in (.64, -2.44):
            box((0, y, 1.02 + k * .25), (1.90, .045, .165), 'bois', bevel=.010)
    for x in (-.6, 0, .6):
        box((x, -2.475, 1.62), (.08, .05, 1.56), 'planche', bevel=.010)
    box((0, -.90, .84), (1.98, 3.16, .10), 'planche', bevel=.015)
    ball((0, -.90, .92), (1.80, 2.9, .16), 'corde', n=18)
    for k in range(5):
        tube([(-.98, -2.3 + k * .70, 2.38), (-.6, -2.3 + k * .70, 2.62), (.6, -2.3 + k * .70, 2.62), (.98, -2.3 + k * .70, 2.38)], .022, 'fonte')
    box((0, -.35, 2.65), (1.30, 1.70, .025), 'toile', bevel=.006)
    box((0, 0, .54), (1.0, 4.5, .16), 'fonte', bevel=.02)
    for s_ in (-1, 1):
        cyl((s_ * .72, .30, .56), .17, .62, 'fonte', FACE, n=18, bevel=.03)
    pare_chocs(2.58, .80, .46)
    box((0, 2.44, .78), (.56, .06, .24), 'fonte', bevel=.02)
    for k in range(7):
        box((-.24 + k * .08, 2.475, .78), (.022, .03, .21), 'chrome', bevel=.005)
    cyl((.72, .70, 2.05), .04, .9, 'chrome', n=14)


def v_train():
    """Petit Train Touristique : fausse locomotive sur pneus, baldaquin rayé. Avant +Y."""
    box((0, 0, .46), (1.30, 3.3, .16), 'nuit', bevel=.04)
    cyl((0, .82, .96), .43, 1.36, 'nuit', FACE, n=34, bevel=.03)
    for y in (.24, .62, 1.0, 1.38):
        ring((0, y, .96), .435, .017, 'laiton', FACE, n=34)
    cyl((0, 1.52, .96), .38, .06, 'corail', FACE, n=30)
    ring((0, 1.55, .96), .36, .022, 'laiton', FACE, n=30)
    for s_ in (-1, 1):
        ball((s_ * .14, 1.55, 1.06), (.13, .05, .15), 'creme', n=14)
        ball((s_ * .13, 1.575, 1.05), (.055, .03, .07), 'nuit', n=10)
        tube([(s_ * .06, 1.565, 1.17), (s_ * .15, 1.565, 1.20), (s_ * .23, 1.555, 1.16)], .010, 'nuit', n=6)
    tube([(-.20, 1.555, .86), (-.10, 1.575, .79), (0, 1.58, .77), (.10, 1.575, .79), (.20, 1.555, .86)], .018, 'creme')
    phare(0, 1.56, 1.50, .105)
    tube([(0, 1.44, 1.36), (0, 1.52, 1.50)], .03, 'laiton')
    tourne([(.10, 1.34), (.095, 1.52), (.11, 1.66), (.19, 1.84), (.20, 1.90), (.14, 1.91)], (0, 1.12, 0), 'corail', 26)
    ring((0, 1.12, 1.86), .195, .016, 'laiton', n=26)
    tourne([(.13, 1.36), (.15, 1.42), (.13, 1.52), (.04, 1.58), (.01, 1.62)], (0, .58, 0), 'laiton', 22)
    box((0, -.66, .86), (1.30, 1.72, .66), 'nuit', bevel=.06, seg=3)
    for s_ in (-1, 1):
        box((s_ * .66, -.66, .90), (.02, 1.46, .40), 'corail', bevel=.02)
        box((s_ * .672, -.66, .90), (.012, 1.34, .30), 'creme', bevel=.015)
        for y in (.14, -1.46):
            tube([(s_ * .58, y, 1.12), (s_ * .58, y, 2.10)], .026, 'laiton')
        for k in range(9):
            ball((s_ * .75, -1.50 + k * .21, 2.08), (.05, .20, .18), 'corail' if k % 2 else 'creme', n=12)
        for y in (-1.02, 1.02):
            arche(s_ * .66, y, .36, .38, 'corail', .028)
        ball((s_ * .50, -1.62, .74), (.12, .06, .12), 'corail', n=12)
        ring((s_ * .30, .02, 1.42), .08, .014, 'laiton', FACE, n=18)
    text('GARDE', (.682, -.66, .90), .25, 'nuit', (math.pi / 2, 0, math.pi / 2), .003)
    text('GARDE', (-.682, -.66, .90), .25, 'nuit', (math.pi / 2, 0, -math.pi / 2), .003)
    for k in range(9):
        box((0, -1.50 + k * .21, 2.16 + .03 * math.sin(k / 8 * math.pi)), (1.50, .212, .05), 'corail' if k % 2 else 'creme', bevel=.008)
    box((0, -.30, 1.24), (1.02, .42, .10), 'cuir', bevel=.03)
    box((0, -.52, 1.50), (1.02, .07, .44), 'cuir', (-.12, 0, 0), bevel=.03)
    box((0, -1.05, 1.24), (1.02, .42, .10), 'cuir', bevel=.03)
    box((0, -1.27, 1.50), (1.02, .07, .44), 'cuir', (-.12, 0, 0), bevel=.03)
    cyl((-.26, .06, 1.44), .16, .02, 'fonte', (1.1, 0, 0), n=22)
    for k in range(7):
        box((-.42 + k * .14, 1.70, .30), (.05, .24, .26), 'corail', (.6, 0, (3 - k) * .10), bevel=.012)
    box((0, 1.62, .42), (1.06, .08, .08), 'laiton', bevel=.02)


def v_scooter():
    """Scooter Vélocité : tablier en aile de cigale, accu sous la selle. Avant +Y."""
    loft([(-.80, .60, .05, .05), (-.66, .62, .17, .15), (-.30, .60, .20, .21), (.02, .50, .16, .13), (.14, .42, .13, .05)], 'sarcelle', axis='y', n=24)
    box((0, .24, .32), (.30, .50, .05), 'gomme', bevel=.015)
    loft([(.36, .34, .15, .03), (.42, .44, .19, .05), (.50, .66, .21, .05), (.55, .90, .17, .045), (.57, 1.04, .08, .03)], 'sarcelle', axis='y', n=20)
    box((0, .47, .62), (.36, .035, .56), 'creme', (.20, 0, 0), bevel=.016, seg=3)
    tube([(0, .74, .34), (0, .62, .72), (0, .54, 1.02), (0, .50, 1.10)], .030, 'chrome')
    tube([(-.36, .36, 1.12), (-.20, .46, 1.14), (0, .49, 1.12), (.20, .46, 1.14), (.36, .36, 1.12)], .017, 'chrome')
    for s_ in (-1, 1):
        cyl((s_ * .37, .34, 1.12), .024, .13, 'gomme', (0, math.pi / 2, s_ * .45), n=12)
        tube([(s_ * .24, .46, 1.13), (s_ * .36, .44, 1.10)], .008, 'chrome', n=6)
        tube([(s_ * .22, .46, 1.14), (s_ * .31, .50, 1.34)], .008, 'chrome', n=6)
        ball((s_ * .32, .50, 1.38), (.13, .03, .10), 'chrome', n=14)
        ball((s_ * .175, -.42, .62), (.09, .52, .30), 'creme', n=18)
        for k in range(4):
            box((s_ * .222, -.30 - k * .07, .62), (.012, .025, .14), 'fonte', (.3, 0, 0), bevel=.004)
        tube([(s_ * .06, .76, .30), (s_ * .07, .64, .62)], .020, 'chrome')
        tube([(s_ * .10, -.56, .30), (s_ * .12, -.42, .62)], .018, 'fonte')
        ball((s_ * .13, .57, .92), (.06, .05, .05), 'safran', n=10)
    ball((0, .55, 1.02), (.17, .12, .17), 'lampe', n=18)
    ring((0, .575, 1.02), .088, .013, 'chrome', FACE, n=22)
    loft([(-.72, .84, .10, .035), (-.62, .86, .16, .055), (-.30, .84, .165, .055), (-.02, .83, .12, .045), (.05, .82, .06, .025)], 'cuir', axis='y', n=20)
    tube([(-.12, -.60, .80), (-.12, -.90, .84), (.12, -.90, .84), (.12, -.60, .80)], .012, 'chrome')
    box((0, -.84, .93), (.30, .22, .16), 'bois', bevel=.02)
    ball((0, -.80, .66), (.12, .06, .07), 'corail', n=12)
    ball((0, .76, .45), (.17, .52, .24), 'sarcelle', n=18)
    cyl((0, .43, 1.10), .055, .03, 'laiton', (.7, 0, 0), n=18)


def p_cadre():
    """Portefaix : charpente de l'exo-harnais, dos moteur, bassin. Origine au sol, avant +Y."""
    for s_ in (-1, 1):
        tube([(s_ * .10, -.10, .92), (s_ * .20, -.13, 1.15), (s_ * .24, -.12, 1.40), (s_ * .16, -.08, 1.60)], .034, 'acier')
        tube([(s_ * .16, .06, .94), (s_ * .23, .10, 1.12), (s_ * .27, .06, 1.44)], .024, 'fonte')
        cyl((s_ * .40, 0, 1.50), .115, .15, 'fonte', FLANC, n=24)
        ring((s_ * .47, 0, 1.50), .10, .014, 'laiton', FLANC, n=24)
        cyl((s_ * .23, 0, .90), .105, .12, 'fonte', FLANC, n=22)
        tube([(s_ * .12, -.30, 1.10), (s_ * .27, -.27, .98), (s_ * .25, -.08, .90)], .020, 'gomme')
        tube([(s_ * .14, -.34, 1.60), (s_ * .30, -.24, 1.66), (s_ * .40, -.08, 1.60)], .020, 'gomme')
        cyl((s_ * .115, -.36, 1.36), .085, .50, 'fonte', n=20, bevel=.03)
        for z in (1.20, 1.36, 1.52):
            ring((s_ * .115, -.36, z), .088, .008, 'laiton', n=20)
        cyl((s_ * .115, -.36, 1.66), .035, .10, 'chrome', n=12)
        cyl((s_ * .24, -.33, 1.62), .030, .22, 'fonte', (.25, 0, 0), n=12)
    cyl((0, 0, 1.50), .06, .82, 'fonte', FLANC, n=16)
    ball((0, .02, 1.24), (.44, .30, .56), 'gomme', n=24)
    box((0, 0, .92), (.36, .26, .18), 'fonte', bevel=.05, seg=3)
    for k in range(5):
        ring((0, .01, 1.02 + k * .035), .165, .017, 'gomme', n=26).scale = (1, .82, 1)
    box((0, -.24, 1.34), (.34, .14, .52), 'fonte', bevel=.04, seg=3)
    for k in range(5):
        box((0, -.455, 1.24 + k * .055), (.07, .02, .026), 'laiton', bevel=.004)
    tourne([(.17, 1.58), (.18, 1.62), (.165, 1.68), (.14, 1.70)], (0, 0, 0), 'fonte', 26)
    box((0, .16, .90), (.13, .05, .15), 'laiton', bevel=.02)


def p_torse():
    """Plaque de poitrine en tôle de coque, joints soudés, crochet de charge."""
    loft([(1.08, .13, .19, .07), (1.12, .15, .235, .085), (1.26, .165, .285, .105), (1.42, .150, .315, .115), (1.54, .11, .29, .10), (1.60, .07, .22, .06)], 'blanc', axis='y', n=32, power=3)
    o = bpy.context.object
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.scale = (1, 1, -1)
    C.only([o])
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for s_ in (-1, 1):
        box((s_ * .155, .245, 1.40), (.20, .045, .24), 'blanc', (-.10, 0, s_ * -.30), bevel=.022, seg=3)
        for z in (1.32, 1.48):
            for x in (.085, .215):
                ball((s_ * x, .285 - x * .14, z), (.022, .018, .022), 'laiton', n=8)
        box((s_ * .27, .10, 1.24), (.045, .20, .22), 'blanc', (0, s_ * -.10, s_ * -.25), bevel=.018)
        box((s_ * .175, 0, 1.625), (.10, .30, .035), 'blanc', (0, s_ * .28, 0), bevel=.014)
    cyl((0, .275, 1.26), .072, .05, 'fonte', FACE, n=22)
    ring((0, .298, 1.26), .062, .012, 'laiton', FACE, n=24)
    for k in range(3):
        box((0, .262, 1.13 - k * .030), (.22 - k * .02, .03, .014), 'fonte', bevel=.004)
    text('LC-4', (0, .262, 1.555), .060, 'safran', (math.pi / 2 + .35, 0, math.pi), .003)


def p_casque():
    """Casque de soudeur de cale : cloche, fente panoramique, frontale. Origine au cou."""
    tourne([(.175, -.02), (.195, .02), (.205, .12), (.195, .22), (.155, .30), (.085, .345), (.01, .355)], (0, -.005, 0), 'blanc', 34)
    ring((0, -.005, .0), .188, .018, 'laiton', n=32)
    box((0, .150, .165), (.33, .12, .105), 'fonte', bevel=.035, seg=3)
    box((0, .195, .165), (.29, .045, .060), 'verre', bevel=.018)
    box((0, .165, .245), (.36, .15, .020), 'blanc', (-.22, 0, 0), bevel=.007)
    box((0, .185, .055), (.17, .09, .11), 'fonte', bevel=.03, seg=3)
    for k in range(4):
        box((0, .232, .025 + k * .021), (.11, .012, .009), 'laiton', bevel=.002)
    for s_ in (-1, 1):
        cyl((s_ * .165, .10, .03), .048, .08, 'fonte', (math.pi / 2, 0, s_ * -.7), n=18)
        cyl((s_ * .193, .135, .03), .036, .02, 'laiton', (math.pi / 2, 0, s_ * -.7), n=16)
        cyl((s_ * .205, -.01, .165), .060, .03, 'laiton', FLANC, n=20)
    box((0, -.01, .345), (.045, .26, .035), 'blanc', bevel=.012)
    cyl((0, .115, .345), .046, .07, 'fonte', FACE, n=18)


def p_lueur():
    """Feux : frontale, fente du casque, veilleuses de dos. Origine au sol."""
    cyl((0, .157, 2.045), .038, .012, 'lentille', FACE, n=16, bevel=.003)
    box((0, .224, 1.865), (.20, .006, .014), 'lentille', bevel=.002)
    for s_ in (-1, 1):
        box((s_ * .115, -.447, 1.44), (.05, .010, .018), 'lentille', bevel=.003)


def p_bras():
    """Vérin de bras, pivot à l'épaule, coude à -0,38."""
    tube([(0, 0, 0), (.02, 0, -.18), (0, 0, -.38)], .052, 'acier')
    cyl((0, -.075, -.19), .022, .30, 'chrome', n=12, bevel=0)
    cyl((0, -.075, -.10), .034, .14, 'fonte', n=14)
    tube([(.05, .05, -.04), (.075, .07, -.2), (.05, .04, -.36)], .015, 'gomme')
    cyl((0, 0, -.38), .068, .15, 'fonte', FLANC, n=20)
    for s_ in (-1, 1):
        cyl((s_ * .08, 0, -.38), .040, .015, 'laiton', FLANC, n=14)


def p_epaule():
    """Épaulière en lames de coque et plaque de bras."""
    for k in range(3):
        etire(tourne([(.215 - k * .012, -.07), (.222 - k * .012, -.03), (.205 - k * .015, .05), (.15 - k * .02, .115), (.06, .15)], (0, 0, 0), 'blanc', 28), (.86, 1, 1)).location.z = -.075 * k + .02
    ring((0, 0, -.225), .185, .012, 'laiton', n=30).scale = (.88, 1, 1)
    for k in range(6):
        a = k * math.pi / 3
        ball((.172 * math.cos(a), .20 * math.sin(a), -.02), (.022, .022, .022), 'laiton', n=8)
    box((0, .02, -.27), (.19, .20, .12), 'blanc', bevel=.04, seg=3)


def p_avant():
    """Avant-bras : charpente et main de levage à trois doigts, pivot au coude."""
    tube([(0, 0, 0), (0, .01, -.30)], .048, 'acier')
    cyl((0, .01, -.31), .062, .06, 'fonte', n=18)
    box((0, .02, -.375), (.075, .15, .10), 'fonte', bevel=.025, seg=3)
    for k in range(3):
        y = -.035 + k * .055
        tube([(0, y, -.41), (.006, y, -.465), (-.004, y + .008, -.515), (-.03, y + .012, -.55)], .021, 'acier', taper=[1.1, 1, .9, .6])
        ball((.004, y, -.463), (.05, .05, .05), 'fonte', n=10)
    tube([(0, .09, -.35), (0, .135, -.41), (-.01, .12, -.47)], .021, 'acier', taper=[1.1, 1, .6])


def p_brassard():
    etire(tourne([(.095, -.02), (.125, -.045), (.138, -.12), (.125, -.22), (.105, -.275), (.09, -.285)], (0, 0, 0), 'blanc', 26), (.92, 1.05, 1))
    ring((0, 0, -.265), .108, .011, 'laiton', n=24)
    box((0, .125, -.14), (.10, .035, .17), 'blanc', bevel=.014)
    box((0, -.13, -.14), (.07, .04, .16), 'fonte', bevel=.012)


def p_cuisse():
    """Pivot à la hanche, genou à -0,42."""
    tube([(0, 0, 0), (0, 0, -.42)], .056, 'acier')
    cyl((0, -.085, -.22), .024, .34, 'chrome', n=12, bevel=0)
    cyl((0, -.085, -.12), .036, .16, 'fonte', n=14)
    cyl((0, 0, -.42), .078, .16, 'fonte', FLANC, n=20)
    for s_ in (-1, 1):
        cyl((s_ * .086, 0, -.42), .046, .015, 'laiton', FLANC, n=14)


def p_cuissard():
    etire(tourne([(.115, -.05), (.155, -.075), (.172, -.17), (.155, -.29), (.125, -.345), (.10, -.355)], (0, 0, 0), 'blanc', 28), (.92, 1.05, 1))
    box((0, .165, -.20), (.15, .035, .20), 'blanc', (.08, 0, 0), bevel=.016)
    ring((0, 0, -.33), .128, .011, 'laiton', n=26)
    ball((0, .085, -.42), (.15, .10, .16), 'blanc', n=18)


def p_tibia():
    """Pivot au genou, sol à -0,48."""
    tube([(0, 0, 0), (0, -.01, -.38)], .050, 'acier')
    for s_ in (-1, 1):
        tube([(s_ * .055, -.06, -.06), (s_ * .06, -.10, -.22), (s_ * .05, -.09, -.38)], .015, 'chrome', n=8)
    cyl((0, 0, -.39), .060, .17, 'fonte', FLANC, n=18)
    box((0, .05, -.445), (.20, .40, .05), 'fonte', bevel=.02)
    box((0, .05, -.466), (.225, .43, .028), 'gomme', bevel=.008)


def p_jambiere():
    etire(tourne([(.105, -.04), (.140, -.07), (.150, -.16), (.135, -.28), (.125, -.345), (.10, -.36)], (0, 0, 0), 'blanc', 28), (.92, 1.05, 1))
    box((0, .145, -.20), (.13, .035, .22), 'blanc', (.06, 0, 0), bevel=.016)
    loft([(-.13, -.41, .085, .035), (-.05, -.395, .112, .065), (.10, -.405, .118, .062), (.22, -.425, .108, .038), (.265, -.435, .07, .02)], 'blanc', axis='y', n=24, power=3.2)
    ring((0, 0, -.335), .128, .011, 'laiton', n=26)
    for s_ in (-1, 1):
        box((s_ * .06, .24, -.435), (.07, .05, .045), 'laiton', bevel=.014)


def p_ceramique():
    """Module : tuiles de céramique sur l'épaule."""
    for k in range(3):
        for j in range(2 + k % 2):
            box(((j - (1 + k % 2) / 2) * .115, (k - 1) * .115, .175 - abs(k - 1) * .03), (.105, .108, .035), 'email', ((k - 1) * -.35, 0, 0), bevel=.012, seg=3)


def p_verin():
    """Module : servomoteur de hanche."""
    cyl((.13, .02, -.10), .040, .24, 'laiton', n=18, bevel=.01)
    cyl((.13, .02, -.28), .020, .18, 'chrome', n=12, bevel=0)
    for z in (-.02, -.36):
        box((.115, .02, z), (.07, .06, .05), 'fonte', bevel=.012)


def p_joint():
    """Module : cartouche d'étanchéité, au dos. Origine au sol."""
    cyl((0, -.36, 1.05), .065, .30, 'sarcelle', FLANC, n=20, bevel=.02)
    for s_ in (-1, 1):
        cyl((s_ * .16, -.36, 1.05), .040, .03, 'laiton', FLANC, n=16)
        tube([(s_ * .15, -.36, 1.05), (s_ * .22, -.30, 1.10), (s_ * .20, -.20, 1.20)], .013, 'gomme', n=8)


# Chantier naval de La Ciotat : grues et coque en sections répétées, pour garder une texture nette de près.
def poutre(points, w, mat):
    """Barres droites carrées, bout à bout."""
    for a, b in zip(points, points[1:]):
        d = [q - p for p, q in zip(a, b)]
        L = math.sqrt(sum(v * v for v in d))
        box([(p + q) / 2 for p, q in zip(a, b)], (w, w, L), mat, (0, math.acos(max(-1, min(1, d[2] / L))), math.atan2(d[1], d[0])), bevel=0)


def y_mat():
    """Tronçon de mât treillis, 4 m de haut, 1,5 m de large."""
    e = .66
    for x in (-e, e):
        for y in (-e, e):
            box((x, y, 2), (.17, .17, 4), 'safran', bevel=.02)
    for z in (.05, 2):
        for s_ in (-1, 1):
            box((0, s_ * e, z), (2 * e, .10, .12), 'safran', bevel=.01)
            box((s_ * e, 0, z), (.10, 2 * e, .12), 'safran', bevel=.01)
    for k in range(2):
        for s_ in (-1, 1):
            a, b = (-e, e) if k % 2 else (e, -e)
            poutre([(a, s_ * e, k * 2 + .1), (b, s_ * e, k * 2 + 1.95)], .08, 'safran')
            poutre([(s_ * e, -a, k * 2 + .1), (s_ * e, -b, k * 2 + 1.95)], .08, 'safran')
    for x in (-.2, .2):
        box((x, .52, 2), (.035, .035, 4), 'acier', bevel=0)
    for k in range(12):
        box((0, .52, .17 + k * .333), (.4, .03, .03), 'acier', bevel=0)


def y_socle():
    """Pied de grue : massif de béton, platine boulonnée, coffret."""
    box((0, 0, .30), (2.3, 2.3, .60), 'beton', bevel=.06)
    box((0, 0, .64), (1.75, 1.75, .09), 'fonte', bevel=.015)
    for x in (-.78, .78):
        for y in (-.78, .78):
            cyl((x, y, .72), .07, .10, 'rouille', n=6, bevel=0)
    box((0, .95, 1.25), (.62, .30, .95), 'sarcelle', bevel=.03)
    box((0, 1.11, 1.32), (.44, .02, .56), 'creme', bevel=.005)
    tube([(.2, .95, .82), (.34, 1.02, .5), (.5, 1.05, .1)], .035, 'gomme')


def y_fleche():
    """Couronne, cabine, flèche de 23 m vers +X et contre-flèche. Origine au bas de la couronne."""
    cyl((0, 0, .16), .98, .32, 'fonte', n=32)
    box((0, 0, .62), (1.7, 1.7, .62), 'safran', bevel=.05)
    box((1.0, 1.45, .55), (1.7, 1.25, 1.75), 'safran', bevel=.08, seg=3)
    box((1.88, 1.45, .75), (.06, 1.02, .95), 'verre', bevel=.01)
    box((1.05, 2.09, .82), (1.1, .05, .75), 'verre', bevel=.01)
    box((1.0, 1.45, 1.47), (1.95, 1.45, .09), 'fonte', bevel=.02)
    top = 1.95
    for y in (-.55, .55):
        poutre([(-7, y, .95), (21.4, y, .95)], .16, 'safran')
    poutre([(1.2, 0, top), (20.6, 0, top)], .15, 'safran')
    poutre([(20.6, 0, top), (21.4, .5, .95)], .10, 'safran')
    poutre([(20.6, 0, top), (21.4, -.5, .95)], .10, 'safran')
    for k in range(14):
        x = 1.2 + k * 1.4
        for s_ in (-1, 1):
            poutre([(x, s_ * .55, .95), (x + .7, 0, top), (x + 1.4, s_ * .55, .95)], .065, 'safran')
        poutre([(x, -.55, .95), (x, .55, .95)], .07, 'safran')
    for k in range(6):
        poutre([(-6.6 + k * 1.05, -.55, .95), (-6.6 + k * 1.05, .55, .95)], .08, 'safran')
    for x in (-.55, .55):
        for y in (-.5, .5):
            poutre([(x, y, .95), (0, 0, 5.2)], .12, 'safran')
    cyl((0, 0, 5.2), .16, .5, 'fonte', (math.pi / 2, 0, 0), n=16)
    poutre([(0, 0, 5.2), (13.5, 0, top)], .055, 'acier')
    poutre([(0, 0, 5.2), (6.5, 0, top)], .055, 'acier')
    for y in (-.4, .4):
        poutre([(0, 0, 5.2), (-6.6, y, 1.0)], .055, 'acier')
    for k in range(3):
        box((-6.3 + k * .72, 0, .35), (.62, 1.5, 1.7), 'beton', bevel=.04)
    cyl((-3.2, 0, 1.45), .38, 1.0, 'fonte', (math.pi / 2, 0, 0), n=22)
    box((-2.3, .05, 1.35), (.7, .8, .7), 'sarcelle', bevel=.05)
    box((19.5, 0, .72), (1.3, 1.25, .22), 'fonte', bevel=.03)
    for x in (19.05, 19.95):
        for y in (-.6, .6):
            cyl((x, y, .86), .14, .10, 'acier', (math.pi / 2, 0, 0), n=14)
    cyl((21.4, 0, 1.2), .09, .22, 'corail', n=12)


def y_moufle():
    """Crochet et palonnier, câbles de 1 m étirés par le jeu vers le haut. Origine au crochet."""
    box((0, 0, .80), (.62, .42, .62), 'safran', bevel=.06, seg=3)
    for y in (-.13, .13):
        cyl((0, y, .84), .24, .07, 'fonte', (math.pi / 2, 0, 0), n=22)
    tube([(0, 0, .5), (0, 0, .2), (.17, 0, .02), (.05, 0, -.16), (-.14, 0, -.06)], .055, 'fonte', n=10, taper=(1, 1.1, 1.2, 1, .5))
    poutre([(0, 0, .1), (-1.1, 0, -.95)], .035, 'acier')
    poutre([(0, 0, .1), (1.1, 0, -.95)], .035, 'acier')
    box((0, 0, -1.05), (2.4, .22, .24), 'corail', bevel=.03)
    for x in (-1.1, 1.1):
        ring((x, 0, -1.25), .09, .025, 'fonte', (math.pi / 2, 0, 0), n=14)


def y_cable():
    for x in (-.16, .16):
        cyl((x, 0, .5), .022, 1, 'acier', n=8, bevel=0)


def couple(w, bas=1.3, haut=16, r=3.4, dev=0., n=7):
    """Demi-couple d'une coque : fond plat, bouchain rond, muraille évasée de `dev`."""
    r = min(r, w * .8)
    P = [(0, bas), (max(w - r, .02) * .5, bas), (max(w - r, .03), bas)]
    P += [(w - r + r * math.sin(a), bas + r - r * math.cos(a)) for a in [(k + 1) / n * math.pi / 2 for k in range(n)]]
    return P + [(w + dev * t * t, bas + r + (haut - bas - r) * t) for t in (.2, .4, .6, .8, 1)]


def bordes(stations, mat='sarcelle', carene='corail', flot=6.2):
    """Tôles de coque entre stations (y, demi-couple) ; carène et œuvres mortes séparées à la flottaison."""
    for s_ in (-1, 1):
        for bas, m in ((True, carene), (False, mat)):
            V, F = [], []
            n = len(stations[0][1])
            for y, P in stations:
                V += [(s_ * x, y, z) for x, z in P]
            for i in range(len(stations) - 1):
                for k in range(n - 1):
                    q = (i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k)
                    if (sum(V[j][2] for j in q) / 4 < flot) == bas:
                        F.append(q if s_ > 0 else q[::-1])
            me = bpy.data.meshes.new('b')
            me.from_pydata(V, [], F)
            o = bpy.data.objects.new('b', me)
            bpy.context.collection.objects.link(o)
            C.only([o])
            e = o.modifiers.new('e', 'SOLIDIFY')
            e.thickness, e.offset = .09, 0
            bpy.ops.object.modifier_apply(modifier='e')
            put(o, m, 50)  # après l'épaisseur : le chant doit rester vif, sinon la jonction s'arrondit


def soudures(y, P, w=.05):
    for s_ in (-1, 1):
        for (x, z), (x2, z2) in zip(P[2:], P[3:]):
            poutre([(s_ * (x + .03), y, z), (s_ * (x2 + .03), y, z2)], w, 'rouille')


def tins(ys):
    for y in ys:
        for x in (-5.4, 0, 5.4):
            box((x, y, .42), (1.7, 1.1, .84), 'beton', bevel=.05)
            box((x, y, 1.05), (1.6, .8, .42), 'planche', bevel=.03)


def garde(y0, y1, x, z):
    n = max(1, round(abs(y1 - y0) / 2))
    for k in range(n + 1):
        box((x, y0 + (y1 - y0) * k / n, z + .55), (.06, .06, 1.1), 'creme', bevel=0)
    for h in (.55, 1.08):
        poutre([(x, y0, z + h), (x, y1, z + h)], .045, 'creme')


B = 9.6


def y_tranche():
    """12 m de coque bordée : tôles, cordons, hublots, pont, liston."""
    P = couple(B)
    bordes([(-6, P), (0, P), (6, P)])
    for y in (-5.98, -2, 2, 5.98):
        soudures(y, P)
    for s_ in (-1, 1):
        for z in (8.4, 11.6):
            box((s_ * (B + .03), 0, z), (.05, 12, .06), 'rouille', bevel=0)
        box((s_ * (B + .10), 0, 15.0), (.26, 12, .30), 'fonte', bevel=.05)
        for k in range(4):
            y = -4.5 + k * 3
            ring((s_ * (B + .06), y, 12.9), .30, .065, 'laiton', (0, math.pi / 2, 0), n=20)
            cyl((s_ * (B + .03), y, 12.9), .27, .08, 'verre', (0, math.pi / 2, 0), n=20, bevel=0)
        garde(-6, 6, s_ * (B - .2), 16)
        for k in range(5):
            box((s_ * (B + .06), -5.5 + k * 2.6, 6.2), (.03, 1.3, .10), 'creme', bevel=0)
    box((0, 0, 15.95), (2 * B - .2, 12, .14), 'planche', bevel=0)
    box((0, 0, 16.4), (6.4, 6.4, .9), 'blanc', bevel=.08)
    for k in range(5):
        box((0, -2.6 + k * 1.3, 16.92), (6.6, .5, .14), 'rouille', bevel=.02)
    tins((-4, 0, 4))


def y_membrures():
    """12 m encore en construction : quille, couples, serres, barrots, quelques tôles posées."""
    P = couple(B)
    for k in range(9):
        y = -5.6 + k * 1.4
        for s_ in (-1, 1):
            poutre([(s_ * x, y, z) for x, z in P[::2]], .24, 'rouille' if k % 3 else 'corail')
        if k % 2 == 0:
            for z in (7, 11.5, 15.9):
                box((0, y, z), (2 * B - .1, .18, .26), 'rouille', bevel=0)
    box((0, 0, 1.45), (.7, 12, .55), 'fonte', bevel=.04)
    for s_ in (-1, 1):
        for x, z in ((P[2][0], P[2][1] + .15), (B - .15, 6.2), (B - .15, 11.5), (B - .10, 15.8)):
            box((s_ * x, 0, z), (.20, 12, .22), 'rouille', bevel=0)
    for s_, y, z, m in ((1, -3.5, 6.6, 'sarcelle'), (1, 1.3, 6.6, 'corail'), (-1, -1.1, 6.6, 'corail'), (-1, 3.7, 9.4, 'sarcelle'), (1, -3.5, 9.4, 'sarcelle')):
        box((s_ * (B + .14), y, z), (.07, 4.7, 2.7), m, bevel=.01)
    box((-3.2, 2.2, 7.18), (5.6, 5, .08), 'planche', bevel=0)
    box((4.2, -2.6, 11.7), (6, 4.6, .08), 'planche', bevel=0)
    tins((-4, 0, 4))


def y_proue():
    """Étrave, 16 m vers +Y : muraille évasée, écubiers, ancre, nom peint."""
    S_ = []
    for t in (0, .18, .36, .52, .66, .78, .88, .95, 1):
        w = B * (1 - t ** 1.75) + .05
        S_.append((t * 13.2, couple(w, bas=1.3 + 4.2 * max(0, t - .55) ** 1.6, haut=16 + 2.6 * t ** 2, r=3.4 * (1 - .6 * t), dev=2.2 * t * (1 - t ** 5) + .1 * t)))
    tr = [(y + 2.8 * (y / 13.2) ** 3 * 0, P) for y, P in S_]
    bordes(tr)
    for i in (1, 3, 5):
        soudures(*tr[i])
    P = tr[-1][1]
    poutre([(0, 13.25, P[0][1]), (0, 13.45, 8), (0, 13.6, 18.7)], .34, 'fonte')
    V = []
    for y, Q in tr:
        V += [(-Q[-1][0], y, Q[-1][1] - .12), (Q[-1][0], y, Q[-1][1] - .12)]
    me = bpy.data.meshes.new('p')
    me.from_pydata(V, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(tr) - 1)])
    o = bpy.data.objects.new('p', me)
    bpy.context.collection.objects.link(o)
    C.only([o])
    put(o, 'planche')
    for s_ in (-1, 1):
        for (y, Q), (y2, Q2) in zip(tr, tr[1:]):
            poutre([(s_ * (Q[-1][0] + .04), y, Q[-1][1] + .02), (s_ * (Q2[-1][0] + .04), y2, Q2[-1][1] + .02)], .24, 'fonte')
            poutre([(s_ * Q[-1][0], y, Q[-1][1] + 1.08), (s_ * Q2[-1][0], y2, Q2[-1][1] + 1.08)], .05, 'creme')
            box((s_ * Q[-1][0], y, Q[-1][1] + .55), (.06, .06, 1.1), 'creme', bevel=0)
        x, y = tr[5][1][-3][0], tr[5][0]
        cyl((s_ * (x + .1), y, 13.4), .55, .5, 'fonte', (0, math.pi / 2, s_ * -.62), n=22)
        poutre([(s_ * (x + .55), y + .25, 13.4), (s_ * (x + .50), y + .25, 10.9)], .22, 'fonte')
        tube([(s_ * (x + .5), y - .75, 11.7), (s_ * (x + .55), y - .4, 11.0), (s_ * (x + .5), y + .25, 10.75), (s_ * (x + .35), y + .85, 11.0), (s_ * (x + .2), y + 1.15, 11.7)], .15, 'fonte', taper=(.5, 1, 1.3, 1, .5))
    cyl((0, 5, 16.9), .5, 1.5, 'fonte', (0, math.pi / 2, 0), n=20)
    for x in (-1.3, 1.3):
        cyl((x, 8, 17.2), .22, 1.0, 'fonte', n=16)
    tins((2, 6))


def y_poupe():
    """Arrière, 14 m vers -Y : voûte, tableau, hélice, gouvernail."""
    S_ = []
    for t in (0, .25, .45, .62, .78, .9, 1):
        S_.append((-t * 12.6, couple(B * (1 - .30 * t ** 2.2), bas=1.3 + 6.6 * t ** 1.7, haut=16 + .9 * t, r=3.4 + 1.2 * t)))
    bordes(S_)
    for i in (1, 3):
        soudures(*S_[i])
    P = S_[-1][1]
    V = [(x, -12.6, z) for x, z in P] + [(-x, -12.6, z) for x, z in P[::-1]]
    me = bpy.data.meshes.new('a')
    me.from_pydata(V, [], [tuple(range(len(V)))])
    o = bpy.data.objects.new('a', me)
    bpy.context.collection.objects.link(o)
    C.only([o])
    put(o, 'sarcelle')
    text('LA CIOTAT', (0, -12.68, 13.2), 1.5, 'creme', (math.pi / 2, 0, 0), .03)
    box((0, -6.3, 16.1), (2 * B * .88, 12.6, .14), 'planche', bevel=0)
    for s_ in (-1, 1):
        garde(0, -12.4, s_ * (B * .74), 16.2)
        poutre([(s_ * (y[1][-1][0] + .08), y[0], y[1][-1][1] - .9) for y in S_], .26, 'fonte')
    poutre([(-B * .7, -12.5, 17.9), (B * .7, -12.5, 17.9)], .05, 'creme')
    box((0, -11.4, 4.4), (.36, 2.2, 5.2), 'corail', bevel=.12, seg=3)
    cyl((0, -7.4, 4.2), .42, 4.6, 'fonte', (math.pi / 2, 0, 0), n=20)
    ball((0, -9.7, 4.2), (1.0, 1.5, 1.0), 'laiton')
    for k in range(4):
        a = k * math.pi / 2 + .4
        ball((math.cos(a) * 1.35, -9.6, 4.2 + math.sin(a) * 1.35), (2.1, .16, 1.15), 'laiton', (0, -a, 0)).rotation_euler = (.42 * math.sin(a), -a, .42 * math.cos(a))
    tins((-2,))


def y_chateau():
    """Passerelle, 18 x 12 m : trois ponts, sabords, ailerons, mât radar et cheminée. Origine au pont."""
    for k, (w, d, z) in enumerate(((12.6, 15.5, 1.5), (11.2, 12.5, 4.4), (10, 8.5, 7.2))):
        box((0, -k * .7, z), (w, d, 2.9), 'blanc', bevel=.14, seg=3)
        box((0, -k * .7, z + 1.48), (w + .9, d + .9, .14), 'fonte', bevel=.03)
        for s_ in (-1, 1):
            garde(-d / 2 - k * .7, d / 2 - k * .7, s_ * (w / 2 + .38), z + 1.5)
            if k < 2:
                for j in range(int(d // 2.3)):
                    y = -d / 2 + 1.5 - k * .7 + j * 2.3
                    ring((s_ * (w / 2 + .02), y, z + .25), .32, .06, 'laiton', (0, math.pi / 2, 0), n=16)
                    cyl((s_ * (w / 2), y, z + .25), .29, .07, 'verre', (0, math.pi / 2, 0), n=16, bevel=0)
    for j in range(7):
        box((-4.05 + j * 1.35, 2.87, 7.55), (1.1, .08, 1.05), 'verre', bevel=.02)
    for s_ in (-1, 1):
        for j in range(3):
            box((s_ * 5.02, 1.6 - j * 1.7, 7.55), (.08, 1.3, 1.05), 'verre', bevel=.02)
        box((s_ * 6.6, 1.6, 6.0), (3.4, 2.2, .16), 'fonte', bevel=.03)
        garde(.5, 2.7, s_ * 8.25, 6.05)
    cyl((0, -5.2, 11.0), 1.55, 5.2, 'corail', (.12, 0, 0), n=32, r2=1.35)
    cyl((0, -5.45, 13.0), 1.52, .8, 'fonte', (.12, 0, 0), n=32, r2=1.48)
    poutre([(0, .6, 8.7), (0, .6, 18.4)], .34, 'creme')
    for s_ in (-1, 1):
        poutre([(s_ * 1.4, -.8, 8.7), (0, .6, 14)], .12, 'creme')
    box((0, .6, 13.2), (4.6, .16, .16), 'creme', bevel=0)
    box((0, .9, 15.4), (3.2, .22, .42), 'blanc', bevel=.05)
    cyl((0, .9, 15.1), .24, .5, 'fonte', n=14)
    ball((1.9, .6, 13.7), (.8, .8, .9), 'blanc')


def y_echafaud():
    """6 m d'échafaudage, 1,2 m de large, quatre planchers. Origine au sol, le long de Y."""
    for y in (-3, 0, 3):
        for x in (-.55, .55):
            cyl((x, y, 7), .045, 14, 'acier', n=8, bevel=0)
            box((x, y, .04), (.26, .26, .08), 'planche', bevel=0)
        for k in range(4):
            poutre([(-.55, y, 3 + k * 3.4), (.55, y, 3 + k * 3.4)], .06, 'acier')
    for k in range(4):
        z = 3 + k * 3.4
        for j in range(3):
            box((-.36 + j * .36, 0, z + .06), (.33, 6.1, .05), 'planche', bevel=.006)
        for h in (.5, 1.0):
            poutre([(.55, -3, z + h), (.55, 3, z + h)], .045, 'acier')
        y = 3 if k % 2 else -3
        poutre([(.55, y, z - 3 if k else .1), (.55, y - math.copysign(3, y), z)], .045, 'acier')
        for x in (-.16, .16):
            poutre([(x, -math.copysign(1.2, y), z - 3.1 if k else .1), (x, -math.copysign(2.4, y), z)], .045, 'safran')
    box((-.05, 1.2, 8.1), (.03, 2.8, 2.6), 'bache_b', bevel=0)


# Bâtiments de pourtour et gros œuvre communs à toutes les zones. Avant vers +Y, origine au sol.
def croisee(x, y, z, w, h, cols=3, rows=2, rot=0, cadre='fonte'):
    """Châssis vitré à petits bois ; rot=1 pour un mur latéral."""
    f = lambda u, v, a, b, d, m: box((x, y + u, z + v) if rot else (x + u, y, z + v), (d, a, b) if rot else (a, d, b), m, bevel=0)
    f(0, 0, w, h, .05, 'vitre')
    for k in range(cols + 1):
        f(-w / 2 + w * k / cols, 0, .06, h + .06, .12, cadre)
    for k in range(rows + 1):
        f(0, -h / 2 + h * k / rows, w, .06, .12, cadre)
    f(0, -h / 2 - .07, w + .24, .09, .26, 'calcaire')


def toit(P, L, mat, ep=.09):
    """Pan de toit : du bas (x, z) au haut (x, z), sur la profondeur L."""
    (x0, z0), (x1, z1) = P
    box(((x0 + x1) / 2, 0, (z0 + z1) / 2), (math.hypot(x1 - x0, z1 - z0), L, ep), mat, (0, -math.atan2(z1 - z0, x1 - x0), 0), bevel=0)


def z_atelier():
    """Atelier à sheds, 10 x 10 x 4,6 m : soubassement, bardage, verrières, portail coulissant."""
    box((0, 0, .55), (9.8, 9.8, 1.1), 'brique', bevel=.03)
    box((0, 0, 2.3), (9.6, 9.6, 2.5), 'tole', bevel=0)
    for x in (-4.82, -1.6, 1.6, 4.82):
        for y in (-4.82, 4.82):
            box((x, y, 1.8), (.20, .20, 3.6), 'rouille', bevel=.02)
    for k in range(3):
        x = -4.9 + k * 3.27
        toit(((x, 3.55), (x + 2.95, 4.52)), 9.95, 'tole')
        box((x + 3.05, 0, 4.02), (.06, 9.5, .85), 'vitre', bevel=0)
        for j in range(8):
            box((x + 3.07, -4.75 + j * 1.357, 4.02), (.12, .07, .92), 'fonte', bevel=0)
        for y in (-4.8, 4.8):
            me = bpy.data.meshes.new('s')
            me.from_pydata([(x, y, 3.5), (x + 3.05, y, 3.5), (x + 3.05, y, 4.46)], [], [(0, 1, 2)])
            o = bpy.data.objects.new('s', me)
            bpy.context.collection.objects.link(o)
            o.modifiers.new('e', 'SOLIDIFY').thickness = .08
            C.only([o])
            bpy.ops.object.modifier_apply(modifier='e')
            put(o, 'tole')
    box((-1.9, 4.95, 1.5), (3.1, .10, 2.9), 'sarcelle', bevel=.02)
    for x in (-3.3, -1.9, -.5):
        box((x, 5.01, 1.5), (.10, .05, 2.9), 'fonte', bevel=0)
    box((-.9, 4.98, 3.03), (6.2, .12, .12), 'fonte', bevel=.02)
    box((-2.0, 4.88, .02), (3.4, .5, .04), 'beton', bevel=0)
    croisee(2.9, 4.88, 2.15, 2.6, 1.3, 4, 2)
    for y in (-2.6, 2.2):
        for s_ in (-1, 1):
            croisee(s_ * 4.86, y, 2.2, 2.6, 1.2, 4, 2, 1)
    croisee(1.8, -4.88, 2.2, 2.6, 1.2, 4, 2)
    box((-2.4, -4.95, 1.3), (1.1, .10, 2.3), 'rouille', bevel=.02)
    tube([(4.98, 4.98, 3.5), (4.98, 4.98, 1.8), (4.98, 4.98, .1)], .055, 'fonte')
    tube([(-1.9, 4.95, 3.25), (-1.9, 5.25, 3.42), (-1.9, 5.45, 3.28)], .025, 'fonte')
    cyl((-1.9, 5.45, 3.2), .16, .12, 'email', n=14, r2=.05)


def z_abri():
    """Hangar de tôle à deux pans, 7 x 6,5 x 4,4 m, rideau mi-levé."""
    box((0, 0, .08), (6.9, 6.4, .16), 'beton', bevel=0)
    for s_ in (-1, 1):
        box((s_ * 3.35, 0, 1.65), (.10, 6.3, 3.1), 'tole', bevel=0)
        toit(((s_ * 3.5, 3.12), (0, 4.34)), 6.5, 'tole')
        box((s_ * 2.55, 3.12, 1.65), (1.6, .10, 3.1), 'tole', bevel=0)
        for y in (-3.12, 0, 3.12):
            box((s_ * 3.42, y, 1.6), (.16, .16, 3.2), 'rouille', bevel=.015)
        croisee(s_ * 3.40, -1.5, 2.1, 1.8, .9, 3, 1, 1)
    box((0, -3.12, 1.65), (6.7, .10, 3.1), 'tole', bevel=0)
    for y in (-3.1, 3.1):
        me = bpy.data.meshes.new('p')
        me.from_pydata([(-3.4, y, 3.12), (3.4, y, 3.12), (0, y, 4.30)], [], [(0, 1, 2)])
        o = bpy.data.objects.new('p', me)
        bpy.context.collection.objects.link(o)
        o.modifiers.new('e', 'SOLIDIFY').thickness = .08
        C.only([o])
        bpy.ops.object.modifier_apply(modifier='e')
        put(o, 'planche')
    for k in range(6):
        box((0, 3.10, 1.55 + k * .27), (3.5, .05, .25), 'safran', bevel=.02)
    box((0, 2.95, .78), (3.5, .03, 1.5), 'gomme', bevel=0)
    box((0, 3.20, 3.1), (3.9, .34, .34), 'rouille', bevel=.04)
    cyl((0, 0, 4.36), .28, .36, 'rouille', n=16)
    cyl((0, 0, 4.36), .20, .08, 'fonte', n=16)


def z_maison():
    """Maison de faubourg, 7 x 5,5 x 5,6 m : enduit, volets, tuiles, chaînes d'angle."""
    box((0, 0, 2.3), (6.8, 5.3, 4.6), 'calcaire', bevel=.02)
    box((0, 0, .25), (6.95, 5.45, .5), 'beton', bevel=.03)
    for s_ in (-1, 1):
        o = box((0, s_ * 1.42, 5.03), (7.1, 3.02, .13), 'tuile', (s_ * -.30, 0, 0), bevel=0)
        box((0, s_ * 2.78, 4.55), (7.0, .16, .14), 'terre', bevel=.03)
        for z in range(8):
            for x in (-3.42, 3.42):
                box((x, s_ * 2.67, .8 + z * .48), (.30 if z % 2 else .20, .12, .34), 'calcaire', bevel=.03)
        me = bpy.data.meshes.new('p')
        me.from_pydata([(s_ * 3.36, -2.6, 4.55), (s_ * 3.36, 2.6, 4.55), (s_ * 3.36, 0, 5.36)], [], [(0, 1, 2)])
        o = bpy.data.objects.new('p', me)
        bpy.context.collection.objects.link(o)
        o.modifiers.new('e', 'SOLIDIFY').thickness = .08
        C.only([o])
        bpy.ops.object.modifier_apply(modifier='e')
        put(o, 'calcaire')
    cyl((0, 0, 5.47), .11, 7.1, 'terre', FLANC, n=12)
    box((2.2, -.9, 5.2), (.55, .7, .8), 'brique', bevel=.02)
    for s_ in (-1, 1):
        for x in (-2.1, 0, 2.1):
            for z in ((3.4,) if x == 0 and s_ > 0 else (1.55, 3.4)):
                croisee(x, s_ * 2.67, z, .85, 1.25, 2, 3, 0, 'creme')
                if (x, z) != (2.1, 3.4):
                    for e in (-1, 1):
                        box((x + e * .72, s_ * 2.72, z), (.46, .05, 1.32), 'sarcelle', bevel=.012)
                        for k in (-.4, .4):
                            box((x + e * .72, s_ * 2.76, z + k), (.44, .03, .06), 'sarcelle', bevel=0)
    for s_ in (-1, 1):
        croisee(s_ * 3.42, .7, 3.4, .75, 1.1, 2, 2, 1, 'creme')
    box((0, 2.69, 1.45), (1.05, .10, 2.15), 'planche', bevel=.02)
    box((0, 2.70, 2.62), (1.45, .16, .18), 'calcaire', bevel=.03)
    box((0, 2.95, .28), (1.4, .6, .16), 'calcaire', bevel=.03)
    tube([(3.3, 2.82, 4.5), (3.3, 2.78, 2.4), (3.3, 2.78, .1)], .05, 'fonte')


def z_immeuble():
    """Immeuble de ville, 11 x 9 m, 11 m : commerce muré, trois étages, persiennes, corniche et toit de tuiles bas."""
    box((0, 0, 5.1), (10.8, 8.8, 10.2), 'calcaire', bevel=0)
    box((0, 0, 1.45), (10.95, 8.95, 2.9), 'beton', bevel=0)
    box((0, 0, 2.95), (11.1, 9.1, .20), 'calcaire', bevel=0)
    for z in (5.35, 7.75):
        box((0, 0, z), (10.95, 8.95, .12), 'calcaire', bevel=0)
    for k, (d, h) in enumerate(((.12, .16), (.26, .14), (.40, .12))):
        box((0, 0, 9.98 + k * .14), (10.85 + d, 8.85 + d, h), 'calcaire', bevel=0)
    for s_ in (-1, 1):
        box((0, s_ * 2.28, 10.72), (11.3, 4.68, .12), 'tuile', (s_ * -.15, 0, 0), bevel=0)
        me = bpy.data.meshes.new('p')
        me.from_pydata([(s_ * 5.38, -4.4, 10.3), (s_ * 5.38, 4.4, 10.3), (s_ * 5.38, 0, 11.0)], [], [(0, 1, 2)])
        o = bpy.data.objects.new('p', me)
        bpy.context.collection.objects.link(o)
        o.modifiers.new('e', 'SOLIDIFY').thickness = .08
        C.only([o])
        bpy.ops.object.modifier_apply(modifier='e')
        put(o, 'calcaire')
    cyl((0, 0, 11.08), .11, 11.3, 'terre', FLANC, n=12)
    for x, y in ((3.2, 1.2), (-3.6, -1.4)):
        box((x, y, 11.1), (1.3, .6, 1.3), 'brique', bevel=0)
        for k in (-.4, 0, .4):
            cyl((x + k, y, 11.9), .11, .4, 'terre', n=10)
    for s_ in (-1, 1):
        for i, x in enumerate((-3.9, -1.3, 1.3, 3.9)):
            for r, z in enumerate((4.15, 6.55, 8.85)):
                croisee(x, s_ * 4.42, z, .95, 1.55, 2, 3, 0, 'creme')
                box((x, s_ * 4.47, z - .86), (1.3, .20, .10), 'calcaire', bevel=0)
                if (i + r * 2 + (s_ > 0)) % 5:
                    for e in (-1, 1):
                        box((x + e * .82, s_ * 4.47, z), (.52, .05, 1.62), 'sarcelle', bevel=0)
                else:  # persiennes fermées
                    box((x, s_ * 4.50, z), (1.04, .05, 1.62), 'sarcelle', bevel=0)
        for x in (-3.6, 3.6):
            box((x, s_ * 4.50, 1.35), (2.5, .07, 2.1), 'tole', bevel=0)
            box((x, s_ * 4.56, 2.55), (2.8, .18, .22), 'planche', bevel=0)
        box((0, s_ * 4.50, 1.15), (1.25, .10, 2.3), 'planche', bevel=0)
        tube([(5.2, s_ * 4.52, 10.0), (5.2, s_ * 4.52, 5), (5.2, s_ * 4.52, .1)], .06, 'fonte')
        for y in (-2.4, .1, 2.6):
            for z in (4.15, 6.55, 8.85):
                croisee(s_ * 5.42, y, z, .85, 1.45, 2, 3, 1, 'creme')
    # Balcons filants au premier.
    for s_ in (-1, 1):
        box((0, s_ * 4.85, 3.12), (6.6, .95, .12), 'calcaire', bevel=0)
        for z in (3.62, 4.05):
            box((0, s_ * 5.28, z), (6.5, .04, .04), 'fonte', bevel=0)
        for k in range(23):
            box((-3.2 + k * .29, s_ * 5.28, 3.62), (.025, .025, .88), 'fonte', bevel=0)


def z_tour():
    """Barre d'après-guerre, 11 x 9 m, 19 m : ossature de béton, loggias, vitrages en partie murés, édicule et antennes."""
    box((0, 0, 9.1), (10.4, 8.3, 18.2), 'beton', bevel=0)
    for x in (-5.3, -1.77, 1.77, 5.3):
        for s_ in (-1, 1):
            box((x, s_ * 4.28, 9.2), (.34, .42, 18.4), 'beton', bevel=0)
    for r in range(8):
        z = 2.75 + r * 2.2
        box((0, 0, z), (10.95, 9.0, .22), 'beton', bevel=0)
        if r == 7:
            break
        for s_ in (-1, 1):
            for c, x in enumerate((-3.53, 0, 3.53)):
                h = (r * 3 + c * 5 + (s_ > 0) * 2) % 11
                if h == 3:
                    box((x, s_ * 4.18, z + 1.1), (3.1, .08, 1.9), 'brique', bevel=0)
                elif h == 7:
                    box((x, s_ * 4.2, z + 1.1), (3.1, .06, 1.9), 'tole', bevel=0)
                else:
                    croisee(x - .72, s_ * 4.17, z + 1.2, 1.25, 1.45, 2, 1, 0, 'creme')
                    croisee(x + .72, s_ * 4.17, z + 1.2, 1.25, 1.45, 2, 1, 0, 'creme')
                box((x, s_ * 4.42, z + .52), (3.16, .06, .78), ('email', 'email_j', 'blanc')[(r + c) % 3] if h % 2 else 'blanc', bevel=0)
                if h == 5:
                    box((x + .9, s_ * 4.42, z + 1.25), (.75, .4, .5), 'blanc', bevel=0)
                if h == 9:
                    box((x, s_ * 4.46, z + 1.35), (2.6, .03, 1.0), 'bache_r', (.10 * s_, 0, 0), bevel=0)
            for y in (-2.0, 1.6):
                croisee(s_ * 5.22, y, z + 1.2, .9, 1.1, 1, 2, 1, 'creme')
    for s_ in (-1, 1):
        for x in (-3.53, 3.53):
            box((x, s_ * 4.2, 1.35), (3.0, .08, 2.5), 'tole', bevel=0)
        box((0, s_ * 4.2, 1.25), (1.8, .1, 2.4), 'fonte', bevel=0)
        box((0, s_ * 4.7, 2.62), (3.4, 1.3, .16), 'beton', bevel=0)
        box((0, s_ * 4.42, 18.62), (10.95, .16, .7), 'beton', bevel=0)
        box((s_ * 5.42, 0, 18.62), (.16, 9.0, .7), 'beton', bevel=0)
    box((1.4, -.4, 19.3), (3.4, 3.0, 2.2), 'beton', bevel=0)
    box((1.4, -.4, 20.45), (3.7, 3.3, .14), 'fonte', bevel=0)
    cyl((-2.6, .8, 19.1), .95, 1.7, 'rouille', n=20)
    for x, y, h in ((-4.2, -2.6, 3.2), (.4, .4, 4.2), (3.9, 2.4, 2.4)):
        cyl((x, y, 18.4 + h / 2), .035, h, 'fonte', n=8)
        for k in range(4):
            box((x, y, 18.2 + h - k * .22), (1.0 - k * .16, .025, .025), 'fonte', bevel=0)
    tube([(-1.77, 4.55, 18.3), (-1.77, 4.55, 9), (-1.77, 4.55, .1)], .07, 'fonte')


def z_chaufferie():
    """Chaufferie de brique, 7 x 5 x 5,6 m, conduite et cheminée de 9 m à droite."""
    box((0, 0, 2.55), (6.9, 4.9, 5.1), 'brique', bevel=.02)
    box((0, 0, .3), (7.05, 5.05, .6), 'beton', bevel=.04)
    box((0, 0, 5.16), (7.2, 5.2, .20), 'calcaire', bevel=.04)
    box((0, 0, 5.36), (6.7, 4.7, .28), 'fonte', bevel=.02)
    for s_ in (-1, 1):
        for x in (-2.4, 0, 2.4):
            if x == 0 and s_ > 0:
                continue
            croisee(x, s_ * 2.47, 3.0, 1.35, 2.5, 3, 5)
            cyl((x, s_ * 2.44, 4.25), .68, .12, 'vitre', FACE, n=24, bevel=0)
            ring((x, s_ * 2.47, 4.25), .72, .06, 'calcaire', FACE, n=26)
        for x in (-3.42, -1.2, 1.2, 3.42):
            box((x, s_ * 2.50, 2.7), (.34, .20, 4.8), 'brique', bevel=.02)
    for s_ in (-1, 1):
        box((s_ * .62, 2.50, 1.55), (1.2, .10, 2.5), 'rouille', bevel=.02)
        for k in (.7, 1.5, 2.3):
            box((s_ * .62, 2.56, k), (1.14, .04, .08), 'fonte', bevel=0)
    text('CHAUFFERIE', (0, 2.53, 3.35), .34, 'creme', (math.pi / 2, 0, math.pi), .02)
    cyl((4.1, 0, .5), .82, 1.0, 'beton', n=8)
    cyl((4.1, 0, 4.7), .66, 8.2, 'brique', n=20, r2=.46, bevel=0)
    for z, r in ((1.3, .69), (4.6, .585), (7.9, .50), (8.75, .50)):
        cyl((4.1, 0, z), r + .04, .14, 'fonte', n=20)
    tube([(2.6, 0, 5.4), (2.7, 0, 5.95), (3.3, 0, 6.05), (4.0, 0, 6.05)], .26, 'rouille', n=16)
    for k in range(9):
        tube([(4.1 - .16, .60 - k * .018, 1.6 + k * .7), (4.1, .70 - k * .018, 1.6 + k * .7), (4.1 + .16, .60 - k * .018, 1.6 + k * .7)], .016, 'fonte', n=6)


def z_gardecorps():
    """2 m de garde-corps : lisses, plinthe, grillage soudé."""
    for x in (-.97, .97):
        box((x, 0, .56), (.055, .055, 1.12), 'safran', bevel=.006)
        box((x, 0, .015), (.16, .14, .03), 'fonte', bevel=0)
    for z in (.58, 1.10):
        cyl((0, 0, z), .026, 2, 'safran', FLANC, n=10, bevel=0)
    box((0, 0, .10), (1.95, .02, .16), 'safran', bevel=0)
    for k in range(9):
        box((-.8 + k * .2, 0, .38), (.012, .012, .42), 'acier', bevel=0)
    for z in (.28, .43):
        box((0, 0, z), (1.9, .012, .012), 'acier', bevel=0)


def z_rampe():
    """Limon et rampe : 13 m de long vers +Y, 3,4 m de montée."""
    L, H = 13, 3.4
    poutre([(0, -L / 2, .10), (0, L / 2, H + .10)], .10, 'fonte')
    poutre([(0, -L / 2, -.06), (0, L / 2, H - .06)], .10, 'fonte')
    for h in (.58, 1.08):
        poutre([(0, -L / 2, h + .1), (0, L / 2, H + h + .1)], .045, 'safran')
    for k in range(11):
        t = (k + .02) / 10.04
        box((0, -L / 2 + L * t, H * t + .60), (.05, .05, 1.12), 'safran', bevel=0)


def z_potence():
    """Potence de levage : mât de 4,4 m, bras de 5 m, palan."""
    cyl((0, 0, .06), .34, .12, 'fonte', n=20)
    cyl((0, 0, 2.2), .11, 4.4, 'safran', n=16)
    box((0, 0, 4.25), (5, .14, .24), 'safran', bevel=.02)
    for s_ in (-1, 1):
        poutre([(0, 0, 3.0), (s_ * 1.7, 0, 4.15)], .09, 'safran')
        box((s_ * 2.48, 0, 4.25), (.06, .24, .34), 'corail', bevel=.01)
    box((1.9, 0, 3.92), (.42, .30, .36), 'sarcelle', bevel=.05)
    for y in (-.05, .05):
        cyl((1.9, y, 2.95), .014, 1.7, 'acier', n=6, bevel=0)
    tube([(1.9, 0, 2.15), (1.9, 0, 1.98), (2.0, 0, 1.88), (1.92, 0, 1.78), (1.82, 0, 1.84)], .032, 'fonte', n=8)


def z_mur(tole=True):
    """4 m de mur de salle ouverte, 3,3 m de haut : soubassement, poteaux, bandeau vitré, chemin de câbles à l'intérieur."""
    box((0, 0, .5), (3.98, .26, 1.0), 'brique' if tole else 'beton', bevel=.015)
    box((0, 0, 1.03), (4, .34, .07), 'calcaire', bevel=.012)
    box((0, 0, 1.56), (3.96, .12 if tole else .22, 1.0), 'tole' if tole else 'calcaire', bevel=0)
    box((0, 0, 3.06), (3.96, .14 if tole else .24, .44), 'tole' if tole else 'calcaire', bevel=0)
    croisee(0, 0, 2.45, 3.7, .78, 6, 1, 0, 'fonte' if tole else 'planche')
    for x in (-1.93, 1.93):
        box((x, 0, 1.65), (.14, .30, 3.3), 'rouille' if tole else 'planche', bevel=.015)
        for z in (.18, 3.1):
            box((x, .16, z), (.24, .03, .22), 'fonte', bevel=0)
    box((0, 0, 3.24), (4, .30, .12), 'rouille' if tole else 'planche', bevel=.015)
    if tole:
        box((0, -.13, 1.9), (3.9, .10, .05), 'acier', bevel=0)
        for k in range(3):
            cyl((0, -.13, 1.94 + k * .03), .016, 3.9, 'gomme', FLANC, n=6, bevel=0)
        box((1.2, -.13, 1.45), (.34, .14, .46), 'olive', bevel=.02)
    else:
        for x in (-1.2, .5):
            box((x, -.15, 1.55), (.62, .04, .46), 'bois', bevel=.01)
            box((x, -.175, 1.55), (.50, .01, .34), 'papier', bevel=0)


def z_mur_b():
    z_mur(False)


def z_toit():
    """4 x 4 m de couverture : tôle, solives et rive. Origine au milieu de l'épaisseur."""
    box((0, 0, .06), (4, 4, .09), 'tole', bevel=0)
    for k in range(4):
        box((-1.5 + k, 0, -.07), (.09, 4, .16), 'planche', bevel=0)
    for s_ in (-1, 1):
        box((0, s_ * 1.96, -.04), (4, .08, .24), 'rouille', bevel=0)


def z_fresque(b=False):
    """Palissade de récupération, 3 x 2,4 m, peinte par les habitants. Dessins propres au jeu."""
    for x in (-1.42, 0, 1.42):
        box((x, -.10, 1.2), (.12, .12, 2.4), 'planche', bevel=.01)
    for k in range(10):
        box((-1.35 + k * .30, 0, 1.28 + .03 * ((k * 7) % 3 - 1)), (.285, .05, 2.16), 'bois' if k % 4 else 'planche', (0, 0, 0), bevel=.008)
    for z in (.55, 2.0):
        box((0, -.045, z), (2.95, .05, .14), 'planche', bevel=.008)
    y = .034
    if b:  # pin parasol et goutte : l'eau partagée
        tube([(-.75, y, .45), (-.70, y, .95), (-.78, y, 1.45)], .05, 'corail', n=6)
        for x, z, w in ((-.75, 1.60, 1.25), (-.95, 1.80, .75), (-.50, 1.84, .80)):
            ball((x, y, z), (w, .03, .32), 'email', n=20)
        cyl((.62, y, 1.20), .30, .02, 'bache_b', FACE, n=28, bevel=0)
        cyl((.62, y, 1.60), .235, .02, 'bache_b', (0, 0, 0), n=3, bevel=0).scale = (1, .05, 1)
        poutre([(.40, y, 1.34), (.62, y, 1.86), (.84, y, 1.34)], .05, 'bache_b')
        text("L'EAU EST A TOUS", (0, y, .60), .30, 'craie', depth=.006)
    else:  # soleil et vagues
        cyl((.55, y, 1.62), .30, .02, 'safran', FACE, n=30, bevel=0)
        for k in range(9):
            a = k * math.pi / 8
            box((.55 + math.cos(a) * .47, y, 1.62 + math.sin(a) * .47), (.20, .02, .05), 'safran', (0, -a, 0), bevel=0)
        for j, m in enumerate(('sarcelle', 'bache_b', 'sarcelle')):
            tube([(-1.35 + k * .30, y, 1.24 - j * .13 + (.05 if k % 2 else -.05)) for k in range(10)], .035, m, n=6)
        text('LE VENT RESTE', (0, y, .58), .34, 'craie', depth=.006)


def z_fresque_b():
    z_fresque(True)


def z_etabli():
    """Établi de 3,6 m : plateau de madriers, tiroirs, étau, râtelier garni et lampe d'atelier."""
    for k in range(5):
        box((0, -.56 + k * .28, .96), (3.6, .272, .09), 'bois' if k % 2 else 'planche', bevel=.010)
    for x in (-1.66, 1.66):
        for y in (-.60, .60):
            box((x, y, .455), (.09, .09, .91), 'olive', bevel=.012)
        box((x, 0, .16), (.06, 1.16, .06), 'olive', bevel=.008)
    for y in (-.60, .60):
        box((0, y, .87), (3.3, .05, .09), 'olive', bevel=.008)
    box((-.55, 0, .20), (2.1, 1.1, .035), 'tole', bevel=0)
    for x, w, h, m in ((-1.25, .52, .34, 'bois'), (-.62, .46, .26, 'sarcelle'), (.05, .56, .38, 'planche')):
        box((x, .05, .22 + h / 2), (w, .60, h), m, bevel=.015)
    box((1.12, .05, .47), (.86, 1.05, .74), 'sarcelle', bevel=.018)
    for k in range(3):
        box((1.12, .585, .24 + k * .235), (.78, .03, .205), 'sarcelle', bevel=.010)
        tube([(.98, .60, .27 + k * .235), (.98, .635, .27 + k * .235), (1.26, .635, .27 + k * .235), (1.26, .60, .27 + k * .235)], .010, 'chrome', n=6)
    box((.35, .52, 1.06), (.24, .26, .11), 'fonte', bevel=.02)  # étau
    for y in (.50, .72):
        box((.35, y, 1.17), (.26, .07, .15), 'fonte', bevel=.015)
    cyl((.35, .82, 1.13), .022, .30, 'chrome', FACE, n=12)
    cyl((.35, .95, 1.13), .010, .26, 'chrome', FLANC, n=8, bevel=0)
    box((0, -.62, 1.86), (3.45, .04, 1.55), 'sarcelle', bevel=.010)  # râtelier
    for z in (1.08, 2.64):
        box((0, -.62, z), (3.5, .08, .06), 'olive', bevel=.010)
    for x in (-1.72, 1.72):
        box((x, -.62, 1.80), (.07, .08, 1.70), 'olive', bevel=.010)
    y = -.585
    for i in range(6):
        x, h = -1.52 + i * .15, .52 - i * .05
        box((x, y, 2.45 - h / 2), (.038, .016, h), 'chrome', bevel=.005)
        for z in (2.45, 2.45 - h):
            ring((x, y, z), .036, .013, 'chrome', FACE, n=12)
    for i, m in enumerate(('acier', 'gomme', 'fonte')):
        x = -.40 + i * .30
        cyl((x, y, 2.12), .018, .56, 'bois', n=10, bevel=0)
        cyl((x, y, 2.42), .040, .20, m, FLANC, n=12)
    box((.95, y, 2.34), (.50, .010, .13), 'chrome', (0, -.15, 0), bevel=.002)
    box((.66, y, 2.39), (.14, .035, .17), 'bois', (0, -.15, 0), bevel=.025)
    ring((1.42, y, 2.24), .20, .026, 'corail', FACE)
    ring((1.42, y + .03, 2.24), .17, .026, 'corail', FACE)
    box((-.75, -.50, 1.62), (1.7, .22, .035), 'planche', bevel=.006)
    for k in range(8):
        cyl((-1.48 + k * .21, -.50, 1.71), .055, .15, ('email_j', 'chrome', 'corail', 'sarcelle')[k % 4], n=14, bevel=.006)
    tube([(.85, -.60, 1.75), (.85, -.42, 2.02), (.85, -.10, 1.94)], .014, 'fonte', n=6)
    cyl((.85, -.06, 1.86), .13, .13, 'olive', r2=.05, n=20)


def z_lot(b=False):
    """Rangée de denrées et de pièces pour une tablette de 1,3 m."""
    if b:
        for k in range(5):
            cyl((-.55 + k * .17, .02 * (-1) ** k, .13), .070, .26, ('terre', 'calcaire', 'email')[k % 3], n=14)
            cyl((-.55 + k * .17, .02 * (-1) ** k, .275), .055, .03, 'planche', n=12)
        box((.42, 0, .12), (.40, .40, .24), 'bois', bevel=.012)
        for k in range(4):
            box((.42, 0, .265 + k * .012), (.34 - k * .02, .32, .012), 'papier', bevel=0)
        return
    box((-.44, 0, .15), (.42, .42, .30), 'planche', bevel=.012)
    box((-.44, .215, .16), (.20, .01, .12), 'papier', bevel=0)
    for k in range(6):
        cyl((-.10 + (k % 3) * .125, -.08 + (k // 3) * .16, .09), .055, .18, ('corail', 'chrome', 'email_j')[(k * 2 + k // 3) % 3], n=14, bevel=.006)
    for k in range(3):
        box((.46, 0, .04 + k * .075), (.32, .36, .07), ('drap', 'bache_b', 'corail')[k], bevel=.025)


def z_lot_b():
    z_lot(True)


def etendard(mat, bord):
    """Hampe de 4,4 m, traverse et étoffe à deux pointes ; le motif se lit des deux côtés."""
    cyl((0, -.09, 2.2), .036, 4.4, 'planche', n=12)
    ball((0, -.09, 4.44), (.11, .11, .13), 'laiton', n=14)
    for a in range(4):
        box((math.cos(a * math.pi / 2) * .16, -.09 + math.sin(a * math.pi / 2) * .16, .09), (.26 if a % 2 == 0 else .07, .07 if a % 2 == 0 else .26, .14), 'fonte', bevel=.012)
    cyl((0, 0, 4.06), .022, 1.42, 'planche', FLANC, n=10)
    for x in (-.71, .71):
        ball((x, 0, 4.06), (.07, .07, .07), 'laiton', n=10)
    ring((0, -.06, 4.06), .062, .012, 'corde', (0, 0, 0), n=14)
    for w, h, y, m in ((1.30, 2.62, 0, bord), (1.18, 2.50, .012, mat), (1.18, 2.50, -.012, mat)):
        V, F, nx, nz = [], [], 12, 16
        for j in range(nz + 1):
            for i in range(nx + 1):
                u, v = i / nx - .5, j / nz
                V.append((u * w, y + math.sin(u * 9 + 1) * .022 * v + .012 * math.sin(v * 6), 4.02 - v * h + (v ** 6) * .34 * (1 - abs(2 * u))))
        for j in range(nz):
            for i in range(nx):
                a = j * (nx + 1) + i
                F.append((a, a + 1, a + nx + 2, a + nx + 1))
        me = bpy.data.meshes.new('l')
        me.from_pydata(V, [], F)
        o = bpy.data.objects.new('l', me)
        bpy.context.collection.objects.link(o)
        C.only([o])
        q = o.modifiers.new('s', 'SOLIDIFY')
        q.thickness, q.offset = .008, 0
        bpy.ops.object.modifier_apply(modifier='s')
        put(o, m)


Z0, EP = 2.95, .11  # centre et épaisseur des motifs


def disque(x, z, r, m, e=EP, n=28):
    cyl((x, 0, z), r, e, m, FACE, n=n, bevel=0)


def barre(a, b, w, m, e=EP):
    d = math.hypot(b[0] - a[0], b[1] - a[1])
    box(((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), (d, e, w), m, (0, -math.atan2(b[1] - a[1], b[0] - a[0]), 0), bevel=.006)


def anneau(x, z, R, w, m):
    ring((x, 0, z), R, w, m, FACE)


def f_communes():
    """Communes du Mistral : une cruche, une voix par commune."""
    etendard('terre', 'craie')
    for z, w, h in ((-.26, .22, .10), (-.14, .40, .18), (.04, .50, .22), (.20, .40, .16), (.32, .18, .16), (.42, .28, .07)):
        box((0, 0, Z0 + z), (w, EP, h), 'craie', bevel=.03)
    tube([(.16, 0, Z0 + .36), (.36, 0, Z0 + .30), (.27, 0, Z0 + .08)], .032, 'craie')
    for k in range(-2, 3):
        disque(k * .18, 2.32 - .03 * abs(k), .05, 'craie', n=14)


def f_rade():
    """Commune de la Rade : ancre et deux lames."""
    etendard('sarcelle', 'creme')
    anneau(0, Z0 + .46, .085, .030, 'craie')
    barre((0, Z0 + .38), (0, Z0 - .36), .075, 'craie')
    barre((-.24, Z0 + .24), (.24, Z0 + .24), .07, 'craie')
    tube([(-.36, 0, Z0 - .06), (-.24, 0, Z0 - .30), (0, 0, Z0 - .40), (.24, 0, Z0 - .30), (.36, 0, Z0 - .06)], .045, 'craie')
    for s_ in (-1, 1):
        barre((s_ * .27, Z0 - .10), (s_ * .44, Z0 - .02), .06, 'craie')
    for z in (2.32, 2.18):
        tube([(-.42 + k * .14, 0, z + (.035 if k % 2 else -.035)) for k in range(7)], .026, 'craie', n=6)


def f_gilets():
    """Gilets de Cendre : chevrons réfléchissants et rond-point."""
    etendard('safran', 'gomme')
    for z in (.42, .16):
        for s_ in (-1, 1):
            barre((0, Z0 + z), (s_ * .46, Z0 + z - .24), .11, 'craie')
    anneau(0, 2.52, .20, .040, 'gomme')
    disque(0, 2.52, .075, 'gomme')


def f_syndicat():
    """Syndicat Perpétuel : roue dentée, marteau, sablier arrêté."""
    etendard('corail', 'gomme')
    anneau(0, Z0, .33, .055, 'craie')
    for k in range(10):
        a = k * math.pi / 5
        box((math.cos(a) * .42, 0, Z0 + math.sin(a) * .42), (.10, EP, .11), 'craie', (0, -a, 0), bevel=.008)
    barre((-.15, Z0 - .20), (.10, Z0 + .10), .055, 'craie')
    barre((-.02, Z0 + .19), (.20, Z0 + .01), .11, 'craie')
    for s_ in (-1, 1):
        barre((-.16, 2.30 + s_ * .11), (.16, 2.30 + s_ * .11), .045, 'craie')
        barre((-.12, 2.30 + s_ * .10), (.12, 2.30 - s_ * .10), .035, 'craie')


def f_vigies():
    """Vigies des Crêtes : une crête, un feu, un regard."""
    etendard('nuit', 'safran')
    for a, b in (((-.48, -.26), (-.16, .06)), ((-.16, .06), (0, -.08)), ((0, -.08), (.20, .14)), ((.20, .14), (.48, -.26))):
        barre((a[0], Z0 + a[1]), (b[0], Z0 + b[1]), .07, 'craie')
    disque(.20, Z0 + .36, .10, 'safran')
    for k in range(5):
        a = k * math.pi / 4
        barre((.20 + math.cos(a) * .15, Z0 + .36 + math.sin(a) * .15), (.20 + math.cos(a) * .25, Z0 + .36 + math.sin(a) * .25), .035, 'safran')
    for s_ in (-1, 1):
        tube([(-.34, 0, 2.36), (0, 0, 2.36 + s_ * .15), (.34, 0, 2.36)], .028, 'craie')
    disque(0, 2.36, .065, 'craie')


def f_insulaires():
    """Insulaires du Lazaret : île, porte ouverte, mer."""
    etendard('bache_b', 'craie')
    tube([(-.40, 0, Z0 - .06), (-.22, 0, Z0 + .18), (0, 0, Z0 + .30), (.22, 0, Z0 + .18), (.40, 0, Z0 - .06)], .042, 'craie')
    for s_ in (-1, 1):
        barre((s_ * .11, Z0 - .08), (s_ * .11, Z0 + .10), .05, 'craie')
    barre((-.135, Z0 + .11), (.135, Z0 + .11), .05, 'craie')
    for j in range(3):
        tube([(-.45 + k * .15, 0, 2.70 - j * .16 + (.04 if k % 2 else -.04)) for k in range(7)], .028, 'craie', n=6)


def f_aiguilleurs():
    """Aiguilleurs du Réseau : une voie qui se sépare, un signal."""
    etendard('gomme', 'corail')
    for s_ in (-1, 1):
        barre((s_ * .10, 2.20), (s_ * .10, Z0 - .10), .045, 'craie')
        tube([(s_ * .10, 0, Z0 - .12), (s_ * .10 - .05, 0, Z0 + .12), (s_ * .10 - .28, 0, Z0 + .44)], .024, 'craie', n=6)
        tube([(s_ * .10, 0, Z0 - .12), (s_ * .10 + .05, 0, Z0 + .12), (s_ * .10 + .28, 0, Z0 + .44)], .024, 'craie', n=6)
    for k in range(5):
        barre((-.19, 2.26 + k * .13), (.19, 2.26 + k * .13), .04, 'craie')
    disque(0, Z0 + .52, .10, 'corail')


def f_arsenal():
    """Arsenal de La Ciotat : crochet de grue et étrave."""
    etendard('olive', 'safran')
    barre((0, Z0 + .56), (0, Z0 + .20), .06, 'safran')
    box((0, 0, Z0 + .22), (.20, EP, .16), 'safran', bevel=.02)
    tube([(0, 0, Z0 + .14), (.17, 0, Z0 - .02), (.13, 0, Z0 - .22), (-.05, 0, Z0 - .28), (-.19, 0, Z0 - .16)], .048, 'safran')
    for s_ in (-1, 1):
        barre((0, 2.16), (s_ * .36, 2.46), .07, 'craie')


def f_francs():
    """Francs du Large : la bouée due à tous."""
    etendard('creme', 'nuit')
    anneau(0, Z0, .30, .075, 'corail')
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        box((math.cos(a) * .30, 0, Z0 + math.sin(a) * .30), (.17, .17, .12), 'craie', (0, -a, 0), bevel=.012)
    tube([(-.40, 0, 2.28), (-.13, 0, 2.38), (.13, 0, 2.24), (.40, 0, 2.34)], .030, 'nuit')


def f_convention():
    """Convention des Cendres : bonnet et masque sans visage."""
    etendard('craie', 'corail')
    ball((0, 0, Z0 - .02), (.44, .13, .60), 'nuit', n=22)
    ball((0, 0, Z0 - .03), (.36, .16, .52), 'calcaire', n=22)
    for s_ in (-1, 1):
        box((s_ * .085, 0, Z0 + .02), (.10, .175, .035), 'nuit', (0, s_ * .15, 0), bevel=0)
    tube([(-.22, 0, Z0 + .20), (-.13, 0, Z0 + .38), (.08, 0, Z0 + .45), (.27, 0, Z0 + .34)], .12, 'corail', n=12, taper=[.75, 1.15, 1, .55])
    for k, m in enumerate(('nuit', 'corail', 'nuit')):
        box((0, 0, 2.42 - k * .09), (.60 - k * .14, EP, .05), m, bevel=.004)


def f_lys():
    """Cour du Lys d'If : fleur sur créneaux."""
    etendard('drap', 'laiton')
    ball((0, 0, Z0 + .18), (.17, .13, .56), 'laiton', n=18)
    for s_ in (-1, 1):
        tube([(s_ * .06, 0, Z0 - .06), (s_ * .19, 0, Z0 + .22), (s_ * .34, 0, Z0 + .20), (s_ * .32, 0, Z0 + .02)], .052, 'laiton')
        tube([(s_ * .05, 0, Z0 - .14), (s_ * .16, 0, Z0 - .32)], .040, 'laiton')
    barre((-.22, Z0 - .10), (.22, Z0 - .10), .07, 'laiton')
    barre((-.36, 2.28), (.36, 2.28), .10, 'nuit')
    for k in range(4):
        box((-.30 + k * .20, 0, 2.37), (.10, EP, .10), 'nuit', bevel=0)


def f_sociale():
    """La Sociale : une main ouverte sous un toit de soin."""
    etendard('creme', 'sarcelle')
    barre((-.40, Z0 + .22), (0, Z0 + .50), .08, 'sarcelle')
    barre((0, Z0 + .50), (.40, Z0 + .22), .08, 'sarcelle')
    box((0, 0, Z0 - .16), (.34, EP, .26), 'corail', bevel=.04)
    for k, h in enumerate((.20, .27, .27, .20)):
        box((-.125 + k * .083, 0, Z0 - .04 + h / 2), (.062, EP, h), 'corail', bevel=.02)
    barre((.15, Z0 - .20), (.28, Z0 - .02), .07, 'corail')
    for k in range(3):
        barre((-.30 + k * .10, 2.42 - k * .11), (.30 - k * .10, 2.42 - k * .11), .045, 'sarcelle')


def f_commissariat():
    """Commissariat des Atomes : une cuve, trois barres, une demi-vie."""
    etendard('email', 'safran')
    anneau(0, Z0 + .08, .36, .045, 'safran')
    for k in range(3):
        barre((-.15 + k * .15, Z0 - .12), (-.15 + k * .15, Z0 + (.30, .20, .06)[k]), .07, 'craie')
    disque(0, 2.36, .17, 'safran')
    box((.085, 0, 2.36), (.18, EP + .03, .36), 'email', bevel=0)
    anneau(0, 2.36, .17, .020, 'safran')


def f_amiraute():
    """Amirauté du Levant : une passerelle, un soleil bas, trois galons."""
    etendard('nuit', 'laiton')
    disque(0, Z0 + .30, .17, 'laiton')
    box((0, 0, Z0 + .10), (.90, EP + .03, .20), 'nuit', bevel=0)
    barre((-.42, Z0 + .10), (.42, Z0 + .10), .045, 'craie')
    barre((-.30, Z0 - .10), (.30, Z0 - .10), .10, 'craie')
    barre((-.42, Z0 - .02), (-.30, Z0 - .13), .06, 'craie')
    barre((.42, Z0 - .02), (.30, Z0 - .13), .06, 'craie')
    barre((0, Z0 - .06), (0, Z0 + .22), .05, 'craie')
    for k in range(3):
        barre((-.34, 2.50 - k * .12), (.34, 2.50 - k * .12), .05, 'laiton')


def f_concorde():
    """Direction de la Continuité : une fiche perforée, un tampon."""
    etendard('drap', 'gomme')
    box((0, 0, Z0 + .10), (.62, EP, .74), 'craie', bevel=.01)
    for j in range(4):
        for k in range(5):
            if (j * 3 + k * 2) % 4:
                box((-.22 + k * .11, 0, Z0 + .34 - j * .13), (.055, EP + .03, .085), 'gomme', bevel=0)
    anneau(.14, Z0 - .20, .13, .025, 'corail')
    barre((.05, Z0 - .20), (.23, Z0 - .20), .04, 'corail', EP + .03)
    barre((-.36, 2.34), (.36, 2.34), .07, 'gomme')


def f_sansdossier():
    """Sans-Dossier : une empreinte de main vide et un nom que l'on trace soi-même."""
    etendard('gomme', 'craie')
    for r in (.12, .21, .30, .39):
        tube([(math.cos(a) * r, 0, Z0 + .06 + math.sin(a) * r * 1.2) for a in [math.pi * (-.15 + k * .13) for k in range(int(6 + r * 12))]], .022, 'craie', n=6)
    tube([(-.40, 0, 2.38), (-.28, 0, 2.50), (-.20, 0, 2.32), (-.08, 0, 2.48), (.02, 0, 2.34), (.14, 0, 2.46), (.40, 0, 2.36)], .026, 'corail', n=6)


def f_charte():
    """Charte commune : sept anneaux liés, aucun au centre."""
    etendard('craie', 'sarcelle')
    for k, m in enumerate(('sarcelle', 'corail', 'safran', 'nuit', 'olive', 'terre', 'sarcelle')):
        a = k * math.tau / 7 + math.pi / 2
        anneau(math.cos(a) * .27, Z0 + .04 + math.sin(a) * .27, .145, .026, m)
    for k in range(3):
        barre((-.30, 2.44 - k * .10), (.30 - k * .14, 2.44 - k * .10), .035, 'nuit')


def g_vitrine():
    """Vitrine de musée, 2,4 x 1,1 x 2,3 m : meuble mouluré, cage de laiton, réglette et cartel."""
    box((0, 0, .06), (2.36, 1.10, .12), 'fonte', bevel=.02)
    box((0, 0, .46), (2.24, .98, .70), 'bois_rouge', bevel=.02)
    for y in (-.50, .50):
        for x in (-.74, 0, .74):
            box((x, y, .46), (.62, .035, .50), 'planche', bevel=.012)
            ball((x, y * 1.06, .46), (.05, .05, .05), 'laiton', n=12)
    box((0, 0, .85), (2.40, 1.12, .08), 'bois_rouge', bevel=.02)
    box((0, 0, .90), (2.20, .94, .03), 'bache_r', bevel=.008)
    for x in (-1.12, 1.12):
        for y in (-.48, .48):
            box((x, y, 1.56), (.045, .045, 1.34), 'laiton', bevel=.006)
    for z in (.92, 2.24):
        for y in (-.48, .48):
            box((0, y, z), (2.28, .045, .045), 'laiton', bevel=.006)
        for x in (-1.12, 1.12):
            box((x, 0, z), (.045, 1.0, .045), 'laiton', bevel=.006)
    box((0, 0, 2.27), (2.36, 1.08, .05), 'bois_rouge', bevel=.012)
    box((0, 0, 2.21), (1.5, .10, .04), 'lampe', bevel=0)
    for y in (-.57, .57):
        box((.78, y, .85), (.34, .02, .06), 'craie', bevel=0)


def g_caisse():
    """Caisse de grande surface, 1 x 3 x 1,5 m : tapis de gomme, bac de sortie, tourniquet à sacs."""
    box((0, 0, .07), (.86, 2.90, .14), 'fonte', bevel=.02)
    box((0, 0, .50), (.92, 2.96, .74), 'creme', bevel=.03)
    for s_ in (-1, 1):
        box((s_ * .465, 0, .56), (.02, 2.90, .16), 'corail', bevel=.004)
        box((s_ * .43, 0, .91), (.07, 2.96, .09), 'chrome', bevel=.015)
    box((0, -.55, .90), (.78, 1.75, .05), 'gomme', bevel=.01)
    for y in (-1.42, .33):
        cyl((0, y, .89), .045, .78, 'chrome', FLANC, n=14, bevel=0)
    box((0, 1.0, .74), (.74, .86, .04), 'acier', bevel=.01)
    cyl((-.28, .42, 1.25), .028, .78, 'chrome', n=14, bevel=0)
    box((-.28, .42, 1.68), (.36, .16, .24), 'sarcelle', bevel=.03)
    box((-.28, .505, 1.68), (.28, .015, .16), 'lampe', bevel=0)
    for k in range(3):
        box((-.16 + k * .15, -.90 - .18 * (k % 2), 1.0), (.12, .10, .16 + .05 * k), ('safran', 'corail', 'olive')[k], bevel=.008)
    cyl((.22, -.45, .98), .05, .13, 'acier', n=16, bevel=.004)


def g_chariot():
    """Chariot de magasin, 0,6 x 1 x 1 m : panier de fil, siège rabattu, quatre roulettes."""
    c = [(-.21, -.36, .42), (.21, -.36, .42), (.26, .40, .48), (-.26, .40, .48)]
    d = [(-.25, -.46, .74), (.25, -.46, .74), (.30, .44, .92), (-.30, .44, .92)]
    for q in (c, d):
        for k in range(4):
            poutre([q[k], q[(k + 1) % 4]], .020, 'chrome')
    for k in range(4):
        a, b, e, f = c[k], c[(k + 1) % 4], d[k], d[(k + 1) % 4]
        for i in range(8):
            t = i / 7
            poutre([tuple(a[j] + (b[j] - a[j]) * t for j in range(3)), tuple(e[j] + (f[j] - e[j]) * t for j in range(3))], .009, 'acier')
        for t in (.35, .68):
            poutre([tuple(a[j] + (e[j] - a[j]) * t for j in range(3)), tuple(b[j] + (f[j] - b[j]) * t for j in range(3))], .009, 'acier')
    for i in range(7):
        x = -.18 + i * .06
        poutre([(x, -.36, .42), (x * 1.24, .40, .48)], .009, 'acier')
    for s_ in (-1, 1):
        poutre([(s_ * .26, .44, .90), (s_ * .26, .50, 1.02)], .026, 'chrome')
        poutre([(s_ * .25, .40, .48), (s_ * .24, .34, .16)], .026, 'chrome')
        poutre([(s_ * .24, .38, .16), (s_ * .19, -.36, .16)], .026, 'chrome')
        poutre([(s_ * .19, -.34, .16), (s_ * .21, -.34, .42)], .026, 'chrome')
        for y, x in ((.36, .24), (-.34, .19)):
            cyl((s_ * x, y, .06), .06, .035, 'gomme', FLANC, n=16, bevel=.004)
    cyl((0, .51, 1.02), .022, .54, 'corail', FLANC, n=14, bevel=0)


def g_projecteur():
    """Projecteur de cinéma sur pied, 1,9 m : carter, deux bobines, lanterne ventilée, objectif vers l'avant."""
    for k in range(3):
        a = math.radians(90 + k * 120)
        poutre([(0, 0, 1.02), (math.cos(a) * .52, math.sin(a) * .52, .03)], .05, 'bois')
        cyl((math.cos(a) * .52, math.sin(a) * .52, .02), .05, .04, 'gomme', n=14, bevel=0)
    cyl((0, 0, 1.02), .12, .10, 'fonte', n=20)
    box((0, .02, 1.28), (.26, .56, .42), 'nuit', bevel=.03)
    box((0, -.42, 1.30), (.34, .36, .36), 'acier', bevel=.03)
    for k in range(5):
        box((0, -.55 + k * .065, 1.49), (.24, .025, .03), 'fonte', bevel=0)
    cyl((0, .40, 1.32), .075, .24, 'fonte', FACE, n=22)
    cyl((0, .55, 1.32), .095, .10, 'laiton', FACE, n=22)
    cyl((0, .602, 1.32), .075, .01, 'verre', FACE, n=22, bevel=0)
    for y, z in ((.22, 1.76), (-.34, 1.76)):
        poutre([(0, y * .5, 1.44), (0, y, z)], .04, 'fonte')
        ring((.05, y, z), .23, .014, 'chrome', FLANC, n=32)
        ring((-.05, y, z), .23, .014, 'chrome', FLANC, n=32)
        cyl((0, y, z), .185, .07, 'gomme', FLANC, n=28, bevel=0)
        cyl((0, y, z), .05, .13, 'laiton', FLANC, n=16)
        for k in range(5):
            a = k * math.tau / 5
            for x in (-.05, .05):
                poutre([(x, y, z), (x, y + math.cos(a) * .22, z + math.sin(a) * .22)], .022, 'chrome')
    cyl((.17, .10, 1.24), .045, .08, 'corail', FLANC, n=16)
    tube([(0, -.58, 1.24), (.05, -.72, .80), (.10, -.62, .20), (.30, -.70, .02)], .014, 'gomme', n=8)


def g_paravent():
    """Paravent de toile à trois vantaux, 2,6 x 1,9 m."""
    for k, (x, a) in enumerate(((-.84, .30), (0, -.30), (.84, .30))):
        c, s_ = math.cos(a), math.sin(a)
        for e in (-1, 1):
            box((x + e * .42 * c, e * .42 * s_, .95), (.045, .045, 1.90), 'bois', (0, 0, a), bevel=.006)
        for z in (.16, 1.00, 1.86):
            box((x, 0, z), (.84, .035, .05), 'bois', (0, 0, a), bevel=.006)
        for z in (.58, 1.43):
            box((x, 0, z), (.80, .012, .80), ('drap', 'bache', 'drap')[k], (0, 0, a), bevel=0)


def g_but():
    """But de terrain vague, 5 x 1,6 x 2,2 m : tubes, filet rapiécé, sacs de lest."""
    for x in (-2.45, 2.45):
        cyl((x, .75, 1.08), .055, 2.16, 'blanc', n=16, bevel=0)
        tube([(x, .75, 2.12), (x, .10, 2.06), (x, -.70, .06)], .030, 'blanc', n=8)
        cyl((x, .02, .05), .030, 1.46, 'blanc', FACE, n=10, bevel=0)
        ball((x, -.60, .14), (.62, .40, .28), 'toile', n=16)
    cyl((0, .75, 2.14), .055, 4.96, 'blanc', FLANC, n=16, bevel=0)
    cyl((0, -.70, .06), .030, 4.90, 'blanc', FLANC, n=10, bevel=0)
    for k in range(25):
        x = -2.4 + k * .2
        poutre([(x, .72, 2.12), (x, .10, 2.03), ], .010, 'drap')
        poutre([(x, .10, 2.03), (x, -.70, .06)], .010, 'drap')
    for k in range(11):
        t = k / 10
        poutre([(-2.44, .10 - .80 * t, 2.03 - 1.97 * t), (2.44, .10 - .80 * t, 2.03 - 1.97 * t)], .010, 'drap')


def g_tambour():
    """Gros tambour de tribune sur chevalet, 1,1 x 0,7 x 1,3 m, mailloche posée."""
    cyl((0, 0, .78), .48, .52, 'corail', FACE, n=36, bevel=.01)
    for y in (-.27, .27):
        cyl((0, y, .78), .47, .02, 'craie', FACE, n=36, bevel=0)
        ring((0, y * .96, .78), .49, .024, 'bois', FACE, n=40)
    for k in range(10):
        a = k * math.tau / 10
        x, z = math.cos(a) * .495, .78 + math.sin(a) * .495
        poutre([(x, -.25, z), (x, .25, z)], .016, 'chrome')
    for s_ in (-1, 1):
        poutre([(-.52, s_ * .24, .03), (.34, s_ * .24, .62)], .05, 'bois')
        poutre([(.52, s_ * .24, .03), (-.34, s_ * .24, .62)], .05, 'bois')
    box((0, 0, .16), (.05, .50, .05), 'bois', bevel=.006)
    poutre([(-.28, .02, 1.23), (.24, .08, 1.31)], .024, 'bois')
    ball((.28, .085, 1.32), (.13, .13, .13), 'drap', n=16)


def g_eolienne():
    """Mât d'éolienne municipale, 5,5 m : fût conique, échelons, nacelle, dérive, coffret. Moyeu vers +Y à 5,25 m."""
    cyl((0, 0, .08), .46, .16, 'beton', n=24, bevel=.03)
    cyl((0, 0, .19), .27, .05, 'fonte', n=24)
    for k in range(8):
        a = k * math.tau / 8
        cyl((math.cos(a) * .22, math.sin(a) * .22, .23), .018, .05, 'chrome', n=6, bevel=0)
    cyl((0, 0, 1.45), .150, 2.5, 'blanc', n=24, r2=.115, bevel=0)
    cyl((0, 0, 2.72), .145, .07, 'fonte', n=24)
    cyl((0, 0, 3.92), .115, 2.4, 'blanc', n=24, r2=.075, bevel=0)
    cyl((0, 0, 4.55), .092, .30, 'corail', n=24, bevel=0)
    for k in range(9):
        box((.17, 0, .75 + k * .42), (.16, .20, .022), 'acier', bevel=.004)
    cyl((0, 0, 5.10), .11, .08, 'fonte', n=20)
    loft([(-.42, 5.25, .07, .08), (-.30, 5.26, .15, .16), (.10, 5.26, .18, .18), (.27, 5.25, .13, .13)], 'blanc', axis='y', power=3)
    cyl((0, .31, 5.25), .085, .10, 'fonte', FACE, n=20)
    poutre([(0, -.36, 5.27), (0, -1.02, 5.36)], .045, 'acier')
    box((0, -1.06, 5.46), (.022, .46, .44), 'corail', (.18, 0, 0), bevel=.006)
    box((0, -1.06, 5.46), (.026, .30, .07), 'craie', (.18, 0, 0), bevel=0)
    box((.52, 0, .58), (.52, .36, .86), 'olive', bevel=.025)
    box((.52, 0, 1.03), (.60, .44, .05), 'fonte', bevel=.01)
    for y in (-.19, .19):
        box((.52, y, .60), (.42, .02, .70), 'olive', bevel=.012)
        cyl((.44, y * 1.07, .82), .07, .02, 'craie', FACE, n=20, bevel=0)
        box((.64, y * 1.08, .80), (.10, .012, .05), 'safran', bevel=0)
        box((.68, y * 1.08, .52), (.025, .03, .12), 'chrome', bevel=.004)
    tube([(.30, 0, .30), (.18, 0, .34), (.14, .02, .60)], .022, 'gomme', n=8)


def g_pales():
    """Rotor à trois pales, 2 m de rayon, axe X : il tourne par tangage."""
    cyl((0, 0, 0), .13, .16, 'fonte', FLANC, n=24)
    ball((.09, 0, 0), (.20, .24, .24), 'corail', n=20)
    for k in range(3):
        a = k * math.tau / 3
        c, s_ = math.cos(a), math.sin(a)
        V, F = [], []
        for r, w, e, v in ((.08, .10, .05, .10), (.26, .13, .045, .55), (.50, .27, .034, .50), (1.1, .20, .024, .30), (1.7, .14, .015, .18), (2.0, .06, .008, .12)):
            for y, x in ((-.5, 0), (-.2, .5), (.2, .4), (.5, 0), (.2, -.3), (-.2, -.4)):
                p, q = y * w, x * e * 2
                y2, x2 = p * math.cos(v) - q * math.sin(v), p * math.sin(v) + q * math.cos(v)
                V.append((x2, y2 * c - r * s_, y2 * s_ + r * c))
        for i in range(5):
            for j in range(6):
                m = (j + 1) % 6
                F.append((i * 6 + j, i * 6 + m, i * 6 + 6 + m, i * 6 + 6 + j))
        F += [tuple(range(5, -1, -1)), tuple(range(30, 36))]
        me = bpy.data.meshes.new('pale')
        me.from_pydata(V, [], F)
        o = bpy.data.objects.new('pale', me)
        bpy.context.collection.objects.link(o)
        C.only([o])
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        put(o, 'blanc', 50)


def coque(st, mat, pont, z_pont=None):
    """Coque à bouchain, proue vers +Y. Stations : (y, demi-livet, z livet, demi-bouchain, z bouchain, z quille)."""
    V, F = [], []
    for y, a, za, c, zc, zq in st:
        V += [(a, y, za), (c, y, zc), (0, y, zq), (-c, y, zc), (-a, y, za)]
    for i in range(len(st) - 1):
        for j in range(4):
            F.append((i * 5 + j, i * 5 + j + 1, i * 5 + 6 + j, i * 5 + 5 + j))
        F.append((i * 5 + 4, i * 5, i * 5 + 5, i * 5 + 9))
    n = len(V) - 5
    F += [(0, 1, 2, 3, 4), (n + 4, n + 3, n + 2, n + 1, n)]
    me = bpy.data.meshes.new('coque')
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('coque', me)
    bpy.context.collection.objects.link(o)
    C.only([o])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    put(o, mat, 28)
    for s_ in (-1, 1):
        tube([(s_ * a, y, za + .02) for y, a, za, *_ in st], .055, 'gomme', n=8)
    # Pavois ouvert : pont légèrement au-dessus de la fermeture.
    V = [(e * (a - .05), y, za + .015) for y, a, za, *_ in st for e in (1, -1)]
    me = bpy.data.meshes.new('pont')
    me.from_pydata(V, [], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(st) - 1)])
    o = bpy.data.objects.new('pont', me)
    bpy.context.collection.objects.link(o)
    put(o, pont, 28)


def garde(points, h=.75):
    """Main courante sur chandeliers."""
    tube([(x, y, z + h) for x, y, z in points], .018, 'chrome', n=6)
    for x, y, z in points:
        cyl((x, y, z + h / 2), .014, h, 'chrome', n=8, bevel=0)


def m_skiff():
    """Skiff de secours M-12, 6,3 m : coque rigide, boudins, console, arceau, moteur. Flottaison à z=0."""
    coque([(-2.75, .82, .42, .80, .02, -.18), (-1.2, .88, .44, .84, .02, -.24), (.6, .84, .50, .74, .06, -.26), (1.9, .56, .62, .42, .18, -.18), (2.7, .20, .76, .12, .42, .10), (2.95, .04, .82, .02, .62, .44)], 'nuit', 'bois')
    for s_ in (-1, 1):
        tube([(s_ * .98, -3.0, .46), (s_ * 1.04, -1.4, .47), (s_ * .99, .5, .54), (s_ * .72, 1.9, .68), (s_ * .26, 2.85, .84), (0, 3.08, .88)], .235, 'safran', n=16)
        for y, x in ((-2.2, 1.02), (-.9, 1.03), (.4, 1.0)):
            ring((x * s_, y, .49), .238, .012, 'gomme', FACE, n=20)
        tube([(s_ * 1.26, -2.2, .56), (s_ * 1.31, -1.55, .44), (s_ * 1.27, -.9, .56), (s_ * 1.30, -.25, .46), (s_ * 1.23, .4, .60)], .013, 'corde', n=6)
        ball((s_ * .98, -3.0, .46), (.45, .30, .45), 'gomme', n=16)
        box((s_ * .62, -.9, .66), (.42, 1.1, .34), 'creme', bevel=.04)
    # Console et pare-brise
    box((0, .25, .86), (.78, .62, .80), 'creme', bevel=.05)
    box((0, .02, 1.30), (.70, .30, .16), 'fonte', (-.45, 0, 0), bevel=.02)
    for k, m in enumerate(('ecran', 'lampe_v', 'lampe')):
        cyl((-.20 + k * .20, -.05, 1.38), .055, .02, m, (-.45, 0, 0), n=16, bevel=0)
    ring((0, -.20, 1.14), .17, .018, 'gomme', (1.1, 0, 0), n=20)
    for a in range(3):
        t = a * math.tau / 3
        tube([(0, -.20, 1.14), (math.cos(t) * .16, -.20 - math.sin(t) * .07, 1.14 + math.sin(t) * .145)], .012, 'chrome', n=6)
    box((0, .52, 1.52), (.80, .03, .48), 'verre', (.38, 0, 0), bevel=.01)
    tube([(-.42, .60, 1.24), (-.42, .44, 1.78), (.42, .44, 1.78), (.42, .60, 1.24)], .022, 'chrome', n=8)
    # Banc de pilotage
    box((0, -.75, .82), (.66, .44, .66), 'creme', bevel=.05)
    box((0, -.75, 1.19), (.68, .46, .12), 'cuir', bevel=.05)
    box((0, -.98, 1.42), (.68, .10, .40), 'cuir', bevel=.045)
    # Arceau arrière, feu et antenne
    tube([(-.86, -2.25, .50), (-.80, -2.15, 1.70), (-.55, -2.10, 2.05), (.55, -2.10, 2.05), (.80, -2.15, 1.70), (.86, -2.25, .50)], .045, 'acier', n=10)
    tube([(-.82, -2.62, .50), (-.76, -2.16, 1.45)], .030, 'acier', n=8)
    tube([(.82, -2.62, .50), (.76, -2.16, 1.45)], .030, 'acier', n=8)
    cyl((0, -2.10, 2.16), .09, .16, 'lampe', n=16)
    tube([(.42, -2.10, 2.05), (.46, -2.18, 3.25)], .010, 'gomme', n=6)
    for x in (-.38, .30):
        ball((x, -1.98, 2.06), (.16, .16, .16), 'chrome', n=14)
        cyl((x, -1.90, 2.06), .065, .02, 'lampe', FACE, n=14, bevel=0)
    ring((-.86, -2.02, 1.18), .21, .055, 'corail', FLANC, n=24)
    # Moteur hors-bord et réservoirs
    box((0, -3.02, .62), (.56, .16, .44), 'acier', bevel=.02)
    loft([(-3.52, 1.05, .10, .14), (-3.44, 1.06, .20, .24), (-3.12, 1.08, .22, .27), (-2.98, 1.06, .16, .20)], 'fonte', axis='y', power=3)
    box((0, -3.24, .99), (.455, .36, .05), 'corail', bevel=.01)
    box((0, -3.22, .30), (.13, .24, 1.10), 'fonte', bevel=.03)
    cyl((0, -3.42, -.22), .13, .05, 'laiton', FACE, n=16)
    for x in (-.40, .40):
        box((x, -2.62, .62), (.34, .26, .34), 'bache_r', bevel=.05)
    # Étrave : bitte, bout lové, plaque
    cyl((0, 2.25, .86), .05, .24, 'chrome', n=12)
    for k in range(3):
        ring((0, 1.62, .66 + k * .045), .20 - k * .02, .024, 'corde', n=22)
    for s_ in (-1, 1):
        text('M-12', (s_ * 1.235, .15, .57), .24, 'craie', (math.pi / 2, 0, s_ * math.pi / 2), .006)


def m_vedette():
    """Vedette de port, 11 m : coque grise, timonerie vitrée, mât, projecteur. Flottaison à z=0."""
    coque([(-5.4, 1.55, .85, 1.45, .05, -.40), (-2.5, 1.70, .88, 1.55, .05, -.55), (1.0, 1.60, 1.02, 1.35, .15, -.60), (3.4, 1.10, 1.28, .75, .45, -.45), (4.9, .42, 1.55, .20, .95, .15), (5.5, .05, 1.70, .03, 1.35, 1.0)], 'acier', 'bois')
    for s_ in (-1, 1):
        tube([(s_ * 1.64, -5.4, .50), (s_ * 1.76, -2.5, .52), (s_ * 1.62, 1.0, .66), (s_ * 1.08, 3.4, .95), (s_ * .42, 4.9, 1.28)], .07, 'corail', n=8)
        garde([(s_ * 1.50, 1.1, 1.02), (s_ * 1.32, 2.3, 1.12), (s_ * 1.0, 3.4, 1.28), (s_ * .62, 4.3, 1.42), (s_ * .10, 5.2, 1.60)], .62)
        garde([(s_ * 1.46, -5.2, .86), (s_ * 1.58, -4.2, .87), (s_ * 1.62, -3.2, .88)], .72)
        for k in range(3):
            ring((s_ * 1.80, -4.4 + k * 1.9, .42), .20, .07, 'gomme', FLANC, n=20)
    box((0, -.35, 1.95), (2.30, 2.9, 2.0), 'blanc', bevel=.07)
    box((0, -.35, 3.00), (2.62, 3.3, .10), 'nuit', bevel=.03)
    box((0, 1.12, 2.42), (1.95, .05, .62), 'verre', (.10, 0, 0), bevel=.01)
    for x in (-.33, .33):
        box((x, 1.16, 2.42), (.06, .05, .66), 'blanc', (.10, 0, 0), bevel=.008)
    for s_ in (-1, 1):
        for y in (.45, -.50):
            box((s_ * 1.16, y, 2.42), (.04, .74, .58), 'verre', bevel=.01)
        box((s_ * 1.165, -1.38, 1.92), (.05, .62, 1.55), 'nuit', bevel=.02)
        cyl((s_ * 1.20, -1.18, 1.90), .035, .05, 'laiton', FLANC, n=12)
        ring((s_ * 1.19, .0, 1.55), .24, .06, 'corail', FLANC, n=24)
    cyl((0, -.9, 3.95), .055, 1.9, 'blanc', n=14, r2=.035, bevel=0)
    box((0, -.9, 4.15), (1.10, .05, .05), 'blanc', bevel=.01)
    box((0, -.72, 3.55), (.95, .14, .12), 'craie', (0, 0, .5), bevel=.03)
    cyl((0, -.72, 3.42), .10, .16, 'fonte', n=16)
    cyl((0, -.9, 4.95), .06, .14, 'lampe', n=14)
    cyl((-.7, .75, 3.20), .05, .30, 'fonte', n=12)
    cyl((-.7, .86, 3.42), .17, .26, 'chrome', FACE, n=20)
    cyl((-.7, 1.00, 3.42), .14, .02, 'lampe', FACE, n=20, bevel=0)
    # Pont arrière : treuil et croc de remorque
    box((0, -2.75, 1.15), (.95, .55, .55), 'olive', bevel=.04)
    cyl((0, -3.25, 1.20), .22, .75, 'corde', FLANC, n=22)
    for x in (-.42, .42):
        cyl((x, -3.25, 1.20), .32, .05, 'fonte', FLANC, n=22)
    tube([(0, -4.3, .88), (0, -4.4, 1.35), (0, -4.62, 1.42), (0, -4.7, 1.22)], .045, 'fonte', n=10)
    cyl((0, 3.7, 1.55), .10, .45, 'fonte', n=14)
    box((0, 3.7, 1.72), (.42, .10, .08), 'fonte', bevel=.02)


def m_chaland():
    """Chaland de soins, 13 m : caisson plat, tente, civières, citerne, lanterne. Flottaison à z=0."""
    coque([(-6.3, 2.35, .80, 2.30, .10, -.35), (-5.6, 2.40, .80, 2.35, -.20, -.50), (4.6, 2.40, .80, 2.35, -.20, -.50), (6.2, 2.25, 1.10, 2.10, .60, .45)], 'email', 'planche')
    for s_ in (-1, 1):
        for k in range(5):
            ring((s_ * 2.50, -4.8 + k * 2.3, .45), .27, .095, 'gomme', FLANC, n=20)
        garde([(s_ * 2.25, -6.1, .82), (s_ * 2.25, -4.2, .82), (s_ * 2.25, -2.2, .82)], .95)
    # Tente sur arceaux
    V, F, N = [], [], 12
    for y in (-1.9, -.6, .7, 2.0, 3.3):
        for k in range(N + 1):
            a = k / N * math.pi
            V.append((math.cos(a) * 1.92, y, .84 + math.sin(a) ** .8 * 2.05))
        tube([(math.cos(k / 8 * math.pi) * 1.95, y, .84 + max(0, math.sin(k / 8 * math.pi)) ** .8 * 2.09) for k in range(9)], .028, 'acier', n=6)
    for i in range(4):
        for k in range(N):
            q = i * (N + 1) + k
            F.append((q, q + 1, q + N + 2, q + N + 1))
    me = bpy.data.meshes.new('tente')
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('tente', me)
    bpy.context.collection.objects.link(o)
    C.only([o])
    m = o.modifiers.new('e', 'SOLIDIFY')
    m.thickness = .03
    bpy.ops.object.modifier_apply(modifier='e')
    put(o, 'drap', 60)
    for s_ in (-1, 1):
        box((s_ * 1.52, .7, 2.12), (.03, 1.15, .26), 'sarcelle', (0, s_ * -.72, 0), bevel=0)
        box((s_ * 1.52, .7, 2.12), (.035, .26, 1.0), 'sarcelle', (0, s_ * -.72, 0), bevel=0)
    for x in (-.95, .95):
        for y in (-.9, 1.2):
            box((x, y, 1.18), (.70, 1.75, .08), 'toile', bevel=.03)
            box((x, y - .62, 1.27), (.52, .34, .12), 'drap', bevel=.05)
            box((x, y + .25, 1.24), (.66, 1.05, .07), 'bache_b', bevel=.03)
            for e in (-1, 1):
                tube([(x + e * .36, y - 1.0, 1.18), (x + e * .36, y + 1.0, 1.18)], .022, 'bois', n=6)
                box((x, y + e * .66, .98), (.62, .05, .34), 'fonte', bevel=.01)
    # Arrière : cabine, citerne, caisses
    box((0, -5.05, 1.75), (1.75, 1.45, 1.9), 'blanc', bevel=.06)
    box((0, -5.05, 2.75), (2.05, 1.80, .09), 'sarcelle', bevel=.03)
    box((0, -4.31, 2.05), (1.30, .04, .60), 'verre', bevel=.01)
    for s_ in (-1, 1):
        box((s_ * .89, -5.05, 2.05), (.04, .85, .60), 'verre', bevel=.01)
    cyl((-1.35, -3.1, 1.28), .42, 1.25, 'acier', FACE, n=24)
    for y in (-3.5, -2.7):
        ring((-1.35, y, 1.28), .425, .02, 'fonte', FACE, n=24)
        box((-1.35, y, .92), (.70, .10, .20), 'bois', bevel=.01)
    for x, y, z, k in ((1.35, -3.3, 1.12, .60), (1.45, -2.55, 1.07, .50), (1.35, -3.25, 1.68, .48)):
        box((x, y, z), (k * 1.2, k, k), 'planche', bevel=.02)
        box((x, y, z), (k * 1.23, .07, k * 1.03), 'sarcelle', bevel=.005)
    cyl((0, -5.6, 3.65), .045, 1.8, 'blanc', n=12, bevel=0)
    cyl((0, -5.6, 4.60), .09, .18, 'lampe', n=14)
    # Avant : lanterne, bittes et chaînes de porte
    for s_ in (-1, 1):
        cyl((s_ * 1.7, 5.2, 1.18), .11, .50, 'fonte', n=16)
        cyl((s_ * 1.7, 5.2, 1.42), .15, .06, 'fonte', n=16)
    poutre([(0, 5.0, .9), (0, 5.0, 2.6), (0, 5.5, 2.6)], .06, 'acier')
    cyl((0, 5.5, 2.42), .10, .22, 'lampe', n=14)


def m_peage():
    """Péage flottant : une guérite d'autoroute et sa barrière sur une coque rapiécée. Flottaison à z=0."""
    coque([(-3.6, 1.35, .62, 1.30, .05, -.25), (-1.2, 1.45, .64, 1.36, .02, -.35), (1.4, 1.28, .74, 1.05, .10, -.35), (3.0, .70, .92, .45, .35, -.10), (3.9, .06, 1.10, .04, .80, .55)], 'rouille', 'tole')
    for s_ in (-1, 1):
        for y, z, k in ((-2.4, .34, .8), (-.3, .32, .9), (1.4, .40, .6)):
            box((s_ * (1.37 if y < 1 else 1.22), y, z), (.03, k, .36), 'tole', (0, 0, s_ * (.10 if y > 1 else 0)), bevel=.006)
        for k in range(3):
            ring((s_ * 1.50, -2.8 + k * 1.5, .40), .23, .085, 'gomme', FLANC, n=18)
    box((-.30, -.75, 1.65), (1.35, 1.30, 1.95), 'safran', bevel=.05)
    box((-.30, -.75, 2.70), (1.70, 1.65, .14), 'creme', bevel=.04)
    box((-.30, -.07, 1.95), (1.05, .05, .75), 'verre', bevel=.01)
    for s_ in (-1, 1):
        box((-.30 + s_ * .69, -.75, 1.95), (.04, .90, .75), 'verre', bevel=.01)
    box((-.30, -.02, 1.45), (1.15, .30, .06), 'acier', bevel=.01)
    box((-.30, .06, 2.92), (1.30, .08, .34), 'nuit', bevel=.02)
    text('PÉAGE', (-.30, .115, 2.92), .27, 'craie', (math.pi / 2, 0, math.pi), .008)
    # Barrière levée de biais
    box((.95, .35, 1.10), (.34, .34, .95), 'creme', bevel=.04)
    cyl((.95, .35, 1.45), .10, .50, 'fonte', FLANC, n=16)
    for k in range(7):
        t = .25 + k * .50
        box((1.02, .35 + t * .86, 1.45 + t * .50), (.07, .58, .13), 'corail' if k % 2 else 'blanc', (.527, 0, 0), bevel=.01)
    box((.95, -.15, 1.32), (.26, .55, .30), 'fonte', (.52, 0, 0), bevel=.03)
    # Projecteurs, caisse et moteur bricolé
    for x in (-.85, .25):
        cyl((x, -.02, 3.02), .11, .16, 'chrome', FACE, n=18)
        cyl((x, .07, 3.02), .09, .02, 'lampe', FACE, n=18, bevel=0)
    box((.55, -2.35, .98), (.75, .85, .62), 'olive', bevel=.04)
    cyl((.55, -2.35, 1.42), .26, .30, 'fonte', n=20)
    tube([(.75, -2.2, 1.3), (.95, -2.3, 1.9), (.98, -2.6, 2.35)], .07, 'rouille', n=10)
    for x, y in ((-.75, -2.3), (-.25, -2.7)):
        cyl((x, y, 1.02), .27, .78, 'sarcelle' if x < -.5 else 'rouille', n=22)
        for z in (.85, 1.18):
            ring((x, y, z), .272, .014, 'fonte', n=22)
    box((0, -3.72, .20), (.22, .30, 1.05), 'fonte', bevel=.03)
    cyl((0, 2.9, 1.10), .06, .40, 'fonte', n=12)


def m_mine():
    """Mine dérivante : sphère rivetée, cornes de verre, anneau de levage. Flottaison à z=0."""
    ball((0, 0, .05), (1.24, 1.24, 1.24), 'rouille', n=32)
    ring((0, 0, .05), .625, .030, 'fonte', n=36)
    for k in range(14):
        a = k * math.tau / 14
        ball((math.cos(a) * .635, math.sin(a) * .635, .12), (.05, .05, .05), 'chrome', n=8)
    for el, n_, o_ in ((1.05, 4, 0), (.42, 6, .3), (-.45, 5, .1)):
        for k in range(n_):
            a = k * math.tau / n_ + o_
            d = (math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el))
            tube([tuple(v * .60 + (.05 if i == 2 else 0) for i, v in enumerate(d)), tuple(v * .73 + (.05 if i == 2 else 0) for i, v in enumerate(d))], .060, 'fonte', n=12)
            ball(tuple(v * .77 + (.05 if i == 2 else 0) for i, v in enumerate(d)), (.095, .095, .095), 'corail', n=12)
    ring((0, 0, .76), .095, .022, 'fonte', FACE, n=20)
    box((.40, -.40, .43), (.26, .20, .02), 'blanc', (.55, .55, -.78), bevel=.004)


def m_colis():
    """Colis de secours à la dérive : caisse sous filet entre quatre bidons, fanion. Flottaison à z=0."""
    for x in (-.62, .62):
        for y in (-.42, .42):
            cyl((x, y, .02), .23, .80, 'sarcelle' if x * y > 0 else 'corail', FACE, n=20)
    for y in (-.55, 0, .55):
        box((0, y, .27), (1.75, .16, .05), 'planche', bevel=.01)
    box((0, 0, .62), (1.05, .95, .64), 'bache', bevel=.09, seg=3)
    box((0, 0, .95), (.70, .62, .10), 'bache', bevel=.05)
    for k in range(5):
        t = -.44 + k * .22
        tube([(t, -.52, .30), (t, -.50, .90), (t * .9, 0, 1.03), (t, .50, .90), (t, .52, .30)], .014, 'corde', n=6)
        tube([(-.56, t * .95, .30), (-.55, t * .95, .90), (0, t * .8, 1.03), (.55, t * .95, .90), (.56, t * .95, .30)], .014, 'corde', n=6)
    tube([(.70, .40, .28), (.72, .42, 1.95)], .020, 'bois', n=6)
    box((.72, .16, 1.76), (.015, .50, .32), 'safran', bevel=0)
    cyl((.72, .42, 2.0), .05, .10, 'lampe', n=12)


def m_epave():
    """Chalutier échoué, 13 m, donnant de la bande : coque percée, portique, timonerie vide. Flottaison à z=0."""
    first = set(bpy.data.objects)
    coque([(-6.2, 2.0, 1.5, 1.7, .1, -.9), (-3.0, 2.35, 1.4, 2.0, -.1, -1.3), (1.5, 2.2, 1.6, 1.6, 0, -1.3), (4.6, 1.2, 2.1, .7, .7, -.6), (6.3, .10, 2.7, .05, 1.9, 1.0)], 'rouille', 'planche')
    for s_ in (-1, 1):
        for i, (a, b) in enumerate((((-6.1, 1.95, 1.5), (-3.0, 2.3, 1.4)), ((-1.2, 2.3, 1.5), (1.5, 2.15, 1.6)), ((1.5, 2.15, 1.6), (4.6, 1.15, 2.1)))):
            if s_ > 0 and i == 1:
                continue
            poutre([(s_ * a[1], a[0], a[2] + .35), (s_ * b[1], b[0], b[2] + .35)], .09, 'rouille')
        for k in range(3):
            box((s_ * 2.22, -4.6 + k * 2.1, .85), (.03, 1.1, .62), 'tole' if k % 2 else 'nuit', (0, s_ * .14, 0), bevel=.006)
    for y, z, a, b in ((-1.9, .75, .55, .42), (-.7, .55, .42, .60), (2.1, .95, .5, .36)):
        ball((2.12 - max(0, y) * .16, y, z), (.10, a, b), 'fonte', n=14)
    box((0, 2.3, 2.75), (2.3, 2.0, 2.0), 'creme', bevel=.05)
    box((0, 2.3, 3.82), (2.6, 2.4, .10), 'rouille', bevel=.02)
    for x in (-.72, 0, .72):
        box((x, 3.31, 3.0), (.56, .03, .60), 'fonte', bevel=.01)
    for s_ in (-1, 1):
        box((s_ * 1.16, 2.5, 3.0), (.03, .9, .60), 'fonte', bevel=.01)
    poutre([(-1.7, -4.6, 1.4), (-1.5, -4.7, 4.6), (1.5, -4.7, 4.6), (1.7, -4.6, 1.4)], .16, 'corail')
    poutre([(0, 1.3, 3.8), (.2, 1.2, 6.2)], .10, 'fonte')
    tube([(.2, 1.2, 6.1), (.1, -1.8, 4.7), (0, -4.7, 4.6)], .014, 'fonte', n=6)
    cyl((0, -1.6, 1.85), .42, 1.5, 'rouille', FLANC, n=22)
    for x in (-.8, .8):
        cyl((x, -1.6, 1.85), .58, .06, 'fonte', FLANC, n=22)
    for k in range(5):
        tube([(-1.5 + k * .7, -4.7, 4.5), (-1.3 + k * .6, -5.0 - k * .1, 3.0), (-1.5 + k * .75, -6.0, 1.7)], .035, 'corde', n=6)
    for o in set(bpy.data.objects) - first:
        o.matrix_world = Matrix.Rotation(.20, 4, 'Y') @ Matrix.Rotation(.05, 4, 'X') @ Matrix.Translation((0, 0, -.45)) @ o.matrix_world


def m_ponton():
    """Relais flottant, 12 × 7 m : tabliers sur flotteurs, abri, pompe, bittes, échelle. Flottaison à z=0."""
    for x in (-4.5, -1.5, 1.5, 4.5):
        for y in (-2.4, 2.4):
            cyl((x, y, -.02), .52, 2.6, 'acier' if x * y > 0 else 'rouille', FLANC, n=24)
            for e in (-.9, .9):
                ring((x + e, y, -.02), .525, .022, 'fonte', FLANC, n=24)
    for y in (-2.9, 0, 2.9):
        poutre([(-6, y, .52), (6, y, .52)], .14, 'fonte')
    rng = np.random.default_rng(7)
    for k in range(40):
        box((-5.85 + k * .30, 0, .66 + rng.uniform(-.006, .006)), (.27, 7.0 + rng.uniform(-.06, .06), .07), 'planche' if k % 5 else 'bois', bevel=.012)
    for x in (-5.4, 5.4):
        for y in (-3.1, 3.1):
            cyl((x, y, .92), .13, .46, 'fonte', n=18)
            cyl((x, y, 1.13), .20, .07, 'fonte', n=18)
            ring((x, y, .78), .19, .035, 'corde', n=22)
    # Abri
    box((-2.9, 1.6, 1.95), (3.5, 2.4, 2.5), 'creme', bevel=.05)
    box((-2.9, 1.6, 3.28), (4.1, 3.0, .12), 'tole', (.06, 0, 0), bevel=.02)
    box((-2.0, .38, 1.70), (.95, .05, 1.95), 'sarcelle', bevel=.02)
    cyl((-1.68, .34, 1.70), .04, .05, 'laiton', FACE, n=12)
    box((-3.6, .38, 2.10), (1.35, .05, .80), 'verre', bevel=.01)
    for x in (-4.3, -3.6, -2.9):
        box((x, .35, 2.10), (.07, .07, .86), 'sarcelle', bevel=.01)
    box((-3.6, .28, 1.64), (1.6, .32, .07), 'bois', bevel=.01)
    box((-2.9, .30, 3.02), (3.0, .08, .36), 'nuit', bevel=.02)
    text('RELAIS DES SECOURS', (-2.9, .25, 3.02), .25, 'craie', (math.pi / 2, 0, 0), .008)
    # Pompe à carburant et tuyau
    box((1.6, 2.3, 1.45), (.62, .50, 1.50), 'corail', bevel=.06)
    cyl((1.6, 2.02, 1.80), .20, .04, 'craie', FACE, n=24)
    box((1.6, 2.02, 1.30), (.36, .03, .22), 'fonte', bevel=.01)
    tube([(1.92, 2.2, 1.5), (2.35, 2.1, .95), (2.9, 1.6, .74), (3.3, 2.2, .74), (2.7, 2.6, .74)], .035, 'gomme', n=8)
    for x, y, m in ((4.2, 2.3, 'sarcelle'), (4.8, 2.0, 'rouille'), (4.5, 1.4, 'olive')):
        cyl((x, y, 1.14), .28, .88, m, n=22)
        for z in (.95, 1.33):
            ring((x, y, z), .283, .014, 'fonte', n=22)
    # Mât, lanterne, bouées et tauds
    cyl((4.9, -2.7, 2.6), .07, 3.8, 'blanc', n=16, r2=.045, bevel=0)
    cyl((4.9, -2.7, 4.60), .13, .24, 'lampe', n=16)
    for x in (-4.9, -4.35):
        ring((x, .36, 1.35), .25, .065, 'corail', FACE, n=24)
    for k, x in enumerate((.1, .9)):
        box((x, -2.6, 1.0), (.70, .58, .56), 'planche', bevel=.02)
        box((x, -2.6, 1.0), (.72, .10, .58), 'fonte', bevel=.005)
    for k in range(4):
        ring((-1.0, -2.6, .74 + k * .055), .34 - k * .03, .030, 'corde', n=26)
    for s_ in (-1, 1):
        for x in (-3.4, 0, 3.4):
            ring((x, s_ * 3.62, .42), .26, .09, 'gomme', FACE, n=20)
        tube([(5.98, s_ * .25, -.6), (6.02, s_ * .25, 1.35), (5.7, s_ * .25, 1.45)], .025, 'chrome', n=8)
    for k in range(5):
        cyl((6.0, 0, -.4 + k * .28), .016, .5, 'chrome', FACE, n=8, bevel=0)


def n_pupitre():
    """Pupitre de réglage : colonne de fonte, volant à cinq rayons, cadran incliné."""
    cyl((0, 0, .03), .30, .06, 'fonte', n=24, bevel=.01)
    for k in range(6):
        a = k * math.pi / 3
        cyl((math.cos(a) * .24, math.sin(a) * .24, .07), .022, .03, 'chrome', n=6, bevel=.004)
    cyl((0, 0, .46), .085, .84, 'olive', n=20, bevel=.01)
    cyl((0, 0, .14), .13, .16, 'fonte', n=20, bevel=.02)
    box((0, 0, 1.00), (.42, .26, .34), 'olive', bevel=.03)
    cyl((0, .16, 1.00), .17, .05, 'laiton', FACE, n=28, bevel=.008)
    cyl((0, .182, 1.00), .145, .02, 'craie', FACE, n=28, bevel=0)
    for k in range(9):
        a = math.radians(215 - k * 31)
        box((math.cos(a) * .115, .195, 1.00 + math.sin(a) * .115), (.030, .006, .010), 'nuit' if k < 6 else 'corail', (0, -a, 0), bevel=0)
    box((.035, .198, 1.035), (.115, .006, .012), 'corail', (0, -math.radians(45), 0), bevel=0)
    cyl((0, 0, 1.22), .030, .14, 'chrome', n=14, bevel=.004)
    ring((0, 0, 1.30), .22, .020, 'corail', (0, 0, 0), n=32)
    ball((0, 0, 1.30), (.09, .09, .06), 'chrome', n=14)
    for k in range(5):
        a = k * math.tau / 5
        tube([(math.cos(a) * .03, math.sin(a) * .03, 1.30), (math.cos(a) * .21, math.sin(a) * .21, 1.30)], .012, 'corail', n=8)
    tube([(.20, -.05, .96), (.34, -.08, .80), (.30, -.06, .30), (.22, -.02, .06)], .024, 'gomme', n=8)
    box((0, .135, .72), (.20, .012, .09), 'laiton', bevel=.003)


def n_abri():
    """Abri technique de réseau, 7,6 x 3,4 x 3,5 m : auvent de tôle, claire-voie, bâche, lampes et chemin de câbles."""
    box((0, 0, .05), (7.5, 3.3, .10), 'beton', bevel=.02)
    for s_ in (-1, 1):
        for y, h in ((-1.45, 2.75), (1.45, 3.25)):
            box((s_ * 3.55, y, h / 2), (.13, .13, h), 'rouille', bevel=.012)
            box((s_ * 3.55, y, .11), (.30, .30, .03), 'fonte', bevel=.006)
            for a in (-.10, .10):
                cyl((s_ * 3.55 + a, y + a, .14), .018, .03, 'chrome', n=6, bevel=0)
        poutre([(s_ * 3.55, -1.62, 2.72), (s_ * 3.55, 1.72, 3.30)], .14, 'rouille')
        poutre([(s_ * 3.55, -1.40, 1.75), (s_ * 3.55, -.35, 2.88)], .07, 'fonte')
        poutre([(s_ * 3.55, 1.40, 2.10), (s_ * 3.55, .55, 3.04)], .07, 'fonte')
    for k in range(5):
        y = -1.50 + k * .77
        box((0, y, 2.83 + k * .134), (7.3, .07, .10), 'bois', bevel=.006)
    for k in range(7):
        box((-3.27 + k * 1.09, .06, 3.155 + (k % 2) * .014), (1.13, 3.62, .035), ('tole', 'tole', 'rouille', 'tole', 'sarcelle', 'tole', 'rouille')[k], (.174, 0, 0), bevel=0)
    tube([(-3.75, -1.80, 2.78), (3.75, -1.80, 2.74)], .055, 'tole', n=10)
    tube([(3.70, -1.80, 2.74), (3.70, -1.62, 2.40), (3.70, -1.60, .12)], .04, 'tole', n=10)
    for k in range(11):
        box((-3.30 + k * .66, -1.52, .72), (.50, .035, 1.24 + (k * 7 % 3) * .05), ('planche', 'bois', 'planche')[k % 3], bevel=.004)
    for z in (.45, 1.15):
        box((0, -1.49, z), (7.0, .05, .09), 'bois', bevel=.004)
    grid = 12
    V, F = [], []
    for j in range(7):
        for i in range(grid + 1):
            u, v = i / grid, j / 6
            V.append((-3.45 + u * 3.3, -1.50 + math.sin(u * 14) * .045 * (.3 + v) + math.sin(v * 5 + u * 3) * .03, 2.68 - v * 1.32 - math.sin(u * math.pi * 3) * .03))
    for j in range(6):
        for i in range(grid):
            a = j * (grid + 1) + i
            F.append((a, a + 1, a + grid + 2, a + grid + 1))
    me = bpy.data.meshes.new('b')
    me.from_pydata(V, [], F)
    o = bpy.data.objects.new('b', me)
    bpy.context.collection.objects.link(o)
    C.only([o])
    q = o.modifiers.new('s', 'SOLIDIFY')
    q.thickness, q.offset = .01, 0
    bpy.ops.object.modifier_apply(modifier='s')
    put(o, 'bache')
    box((0, 1.30, 3.08), (7.0, .16, .04), 'fonte', bevel=0)
    for k in range(3):
        tube([(-3.5 + j * .7, 1.24 + k * .05, 3.12 + .012 * math.sin(j * 2 + k)) for j in range(11)], .018, ('gomme', 'corail', 'gomme')[k], n=6)
    for x in (-1.9, 1.9):
        tube([(x, 1.30, 3.05), (x, 1.32, 2.86)], .010, 'gomme', n=6)
        cyl((x, 1.32, 2.80), .17, .10, 'email', n=20, r2=.05, bevel=.006)
        ball((x, 1.32, 2.74), (.09, .09, .10), 'lampe', n=12)
    box((3.42, 1.30, 1.45), (.16, .34, .46), 'olive', bevel=.015)
    tube([(3.42, 1.30, 1.70), (3.46, 1.32, 2.40), (3.40, 1.30, 3.05)], .022, 'gomme', n=8)
    for k in range(5):
        ball((-3.15 + (k % 3) * .42 + (k // 3) * .2, 1.52, .19 + (k // 3) * .19), (.46, .28, .21), 'toile', n=12)


def s_presse():
    """Duplicateur clandestin du Maquis : tambour à manivelle, encre et tracts, sur table pliante."""
    box((0, 0, .80), (1.7, .80, .06), 'planche', bevel=.012)
    for x in (-.72, .72):
        for s_ in (-1, 1):
            poutre([(x, s_ * .34, 0), (x, -s_ * .28, .78)], .05, 'bois')
        box((x, 0, .40), (.05, .5, .05), 'bois', bevel=0)
    box((0, 0, .90), (.80, .50, .14), 'fonte', bevel=.025)
    for x in (-.36, .36):
        box((x, 0, 1.14), (.05, .40, .42), 'olive', bevel=.03)
    cyl((0, 0, 1.18), .19, .66, 'chrome', FLANC, n=30)
    cyl((0, .03, .98), .05, .64, 'gomme', FLANC, n=16)
    tube([(.40, 0, 1.18), (.50, 0, 1.18), (.50, .16, 1.32), (.60, .16, 1.32)], .016, 'acier')
    cyl((.63, .16, 1.32), .026, .12, 'corail', FLANC, n=12)
    box((0, .38, .94), (.46, .32, .02), 'papier', (.18, 0, 0), bevel=0)
    for k in range(7):
        box((-.62 + .004 * (k % 3), .14, .84 + k * .014), (.30, .21, .012), 'papier', (0, 0, .03 * (k % 3 - 1)), bevel=0)
    for k, m in enumerate(('gomme', 'corail')):
        cyl((.62, -.18 + k * .17, .90), .055, .14, m, n=14, bevel=.008)
    box((-.45, 0, .16), (.55, .42, .30), 'bois', bevel=.015)


def s_grille():
    """Grille des noms déposés, Cohorte Viénot : plaques pendues entre deux piles."""
    for x in (-1.75, 1.75):
        box((x, 0, 1.45), (.46, .46, 2.9), 'brique', bevel=.02)
        box((x, 0, 2.95), (.58, .58, .12), 'calcaire', bevel=.02)
        ball((x, 0, 3.14), (.28, .28, .28), 'fonte', n=18)
    for z in (.18, 1.30, 2.42):
        box((0, 0, z), (3.06, .06, .07), 'fonte', bevel=.008)
    for k in range(13):
        x = -1.44 + k * .24
        cyl((x, 0, 1.40), .015, 2.60, 'fonte', n=8, bevel=0)
        cyl((x, 0, 2.76), .032, .14, 'laiton', r2=.004, n=8, bevel=0)
    for j, z in enumerate((2.16, 1.62, .98)):
        for k in range(11):
            x = -1.32 + k * .264 + .02 * ((k * 7 + j) % 3 - 1)
            if (k * 5 + j * 3) % 9 == 0:
                continue  # noms repris
            tube([(x, .035, z + .17), (x, .06, z + .08)], .006, 'chrome', n=4)
            box((x, .062, z), (.13, .012, .17), ('laiton', 'chrome', 'acier')[(k + j) % 3], (0, .10 * math.sin(k * 3 + j), 0), bevel=.004)


def s_respirateur():
    """Poumon de fer de la Confrérie du Vœu : cuve, hublots, soufflet et ex-voto."""
    for x in (-.80, .80):
        for y in (-.34, .34):
            tube([(x, y * .6, .62), (x, y, .10)], .030, 'acier')
            ring((x, y, .07), .055, .020, 'gomme', FLANC, n=14)
    cyl((0, 0, .98), .46, 1.90, 'creme', FLANC, n=36, bevel=.05)
    for x in (-.70, 0, .70):
        ring((x, 0, .98), .465, .022, 'chrome', FLANC, n=36)
    for x in (-.35, .35):
        ring((x, .44, 1.10), .13, .022, 'laiton', FACE, n=24)
        cyl((x, .435, 1.10), .12, .03, 'vitre', FACE, n=24, bevel=0)
    for k in range(6):
        ring((-1.02 - k * .055, 0, .98), .34 - (k % 2) * .035, .030, 'cuir', FLANC, n=24)
    cyl((-1.36, 0, .98), .33, .05, 'fonte', FLANC, n=24)
    cyl((.98, 0, .98), .20, .10, 'gomme', FLANC, n=24)
    box((1.30, 0, .84), (.52, .42, .06), 'drap', bevel=.02)
    ball((1.28, 0, .93), (.40, .34, .15), 'drap', n=18)
    tube([(1.06, .18, .82), (1.10, .18, .30)], .02, 'acier')
    for x in (-.14, .14):
        cyl((x, .10, 1.50), .085, .05, 'laiton', FACE, n=20)
        cyl((x, .128, 1.50), .070, .01, 'papier', FACE, n=20, bevel=0)
        cyl((x, .08, 1.44), .018, .14, 'chrome', n=8, bevel=0)
    for k in range(4):
        box((-.30 + k * .20, .475, .74), (.14, .012, .10), 'laiton' if k % 2 else 'papier', bevel=.003)


def s_lutrin():
    """Pupitre des Félibres : grand livre ouvert et pavillon d'écoute."""
    box((0, 0, .06), (.92, .72, .12), 'planche', bevel=.02)
    box((-.10, 0, .60), (.30, .26, 1.0), 'bois', bevel=.03)
    box((-.10, .02, 1.14), (.86, .60, .05), 'planche', (.42, 0, 0), bevel=.012)
    box((-.10, .27, 1.05), (.86, .04, .07), 'planche', (.42, 0, 0), bevel=.008)
    for s_ in (-1, 1):
        box((-.10 + s_ * .17, .02, 1.19), (.32, .44, .05), 'papier', (.42, s_ * .09, 0), bevel=.010)
        for k in range(6):
            box((-.10 + s_ * .17, -.10 + k * .055, 1.265 - k * .025), (.22, .010, .004), 'gomme', (.42, s_ * .09, 0), bevel=0)
    box((.42, -.12, .58), (.40, .40, .30), 'bois', bevel=.02)
    box((.42, -.12, .28), (.32, .32, .34), 'planche', bevel=.015)
    cyl((.42, -.12, .745), .17, .025, 'gomme', n=28)
    tube([(.42, -.30, .74), (.42, -.38, .92), (.44, -.32, 1.12), (.50, -.12, 1.26)], .024, 'laiton', taper=[.8, .9, 1.1, 1.6])
    for r1, r2, d, h in ((.045, .10, .06, .12), (.10, .19, .16, .10), (.19, .33, .25, .08)):
        cyl((.50 + d * .35, -.12 + d * .8, 1.26 + d * .5), r1, h * 1.25, 'laiton', (-.95, .35, 0), r2=r2, n=26, bevel=0)


def s_trone():
    """Siège du système LOUIS-27 : estrade, chaire d'école, écran et couronne d'antennes."""
    for k, (w, d) in enumerate(((2.8, 2.2), (2.2, 1.7))):
        box((0, 0, .09 + k * .18), (w, d, .18), 'planche' if k else 'bois', bevel=.02)
    box((0, -.10, .72), (1.0, .80, .72), 'bois', bevel=.03)
    box((0, .05, 1.12), (.92, .66, .12), 'bache_b', bevel=.05)
    for s_ in (-1, 1):
        box((s_ * .56, 0, 1.00), (.14, .84, 1.28), 'bois', bevel=.03)
        ball((s_ * .56, .40, 1.68), (.20, .20, .20), 'laiton', n=16)
        cyl((s_ * .60, -.44, 1.90), .055, 3.0, 'laiton', n=14)
    box((0, -.46, 1.95), (1.16, .14, 2.3), 'bois', bevel=.03)
    box((0, -.37, 1.72), (.90, .06, .92), 'bache_b', bevel=.03)
    box((0, -.40, 2.66), (.98, .34, .74), 'creme', bevel=.06)
    box((0, -.215, 2.66), (.78, .03, .54), 'ecran', bevel=.02)
    for s_ in (-1, 1):
        box((s_ * .17, -.195, 2.74), (.12, .01, .05), 'lampe_v', bevel=0)
    box((0, -.195, 2.54), (.30, .01, .025), 'lampe_v', bevel=0)
    ring((0, -.40, 3.09), .34, .035, 'laiton', (0, 0, 0), n=28)
    for k in range(7):
        a = k * 2 * math.pi / 7 + math.pi / 2
        x, y = math.cos(a) * .34, -.40 + math.sin(a) * .34
        tube([(x, y, 3.10), (x * 1.12, -.40 + (y + .40) * 1.12, 3.36)], .014, 'laiton', n=6)
        ball((x * 1.14, -.40 + (y + .40) * 1.14, 3.39), (.06, .06, .06), 'corail' if k % 2 else 'chrome', n=10)
    tube([(.50, -.50, 2.4), (.86, -.50, 1.4), (.92, -.60, .4), (1.10, -.70, .04)], .025, 'gomme')


def s_literie():
    """Matelas, oreiller et couverture repliée : habille les sommiers nus des sièges."""
    box((0, 0, 0), (.84, 1.86, .15), 'drap', bevel=.055)
    ball((0, .70, .13), (.60, .36, .15), 'papier', n=18)
    box((0, -.22, .055), (.90, 1.26, .10), 'bache_b', bevel=.035)
    box((0, .36, .10), (.90, .20, .055), 'drap', bevel=.025)
    for s_ in (-1, 1):
        box((s_ * .445, -.22, -.06), (.03, 1.24, .20), 'bache_b', (0, s_ * .08, 0), bevel=.012)
    for k in range(5):
        tube([(-.40, -.78 + k * .23, .108), (-.12, -.74 + k * .23, .120), (.16, -.79 + k * .23, .112), (.40, -.75 + k * .23, .106)], .014, 'bache_b', n=6)


def santon(robe, haut, bras, coiffe=None):
    """Santon d'argile peinte : socle de garrigue, robe ou jambes, buste, tête. Environ 60 cm."""
    tourne([(.20, 0), (.215, .012), (.215, .034), (.195, .046), (.01, .050)], (0, 0, 0), 'bois', 28)
    tourne([(.185, .046), (.16, .062), (.09, .070), (.01, .072)], (0, 0, 0), 'olive', 22)
    for k in range(5):
        a = k * 1.31 + .4
        ball((math.cos(a) * .15, math.sin(a) * .14, .066), (.05, .042, .032), 'calcaire', n=8)
    if robe == 'jupe':
        tourne([(.128, .066), (.134, .080), (.112, .18), (.074, .285), (.062, .31), (.01, .312)], (0, 0, 0), 'terre', 26)
        for k in range(11):
            a = k * 2 * math.pi / 11
            tube([(math.cos(a) * .131, math.sin(a) * .131, .075), (math.cos(a) * .108, math.sin(a) * .108, .19), (math.cos(a) * .072, math.sin(a) * .072, .285)], .009, 'terre', n=6)
        box((0, .122, .165), (.120, .030, .17), 'papier', (.30, 0, 0), bevel=.010)
    else:
        for s_ in (-1, 1):
            tube([(s_ * .046, .012, .08), (s_ * .050, .008, .18), (s_ * .040, 0, .30)], .040, 'cuir', n=14)
            ball((s_ * .050, .034, .078), (.066, .112, .046), 'gomme', n=14)
    tourne([(.066, .285), (.080, .33), (.088, .39), (.080, .43), (.044, .455), (.026, .475), (.01, .478)], (0, 0, 0), haut, 24)
    ring((0, 0, .305), .068, .012, 'bache_r', n=24)
    for pts in bras:
        tube(pts, .024, haut, n=12)
        ball(pts[-1], (.046, .046, .046), 'chair', n=12)
    ball((0, .004, .520), (.104, .108, .124), 'chair', n=24)
    f = .066 if coiffe == 'coiffe' else .050
    ball((0, f + .010, .513), (.026, .034, .032), 'chair', n=12)
    for s_ in (-1, 1):
        ball((s_ * .024, f - .002, .533), (.017, .014, .019), 'gomme', n=10)
        box((s_ * .024, f - .003, .549), (.024, .010, .005), 'cuir', (0, s_ * .15, 0), bevel=.002)
        ball((s_ * .034, f - .010, .507), (.028, .018, .020), 'terre', n=10)
    ball((0, f - .004, .491), (.034, .012, .010), 'bache_r', n=10)
    if coiffe == 'feutre':
        tourne([(.115, .562), (.120, .567), (.066, .574), (.062, .615), (.045, .630), (.01, .632)], (0, 0, 0), 'gomme', 26)
    elif coiffe == 'beret':
        ball((.012, 0, .582), (.150, .150, .046), 'bache_b', n=22)
        ball((.012, 0, .606), (.012, .012, .016), 'bache_b', n=8)
    elif coiffe == 'coiffe':
        ball((0, -.012, .540), (.124, .118, .118), 'papier', n=20)
        ball((0, .020, .518), (.106, .098, .118), 'chair', n=20)
        ball((0, -.050, .585), (.058, .058, .050), 'papier', n=14)
    elif coiffe == 'bonnet':
        tourne([(.061, .550), (.066, .556), (.060, .580), (.044, .612), (.01, .622)], (0, 0, 0), 'bache_r', 22)
        ball((.032, -.010, .624), (.046, .046, .046), 'papier', n=12)
    else:
        ball((0, -.010, .556), (.112, .112, .080), 'cuir', n=20)


def i_santon_s():
    """Force : le portefaix et son sac de blé."""
    santon('jambes', 'toile', [[(-.085, 0, .42), (-.135, .02, .47), (-.075, .01, .60)], [(.085, 0, .42), (.140, .02, .46), (.085, .01, .60)]])
    ball((0, -.01, .645), (.30, .17, .130), 'corde', n=22)
    for s_ in (-1, 1):
        ball((s_ * .155, -.01, .650), (.050, .060, .060), 'corde', n=10)
        ring((s_ * .132, -.01, .648), .036, .007, 'cuir', (0, math.pi / 2, 0), n=16)


def i_santon_p():
    """Perception : le guetteur et sa longue-vue."""
    santon('jambes', 'bache_b', [[(-.085, 0, .42), (-.125, .07, .44), (-.040, .140, .520)], [(.085, 0, .42), (.130, .03, .36), (.080, .06, .32)]], 'beret')
    for y, r in ((.105, .017), (.165, .021), (.230, .026)):
        cyl((-.024, y, .532 + (y - .1) * .10), r, .075, 'laiton', (math.pi / 2 - .10, 0, 0), n=18, bevel=.002)
    cyl((-.024, .268, .549), .022, .004, 'verre', (math.pi / 2 - .10, 0, 0), n=18, bevel=0)


def i_santon_e():
    """Endurance : le berger, sa cape et son bâton."""
    santon('jambes', 'drap', [[(-.085, 0, .42), (-.125, .05, .39), (-.150, .10, .41)], [(.085, 0, .42), (.115, .05, .36), (.050, .085, .35)]], 'feutre')
    tourne([(.150, .13), (.156, .14), (.128, .26), (.104, .38), (.060, .452), (.01, .458)], (0, -.030, 0), 'cuir', 26)
    tube([(-.150, .10, .07), (-.152, .10, .40), (-.150, .10, .60), (-.120, .10, .655), (-.085, .10, .62)], .010, 'bois', n=10)
    ball((.115, .10, .115), (.130, .075, .080), 'papier', n=16)
    ball((.060, .125, .150), (.050, .050, .055), 'gomme', n=12)


def i_santon_c():
    """Charisme : le tambourinaire, tambour long et galoubet."""
    santon('jambes', 'papier', [[(-.085, 0, .42), (-.130, .07, .40), (-.055, .115, .43)], [(.085, 0, .42), (.135, .05, .40), (.100, .125, .36)]], 'feutre')
    cyl((-.115, .060, .270), .058, .200, 'bois', n=24, bevel=.004)
    for z in (.175, .365):
        ring((-.115, .060, z), .059, .007, 'laiton', n=24)
    cyl((-.115, .060, .372), .054, .004, 'papier', n=24, bevel=0)
    cyl((-.030, .112, .462), .008, .120, 'bois', (.75, .3, 0), n=10, bevel=0)
    tube([(.100, .125, .36), (.020, .115, .40), (-.075, .075, .385)], .006, 'bois', n=8)


def i_santon_i():
    """Intelligence : la liseuse et son grand livre."""
    santon('jupe', 'bache_b', [[(-.085, 0, .42), (-.115, .06, .36), (-.050, .115, .385)], [(.085, 0, .42), (.115, .06, .36), (.050, .115, .385)]], 'coiffe')
    for s_ in (-1, 1):
        box((s_ * .046, .125, .418), (.092, .105, .010), 'bache_r', (.60, s_ * .22, 0), bevel=.002)
        box((s_ * .044, .122, .427), (.082, .094, .012), 'papier', (.60, s_ * .22, 0), bevel=.002)


def i_santon_a():
    """Agilité : la danseuse de farandole, bras levés."""
    santon('jupe', 'bache_r', [[(-.085, 0, .42), (-.150, .02, .49), (-.120, .02, .62)], [(.085, 0, .42), (.165, .04, .42), (.235, .05, .47)]], 'coiffe')
    box((.238, .055, .405), (.105, .009, .125), 'papier', (0, .18, 0), bevel=.004)


def i_santon_l():
    """Chance : le pêcheur et sa prise."""
    santon('jambes', 'bache_b', [[(-.085, 0, .42), (-.135, .06, .42), (-.120, .125, .50)], [(.085, 0, .42), (.125, .04, .35), (.095, .08, .29)]], 'bonnet')
    ball((-.120, .130, .400), (.034, .060, .170), 'chrome', n=18)
    box((-.120, .130, .305), (.010, .070, .040), 'chrome', bevel=.004)
    tourne([(.040, 0), (.052, .05), (.056, .055), (.044, .055), (.036, .008)], (.105, .085, .225), 'corde', 20)
    tube([(.052, .085, .28), (.105, .085, .33), (.158, .085, .28)], .005, 'corde', n=8)


def i_socle():
    """Caisse de présentation des trésors, plateau de bois ciré."""
    for k in range(5):
        for s_ in (-1, 1):
            box((0, s_ * .28, .075 + k * .128), (.64, .030, .118), 'planche', bevel=.006)
            box((s_ * .32, 0, .075 + k * .128), (.030, .56, .118), 'planche', bevel=.006)
    for x in (-1, 1):
        for y in (-1, 1):
            box((x * .315, y * .275, .34), (.060, .060, .68), 'bois', bevel=.008)
    box((0, 0, .698), (.72, .64, .036), 'bois', bevel=.010)
    for s_ in (-1, 1):
        box((s_ * .10, 0, .700), (.004, .62, .036), 'gomme', bevel=0)


def i_revue():
    """Fascicule d'atelier posé à plat ; la teinte vient du titre."""
    box((0, 0, .008), (.292, .386, .014), 'papier', bevel=.002)
    box((0, 0, .018), (.300, .394, .005), 'craie', (.012, .010, 0), bevel=.002)
    box((0, .125, .0225), (.240, .070, .003), 'fonte', bevel=0)
    ring((0, -.045, .022), .072, .008, 'fonte', n=24)
    for k in range(8):
        a = k * math.pi / 4
        box((math.cos(a) * .088, -.045 + math.sin(a) * .088, .0225), (.022, .018, .003), 'fonte', (0, 0, a), bevel=0)
    box((0, -.165, .0225), (.200, .014, .003), 'fonte', bevel=0)


def i_bouteille():
    """Bouteille de verre côtelée, étiquette nue ; la teinte vient de la boisson."""
    tourne([(.060, 0), (.074, .008), (.078, .03), (.078, .19), (.070, .235), (.040, .290), (.030, .330), (.030, .375), (.036, .380), (.036, .392), (.01, .394)], (0, 0, 0), 'lentille', 32)
    for k in range(14):
        a = k * 2 * math.pi / 14
        tube([(math.cos(a) * .074, math.sin(a) * .074, .195), (math.cos(a) * .060, math.sin(a) * .060, .258), (math.cos(a) * .034, math.sin(a) * .034, .315)], .0065, 'lentille', n=6)
    cyl((0, 0, .112), .0795, .105, 'papier', n=32, bevel=0)
    for z in (.066, .158):
        ring((0, 0, z), .0795, .003, 'laiton', n=32)
    cyl((0, 0, .402), .040, .022, 'laiton', n=24, bevel=.004)


def b_socle():
    """Soubassement de façade : deux assises de pierre et larmier, module de deux mètres."""
    for row in range(2):
        for k in range(3):
            w = (.62, .74, .60)[(k + row) % 3]
            x = -1 + sum((.62, .74, .60)[(i + row) % 3] + .013 for i in range(k)) + w / 2 + .007
            box((x, .035, .155 + row * .30), (w, .11 + .012 * ((k + row) % 2), .288), 'calcaire', bevel=.016)
    box((0, .030, .30), (2, .085, .60), 'beton', bevel=0)
    box((0, .055, .635), (2, .17, .07), 'calcaire', bevel=.014)


def b_chaine():
    """Chaîne d'angle : quatre pierres harpées, module de deux mètres. L'angle du mur est à l'origine."""
    for k in range(4):
        a, b = (.62, .36) if k % 2 else (.36, .62)
        box((-a / 2 + .045, -b / 2 + .045, .25 + k * .5), (a, b, .486), 'calcaire', bevel=.018)


def b_bandeau():
    """Bandeau d'étage mouluré, module de deux mètres."""
    box((0, .045, 0), (2, .13, .10), 'calcaire', bevel=.012)
    box((0, .070, .070), (2, .19, .045), 'calcaire', bevel=.012)
    box((0, .030, -.075), (2, .08, .05), 'calcaire', bevel=.010)


def b_balcon():
    """Balcon de fer forgé, module de deux mètres : dalle, consoles, garde-corps à volutes."""
    box((0, .33, 0), (2, .70, .10), 'calcaire', bevel=.018)
    for s_ in (-1, 1):
        x = s_ * .72
        tube([(x, .02, -.42), (x, .16, -.36), (x, .34, -.16), (x, .56, -.07)], .030, 'fonte', n=10)
        ring((x, .13, -.17), .070, .014, 'fonte', FLANC, n=18)
    for z, r in ((.14, .013), (.92, .022)):
        cyl((0, .62, z), r, 2, 'fonte', FLANC, n=12, bevel=0)
    for k in range(13):
        x = -.96 + k * .16
        cyl((x, .62, .51), .009, .84, 'fonte', n=8, bevel=0)
        if k % 3 == 1:
            for z, e in ((.36, 1), (.68, -1)):
                ring((x + e * .034, .62, z), .046, .008, 'fonte', FACE, n=16)
        elif k % 3 == 0:
            ball((x, .62, .53), (.042, .042, .066), 'fonte', n=10)
    for s_ in (-1, 1):
        cyl((s_ * .985, .32, .92), .018, .62, 'fonte', FACE, n=10, bevel=0)
        for k in range(4):
            cyl((s_ * .985, .10 + k * .15, .50), .008, .86, 'fonte', n=8, bevel=0)


def b_souche():
    """Souche de cheminée : enduit, couronne de briques et deux mitrons de terre cuite."""
    box((0, 0, .75), (1.05, .62, 1.5), 'beton', bevel=.02)
    for k, w in enumerate((1.14, 1.22)):
        box((0, 0, 1.52 + k * .075), (w, .70 + k * .08, .07), 'brique', bevel=.012)
    for s_ in (-1, 1):
        tourne([(.13, 0), (.14, .03), (.105, .10), (.100, .34), (.125, .37), (.125, .40), (.095, .40), (.085, .30), (.01, .28)], (s_ * .25, 0, 1.62), 'terre', 22)
    box((0, 0, .06), (1.12, .70, .12), 'acier', bevel=.01)


def devanture(nom, tole, bandeau, lettre, etat):
    """Devanture murale, 4,6 x 0,5 x 4 m : piédroits, rideau à lames, caisson de lettres. Enseignes inventées."""
    F = .12
    for s_ in (-1, 1):
        box((s_ * 2.18, .14, 1.42), (.24, .28, 2.84), 'beton', bevel=.02)
        box((s_ * 2.03, .16, 1.46), (.07, .16, 2.66), 'acier', bevel=.01)
        box((s_ * 2.18, .15, .16), (.30, .34, .32), 'fonte', bevel=.02)
    box((0, .16, 2.78), (4.5, .32, .16), 'acier', bevel=.015)
    cyl((0, .22, 2.62), .15, 3.98, tole, (0, math.pi / 2, 0), n=20)
    bas = .16 if etat == 'ferme' else 1.28
    box((0, .03, 1.35), (4.0, .05, 2.6), 'fonte', bevel=0)
    n = int((2.52 - bas) / .105)
    for k in range(n):
        cyl((0, F, bas + (k + .5) * .105), .052, 3.98, tole, (0, math.pi / 2, 0), n=8, bevel=0)
    box((0, F + .02, bas - .02), (4.0, .09, .10), 'acier', bevel=.015)
    for s_ in (-1, 1):
        cyl((s_ * .9, F + .09, bas), .022, .16, 'chrome', (0, math.pi / 2, 0), n=10)
    if etat != 'ferme':
        # Vitrine derrière le rideau à mi-hauteur : montants, tablettes et marchandises.
        for x in (-1.98, -.66, .66, 1.98):
            box((x, .11, .74), (.06, .08, 1.10), 'acier', bevel=.01)
        box((0, .11, .18), (4.0, .12, .12), 'acier', bevel=.01)
        box((0, .075, .74), (3.9, .012, 1.05), 'verre', bevel=0)
        for k, (x, l, h, m) in enumerate(((-1.6, .5, .46, 'corail'), (-1.05, .34, .30, 'creme'), (-.2, .62, .36, 'bois'), (.38, .3, .52, 'sarcelle'), (1.1, .44, .30, 'safran'), (1.62, .36, .44, 'drap'))):
            box((x, .14, .25 + h / 2), (l, .10, h), m, bevel=.02)
    # Caisson lumineux éteint, joues de tôle, équerres.
    box((0, .24, 3.36), (4.6, .42, .98), 'acier', bevel=.03)
    box((0, .455, 3.36), (4.44, .03, .84), bandeau, bevel=.01)
    for z in (2.93, 3.79):
        box((0, .47, z), (4.6, .05, .05), 'fonte', bevel=.01)
    for s_ in (-1, 1):
        tube([(s_ * 1.9, .05, 4.0), (s_ * 1.9, .24, 4.03), (s_ * 1.9, .30, 3.86)], .022, 'fonte')
        box((s_ * 2.28, .47, 3.36), (.05, .05, .9), 'fonte', bevel=.01)
    w = max(len(nom), 9)
    text(nom, (0, .475, 3.36), min(.66, 5.6 / w), lettre, depth=.03)
    for k, x in enumerate((-1.5, .7, 1.7)):
        box((x + .1, .474, 2.99 + .02 * k), (.10 + .05 * k, .012, .10), 'rouille', bevel=0)


def g_gaine():
    """Tronçon de gaine de soufflage, 6 m le long de x, axe à z=0 : viroles, brides, bouches, tirants."""
    a = (0, math.pi / 2, 0)
    cyl((0, .55, 0), .34, 6.0, 'acier', a, n=28, bevel=0)
    for k in range(7):
        ring((-3 + k, .55, 0), .345, .018 if k % 3 else .034, 'acier', a, n=28)
    for x in (-2, 0, 2):
        box((x, .90, -.10), (.86, .10, .26), 'fonte', (-.25, 0, 0), bevel=.01)
        for k in range(4):
            box((x, .955, -.19 + k * .062), (.78, .03, .012), 'acier', (-.7, 0, 0), bevel=0)
    for x in (-2.5, .5, 2.5):
        ring((x, .55, 0), .365, .012, 'fonte', a, n=24)
        for y in (.18, .92):
            cyl((x, y, .55), .011, 1.1, 'fonte', n=6, bevel=0)
        box((x, .10, 0), (.06, .30, .06), 'fonte', bevel=.008)


def g_service():
    """Tableau de service, 2,8 x 1,6 m : planning à fiches, clés, plan de principe, horloge arrêtée."""
    box((0, .03, .80), (2.8, .06, 1.6), 'bois', bevel=.015)
    box((-.52, .065, .72), (1.62, .02, 1.30), 'nuit', bevel=.006)
    text('SERVICE', (-.52, .08, 1.46), .17, 'craie', depth=.008)
    for r in range(6):
        z = 1.22 - r * .19
        box((-.52, .078, z - .085), (1.54, .008, .010), 'craie', bevel=0)
        for c in range(6):
            if (r * 5 + c * 3) % 7:
                box((.14 - c * .255, .084, z), (.21, .012, .125), ('papier', 'creme', 'safran', 'papier', 'corail')[(r * 3 + c) % 5], (0, ((r * c) % 3 - 1) * .03, 0), bevel=0)
    # Côté droit vu de face : crochets à clés sous l'horloge.
    box((.86, .07, .50), (.90, .03, .78), 'sarcelle', bevel=.01)
    for r in range(3):
        for c in range(5):
            x, z = 1.20 - c * .17, .78 - r * .23
            cyl((x, .10, z), .009, .05, 'laiton', (math.pi / 2, 0, 0), n=6, bevel=0)
            if (r + c * 2) % 5:
                ring((x, .115, z - .03), .022, .004, 'laiton', (math.pi / 2, 0, 0), n=10)
                box((x, .115, z - .095), (.020, .006, .085), 'acier', bevel=0)
    cyl((.86, .09, 1.24), .25, .09, 'fonte', (math.pi / 2, 0, 0), n=32)
    cyl((.86, .138, 1.24), .22, .012, 'craie', (math.pi / 2, 0, 0), n=32, bevel=0)
    for k in range(12):
        t = k * math.pi / 6
        box((.86 + math.sin(t) * .185, .147, 1.24 + math.cos(t) * .185), (.014, .006, .036), 'gomme', (0, t, 0), bevel=0)
    for t, l, w in ((-.9, .12, .018), (1.9, .17, .012)):
        box((.86 + math.sin(t) * l / 2, .152, 1.24 + math.cos(t) * l / 2), (w, .006, l), 'gomme', (0, t, 0), bevel=0)


def g_incendie():
    """Poste incendie mural, 1,5 x 1,9 m : dévidoir, lance, extincteur, seau à sable, panneau."""
    a = (math.pi / 2, 0, 0)
    box((-.18, .02, 1.10), (1.0, .04, 1.0), 'corail', bevel=.015)
    cyl((-.18, .10, 1.10), .06, .22, 'fonte', a, n=16)
    for y in (.09, .27):
        ring((-.18, y, 1.10), .36, .020, 'corail', a, n=36)
        for k in range(5):
            t = k * 2 * math.pi / 5
            tube([(-.18, y, 1.10), (-.18 + math.sin(t) * .36, y, 1.10 + math.cos(t) * .36)], .012, 'corail', n=6)
    for k in range(4):
        for y in (.13, .18, .23):
            ring((-.18, y, 1.10), .20 + k * .040, .021, 'gomme', a, n=30)
    tube([(.15, .20, 1.0), (.20, .26, .70), (.10, .24, .52), (-.05, .20, .60)], .020, 'gomme')
    cyl((-.08, .20, .66), .026, .26, 'laiton', (0, .5, 0), n=14)
    tube([(-.18, .06, 1.60), (-.18, .06, 1.90)], .030, 'corail')
    ring((-.18, .13, 1.70), .075, .012, 'corail', a, n=20)
    cyl((.58, .15, .52), .095, .52, 'corail', n=24, bevel=.03)
    ball((.58, .15, .79), (.095, .095, .06), 'corail', n=16)
    cyl((.58, .15, .88), .028, .10, 'laiton', n=12)
    box((.58, .20, .94), (.04, .16, .025), 'fonte', bevel=.008)
    tube([(.62, .15, .88), (.72, .20, .74), (.70, .22, .44)], .014, 'gomme')
    box((.58, .247, .52), (.12, .006, .18), 'craie', bevel=0)
    cyl((-.62, .20, .17), .15, .32, 'corail', r2=.19, n=24)
    cyl((-.62, .20, .32), .165, .02, 'terre', n=24, bevel=0)
    box((.52, .02, 1.42), (.46, .02, .46), 'corail', bevel=.01)
    text('FEU', (.52, .035, 1.42), .19, 'craie', depth=.006)


v_hash = lambda a, b: abs(math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1


def r_autorail():
    """Autorail de la Ceinture, 15 x 2,8 x 3,7 m, deux cabines, caisse ouverte (vitres disparues). Rail à z=0, plancher à 1,05."""
    L, W = 7.5, 1.40
    box((0, 0, .98), (2.72, 14.8, .14), 'fonte', bevel=.02)
    for k in range(9):
        box((-1.16 + k * .29, 0, 1.055), (.27, 14.2, .02), 'planche', bevel=.004)
    # Baies : portes à ±3,3 ; montants tous les 1,3 m entre les portes et les cabines.
    porte = lambda y: abs(abs(y) - 3.3) < .72
    for s_ in (-1, 1):
        x = s_ * W
        for a, b in ((-7.2, -4.02), (-2.58, 2.58), (4.02, 7.2)):
            m, l = (a + b) / 2, b - a
            box((x, m, 1.50), (.09, l, .96), 'sarcelle', bevel=.02)
            box((x + s_ * .012, m, 1.86), (.09, l, .07), 'safran', bevel=.01)
            box((x + s_ * .012, m, 1.10), (.09, l, .05), 'safran', bevel=.01)
            box((x, m, 1.995), (.13, l, .05), 'acier', bevel=.01)
            n = max(1, round(l / 1.3))
            for k in range(n + 1):
                box((x, a + l * k / n, 2.42), (.09, .10, .84), 'creme', bevel=.015)
            for k in range(n):
                y = a + l * (k + .5) / n
                box((x, y, 2.79), (.05, l / n - .1, .10), 'acier', bevel=.008)
        box((x, 0, 3.02), (.10, 14.5, .36), 'creme', bevel=.02)
        for y in (-3.3, 3.3):
            for e in (-1, 1):
                box((x, y + e * .70, 1.94), (.11, .07, 1.82), 'acier', bevel=.012)
                tube([(x + s_ * .08, y + e * .62, 1.25), (x + s_ * .13, y + e * .62, 1.7), (x + s_ * .08, y + e * .62, 2.3)], .016, 'laiton')
                # Vantaux repliés contre les montants.
                box((x - s_ * .16, y + e * .60, 1.94), (.24, .05, 1.74), 'sarcelle', bevel=.015)
            for k, z in enumerate((.42, .74)):
                box((x + s_ * (.12 - k * .06), y, z), (.30, 1.30, .05), 'fonte', bevel=.01)
        # Jupe, réservoirs, coffres sous caisse.
        for y, l, m in ((-1.35, 1.7, 'fonte'), (.55, 1.4, 'acier'), (1.95, .7, 'rouille')):
            box((s_ * 1.02, y, .60), (.56, l, .52), m, bevel=.04)
        cyl((s_ * .9, 0, .40), .16, 1.2, 'acier', FACE, n=18)
        text('LA CEINTURE', (x + s_ * .052, 0, 1.50), .34, 'creme', (math.pi / 2, 0, s_ * math.pi / 2), depth=.012)
        for y in (-5.6, 5.6):
            text('13', (x + s_ * .052, y, 1.50), .40, 'safran', (math.pi / 2, 0, s_ * math.pi / 2), depth=.012)
        for y, z, l in ((-6.2, 1.36, .34), (1.7, 1.28, .5), (4.7, 1.62, .3)):
            box((x + s_ * .05, y, z), (.012, l, .22), 'rouille', (.05, 0, 0), bevel=0)
    # Toit bombé.
    for k in range(9):
        a = (k - 4) * .34
        box((math.sin(a) * 1.44, 0, 2.62 + math.cos(a) * .86), (.52, 14.9, .06), 'creme' if k in (0, 8) else 'beton', (0, a, 0), bevel=.01)
    for y, l in ((-4.2, 1.5), (4.4, 1.2)):
        box((0, y, 3.60), (1.1, l, .24), 'acier', bevel=.04)
        for j in range(5):
            box((0, y - l * .4 + j * l * .2, 3.73), (.9, .06, .02), 'fonte', bevel=0)
    for k in range(3):
        box((.1, -1.2 + k * 1.05, 3.55), (1.5, .98, .035), 'nuit', (0, .06, 0), bevel=.008)
    # Cabines.
    for e in (-1, 1):
        y = e * L
        box((0, y, 1.46), (2.62, .16, 1.0), 'sarcelle', bevel=.07, seg=3)
        box((0, y + e * .03, 1.90), (2.66, .16, .09), 'safran', bevel=.03)
        box((0, y, 3.06), (2.66, .16, .40), 'creme', bevel=.06, seg=3)
        for x in (-1.30, -.44, .44, 1.30):
            box((x, y, 2.42), (.10, .13, .90), 'creme', bevel=.02)
        for x in (-.86, .86):
            phare(x, e * (L + .13), 1.42, .15) if e > 0 else cyl((x, y - .12, 1.42), .15, .10, 'corail', FACE, n=24)
            cyl((x, y + e * .16, 1.10), .055, .06, 'corail', FACE, n=14)
            cyl((x * .92, y + e * .30, .74), .06, .42, 'acier', FACE, n=16)
            cyl((x * .92, y + e * .52, .74), .20, .05, 'fonte', FACE, n=24)
        box((0, y + e * .06, .66), (2.5, .20, .50), 'fonte', bevel=.05)
        box((0, y + e * .24, .74), (.22, .40, .16), 'rouille', bevel=.03)
        text('AUBAGNE' if e < 0 else 'ST-CHARLES', (0, y + e * .10, 3.06), .26, 'safran', (math.pi / 2, 0, math.pi if e > 0 else 0), depth=.02)
        for x in (-.18, .18):
            tube([(x, y - e * .3, 3.58), (x, y - e * .02, 3.60), (x, y + e * .16, 3.61)], .035, 'laiton', taper=(.6, .8, 2.0))
        # Pupitre, manette, siège du conducteur, cloison basse.
        box((.42, y - e * .42, 1.62), (1.2, .46, .12), 'fonte', (e * .25, 0, 0), bevel=.02)
        box((.42, y - e * .30, 1.32), (1.1, .30, .52), 'nuit', bevel=.02)
        for j in range(4):
            cyl((.05 + j * .24, y - e * .40, 1.70), .07, .03, 'craie' if j % 2 else 'laiton', (e * .25, 0, 0), n=16)
        tube([(.98, y - e * .50, 1.66), (.98, y - e * .55, 1.92)], .02, 'acier')
        ball((.98, y - e * .55, 1.95), (.045, .045, .045), 'corail', n=12)
        box((-.86, y - e * 1.05, 1.55), (.90, .05, .98), 'bois', bevel=.02)
    # Banquettes de bois, deux de chaque côté du couloir, dos à dos.
    for y in (-5.4, -1.75, -.55, .65, 1.85, 5.4):
        for s_ in (-1, 1):
            for j in range(3):
                box((s_ * .88, y - .20 + j * .17, 1.50), (.82, .14, .035), 'bois', bevel=.01)
            for j in range(4):
                box((s_ * .88, y + .30 + j * .012, 1.62 + j * .13), (.82, .03, .105), 'bois', bevel=.01)
            for xx in (.52, 1.24):
                poutre([(s_ * xx, y - .22, 1.06), (s_ * xx, y - .20, 1.48), (s_ * xx, y + .30, 1.50), (s_ * xx, y + .34, 2.12)], .035, 'fonte')
            box((s_ * 1.20, y, 2.86), (.30, .9, .03), 'acier', bevel=.005)
        cyl((0, y, 3.33), .07, .05, 'lampe', n=14)
        cyl((0, y, 3.37), .11, .04, 'laiton', n=14)
    for x in (-.40, .40):
        tube([(x, -6.2, 2.95), (x, 0, 2.95), (x, 6.2, 2.95)], .016, 'laiton')
        for k in range(12):
            y = -5.5 + k
            ring((x, y, 2.80), .06, .010, 'cuir', FACE, n=12)
            box((x, y, 2.90), (.02, .02, .10), 'cuir', bevel=0)
    # Bogies.
    for e in (-1, 1):
        y = e * 4.9
        for s_ in (-1, 1):
            box((s_ * .98, y, .46), (.12, 2.5, .22), 'fonte', bevel=.03)
            for k in (-.85, .85):
                cyl((s_ * .75, y + k, .42), .42, .13, 'acier', FLANC, n=32)
                cyl((s_ * .68, y + k, .42), .46, .03, 'acier', FLANC, n=32)
                box((s_ * 1.06, y + k, .44), (.10, .30, .26), 'rouille', bevel=.03)
                for j in range(3):
                    ring((s_ * 1.0, y + k * .35, .62 + j * .06), .07, .014, 'acier', n=14)
        for k in (-.85, .85):
            cyl((0, y + k, .42), .06, 1.5, 'fonte', FLANC, n=12)
        box((0, y, .62), (1.7, .5, .18), 'fonte', bevel=.03)


def r_voie():
    """Coupon de voie, 6 m selon y : ballast, dix traverses usées, rails à patin, attaches."""
    for k in range(24):
        a, b = v_hash(k, 1), v_hash(k, 2)
        box(((a - .5) * 2.9, -2.9 + k * .252, .012 + b * .012), (.5 + a * .5, .36, .05), 'beton', ((a - .5) * .12, (b - .5) * .10, a * 3), bevel=.01, seg=1)
    box((0, 0, .008), (3.3, 6.0, .045), 'beton', bevel=.012)
    for k in range(10):
        a = v_hash(k, 3)
        box(((a - .5) * .08, -2.7 + k * .6, .055), (2.45, .235, .10), 'planche' if k % 4 else 'bois', (0, 0, (a - .5) * .03), bevel=.018)
        for s_ in (-1, 1):
            box((s_ * .765, -2.7 + k * .6, .110), (.32, .17, .02), 'rouille', bevel=.004, seg=1)
            for e in (-1, 1):
                cyl((s_ * .765 + e * .115, -2.7 + k * .6, .135), .018, .05, 'fonte', n=6, bevel=0)
    for s_ in (-1, 1):
        x = s_ * .765
        box((x, 0, .127), (.13, 6.0, .018), 'rouille', bevel=.004, seg=1)
        box((x, 0, .185), (.020, 6.0, .12), 'rouille', bevel=0)
        box((x, 0, .255), (.068, 6.0, .045), 'acier', bevel=.012)


def r_heurtoir():
    """Heurtoir de fin de voie, 2,8 x 1,6 m."""
    for s_ in (-1, 1):
        poutre([(s_ * .765, -1.2, .2), (s_ * .765, .1, 1.05), (s_ * .765, .1, .1)], .12, 'fonte')
        poutre([(s_ * .765, -.7, .1), (s_ * .765, .1, .62)], .09, 'fonte')
        cyl((s_ * .80, .34, 1.02), .20, .10, 'fonte', FACE, n=24)
        cyl((s_ * .80, .22, 1.02), .09, .26, 'acier', FACE, n=16)
    box((0, .10, 1.02), (2.8, .20, .42), 'corail', bevel=.03)
    for k in range(5):
        box((-1.12 + k * .56, .205, 1.02), (.20, .012, .42), 'craie', (0, .5, 0), bevel=0)
    cyl((0, .10, 1.42), .13, .10, 'lampe_v', FACE, n=20)
    ring((0, .10, 1.42), .14, .025, 'fonte', FACE, n=20)
    box((0, .10, 1.27), (.08, .08, .14), 'fonte', bevel=.01)


def r_levier():
    """Levier d'aiguille, 1,7 m : bâti, contrepoids, tringle, lanterne à damier."""
    box((0, 0, .06), (.95, .60, .12), 'planche', bevel=.02)
    for s_ in (-1, 1):
        box((s_ * .11, 0, .36), (.04, .40, .52), 'fonte', bevel=.02)
    cyl((0, 0, .50), .05, .34, 'acier', FLANC, n=16)
    tube([(0, 0, .50), (0, .16, .95), (0, .36, 1.52)], .026, 'acier')
    cyl((0, .39, 1.60), .032, .24, 'cuir', (-.35, 0, 0), n=14)
    box((0, -.36, .40), (.12, .52, .05), 'fonte', (.2, 0, 0), bevel=.01)
    cyl((0, -.62, .34), .21, .16, 'corail', FLANC, n=28, bevel=.03)
    cyl((-.60, 0, .13), .025, .9, 'acier', FLANC, n=10)
    cyl((.34, 0, .80), .03, 1.40, 'fonte', n=12)
    for k in range(4):
        a = k * math.pi / 2
        box((.34 + math.sin(a) * .13, math.cos(a) * .13, 1.42), (.24, .015, .24), 'craie' if k % 2 else 'safran', (0, 0, -a), bevel=.004)
    cyl((.34, 0, 1.60), .15, .10, 'fonte', r2=.05, n=20)
    box((.34, 0, 1.28), (.28, .28, .03), 'fonte', bevel=.008)


def r_horloge():
    """L'Horloge : cadran de 4,4 m, œil de verre au centre, douze repères, cadre de fonte à rivets. Adossée à y=0."""
    cyl((0, .16, 0), 2.10, .30, 'fonte', FACE, n=64)
    ring((0, .30, 0), 2.10, .11, 'laiton', FACE, n=72)
    ring((0, .30, 0), 1.86, .035, 'fonte', FACE, n=64)
    cyl((0, .315, 0), 1.84, .03, 'craie', FACE, n=64, bevel=0)
    for k in range(60):
        a = k * math.pi / 30
        g = k % 5 == 0
        box((math.sin(a) * (1.58 if g else 1.72), .335, math.cos(a) * (1.58 if g else 1.72)), (.10 if g else .025, .02, .38 if g else .12), 'gomme' if k else 'corail', (0, a, 0), bevel=0)
    for k in range(24):
        a = k * math.pi / 12
        ball((math.sin(a) * 2.00, .335, math.cos(a) * 2.00), (.035, .025, .035), 'laiton', n=8)
    ring((0, .36, 0), .42, .06, 'laiton', FACE, n=40)
    cyl((0, .36, 0), .40, .06, 'fonte', FACE, n=36)
    ball((0, .38, 0), (.33, .16, .33), 'lampe', n=28)
    ball((0, .50, 0), (.12, .05, .12), 'gomme', n=18)
    for s_ in (-1, 1):
        tube([(s_ * 1.3, .05, 1.75), (s_ * 1.5, .10, 2.5), (s_ * 1.2, .05, 3.0)], .05, 'fonte')
        tube([(s_ * 2.0, .06, -.6), (s_ * 2.5, .08, -1.4), (s_ * 2.4, .06, -2.6)], .045, 'acier')
        box((s_ * 2.4, .10, -2.7), (.36, .22, .46), 'fonte', bevel=.02)
    box((0, .12, -2.52), (3.2, .20, .52), 'nuit', bevel=.03)
    text('TOUT EST À L’HEURE', (0, .235, -2.52), .27, 'safran', depth=.02)


def r_trotteuse():
    """Aiguille d'horloge de 1 m, pivot à l'origine, plane selon x : le jeu la fait tourner."""
    box((0, 0, .44), (.030, .085, .96), 'gomme', bevel=.012)
    box((0, 0, -.14), (.030, .13, .22), 'gomme', bevel=.02)
    cyl((0, 0, 0), .10, .05, 'laiton', FLANC, n=20)


def r_guichet():
    """Guichet de bois, 3,2 x 1,4 x 2,9 m : soubassement mouluré, grille, marquise, horaires."""
    box((0, 0, .08), (3.2, 1.4, .16), 'fonte', bevel=.02)
    box((0, 0, .62), (3.06, 1.28, .92), 'bois_rouge', bevel=.02)
    for k in range(4):
        box((-1.14 + k * .76, .655, .62), (.62, .04, .70), 'bois', bevel=.02)
    box((0, .16, 1.12), (3.2, 1.55, .07), 'bois', bevel=.025)
    for x in (-1.48, -.52, .52, 1.48):
        for y in (-.58, .58):
            box((x, y, 1.80), (.10, .10, 1.34), 'bois_rouge', bevel=.02)
    box((0, -.60, 1.80), (3.0, .05, 1.34), 'bois', bevel=.01)
    for k in range(-1, 2):
        if k:
            box((k * 1.0, .58, 1.72), (.86, .02, 1.12), 'verre', bevel=0)
    for k in range(9):
        cyl((-.40 + k * .10, .58, 1.92), .010, .80, 'laiton', n=8, bevel=0)
    for z in (1.52, 2.30):
        box((0, .58, z), (.98, .05, .05), 'laiton', bevel=.01)
    box((0, 0, 2.54), (3.5, 1.75, .14), 'bois_rouge', bevel=.04, seg=3)
    box((0, .84, 2.70), (2.2, .08, .36), 'nuit', bevel=.02)
    text('BILLETS', (0, .885, 2.70), .28, 'safran', depth=.015)
    for x, m in ((-1.0, 'papier'), (1.0, 'creme')):
        box((x, .60, 1.78), (.50, .012, .70), m, bevel=0)
        for k in range(7):
            box((x - .02, .609, 2.04 - k * .085), (.38 - .06 * (k % 3), .004, .022), 'gomme', bevel=0)
    cyl((.30, .30, 1.18), .06, .06, 'laiton', n=16)
    ball((.30, .30, 1.23), (.05, .05, .035), 'laiton', n=14)
    for k in range(3):
        box((-.30, .30, 1.165 + k * .022), (.24, .30, .018), 'papier', (0, 0, k * .2), bevel=0)


def r_descente():
    """Édicule d'escalier, 2,6 x 2,6 x 3,3 m : murets carrelés, marches qui plongent, enseigne et marquise. Entrée en +y."""
    for e in (-1, 1):
        box((e * 1.16, 0, .55), (.26, 2.5, 1.10), 'beton', bevel=.03)
        for k in range(5):
            for j in range(2):
                box((e * 1.295, -.98 + k * .49, .34 + j * .40), (.012, .46, .37), 'sarcelle' if j else 'creme', bevel=0)
        box((e * 1.16, 0, 1.14), (.34, 2.6, .09), 'calcaire', bevel=.025)
        for y in (-1.12, 1.12):
            box((e * 1.16, y, 2.0), (.12, .12, 1.72), 'fonte', bevel=.02)
            tube([(e * 1.10, y, 2.35), (e * .92, y, 2.62), (e * .62, y, 2.78)], .028, 'fonte')
        tube([(e * .94, 1.2, 1.02), (e * .94, .9, 1.02), (e * .94, -1.0, .35)], .026, 'laiton')
        for k in range(6):
            cyl((e * 1.16, -.86 + k * .345, 1.50), .012, .66, 'fonte', n=8, bevel=0)
        box((e * 1.16, 0, 1.84), (.05, 2.2, .05), 'fonte', bevel=.01)
    for k in range(6):  # marches : les premières se voient, le reste est noir
        box((0, 1.05 - k * .32, .13 - k * .02), (2.04, .32, .05), 'calcaire' if k < 2 else 'gomme', bevel=.01)
        box((0, 1.19 - k * .32, .158 - k * .02), (2.0, .04, .01), 'safran' if k < 2 else 'gomme', bevel=0)
    box((0, -1.12, 1.45), (2.1, .14, 2.7), 'beton', bevel=.02)
    box((0, -1.03, 1.10), (1.94, .06, 1.98), 'gomme', bevel=0)
    for x in (-.34, .34):
        box((x * 1.42, -.98, 1.10), (.92, .05, 1.94), 'bois_rouge', bevel=.02)
        box((x * 1.42, -.95, 1.50), (.62, .02, .74), 'gomme', bevel=.01)
        cyl((x * .35, -.92, 1.05), .022, .34, 'laiton', n=12)
    n = 10
    for k in range(n):
        a = -1.05 + 2.1 * (k + .5) / n
        box((math.sin(a) * 1.55, 0, 1.45 + math.cos(a) * 1.55), (.36, 2.75, .05), 'tole', (0, a, 0), bevel=.01)
    box((0, 1.36, 2.62), (1.96, .10, .44), 'nuit', bevel=.025)
    box((0, 1.40, 2.62), (1.86, .03, .34), 'creme', bevel=.01)
    text('QUAI ZÉRO', (0, 1.425, 2.63), .27, 'nuit', depth=.012)
    for x in (-.86, .86):
        tube([(x, 1.3, 2.90), (x, 1.55, 3.0), (x, 1.62, 2.94)], .016, 'fonte')
        ball((x, 1.62, 2.86), (.14, .14, .16), 'lampe', n=16)


def r_voute():
    """Travée de voûte de gare souterraine : portée 30 m (x), 6 m (y), naissance à z=0, clef à 5,6 m."""
    n, A, B = 26, 15.0, 5.6
    P = [(A * math.cos(math.pi * k / n), B * math.sin(math.pi * k / n)) for k in range(n + 1)]
    for k in range(n):
        (x0, z0), (x1, z1) = P[k], P[k + 1]
        l, a = math.hypot(x1 - x0, z1 - z0), math.atan2(z1 - z0, x1 - x0)
        m = ((x0 + x1) / 2, (z0 + z1) / 2)
        r = math.hypot(m[0] / A ** 2, m[1] / B ** 2)
        nx, nz = m[0] / A ** 2 / r, m[1] / B ** 2 / r
        for j in range(4):
            box((m[0] + nx * .10, -2.02 + j * 1.36, m[1] + nz * .10), (l - .03, 1.33, .20), 'blanc' if (k * 3 + j * 5) % 11 else 'beton', (0, -a, 0), bevel=0)
        box((m[0] + nx * .22, 0, m[1] + nz * .22), (l + .06, 6.0, .10), 'beton', (0, -a, 0), bevel=0)
        for e in (-1, 1):
            box((m[0] - nx * .06, e * 2.86, m[1] - nz * .06), (l + .04, .28, .46), 'sarcelle' if k % 2 else 'nuit', (0, -a, 0), bevel=0)
    for x in (-5.2, 5.2):
        z = B * math.sqrt(1 - (x / A) ** 2)
        tube([(x, -3, z - .22), (x, 0, z - .26), (x, 3, z - .22)], .05, 'fonte', n=8)


CRAFT = {'goeland_a': (lambda: goeland(.62, .28), 1800, 256), 'goeland_b': (lambda: goeland(.20, -.16), 1800, 256), 'goeland_c': (lambda: goeland(-.34, -.62), 1800, 256), 'i_santon_s': (i_santon_s, 3600, 512), 'i_santon_p': (i_santon_p, 3600, 512), 'i_santon_e': (i_santon_e, 3600, 512), 'i_santon_c': (i_santon_c, 3600, 512), 'i_santon_i': (i_santon_i, 3600, 512), 'i_santon_a': (i_santon_a, 3600, 512), 'i_santon_l': (i_santon_l, 3600, 512),
         'i_socle': (i_socle, 700, 512), 'i_revue': (i_revue, 500, 256), 'i_bouteille': (i_bouteille, 1500, 256),
         'b_socle': (b_socle, 260, 512), 'b_chaine': (b_chaine, 200, 512), 'b_bandeau': (b_bandeau, 90, 256), 'b_balcon': (b_balcon, 2600, 512), 'b_souche': (b_souche, 700, 512),
         'g_vitrine': (g_vitrine, 2200, 512), 'g_caisse': (g_caisse, 2200, 512), 'g_chariot': (g_chariot, 2600, 512), 'g_projecteur': (g_projecteur, 3400, 512),
         'g_paravent': (g_paravent, 900, 512), 'g_but': (g_but, 2600, 512), 'g_tambour': (g_tambour, 2200, 512), 'g_eolienne': (g_eolienne, 3000, 512),
         'm_skiff': (m_skiff, 9000, 1024), 'm_vedette': (m_vedette, 9000, 1024), 'm_chaland': (m_chaland, 9000, 1024), 'm_peage': (m_peage, 7000, 1024), 'm_mine': (m_mine, 3000, 512), 'm_colis': (m_colis, 3200, 512), 'm_ponton': (m_ponton, 10000, 1024), 'm_epave': (m_epave, 8000, 1024), 'g_pales': (g_pales, 900, 256),
         'g_devanture': (lambda: devanture('BRICO-CIGALE', 'sarcelle', 'safran', 'gomme', 'ferme'), 6000, 1024),
         'g_devanture_b': (lambda: devanture('SOMMEIL & FILS', 'creme', 'nuit', 'craie', 'ouvert'), 6000, 1024),
         'g_devanture_c': (lambda: devanture('TOUT À DIX BALLES', 'corail', 'corail', 'craie', 'ouvert'), 6000, 1024),
         'r_autorail': (r_autorail, 16000, 2048), 'r_voie': (r_voie, 2400, 512), 'r_heurtoir': (r_heurtoir, 1600, 512), 'r_levier': (r_levier, 2200, 512), 'r_horloge': (r_horloge, 6000, 1024),
         'r_trotteuse': (r_trotteuse, 200, 256), 'r_guichet': (r_guichet, 3600, 1024), 'r_voute': (r_voute, 3600, 1024), 'r_descente': (r_descente, 5200, 1024),
         'g_gaine': (g_gaine, 2600, 512), 'g_service': (g_service, 3000, 1024), 'g_incendie': (g_incendie, 4200, 512),
         's_literie': (s_literie, 1200, 512), 's_presse': (s_presse, 3000, 1024), 's_grille': (s_grille, 3000, 1024), 's_respirateur': (s_respirateur, 3000, 1024), 's_lutrin': (s_lutrin, 3000, 1024), 's_trone': (s_trone, 3000, 1024),
         'f_communes': (f_communes, 2200, 512),
         'f_rade': (f_rade, 2200, 512),
         'f_gilets': (f_gilets, 2200, 512),
         'f_syndicat': (f_syndicat, 2200, 512),
         'f_vigies': (f_vigies, 2200, 512),
         'f_insulaires': (f_insulaires, 2200, 512),
         'f_aiguilleurs': (f_aiguilleurs, 2200, 512),
         'f_arsenal': (f_arsenal, 2200, 512),
         'f_francs': (f_francs, 2200, 512),
         'f_convention': (f_convention, 2200, 512),
         'f_lys': (f_lys, 2200, 512),
         'f_sociale': (f_sociale, 2200, 512),
         'f_commissariat': (f_commissariat, 2200, 512),
         'f_amiraute': (f_amiraute, 2200, 512),
         'f_concorde': (f_concorde, 2200, 512),
         'f_sansdossier': (f_sansdossier, 2200, 512),
         'f_charte': (f_charte, 2200, 512),
         'n_pupitre': (n_pupitre, 5200, 512), 'n_abri': (n_abri, 8000, 1024),
         'z_etabli': (z_etabli, 3600, 1024), 'z_lot': (z_lot, 700, 512), 'z_lot_b': (z_lot_b, 700, 512),
         'z_mur': (z_mur, 1500, 512), 'z_mur_b': (z_mur_b, 1500, 512), 'z_toit': (z_toit, 200, 512), 'z_fresque': (z_fresque, 2200, 512), 'z_fresque_b': (z_fresque_b, 2200, 512),
         'z_atelier': (z_atelier, 3600, 1024), 'z_abri': (z_abri, 2000, 1024), 'z_maison': (z_maison, 4500, 1024), 'z_immeuble': (z_immeuble, 9500, 1024), 'z_tour': (z_tour, 11000, 1024), 'z_chaufferie': (z_chaufferie, 5000, 1024), 'z_gardecorps': (z_gardecorps, 420, 256), 'z_rampe': (z_rampe, 300, 256), 'z_potence': (z_potence, 900, 256),
         'y_mat': (y_mat, 1500, 512), 'y_socle': (y_socle, 900, 512), 'y_fleche': (y_fleche, 7000, 1024), 'y_moufle': (y_moufle, 1500, 256), 'y_cable': (y_cable, 60, 64), 'y_tranche': (y_tranche, 6500, 1024), 'y_membrures': (y_membrures, 6000, 1024), 'y_proue': (y_proue, 6000, 1024), 'y_poupe': (y_poupe, 6000, 1024), 'y_chateau': (y_chateau, 9000, 1024), 'y_echafaud': (y_echafaud, 3500, 512),
         'p_cadre': (p_cadre, 8000, 1024), 'p_torse': (p_torse, 4500, 512), 'p_casque': (p_casque, 4200, 512), 'p_lueur': (p_lueur, 400, 64), 'p_bras': (p_bras, 1400, 256),
         'p_epaule': (p_epaule, 2800, 512), 'p_avant': (p_avant, 2000, 512), 'p_brassard': (p_brassard, 1600, 256), 'p_cuisse': (p_cuisse, 1300, 256), 'p_cuissard': (p_cuissard, 1900, 512),
         'p_tibia': (p_tibia, 1500, 256), 'p_jambiere': (p_jambiere, 2400, 512), 'p_ceramique': (p_ceramique, 700, 256), 'p_verin': (p_verin, 700, 128), 'p_joint': (p_joint, 900, 128),
         'v_roue': (v_roue, 1600, 512), 'v_dauphine': (v_dauphine, 9000, 1024), 'v_phocea': (v_phocea, 9000, 1024), 'v_fourgon': (v_fourgon, 8000, 1024),
         'v_draisine': (v_draisine, 9000, 1024), 'v_betaillere': (v_betaillere, 9500, 1024), 'v_train': (v_train, 9500, 1024), 'v_scooter': (v_scooter, 7000, 1024),
         'a_corps': (a_corps, 6500, 1024), 'a_tete': (a_tete, 3600, 512), 'a_optique': (a_optique, 300, 64), 'a_oeil': (a_oeil, 400, 64), 'a_bras': (a_bras, 2200, 512), 'a_avant': (a_avant, 2200, 512),
         'a_cuisse': (a_cuisse, 1800, 512), 'a_tibia': (a_tibia, 2200, 512), 'a_drone': (a_drone, 7000, 1024), 'a_helice': (a_helice, 420, 128), 'a_tourelle': (a_tourelle, 6500, 1024), 'a_grue': (a_grue, 9000, 1024),
         'a_patte': (a_patte, 2600, 512), 'a_rempart': (a_rempart, 8000, 1024), 'a_roue': (a_roue, 2200, 512), 'a_fin': (a_fin, 5000, 1024), 'a_borne': (a_borne, 5500, 1024), 'a_cloche': (a_cloche, 9000, 1024),
         'panneau': (panneau, 5000, 1024), 'bitte': (bitte, 1400, 512), 'amarrage': (amarrage, 9000, 1024), 'peche': (peche, 14000, 1024), 'etendoir': (etendoir, 9000, 1024), 'jarres': (jarres, 11000, 1024), 'outils': (outils, 9000, 1024), 'signal': (signal, 6500, 1024),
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
    if o.name == 'r_autorail':  # caisse ouverte : la lumière du jour y entre, le lancer d'occlusion la voit fermée
        ao = .5 + .5 * ao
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


def sans_dos(o):
    """Voûte vue de loin : la décimation déchire les carreaux, on retire plutôt leur dos (rayon 22,9 m)."""
    import bmesh
    b = bmesh.new()
    b.from_mesh(o.data)
    haut = lambda f: f.normal.dot((f.calc_center_median() * Vector((1, 0, 1)) + Vector((0, 0, 17.3))).normalized())
    bmesh.ops.delete(b, geom=[f for f in b.faces if haut(f) > .7], context='FACES')
    b.to_mesh(o.data)
    b.free()
    return o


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
    o.name = name
    A, N, O = bake(o, size)
    low = sans_dos(C.copy(o)) if name == 'r_voute' else C.decimate(C.copy(o), max(min(300, C.tris(o) * .6), C.tris(o) * .2))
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
