#!/usr/bin/env python3
"""Arbres et arbustes : tronc scanné allégé, feuillage photographié en grappes.

    python tools/blender/build_trees.py SOURCES SORTIE [nom ...]
"""
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image
from scipy.cluster.vq import kmeans2

sys.path.insert(0, str(Path(__file__).parent))
import common as C  # noqa: E402
from build_props import islands, maps, tex  # noqa: E402

# source, filtre, triangles du tronc, grappes (près, loin), rayon d'une grappe en mètres, hauteur voulue
T = {
    'tree_olive': ('island_tree_02', None, 3500, (230, 80), .36, 3.6), 'tree_oak': ('island_tree_01', None, 4000, (270, 90), .40, 5.0),
    'tree_young': ('tree_small_02', None, 3000, (210, 70), .34, 4.8), 'tree_pine': ('pine_sapling_medium', '_c_LOD0', 2500, (1300, 260), .27, 7.0),
}
LEAFY = ('leaf', 'leaves', 'twig', 'needle', 'flower')


def leaf_material(mat):
    img = tex(next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    m = bpy.data.materials.new('feuille')
    t = m.node_tree
    t.nodes.clear()
    i, e, a, x, o = (t.nodes.new('ShaderNode' + k) for k in ('TexImage', 'Emission', 'BsdfTransparent', 'MixShader', 'OutputMaterial'))
    i.image = img
    for p, q in ((i.outputs[0], e.inputs[0]), (i.outputs[1], x.inputs[0]), (a.outputs[0], x.inputs[1]), (e.outputs[0], x.inputs[2]), (x.outputs[0], o.inputs[0])):
        t.links.new(p, q)
    return m


def shoot(leaves, centre, r, size, path, home=None):
    """Photo orthographique d'une grappe : seules les feuilles proches sont rendues."""
    import bmesh
    c = C.copy(leaves)
    c.hide_render = False
    co = np.empty(len(c.data.vertices) * 3, 'f4')
    c.data.vertices.foreach_get('co', co)
    far = np.linalg.norm(co.reshape(-1, 3) - centre, axis=1) > r * .97
    if home is not None:  # aiguilles entières : le bord de la photo suit les rameaux, pas un cercle
        far |= np.linalg.norm(home - centre, axis=1) > r * .66
    bm = bmesh.new()
    bm.from_mesh(c.data)
    bmesh.ops.delete(bm, geom=[v for v, f in zip(bm.verts, far) if f], context='VERTS')
    bm.to_mesh(c.data)
    bm.free()
    leaves.hide_render = True
    s = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    cam.data.type, cam.data.ortho_scale = 'ORTHO', 2 * r
    cam.location, cam.rotation_euler = (centre[0], centre[1] - 20, centre[2]), (np.pi / 2, 0, 0)
    s.camera = cam
    s.render.engine, s.cycles.samples, s.cycles.transparent_max_bounces = 'CYCLES', 24, 32
    s.render.film_transparent, s.view_settings.view_transform = True, 'Standard'
    s.render.resolution_x = s.render.resolution_y = size
    s.render.filepath, s.render.image_settings.color_mode = str(path), 'RGBA'
    bpy.ops.render.render(write_still=True)
    n = len(c.data.vertices)
    bpy.data.objects.remove(c)
    bpy.data.objects.remove(cam)
    return Image.open(path).convert('RGBA'), n


def bleed(im):
    """Étale la couleur sous la transparence : pas de liseré noir aux bords des feuilles."""
    a = np.asarray(im, np.float32) / 255
    rgb, w = a[..., :3] * a[..., 3:], a[..., 3:].copy()
    acc, tot = rgb.copy(), w.copy()
    for _ in range(7):
        h, l = acc.shape[0] // 2, acc.shape[1] // 2
        small = lambda q: q[:h * 2, :l * 2].reshape(h, 2, l, 2, -1).mean((1, 3))
        acc, tot = small(acc), small(tot)
        up = lambda q: np.repeat(np.repeat(q, a.shape[0] // h, 0), a.shape[1] // l, 1)
        f = np.maximum(1e-3 - w, 0) / 1e-3
        rgb, w = rgb + up(acc) * f * 1e-2, w + up(tot) * f * 1e-2
    a[..., :3] = rgb / np.maximum(w, 1e-6)
    return Image.fromarray(np.clip(a * 255, 0, 255).astype('u1'))


def build(name, root, out):
    src, flt, trunk, counts, r, height = T[name]
    C.reset()
    bpy.ops.import_scene.gltf(filepath=str(root / 'models' / src / f'{src}.gltf'))
    for o in [o for o in bpy.data.objects if o.type != 'MESH' or (flt and flt not in o.name)]:
        bpy.data.objects.remove(o)
    for o in list(bpy.data.objects):
        C.only([o])
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        bpy.ops.mesh.separate(type='MATERIAL')
    parts = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons)]
    leafy = lambda o: any(w in o.data.materials[0].name.lower() for w in LEAFY)
    leaves, wood = C.join([o for o in parts if leafy(o)]), [o for o in parts if not leafy(o)]
    woods = [(o.data.materials[0], C.decimate(o, trunk / len(wood))) for o in wood]
    label = islands(leaves)
    co = np.empty(len(label) * 3, 'f4')
    leaves.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    cnt = np.bincount(label)
    mid = np.stack([np.bincount(label, co[:, i]) for i in range(3)], 1) / cnt[:, None]
    rng = np.random.default_rng(11)
    pick = mid[rng.choice(len(mid), min(len(mid), 20000), replace=False)]
    mats = [leaf_material(m.material) for m in leaves.material_slots]
    for s, m in zip(leaves.material_slots, mats):
        s.material = m
    # Quatre grappes parmi les plus fournies.
    cen = kmeans2(pick, 60, minit='++', seed=3)[0]
    cen = cen[np.isfinite(cen).all(1)]
    dens = np.array([(np.linalg.norm(pick - c, axis=1) < r).sum() for c in cen])
    size = 1024
    A = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    N, O = Image.new('RGBA', (size, size), (128, 128, 255, 255)), Image.new('RGBA', (size, size), (255, 165, 0, 255))
    for w in wood:
        w.hide_render = True
    tmp = Path(bpy.app.tempdir) / 'grappe.png'
    for k, c in enumerate(np.argsort(-dens)[:3]):
        im, n = shoot(leaves, cen[c], r, 512, tmp, mid[label] if name == 'tree_pine' else None)
        A.paste(bleed(im), (k % 2 * 512, k // 2 * 512))
        print('grappe', k, n, round(np.asarray(im)[..., 3].mean() / 255, 2), flush=True)
    cell = 512
    b, bn, bo = maps(woods[0][0], cell)
    b.putalpha(255)
    for sheet, im in zip((A, N, O), (b, bn, bo)):
        sheet.paste(im, (512, 512))
    crown = pick.mean(0)
    lods = []
    for step, count in enumerate(counts):
        P, Nn, U, F, at = [], [], [], [], 0
        for _, o in woods:
            q = C.decimate(C.copy(o), trunk / len(woods) * (.25 if step else 1))
            p, n, uv, t, _, _ = C.arrays(q)
            uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)
            # L'écorce se répète : un triangle à cheval sur deux motifs est ramené au premier.
            base = np.floor(uv[t].min(1))
            tv = np.clip((uv[t] - base[:, None]) / np.maximum(1, np.ceil((uv[t] - base[:, None]).max(1)))[:, None], .01, .99) * .5 + .5
            P.append(p[t].reshape(-1, 3)); Nn.append(n[t].reshape(-1, 3)); U.append(tv.reshape(-1, 2))
            F.append(np.arange(len(t) * 3).reshape(-1, 3) + at)
            at += len(t) * 3
        big = (counts[0] / count) ** .5 if step else 1
        for i, c in enumerate(kmeans2(pick, count, minit='++', seed=5)[0]):
            if not np.isfinite(c).all():
                continue
            k, spin = rng.integers(3), rng.random() * np.pi
            out_ = c - crown
            for j in range(2):
                a = spin + j * np.pi / 2
                tilt = (rng.random() - .5) * .9
                u = np.array([np.cos(a), np.sin(a), 0])
                v = np.array([-np.sin(a) * np.sin(tilt), np.cos(a) * np.sin(tilt), np.cos(tilt)])
                s = r * big * (1.0 + .35 * rng.random())
                q = np.stack([c - u * s - v * s, c + u * s - v * s, c + u * s + v * s, c - u * s + v * s])
                n = q - crown + np.array([0, 0, .6])
                n /= np.linalg.norm(n, axis=1)[:, None]
                g = lambda m: np.stack([m[:, 0], m[:, 2], -m[:, 1]], 1)
                o0 = np.array([k % 2, k // 2]) * .5
                P.append(g(q)); Nn.append(g(n)); U.append(o0 + np.array([[0, 1], [1, 1], [1, 0], [0, 0]]) * .496 + .002)
                F.append(np.array([[0, 1, 2], [0, 2, 3]]) + at)
                at += 4
        p = np.concatenate(P)
        if not step:
            foot = np.concatenate(P[:len(woods)])
            low = foot[foot[:, 1] < foot[:, 1].min() + .15]
            zero = np.array([low[:, 0].mean(), low[:, 1].min(), low[:, 2].mean()])
            k = height / (p[:, 1].max() - zero[1])
        lods.append(((p - zero) * k, np.concatenate(Nn), np.concatenate(U), np.concatenate(F)))
    C.save(out, name, lods, A, N, O, {'cut': True, 'size': np.ptp(lods[0][0], 0).round(3).tolist()})


if __name__ == '__main__':
    for n in sys.argv[3:] or T:
        build(n, Path(sys.argv[1]), Path(sys.argv[2]))
