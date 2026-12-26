"""Outils partagés : extraction de maillage évalué, allègement, atlas, export « .mm »."""
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import pack  # noqa: E402


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def only(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def join(objs):
    only(objs)
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def decimate(o, target):
    n = tris(o)
    if n > target * 1.05:
        m = o.modifiers.new('allegement', 'DECIMATE')
        m.ratio = target / n
        m.use_collapse_triangulate = True
        only([o])
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def copy(o):
    c = o.copy()
    c.data = o.data.copy()
    bpy.context.collection.objects.link(c)
    return c


def arrays(o, uvname=None):
    """Sommets par coin : position, normale, texture, matériau ; repère du jeu."""
    me = o.data
    me.calc_loop_triangles()
    nl, nv, nt = len(me.loops), len(me.vertices), len(me.loop_triangles)
    co, vi, no, uv, tl, mi = np.empty(nv * 3, 'f4'), np.empty(nl, 'i4'), np.empty(nl * 3, 'f4'), np.zeros(nl * 2, 'f4'), np.empty(nt * 3, 'i4'), np.empty(nt, 'i4')
    me.vertices.foreach_get('co', co)
    me.loops.foreach_get('vertex_index', vi)
    me.corner_normals.foreach_get('vector', no)
    layer = me.uv_layers.get(uvname) if uvname else me.uv_layers.active
    if layer:
        layer.data.foreach_get('uv', uv)
    me.loop_triangles.foreach_get('loops', tl)
    me.loop_triangles.foreach_get('material_index', mi)
    game = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    return game(co.reshape(-1, 3)[vi]), game(no.reshape(-1, 3)), uv.reshape(-1, 2), tl.reshape(-1, 3), mi, vi


def pixels(img, size):
    """Image Blender -> tableau RVBA uint8, premier rang en haut."""
    w, h = img.size
    a = np.empty(w * h * 4, 'f4')
    img.pixels.foreach_get(a)
    im = Image.fromarray(np.clip(np.round(a.reshape(h, w, 4)[::-1] * 255), 0, 255).astype('u1'))
    return im.resize((size, size), Image.LANCZOS) if im.size != (size, size) else im


def save(out, name, lods, albedo, normal, orm, extra=None, quality=80, joints=None):
    """lods : [(pos, nrm, uv, tris[, joints, poids])]. Textures : images PIL."""
    blobs = []
    head = {'kind': 'model', 'name': name, 'lods': [pack.mesh(blobs, *l) for l in lods]}
    head['tex'] = {'albedo': pack.image(blobs, albedo, quality), 'normal': pack.image(blobs, normal.convert('RGB'), quality + 6), 'orm': pack.image(blobs, orm.convert('RGB'), quality)}
    head.update(extra or {})
    n = pack.write(Path(out) / (name + '.mm'), head, blobs)
    print('@', name, [l[3].shape[0] for l in lods], n // 1024, 'Kio', flush=True)
