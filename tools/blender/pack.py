"""Format « .mm » : en-tête JSON, puis tampons binaires et images WebP.

Un fichier porte un ou plusieurs objets prêts pour la carte graphique. Positions
quantifiées sur 16 bits, normales sur 8 bits, coordonnées de texture sur 16 bits.
"""
import io
import json
import struct

import numpy as np
from PIL import Image


def webp(image, quality=82):
    out = io.BytesIO()
    image.save(out, 'WEBP', quality=quality, method=6)
    return out.getvalue()


def write(path, head, blobs):
    """blobs : liste d'octets ; head s'y réfère par indice."""
    at, table = 0, []
    for b in blobs:
        table.append([at, len(b)])
        at += len(b) + (-len(b) % 4)
    raw = json.dumps({**head, 'blobs': table}, separators=(',', ':'), ensure_ascii=False).encode()
    raw += b' ' * (-len(raw) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sI', b'MMP1', len(raw)) + raw)
        for b in blobs:
            f.write(b + b'\0' * (-len(b) % 4))
    return at


def mesh(blobs, pos, nrm, uv, tris, joints=None, weights=None):
    """Repère du jeu : Y vers le haut, avant = -Z. Fusionne les sommets identiques."""
    lo, hi = pos.min(0), pos.max(0)
    span = np.maximum(hi - lo, 1e-6)
    P = np.round((pos - lo) / span * 65535).astype('<u2')
    N = np.round(np.clip(nrm, -1, 1) * 127).astype('i1')
    ulo, uspan = uv.min(0), np.maximum(uv.max(0) - uv.min(0), 1e-6)
    U = np.round((uv - ulo) / uspan * 65535).astype('<u2')
    rows = [P, N.astype('<i2').view('<u2').reshape(N.shape), U]
    if joints is not None:
        W = np.round(weights / np.maximum(weights.sum(1, keepdims=True), 1e-6) * 255).astype(int)
        W[:, 0] += 255 - W.sum(1)
        rows += [joints.astype('<u2'), W.astype('<u2')]
    keys, first, back = np.unique(np.hstack(rows), axis=0, return_index=True, return_inverse=True)
    back = back.reshape(-1)
    tri = back[tris]
    tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    n = len(first)
    pad = lambda a: np.hstack([a, np.zeros((n, 1), a.dtype)])
    out = {'n': n, 'lo': lo.round(5).tolist(), 'span': span.round(5).tolist(), 'ulo': ulo.round(5).tolist(), 'uspan': uspan.round(5).tolist(), 'count': int(tri.size)}
    put = lambda k, a: (out.__setitem__(k, len(blobs)), blobs.append(a.tobytes()))
    put('p', pad(P[first]))
    put('q', pad(N[first]))
    put('u', U[first])
    if joints is not None:
        put('j', joints[first].astype('u1'))
        put('w', W[first].astype('u1'))
    # Ordre des triangles laissé tel quel : le modèle vient trié de Blender.
    out['wide'] = n > 65535
    put('i', tri.astype('<u4' if out['wide'] else '<u2').reshape(-1))
    return out


def image(blobs, array_or_image, quality=82):
    im = array_or_image if isinstance(array_or_image, Image.Image) else Image.fromarray(array_or_image)
    blobs.append(webp(im, quality))
    return len(blobs) - 1
