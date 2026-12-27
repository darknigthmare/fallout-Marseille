#!/usr/bin/env python3
"""Personnages : corps MakeHuman (CC0) riggés, vêtus, réunis dans un atlas.

    python tools/blender/build_humans.py RESSOURCES_MAKEHUMAN SORTIE [nom ...]

Demande bpy et l'extension MPFB. Toutes les ressources lues sont sous CC0.
"""
import glob
import sys
from pathlib import Path

import bpy
import bmesh
import addon_utils
import numpy as np
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).parent))
import common as C  # noqa: E402

BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [f'{b}_{s}' for s in 'lr' for b in (
    'clavicle', 'upperarm', 'lowerarm', 'hand', *(f'{f}_0{i}' for f in ('thumb', 'index', 'middle', 'ring', 'pinky') for i in (1, 2, 3)), 'thigh', 'calf', 'foot', 'ball')]
CAU, AFR, ASI = {'caucasian': 1, 'african': 0, 'asian': 0}, {'caucasian': 0, 'african': 1, 'asian': 0}, {'caucasian': 0, 'african': 0, 'asian': 1}
MIX = {'caucasian': .5, 'african': .5, 'asian': 0}
# sexe, âge, muscle, poids, taille, origine, peau, cheveux, couleur, vêtements (le premier « * » reçoit la couleur du jeu), options
P = {
    'h_civil_a': (1, .55, .6, .5, .5, CAU, 'middleage_caucasian_male', 'short02', (.20, .13, .08), ['*male_casualsuit01', 'shoes03']),
    'h_civil_b': (1, .45, .55, .45, .55, AFR, 'young_african_male', 'short04', (.06, .05, .05), ['*toigo_fisherman_sweater', 'cortu_cargo_pants', 'toigo_ankle_boots_male']),
    'h_civil_c': (1, .85, .4, .6, .45, CAU, 'old_caucasian_male', 'short01', (.55, .53, .50), ['*male_casualsuit05', 'shoes01', 'fedora_cocked']),
    'h_civil_d': (0, .5, .5, .45, .45, CAU, 'middleage_caucasian_female', 'ponytail01', (.24, .13, .07), ['*toigo_basic_tucked_t-shirt', 'toigo_wool_pants', 'toigo_ankle_boots_female']),
    'h_civil_e': (0, .45, .5, .5, .45, AFR, 'young_african_female', 'afro01', (.05, .04, .04), ['*toigo_fisherman_sweater', 'cortu_cargo_pants', 'toigo_ankle_boots_female']),
    'h_civil_f': (0, .82, .4, .55, .4, ASI, 'old_asian_female', 'bob02', (.60, .58, .56), ['*female_elegantsuit01', 'toigo_ballet_flats']),
    'h_worker': (1, .6, .75, .6, .5, CAU, 'middleage_caucasian_male', 'short03', (.16, .11, .08), ['*male_worksuit01', 'shoes02', 'toigo_gloves_short']),
    'h_guard': (1, .55, .8, .5, .6, MIX, 'middleage_african_male', 'short04', (.05, .05, .05), ['*male_casualsuit05', 'toigo_ankle_boots_male', 'm1_helmet', 'toigo_gloves_short']),
    'h_guard_f': (0, .5, .7, .45, .55, CAU, 'young_caucasian_female', 'bob01', (.16, .09, .05), ['*male_casualsuit05', 'toigo_ankle_boots_female', 'toigo_gloves_short']),
    'h_medic': (0, .5, .5, .45, .5, ASI, 'young_asian_female', 'ponytail01', (.05, .04, .04), ['*toigo_female_suit', 'toigo_ballet_flats', 'mouth_protection']),
    'h_sailor': (1, .65, .65, .6, .55, CAU, 'middleage_caucasian_male', 'short01', (.40, .36, .32), ['*toigo_fisherman_sweater', 'toigo_wool_pants', 'water_boots', 'newsboy_cap']),
    'h_trader': (1, .6, .45, .7, .5, MIX, 'middleage_asian_male', 'short02', (.07, .06, .05), ['*toigo_male_suit_3', 'shoes01', 'fedora01']),
    'h_archivist': (0, .75, .45, .5, .5, CAU, 'old_caucasian_female', 'bob01', (.52, .50, .48), ['*female_elegantsuit01', 'toigo_ballet_flats', 'optical_glasses']),
    'h_civil_g': (1, .84, .5, .5, .5, AFR, 'old_african_male', 'short04', (.50, .48, .46), ['*male_casualsuit04', 'shoes01', 'wdg_scruffy_beard']),
    'h_civil_h': (1, .6, .5, .75, .45, ASI, 'middleage_asian_male', 'short02', (.05, .05, .05), ['*namuhekam_male_polo_shirt', 'cortu_cargo_pants', 'shoes03']),
    'h_civil_i': (0, .85, .4, .7, .4, CAU, 'old_caucasian_female', 'bob02', (.62, .60, .57), ['*toigo_fisherman_sweater', 'toigo_harem_pants', 'toigo_ballet_flats']),
    'h_civil_j': (0, .6, .5, .65, .5, AFR, 'middleage_african_female', 'braid01', (.05, .04, .04), ['*female_casualsuit01', 'toigo_ankle_boots_female']),
    'h_civil_k': (1, .48, .65, .4, .65, CAU, 'young_caucasian_male2', 'short03', (.34, .15, .06), ['*male_casualsuit02', 'shoes03', 'wdg_scruffy_beard']),
    'h_civil_l': (0, .45, .5, .4, .45, ASI, 'young_asian_female', 'long01', (.04, .04, .05), ['*toigo_basic_tucked_t-shirt', 'cortu_cargo_pants', 'toigo_ankle_boots_female']),
    'h_worker_b': (1, .55, .85, .65, .6, AFR, 'middleage_african_male', 'short04', (.05, .05, .05), ['*male_worksuit01', 'shoes02', 'toigo_gloves_short', 'wdg_scruffy_beard', 'newsboy_cap']),
    'h_worker_f': (0, .55, .7, .55, .5, CAU, 'middleage_caucasian_female', 'ponytail01', (.36, .20, .08), ['*male_worksuit01', 'toigo_ankle_boots_female', 'toigo_gloves_short']),
    'h_sailor_b': (1, .8, .7, .7, .5, CAU, 'old_caucasian_male', 'short02', (.62, .60, .57), ['*male_casualsuit05', 'toigo_ankle_boots_male', 'newsboy_cap', 'beard_viking']),
    'h_sailor_f': (0, .6, .65, .5, .55, MIX, 'middleage_african_female', 'bob01', (.08, .06, .05), ['*toigo_fisherman_sweater', 'toigo_wool_pants', 'toigo_ankle_boots_female']),
    'h_medic_m': (1, .65, .5, .5, .55, AFR, 'middleage_african_male', 'short04', (.08, .07, .07), ['*toigo_male_double-breasted_suit', 'shoes01', 'mouth_protection']),
    'h_trader_f': (0, .6, .45, .6, .5, AFR, 'middleage_african_female', 'short04', (.05, .04, .04), ['*toigo_female_double-breasted_suit', 'toigo_ankle_boots_female', 'cloche_hat']),
    'h_archivist_m': (1, .82, .4, .4, .45, ASI, 'old_asian_male', 'short01', (.60, .58, .56), ['*male_suit_tie_and_jacket', 'shoes01', 'optical_glasses', 'wdg_scruffy_beard']),
    'h_robe_f': (0, .75, .4, .5, .45, CAU, 'old_caucasian_female', 'short01', (.55, .53, .50), ['*donitz_monk_robe', 'monk_robe_hood', 'toigo_ankle_boots_female']),
    'h_enfant_a': (1, .2, .5, .45, .5, MIX, 'young_african_male', 'short03', (.07, .05, .04), ['*male_casualsuit02', 'shoes03']),
    'h_enfant_b': (0, .2, .5, .45, .5, CAU, 'young_caucasian_female', 'ponytail01', (.30, .18, .09), ['*toigo_fisherman_sweater', 'cortu_cargo_pants', 'shoes03']),
    'h_robe': (1, .7, .4, .4, .55, CAU, 'old_caucasian_male', 'short01', (.5, .48, .45), ['*donitz_monk_robe', 'monk_robe_hood', 'male_boots']),
    'h_raider': (1, .5, .85, .4, .56, CAU, 'young_caucasian_male', 'short04', (.30, .10, .05), ['*male_casualsuit06', 'toigo_ankle_boots_male', 'mma_fighting_gloves', 'skull_helmet|skull']),
    'h_raider_f': (0, .45, .75, .4, .55, MIX, 'middleage_african_female', 'braid01', (.30, .08, .06), ['*basic_tucked_t-shirt', 'cortu_cargo_pants', 'toigo_ankle_boots_female', 'mma_fighting_gloves']),
    'h_ghoul_a': (1, .8, .45, .12, .5, CAU, 'old_caucasian_male', None, (.3, .25, .2), ['*male_casualsuit01', 'shoes03'], {'ghoul': 1}),
    'h_ghoul_b': (0, .8, .45, .15, .5, MIX, 'old_african_female', None, (.3, .25, .2), ['*toigo_fisherman_sweater', 'cortu_cargo_pants', 'toigo_ankle_boots_female'], {'ghoul': 1}),
    'h_mutant': (1, .5, 1, .8, 1, CAU, 'middleage_caucasian_male', None, (.1, .1, .1), ['*basic_tucked_t-shirt', 'viking_pants', 'viking_boots', 'mma_fighting_gloves'], {'mutant': 1}),
}
ROUGH = {'peau': .50, 'cheveux': .55, 'yeux': .12, 'boot': .60, 'shoe': .55, 'armor': .55, 'helmet': .60, 'glasses': .2, 'gloves': .62}


