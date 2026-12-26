#!/usr/bin/env python3
"""Convertit les objets scannés Poly Haven (CC0) en modèles de jeu légers.

    python tools/blender/build_props.py SOURCES SORTIE [nom ...]
"""
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
import common as C  # noqa: E402

# nom de sortie : (source, filtre d'objets, triangles, taille d'image, rotation Y en quarts de tour, options)
P = {
    'barrel': ('Barrel_01', None, 2600, 1024, 0), 'barrel_rust': ('barrel_03', None, 1500, 1024, 0), 'stove': ('barrel_stove', None, 4000, 512, 0),
    'bench': ('painted_wooden_bench', None, 700, 512, 2), 'crate': ('wooden_crate_02', None, 3000, 1024, 0), 'crate_small': ('wooden_crate_01', None, 3000, 512, 0),
    'crate_military': ('wooden_military_crate', None, 5000, 1024, 0), 'lamp': ('street_lamp_01', None, 6000, 1024, 0), 'boulder': ('namaqualand_boulder_04', None, 5000, 1024, 0),
    'boulder_flat': ('namaqualand_boulder_02', None, 4000, 1024, 0), 'trashbag': ('trashbag', None, 1800, 512, 0),
    'carton': ('cardboard_box_01', None, 1600, 512, 0), 'cement': ('cement_bag', None, 844, 512, 0), 'sacks': ('compost_bags', '_floorstacked', 4000, 512, 0),
    'planter': ('planter_box_01', None, 3000, 512, 0), 'cafe_table': ('outdoor_table_chair_set_01', '_table', 3000, 512, 0), 'cafe_chair': ('outdoor_table_chair_set_01', '_chair_01', 3000, 512, 0),
    'aircon': ('exterior_aircon_unit', '_rusted', 4000, 512, 0), 'hydrant': ('fire_hydrant', '_aged', 5000, 512, 0), 'generator': ('portable_generator', None, 7000, 1024, 0),
    'shelf': ('steel_frame_shelves_03', None, 5000, 1024, 0), 'rack': ('worn_metal_rack', None, 5000, 1024, 0), 'shrub': ('shrub_02', '_a', 5000, 512, 0, {'alpha': 1}),
    'shrub_dry': ('shrub_01', None, 6000, 512, 0, {'alpha': 1, 'thin': .10}), 'weed': ('weed_plant_02', '_a_LOD0', 1500, 512, 0, {'alpha': 1}), 'firepit': ('stone_fire_pit', None, 3000, 512, 0),
    'bed': ('old_bed_frame', None, 7000, 1024, 0), 'trunk': ('dead_tree_trunk_02', None, 4500, 1024, 0), 'log': ('dead_tree_trunk', None, 3000, 512, 0), 'buoy': ('ocean_buoy', None, 5000, 512, 0),
    'barrier': ('concrete_road_barrier', None, 1800, 512, 0), 'car': ('covered_car', None, 10000, 1024, 0), 'ammobox': ('ammo_box', None, 2400, 512, 0), 'medbox': ('medical_box', None, 2400, 512, 0),
    'tv': ('Television_01', None, 1900, 512, 0), 'radio': ('vintage_radio_transceiver', None, 7000, 1024, 0), 'toolbox': ('metal_toolbox', None, 4000, 512, 0), 'toolchest': ('metal_tool_chest', None, 5000, 512, 0),
    'drillpress': ('old_drill_press', None, 6000, 1024, 0), 'tyre': ('old_tyre', None, 1800, 512, 0), 'propane': ('propane_tank', None, 2400, 512, 0), 'payphone': ('korean_public_payphone_01', None, 6000, 1024, 0),
    'desk': ('metal_office_desk', None, 5000, 512, 0), 'cabinet': ('drawer_cabinet', None, 5000, 512, 0), 'chair': ('SchoolChair_01', None, 3000, 512, 0), 'chair_plastic': ('plastic_monobloc_chair_01', None, 2400, 512, 0),
    'sofa': ('Sofa_01', None, 4000, 1024, 0), 'table': ('WoodenTable_01', None, 950, 512, 0), 'register': ('CashRegister_01', None, 5000, 1024, 0), 'barber': ('BarberShopChair_01', None, 4200, 1024, 0),
    'horsehead': ('horse_head', None, 4500, 512, 0), 'sledgehammer': ('sledgehammer_01', None, 2000, 512, 0), 'bat': ('baseball_bat', None, 1400, 512, 0), 'crowbar': ('crowbar_01', None, 1400, 512, 0),
    'machete': ('machete', None, 1800, 512, 0), 'duck': ('rubber_duck_toy', None, 2000, 512, 0), 'gnome': ('garden_gnome', None, 5000, 512, 0), 'teaset': ('tea_set_01', None, 6000, 512, 0),
    'oillamp': ('vintage_oil_lamp', None, 3000, 512, 0), 'utilitybox': ('utility_box_01', None, 2600, 512, 0), 'powerbox': ('power_box_01', None, 3000, 512, 0),
    'trashcan': ('metal_trash_can', 'can_rust|can_lid', 5000, 512, 0), 'handtruck': ('hand_truck', None, 5000, 512, 0), 'compressor': ('old_military_compressor', None, 9000, 1024, 0),
    'lifebuoy': ('lifebuoy', None, 2500, 512, 0), 'laptop': ('classic_laptop', None, 4000, 512, 0), 'rat': ('street_rat', None, 5000, 512, 0), 'gasmask': ('old_gas_mask', None, 5000, 512, 0),
}


