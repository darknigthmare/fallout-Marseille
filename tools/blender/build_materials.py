#!/usr/bin/env python3
"""Assemble les quatorze matières scannées (CC0) lues par 23i_materials.js.

    python tools/blender/build_materials.py SOURCES SORTIE

Trois images par couche : pente + hauteur, teinte rapportée à sa moyenne, occlusion + rugosité.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

import fetch_cc0
import pack

CALM = {'slab_tiles': .22, 'brick_wall_001': .55}


def load(p, n):
    return np.asarray(Image.open(p).convert('RGB').resize((n, n), Image.LANCZOS), np.float32)[::-1] / 255  # rang 0 = bas


def main():
    root, out, n = Path(sys.argv[1]) / 'textures', Path(sys.argv[2]), 1024
    blobs, layers = [], []
    byte = lambda a: np.clip(np.round(a * 255), 0, 255).astype('u1')
    for k, name in sorted(fetch_cc0.MATERIALS.items()):
        d = root / name
        alb, nor = load(d / 'diff.jpg', n) ** 2.2, load(d / 'nor.jpg', n) * 2 - 1
        z = np.maximum(nor[..., 2:3], .25)
        plaster = name == 'worn_plaster_wall'  # ses grandes plaques se lisent comme un camouflage répété
        if plaster:
            nor[..., :2] *= .30
        slope = np.clip(.5 - nor[..., :2] / z / 3, 0, 1)
        h = load(d / 'disp.jpg', n)[..., :1]
        lo, hi = np.percentile(h, [1, 99])
        h = np.clip((h - lo) / max(hi - lo, 1e-3), 0, 1)
        mean = alb.reshape(-1, 3).mean(0)
        if plaster:
            h = .5 + (h - .5) * .3
            low = np.dstack([gaussian_filter(alb[..., c], n / 90, mode='wrap') for c in range(3)])
            alb = alb * (mean / np.maximum(low, 1e-3)) ** .92
        ratio = alb / mean
        if name in CALM:  # dalles bleues et joints orange : le rapport par canal exagère l'écart de teinte
            lum = ratio @ np.float32([.2126, .7152, .0722])
            ratio = lum[..., None] + (ratio - lum[..., None]) * CALM[name]
        ratio = np.clip(ratio / 4, 0, 1) ** (1 / 2.2)
        ao = load(d / 'ao.jpg', n // 2)[..., :1] if (d / 'ao.jpg').exists() else np.ones((n // 2, n // 2, 1), np.float32)
        ro = load(d / 'rough.jpg', n // 2)[..., :1]
        if name == 'slab_tiles':  # dallage de rue poussiéreux, pas un carrelage ciré
            ro = .45 + .55 * ro
        layers.append({'id': k, 'name': name, 'mean': mean.round(4).tolist(), 'slope': pack.image(blobs, byte(np.dstack([slope, h])), 86),
                       'tint': pack.image(blobs, byte(ratio), 80), 'ao': pack.image(blobs, byte(np.dstack([ao, ro, ao])), 80)})
    print(pack.write(out, {'kind': 'materials', 'size': n, 'layers': layers}, blobs) // 1024, 'Kio')
    for l in layers:
        print(l['id'], l['name'], l['mean'])


if __name__ == '__main__':
    main()