def find(root, kind, name):
    for n in name.split('|'):
        hit = sorted(glob.glob(f'{root}/{kind}/*{n}*/*.mhclo'), key=lambda p: (Path(p).parent.name != n, len(p)))
        if hit:
            return hit[0]
    raise FileNotFoundError(name)


def image(path, size, mode='RGBA'):
    return Image.open(path).convert(mode).resize((size, size), Image.LANCZOS)


def textures(o):
    out = {}
    for m in o.data.materials:
        for n in m.node_tree.nodes if m and m.node_tree else []:
            if n.type == 'TEX_IMAGE' and n.image:
                f = bpy.path.abspath(n.image.filepath)
                k = 'n' if 'norm' in f.lower() or '_nor' in f.lower() else 'ao' if '_ao' in f.lower() else 'd'
                out.setdefault(k, f)
    return out


def relief(rgb, strength):
    """Pente fine tirée de la photo : pores, plis et coutures."""
    h = np.asarray(rgb.convert('L').filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255
    h = h - np.asarray(rgb.convert('L').filter(ImageFilter.GaussianBlur(8)), np.float32) / 255
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    return np.stack([-dx, dy], -1)


def noise(n, seed, octaves=(6, 12, 24, 48, 96)):
    rng, out, a = np.random.default_rng(seed), np.zeros((n, n), np.float32), 1.
    for o in octaves:
        out += a * np.asarray(Image.fromarray(rng.random((o, o)).astype('f4')).resize((n, n), Image.BICUBIC))
        a *= .55
    lo, hi = np.percentile(out, [2, 98])
    return np.clip((out - lo) / (hi - lo), 0, 1)


def upper(o, n):
    """Masque du haut du corps dans l'image : peint les triangles au-dessus de la ceinture."""
    im, d = Image.new('L', (n, n), 0), None
    d = ImageDraw.Draw(im)
    me, uv = o.data, o.data.uv_layers.active.data
    z = [(o.matrix_world @ v.co).z for v in me.vertices]
    waist = min(z) + (max(z) - min(z)) * .60
    for p in me.polygons:
        if sum(z[v] for v in p.vertices) / len(p.vertices) > waist:
            pts = [(uv[l].uv[0] % 1.0001 * n, (1 - uv[l].uv[1] % 1.0001) * n) for l in p.loop_indices]
            d.polygon(pts, fill=255, outline=255)
    return np.asarray(im.filter(ImageFilter.MaxFilter(5)), np.float32) / 255


def build(name, root, out):
    from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
    from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
    sex, age, muscle, weight, tall, race, skin, hair, hue, clothes, *opt = P[name]
    opt = opt[0] if opt else {}
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    b = H.create_human(macro_detail_dict={**T.get_default_macro_info_dict(), 'gender': float(sex), 'age': age, 'muscle': muscle, 'weight': weight, 'height': tall, 'proportions': .7, 'race': dict(race)})
    rig = H.add_builtin_rig(b, 'game_engine')
    parts = [(b, 'peau', glob.glob(f'{root}/skins/{skin}/*.png')[0], None)]
    if not opt.get('mutant'):
        parts.append((H.add_mhclo_asset(find(root, 'eyebrows', 'eyebrow006' if sex else 'eyebrow001'), b, asset_type='Eyebrows', subdiv_levels=0), 'sourcils', None, None))
    parts.append((H.add_mhclo_asset(find(root, 'eyes', 'low-poly'), b, asset_type='Eyes', subdiv_levels=0), 'yeux', (glob.glob(f'{root}/eyes/materials/*brown*.png') or glob.glob(f'{root}/eyes/materials/*.png'))[0], None))
    if hair:
        parts.append((H.add_mhclo_asset(find(root, 'hair', hair), b, asset_type='Hair', subdiv_levels=0), 'cheveux', None, None))
    for c in clothes:
        if 'beard' in c:  # barbe : même teinte que les cheveux
            parts.append((H.add_mhclo_asset(find(root, 'clothes', c), b, asset_type='Clothes', subdiv_levels=0), 'cheveux', None, None))
            continue
        o = H.add_mhclo_asset(find(root, 'clothes', c.lstrip('*')), b, asset_type='Clothes', subdiv_levels=0)
        parts.append((o, c.lstrip('*'), None, c[0] == '*'))
    # Atlas de 2048 : peau et vêtement principal en 1024, le reste en 512.
    size = 2048
    A, N, O = Image.new('RGBA', (size, size), (90, 80, 70, 255)), Image.new('RGB', (size, size), (128, 128, 0)), Image.new('RGB', (size, size), (255, 210, 0))
    big, small = [(0, 0), (1024, 0)], [(x, y) for y in (1024, 1536) for x in (0, 512, 1024, 1536)]
    dg = bpy.context.evaluated_depsgraph_get()
    P_, N_, U_, F_, J_, W_, at = [], [], [], [], [], [], 0
    for o, kind, tex, tint in parts:
        t = textures(o)
        cell = 1024 if kind == 'peau' or tint else 512
        x0, y0 = (big if cell == 1024 else small).pop(0)
        src = tex or t.get('d')
        rgb = image(src, cell) if src else Image.new('RGBA', (cell, cell), (120, 110, 100, 255))
        a = np.asarray(rgb, np.float32) / 255
        col, alpha = a[..., :3] ** 2.2, a[..., 3]
        nxy = (np.asarray(image(t['n'], cell, 'RGB'), np.float32) / 127.5 - 1)[..., :2] if 'n' in t else relief(rgb, 2.6 if kind == 'peau' else 3.5)
        ao = np.asarray(image(t['ao'], cell, 'L'), np.float32) / 255 if 'ao' in t else np.ones((cell, cell), np.float32)
        rough = np.full((cell, cell), next((v for k, v in ROUGH.items() if k in kind), .86), np.float32)
        flag, mask = np.full((cell, cell), 1. if kind == 'peau' else 0., np.float32), np.zeros((cell, cell), np.float32)
        lum = col @ np.array([.2126, .7152, .0722], np.float32)
        if kind in ('cheveux', 'sourcils'):
            col = (lum / max(np.average(lum, weights=alpha + 1e-4), .01))[..., None].clip(.2, 2.6) * np.array(hue, np.float32) ** 1.4
        elif tint:
            # Teinte du jeu : la photo ne garde que ses plis et ses usures ; les bas foncés restent tels quels.
            mean = max(np.median(lum[alpha > .5]) if (alpha > .5).any() else .2, .02)
            mask[:] = 1
            if 'casualsuit' in kind or 'suit_3' in kind:
                mask = upper(o, cell)
            if name.startswith('h_medic'):
                mask[:] = 0
                col = (lum / mean).clip(.3, 1.5)[..., None] * np.array([.50, .49, .44], np.float32)
            keep = col * np.array([1.05, .92, .72], np.float32) * .62
            tone = np.repeat((.30 * (lum / mean).clip(.15, 2.2) ** .8)[..., None], 3, 2)
            col = keep * (1 - mask[..., None]) + tone * mask[..., None] if not name.startswith('h_medic') else col
        if kind == 'peau':
            n1, n2 = noise(cell, 3), noise(cell, 9, (20, 40, 80, 160))
            if opt.get('ghoul'):
                k = np.clip((n1 - .42) * 4, 0, 1)[..., None]
                raw = np.array([.20, .075, .055]) * (.5 + .9 * n2[..., None])
                col = col * np.array([.92, .80, .66]) * (.55 + .6 * n2[..., None])
                col = col * (1 - .72 * k) + raw * .72 * k
                nxy = nxy + relief(Image.fromarray((n2 * 255).astype('u1')), 5) + relief(Image.fromarray((k[..., 0] * 255).astype('u1')), 2)
                rough = .42 + .35 * n1
            elif opt.get('mutant'):
                l = lum[..., None] / lum.mean()
                salt = np.clip((n1 * .55 + n2 * .45 - .56) * 9, 0, 1)[..., None]  # colosse des salins : terre cuite et croûtes de sel
                col = l ** .8 * np.array([.235, .120, .078]) * (.55 + .75 * n2[..., None])
                col = col * (1 - salt * .85) + np.array([.52, .49, .43]) * (.7 + .5 * n2[..., None]) * salt * .85
                nxy = nxy * 1.6 + relief(Image.fromarray((n2 * 255).astype('u1')), 4) + relief(Image.fromarray((salt[..., 0] * 255).astype('u1')), 3)
                rough = .45 + .25 * n2
            else:
                col = col * (.90 + .14 * n1[..., None])
        elif kind not in ('yeux', 'cheveux', 'sourcils'):
            g = noise(cell, len(kind))[..., None]  # poussière et salissures du désert
            if 'gloves' in kind:
                col = lum[..., None] ** .5 * np.array([.22, .14, .085], np.float32)
            if any(k in kind for k in ('shoe', 'boot', 'flats')):  # cuir usé : les photos d'origine sont blanches ou orange vif
                col = (lum / max(np.median(lum[alpha > .5]), .02)).clip(.35, 1.9)[..., None] * np.array([.085, .055, .036], np.float32)
            col = col * (.74 + .34 * g) * (1 - .10 * g) + np.array([.16, .12, .075]) * np.clip(g - .55, 0, 1) * (.35 if tint else .6)
            rough = np.clip(rough + .1 * g[..., 0], 0, 1)
        q = lambda v: np.clip(np.round(v * 255), 0, 255).astype('u1')
        A.paste(Image.fromarray(np.dstack([q(np.clip(col, 0, 1) ** (1 / 2.2)), q(alpha)])), (x0, y0))
        N.paste(Image.fromarray(np.dstack([q(np.clip(nxy, -1, 1) * .5 + .5), q(mask)])), (x0, y0))
        O.paste(Image.fromarray(np.dstack([q(ao), q(rough), q(flag)])), (x0, y0))
        # Maillage au repos : masques et ajustements appliqués, squelette ignoré.
        for m in o.modifiers:
            m.show_viewport = m.type != 'ARMATURE'
        dg.update()
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
        me.transform(o.matrix_world)
        if kind not in ('peau', 'yeux', 'cheveux', 'sourcils'):  # le tissu passe devant la peau, même allégé
            layer = .006 if tint else .003
            nn = [v.normal.copy() for v in me.vertices]
            for v, q in zip(me.vertices, nn):
                v.co += q * layer
        d = bpy.data.objects.new(kind, me)
        bpy.context.collection.objects.link(d)
        for g in o.vertex_groups:
            if g.name not in d.vertex_groups:
                d.vertex_groups.new(name=g.name)
        parts_ = (d, [g.name for g in o.vertex_groups], x0, y0, cell)
        P_.append(parts_)
    # Peau couverte : une face dont la normale rencontre un tissu à moins de 4 cm n'est jamais vue.
    skin_, cloth = P_[0][0], [p[0] for p in P_[1:] if p[0].name.split('.')[0] not in ('yeux', 'cheveux', 'sourcils')]
    trees = [BVHTree.FromPolygons([v.co for v in c.data.vertices], [p.vertices for p in c.data.polygons]) for c in cloth]
    bm = bmesh.new()
    bm.from_mesh(skin_.data)
    under = lambda q, n: any(t.ray_cast(q - n * .012, n, .045)[0] is not None for t in trees)
    hid = {v for v in bm.verts if under(v.co, v.normal)}
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v in hid for v in f.verts)], context='FACES')
    bm.to_mesh(skin_.data)
    bm.free()
    bones = rig.data.bones
    idx = {n: i for i, n in enumerate(BONES)}
    lods, stats = [], None
    total = sum(C.tris(p[0]) for p in P_)
    for budget in (17000, 3400):
        acc, at = [[], [], [], [], [], []], 0
        for d, groups, x0, y0, cell in P_:
            c = C.copy(d)
            goal = max(60, C.tris(c) * min(1, budget / total))
            C.decimate(c, goal)
            for gap in (.006, .012, .024):  # filet du casque : milliers d'îlots, à souder pour s'alléger
                if budget > 4000 or C.tris(c) < goal * 2:
                    break
                bm = bmesh.new()
                bm.from_mesh(c.data)
                bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=gap)
                bm.to_mesh(c.data)
                bm.free()
                C.decimate(c, goal)
            p, n, uv, t, _, vi = C.arrays(c)
            w = np.zeros((len(c.data.vertices), len(BONES)), 'f4')
            table = [idx.get(g, idx['pelvis'] if g == 'Root' else -1) for g in groups]
            for v in c.data.vertices:
                for g in v.groups:
                    if table[g.group] >= 0:
                        w[v.index, table[g.group]] += g.weight
            w[w.sum(1) < 1e-4, idx['head']] = 1
            j = np.argsort(-w, 1)[:, :4]
            ww = np.take_along_axis(w, j, 1)
            ww /= ww.sum(1, keepdims=True)
            u = uv - np.floor(np.where(uv == 1, 0, uv))
            u = np.stack([u[:, 0], 1 - u[:, 1]], 1).clip(.002, .998) * cell / size + np.array([x0, y0]) / size
            for a_, v_ in zip(acc, (p, n, u, t + at, j[vi], ww[vi])):
                a_.append(v_)
            at += len(p)
            bpy.data.objects.remove(c)
        lods.append([np.concatenate(a_) for a_ in acc])
    foot = lods[0][0][:, 1].min()
    for l in lods:
        l[0] = l[0] - np.array([0, foot, 0])
    g = lambda v: [round(float(q), 4) for q in (v[0], v[2] - foot, -v[1])]
    rest = [g(rig.matrix_world @ bones[n].head_local) for n in BONES]
    tip = [g(rig.matrix_world @ bones[n].tail_local) for n in BONES]
    parent = [idx.get(bones[n].parent.name, -1) if bones[n].parent else -1 for n in BONES]
    C.save(out, name, lods, A, N, O, {'human': True, 'rest': rest, 'tip': tip, 'parent': parent, 'bones': BONES, 'height': round(float(np.ptp(lods[0][0][:, 1])), 3)}, quality=78)


if __name__ == '__main__':
    C.reset()
    addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
    for n in sys.argv[3:] or P:
        try:
            build(n, sys.argv[1], Path(sys.argv[2]))
        except Exception as e:
            import traceback
            print('!', n, traceback.format_exc()[-600:], flush=True)