def tex(node_input):
    n = node_input
    for _ in range(6):
        if not n.is_linked:
            return None
        node = n.links[0].from_node
        if node.type == 'TEX_IMAGE':
            return node.image
        n = next((i for i in node.inputs if i.is_linked), None)
        if n is None:
            return None


def maps(mat, size):
    """Couleur (avec opacité), normale, occlusion/rugosité/métal d'un matériau glTF."""
    b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    col, nor, orm = tex(b.inputs['Base Color']), tex(b.inputs['Normal']), tex(b.inputs['Roughness'])
    flat = lambda c: Image.new('RGBA', (size, size), tuple(int(round(v * 255)) for v in c))
    A = C.pixels(col, size) if col else flat([*(np.array(b.inputs['Base Color'].default_value[:3]) ** (1 / 2.2)), 1])
    if b.inputs['Transmission Weight'].default_value > .5:
        A = flat([.35, .42, .42, 1])
    N = C.pixels(nor, size) if nor else flat([.5, .5, 1, 1])
    O = C.pixels(orm, size) if orm else flat([1, b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value, 1])
    return A, N, O


def islands(o):
    import scipy.sparse as sp
    from scipy.sparse.csgraph import connected_components
    me = o.data
    e = np.empty(len(me.edges) * 2, 'i4')
    me.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    n = len(me.vertices)
    return connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]


def thin(o, target):
    """Garde une partie des feuilles, agrandies pour conserver la masse du feuillage."""
    label = islands(o)
    k = label.max() + 1
    keep = min(1, target / max(C.tris(o), 1))
    rng = np.random.default_rng(7)
    sel = rng.random(k) < keep
    co = np.empty(len(label) * 3, 'f4')
    o.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    cnt = np.bincount(label, minlength=k)[:, None]
    mid = np.stack([np.bincount(label, co[:, i], k) for i in range(3)], 1) / cnt
    s = min(keep ** -.5 * .92, 5.5)
    co = mid[label] + (co - mid[label]) * s
    o.data.vertices.foreach_set('co', co.reshape(-1).astype('f4'))
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v, l in zip(bm.verts, label) if not sel[l]], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()


def build(name, root, out):
    src, flt, target, size, turn, *opt = P[name]
    opt = opt[0] if opt else {}
    C.reset()
    bpy.ops.import_scene.gltf(filepath=str(root / 'models' / src / f'{src}.gltf'))
    objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'Icosphere' and (not flt or any(f in o.name for f in flt.split('|')))]
    if name == 'hydrant':
        objs = [o for o in bpy.data.objects if o.type == 'MESH' and 'aged' in o.name]
    for o in [o for o in bpy.data.objects if o not in objs]:
        bpy.data.objects.remove(o)
    lod2 = None
    if 'tree' in opt:
        parts = []
        for o in objs:
            C.only([o])
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.separate(type='MATERIAL')
            bpy.ops.object.mode_set(mode='OBJECT')
        for o in list(bpy.data.objects):
            if o.type != 'MESH' or not C.tris(o):
                continue
            C.only([o])
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            parts.append((o, any(w in o.data.materials[0].name.lower() for w in ('leaf', 'leaves', 'twig', 'needle', 'flower', 'branch'))))
        total = sum(C.tris(o) for o, l in parts if l)
        for o, leafy in parts:
            if leafy:
                thin(o, opt['tree'][1] * C.tris(o) / total)
            else:
                C.decimate(o, opt['tree'][0] / max(1, sum(not l for _, l in parts)))
        objs = [o for o, _ in parts]
    o = C.join(objs)
    if opt.get('thin'):
        thin(o, C.tris(o) * opt['thin'])
    elif target:
        C.decimate(o, target)
    mats = [m.material for m in o.material_slots]
    used = sorted({p.material_index for p in o.data.polygons})
    grid = 1 if len(used) == 1 else 2 if len(used) <= 4 else 3
    cell = size // grid if grid > 1 else size
    A, N, O = (Image.new('RGBA', (size, size), c) for c in ((0, 0, 0, 255), (128, 128, 255, 255), (255, 200, 0, 255)))
    for k, m in enumerate(used):
        for sheet, im in zip((A, N, O), maps(mats[m], cell)):
            sheet.paste(im, (k % grid * cell, k // grid * cell))
    low = C.copy(o)
    if 'tree' in opt:
        thin(low, C.tris(low) * .30)
    else:
        C.decimate(low, max(260, C.tris(o) * .22))
    lods = []
    pts = None
    for q in (o, low):
        p, n, uv, t, mi, _ = C.arrays(q)
        slot = np.zeros(len(uv), int)
        slot[t.reshape(-1)] = np.repeat(np.searchsorted(used, mi), 3)
        uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)  # rang 0 en haut, comme l'image
        if grid > 1:
            uv = uv - np.floor(uv)
            uv = (np.clip(uv, .004, .996) + np.stack([slot % grid, slot // grid], 1)) / grid
        if turn:
            r = Matrix.Rotation(turn * np.pi / 2, 3, 'Y')
            p, n = p @ np.array(r).T, n @ np.array(r).T
        if pts is None:
            c = (p.min(0) + p.max(0)) / 2
            pts = np.array([c[0], p[:, 1].min(), c[2]])
        lods.append((p - pts, n, uv, t))
    if not opt.get('alpha'):
        A = A.convert('RGB')
    C.save(out, name, lods, A, N, O, {'cut': bool(opt.get('alpha')), 'size': np.ptp(lods[0][0], 0).round(3).tolist()})


if __name__ == '__main__':
    root, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for n in sys.argv[3:] or P:
        try:
            build(n, root, out)
        except Exception as e:
            print('!', n, repr(e)[:300], flush=True)
