#!/usr/bin/env python3
"""Atlas de la région autour de Marseille : bâtiments, routes et relief IGN.

La grille de requêtes prolonge exactement celle de Marseille et ne redemande
aucun de ses rectangles. Le relief vient des dalles natives RGE ALTI 5 m,
portées sur des nœuds WGS84 par interpolation bilinéaire déclarée ; un nœud dont
un voisin source manque reste absent. Rien n'est inventé ni comblé.

  acquire  --cache DIR              bâtiments et routes (réseau)
  terrain  --source DIR             relief depuis les .asc extraits (hors ligne)
  audit | pack | install            contrôle, archives, restauration
"""
from __future__ import annotations

import argparse
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import datetime as dt
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
REGION = 'geo_region_atlas'
PREFIX = 'data/map_pack/region/'
DIRECTORY = ROOT / PREFIX
ARCHIVES = ROOT / 'data/map_pack/region_archives'
CITY_BOUNDS = [43.1696313, 5.22875102, 43.39105653, 5.53254336]
CITY_ROWS, CITY_COLS = 9, 13
ROWS, COLS = range(-2, 11), range(0, 23)
# Emprises jouables (manifest_v038) : au-delà d'environ 1,2 km rien n'est visible.
MACROS = [[43.22, 5.285, 43.34, 5.51], [43.245, 5.43, 43.335, 5.64], [43.245, 5.485, 43.39, 5.69], [43.145, 5.33, 43.285, 5.65],
          [43.125, 5.54, 43.255, 5.735], [43.245, 5.255, 43.315, 5.35], [43.3, 5.435, 43.42, 5.6], [43.215, 5.565, 43.41, 5.755]]
MARGIN = (.011, .015)
LAYERS = {'buildings': 'BDTOPO_V3:batiment', 'roads': 'BDTOPO_V3:troncon_de_route'}
DATUM = 'NGF-IGN69 — RGE ALTI, France continentale'
NAME = re.compile(r'(?:rg-r\d{2}-c\d{2}(?:-[0-3]){0,4}|terrain|boundary)-[0-9a-f]{16}\.json')
ZIP_LIMIT = 45 * 1024 * 1024


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def cell(row, col):
    s, w, n, e = CITY_BOUNDS
    return [s + (n - s) * row / CITY_ROWS, w + (e - w) * col / CITY_COLS,
            s + (n - s) * (row + 1) / CITY_ROWS, w + (e - w) * (col + 1) / CITY_COLS]


BOUNDS = cell(ROWS[0], COLS[0])[:2] + cell(ROWS[-1], COLS[-1])[2:]


def playable(box):
    return any(box[0] <= m[2] + MARGIN[0] and box[2] >= m[0] - MARGIN[0] and box[1] <= m[3] + MARGIN[1] and box[3] >= m[1] - MARGIN[1] for m in MACROS)


def same(a, b, tolerance=1e-10):
    return len(a) == len(b) and all(abs(x - y) <= tolerance for x, y in zip(a, b))


def city_queries(root=ROOT):
    """Rectangles communaux déjà acquis, lus dans l'index livré avec le jeu."""
    path = root / 'data/map_pack/city/index.json'
    if path.is_file():
        index = json.loads(path.read_text())
    else:
        with zipfile.ZipFile(next((root / 'data/map_pack/city_archives').glob('city-sources-*.zip'))) as archive:
            index = json.loads(archive.read(next(n for n in archive.namelist() if n.endswith('/index.json') or n == 'index.json')))
    return {'-'.join(d['id'].split('-')[1:3]) for d in index['tiles']}


def plan(done):
    result = []
    for row in ROWS:
        for col in COLS:
            if 0 <= row < CITY_ROWS and 0 <= col < CITY_COLS and f'r{row:02d}-c{col:02d}' in done or not playable(cell(row, col)):
                continue
            result.append({'id': f'rg-r{row + 2:02d}-c{col:02d}', 'queryBbox': cell(row, col)})
    return result


def write(directory, stem, value):
    import world_sources as sources
    raw = value if isinstance(value, bytes) else sources.canonical(value)
    path = directory / f'{stem}-{sha(raw)[:16]}.json'
    if path.exists():
        if path.read_bytes() != raw:
            raise ValueError('fichier immuable différent : ' + path.name)
    else:
        sources.atomic_write(path, raw)
    return {'path': PREFIX + path.name, 'sha256': sha(raw), 'bytes': len(raw)}


def acquire_cell(tile, fetch, advertised, date, directory):
    import acquire_city_world as city
    import acquire_public_world as public
    import world_sources as sources
    try:
        providers, features, coverages, counts = [], [], [], {}
        for kind, layer in LAYERS.items():
            got = public.fetch_features(layer, tile['queryBbox'], fetch=fetch, advertised_layers=advertised)
            provider = sources.provenance(name='IGN BD TOPO — ' + layer, license=public.LICENSE, attribution='IGN — Géoplateforme',
                                          acquired_at=date, resource='ign-bdtopo', url=public.WFS, vertical_datum='NGF-IGN69')
            providers.append(provider)
            coverages.append(got['acquisitionCoverage'])
            counts[kind] = len(got['features'])
            if sum(counts.values()) > 3000:
                raise ValueError('combined partition exceeds the feature bound')
            if got['features']:
                features += city.normalize_collection(got, provider, BOUNDS)
        bundle = {'schemaVersion': 1, 'region': REGION, 'source': sources._source_summary(providers), 'sources': providers,
                  'features': features, 'queryBbox': tile['queryBbox'], 'coverages': coverages}
        raw = sources.canonical(bundle)
        if len(raw) > 8 * 1024 * 1024:
            raise ValueError('combined partition exceeds the byte bound')
    except ValueError as error:
        if not re.search('exceeds the (feature|vertex|byte|feature/vertex) b', str(error)) or tile['id'].count('-') >= 6:
            raise
        return [row for child in city.split(tile) for row in acquire_cell(child, fetch, advertised, date, directory)]
    boxes = [(f['properties']['kind'], sources.geometry_bbox(f['geometry'])) for f in features]
    def union(rows):
        rows = [tile['queryBbox'], *rows]
        return [min(b[0] for b in rows), min(b[1] for b in rows), max(b[2] for b in rows), max(b[3] for b in rows)]
    return [{'id': tile['id'], 'region': REGION, **write(directory, tile['id'], raw), 'bbox': union([b for _, b in boxes]),
             'queryBbox': tile['queryBbox'], 'renderBbox': union([b for k, b in boxes if k == 'building']),
             'counts': counts, 'coverages': coverages}]


def acquire(cache, directory, workers=4):
    import acquire_city_world as city
    import acquire_public_world as public
    import world_sources as sources
    fetch = city.Cache(cache / 'http')
    advertised = public.wfs_layers(fetch)
    for kind, layer in LAYERS.items():
        public.validate_feature_schema(kind, public.describe_feature_type(layer, fetch))
    date = min(r['acquiredAt'][:10] for r in fetch.receipts)
    cells, tiles = plan(city_queries()), []
    directory.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(workers) as pool:
        for number, rows in enumerate(pool.map(lambda t: acquire_cell(t, fetch, advertised, date, directory), cells), 1):
            tiles += rows
            print(number, len(cells), rows[0]['id'][:10], sum(r['counts']['buildings'] for r in rows), flush=True)
    tiles, shared = align(directory, tiles)
    unique = count_unique(directory, tiles)
    index = {'schemaVersion': 1, 'crs': 'EPSG:4326', 'region': REGION, 'bbox': BOUNDS,
             'coverage': {'complete': True, 'queryTileCount': len(cells), 'tileCount': len(tiles),
                          'method': 'Prolongement exact de la grille de Marseille ; chaque rectangle jouable absent de l’atlas communal est interrogé en entier',
                          'sharedWithCity': shared, 'uniqueBuildings': len(unique['building']), 'uniqueRoads': len(unique['road']),
                          'expandedBytes': sum(d['bytes'] for d in tiles)},
             'source': {'name': 'IGN BD TOPO', 'license': public.LICENSE, 'attribution': 'IGN — Géoplateforme', 'acquiredAt': date, 'url': public.WFS},
             'tiles': sorted(tiles, key=lambda d: d['id'])}
    sources.atomic_write(directory / 'index.json', sources.canonical(index))
    return index['coverage']


def align(directory, tiles, city=ROOT / 'data/map_pack/city'):
    """Identités stables. Le numéro de ligne WFS change à chaque édition de la
    BD TOPO : seul `cleabs` désigne durablement un objet. Un objet déjà livré
    avec Marseille est repris tel quel, pour qu'il n'existe qu'une fois."""
    import world_sources as sources
    known = {}
    for d in json.loads((city / 'index.json').read_text())['tiles']:
        for f in json.loads((city / Path(d['path']).name).read_text())['features']:
            known[f['properties']['kind'], f['properties']['cleabs']] = f
    shared, result = set(), []
    for d in tiles:
        old = directory / Path(d['path']).name
        bundle = json.loads(old.read_text())
        for i, f in enumerate(bundle['features']):
            p = f['properties']
            key = p['kind'], p['cleabs']
            if key in known:
                proof = {**p['provenance'], 'reusedFrom': 'atlas de Marseille, ' + known[key]['properties']['provenance']['acquiredAt'][:10]}
                bundle['features'][i] = {**known[key], 'properties': {**known[key]['properties'], 'provenance': proof}}
                shared.add(key)
            elif p['sourceId'] != p['cleabs']:
                f['id'], p['wfsId'], p['sourceId'] = p['cleabs'], p['sourceId'], p['cleabs']
        boxes = [(f['properties']['kind'], sources.geometry_bbox(f['geometry'])) for f in bundle['features']]
        def union(rows):
            rows = [d['queryBbox'], *rows]
            return [min(b[0] for b in rows), min(b[1] for b in rows), max(b[2] for b in rows), max(b[3] for b in rows)]
        row = {**d, **write(directory, d['id'], bundle), 'bbox': union([b for _, b in boxes]), 'renderBbox': union([b for k, b in boxes if k == 'building'])}
        if row['path'] != d['path']:
            old.unlink()
        result.append(row)
    return result, len(shared)


def count_unique(directory, tiles):
    """Un même objet vu par deux requêtes voisines doit être strictement identique."""
    unique = {'building': {}, 'road': {}}
    for d in tiles:
        for f in json.loads((directory / Path(d['path']).name).read_text())['features']:
            p = f['properties']
            print_ = sha(json.dumps([f['geometry'], {k: v for k, v in p.items() if k != 'provenance'}], sort_keys=True).encode())
            if unique[p['kind']].setdefault(p['sourceId'], print_) != print_:
                raise ValueError('objet modifié entre deux requêtes : ' + p['sourceId'])
    return unique


# --- Relief -----------------------------------------------------------------
STEP = 500  # intervalles par dalle


def terrain_shape():
    """Pas nominal de 5 m : une seule grille globale, nœuds de bord partagés."""
    lat = math.radians((BOUNDS[0] + BOUNDS[2]) / 2)
    q = 1 - 6.6943799901413165e-3 * math.sin(lat) ** 2
    width = math.radians(BOUNDS[3] - BOUNDS[1]) * 6378137 / math.sqrt(q) * math.cos(lat)
    height = math.radians(BOUNDS[2] - BOUNDS[0]) * 6378137 * (1 - 6.6943799901413165e-3) / q ** 1.5
    return math.ceil(width / 5), math.ceil(height / 5), width, height


def asc_header(path):
    with path.open('rb') as file:
        rows = [file.readline().decode().split() for _ in range(6)]
    h = {k.lower(): float(v) for k, v in rows}
    if h['cellsize'] != 5 or not {'xllcorner', 'yllcorner'} <= h.keys() and not {'xllcenter', 'yllcenter'} <= h.keys():
        raise ValueError('dalle RGE ALTI inattendue : ' + path.name)
    x = h['xllcenter'] if 'xllcenter' in h else h['xllcorner'] + 2.5
    y = h['yllcenter'] if 'yllcenter' in h else h['yllcorner'] + 2.5
    return x, y, int(h['ncols']), int(h['nrows']), h['nodata_value']


def mosaic(source):
    """Assemble les dalles natives qui touchent la région, sans rééchantillonner."""
    import numpy as np
    from pyproj import Transformer
    to = Transformer.from_crs('EPSG:4326', 'EPSG:2154', always_xy=True)
    edge = [to.transform(lon, lat) for lat in np.linspace(BOUNDS[0], BOUNDS[2], 50) for lon in np.linspace(BOUNDS[1], BOUNDS[3], 50)]
    x0, x1 = min(p[0] for p in edge) - 50, max(p[0] for p in edge) + 50
    y0, y1 = min(p[1] for p in edge) - 50, max(p[1] for p in edge) + 50
    used, grid, origin, conflicts = [], None, None, 0
    for path in sorted(source.rglob('*.asc')):
        if '_MNT_' not in path.name:
            continue
        x, y, nc, nr, nodata = asc_header(path)
        if x > x1 or x + nc * 5 < x0 or y > y1 or y + nr * 5 < y0:
            continue
        if grid is None:
            ox, oy = x + math.floor((x0 - x) / 5) * 5, y + math.ceil((y1 - y) / 5) * 5
            origin = (ox, oy)
            grid = np.full((math.ceil((oy - y0) / 5) + 1, math.ceil((x1 - ox) / 5) + 1), np.nan, 'float32')
        data = np.loadtxt(path, skiprows=6, dtype='float32')
        if data.shape != (nr, nc):
            raise ValueError('dalle tronquée : ' + path.name)
        data[(data == nodata) | (data <= -100) | (data >= 9000)] = np.nan
        c, r = (x - origin[0]) / 5, (origin[1] - (y + (nr - 1) * 5)) / 5
        if abs(c - round(c)) > 1e-6 or abs(r - round(r)) > 1e-6:
            raise ValueError('treillis décalé : ' + path.name)
        c, r = round(c), round(r)
        a, b = max(0, r), min(grid.shape[0], r + nr)
        e, f = max(0, c), min(grid.shape[1], c + nc)
        piece, target = data[a - r:b - r, e - c:f - c], grid[a:b, e:f]
        both = np.isfinite(piece) & np.isfinite(target)
        conflicts += int((np.abs(piece - target)[both] > .01).sum())
        target[np.isnan(target)] = piece[np.isnan(target)]
        used.append({'name': path.name, 'sha256': sha(path.read_bytes())})
    if not used:
        raise ValueError('aucune dalle RGE ALTI dans la région')
    return grid, origin, used, conflicts


def terrain(source, directory, archives, acquired):
    import numpy as np
    from pyproj import Transformer
    import world_sources as sources
    grid, (ox, oy), used, conflicts = mosaic(source)
    print('mosaïque', grid.shape, 'dalles', len(used), 'écarts entre départements', conflicts, flush=True)
    to = Transformer.from_crs('EPSG:4326', 'EPSG:2154', always_xy=True)
    nx, ny, width, height = terrain_shape()
    s, w, n, e = BOUNDS
    rows, empty = [], 0
    receipt = write(directory, 'boundary', {'role': 'reçu du relief', 'archives': archives, 'tiles': used, 'departmentConflicts': conflicts})
    for y in range(0, ny, STEP):
        for x in range(0, nx, STEP):
            x2, y2 = min(x + STEP, nx), min(y + STEP, ny)
            lats, lons = n - (n - s) * np.arange(y, y2 + 1) / ny, w + (e - w) * np.arange(x, x2 + 1) / nx
            box = [float(lats[-1]), float(lons[0]), float(lats[0]), float(lons[-1])]
            if box[0] >= CITY_BOUNDS[0] and box[1] >= CITY_BOUNDS[1] and box[2] <= CITY_BOUNDS[2] and box[3] <= CITY_BOUNDS[3]:
                continue  # déjà couvert par l'atlas communal
            if not playable(box):
                continue
            lon, lat = np.meshgrid(lons, lats)
            px, py = to.transform(lon, lat)
            u, v = (px - ox) / 5, (oy - py) / 5
            i, j = np.floor(u).astype(int), np.floor(v).astype(int)
            a, b = u - i, v - j
            z = grid[j, i] * (1 - a) * (1 - b) + grid[j, i + 1] * a * (1 - b) + grid[j + 1, i] * (1 - a) * b + grid[j + 1, i + 1] * a * b
            valid = np.isfinite(z)
            if not valid.any():
                empty += 1
                continue
            values = [round(float(q), 2) if ok else None for q, ok in zip(z.ravel(), valid.ravel())]
            count = int(valid.sum())
            tile = {'macro': 'enrichment:' + REGION + ':' + sha(f'{y}:{x}:{values}'.encode())[:16],
                    'width': len(lons), 'height': len(lats), 'bbox': box, 'rowOrder': 'north-to-south', 'values': values,
                    'sourceResource': 'ign_rge_alti_5m', 'verticalDatum': DATUM, 'validPoints': count, 'missingPoints': len(values) - count,
                    'provenance': {'source': 'IGN — RGE ALTI 2.0, dalles natives 5 m', 'resource': 'ign_rge_alti_5m', 'license': 'Licence Ouverte 2.0',
                                   'attribution': 'IGN — RGE ALTI', 'acquiredAt': acquired, 'inputCrs': 'EPSG:2154', 'inputSha256': receipt['sha256'],
                                   'verticalDatum': DATUM, 'resampled': True,
                                   'serviceSampling': {'method': 'bilinéaire depuis les centres natifs Lambert-93, quatre voisins valides requis', 'quantizationMeters': .01, 'nativeSpacingMeters': 5}}}
            rows.append({**write(directory, 'terrain', tile), 'macro': tile['macro'], 'bbox': box, 'width': len(lons), 'height': len(lats),
                         'validPoints': count, 'missingPoints': len(values) - count, 'globalWindow': [x, y, x2, y2]})
        print(y, ny, len(rows), flush=True)
    index = {'schemaVersion': 1, 'region': REGION, 'bbox': BOUNDS, 'globalShape': [nx + 1, ny + 1], 'spacingMeters': [width / nx, height / ny],
             'receipt': receipt, 'emptyTiles': empty, 'license': 'Licence Ouverte 2.0', 'attribution': 'IGN — RGE ALTI', 'tiles': rows}
    sources.atomic_write(directory / 'terrain-index.json', sources.canonical(index))
    return {'tiles': len(rows), 'empty': empty, 'bytes': sum(r['bytes'] for r in rows)}


# --- Contrôle, archives, restauration ----------------------------------------
def read(directory, d):
    name = Path(d['path']).name
    if d['path'] != PREFIX + name or not NAME.fullmatch(name) or not name.endswith(d['sha256'][:16] + '.json'):
        raise ValueError('chemin refusé : ' + str(d.get('path')))
    path = directory / name
    if path.is_symlink():
        raise ValueError('lien symbolique refusé')
    raw = path.read_bytes()
    if len(raw) != d['bytes'] or sha(raw) != d['sha256']:
        raise ValueError('empreinte différente : ' + name)
    return raw


def descriptors(directory):
    index = json.loads((directory / 'index.json').read_text())
    relief = json.loads((directory / 'terrain-index.json').read_text())
    return index, relief, [*index['tiles'], relief['receipt'], *relief['tiles']]


def audit(directory=DIRECTORY, deep=False):
    """Empreintes, plan complet et coutures ; `deep` relit aussi chaque objet."""
    directory = Path(directory)
    if not (directory / 'index.json').is_file():
        return {'present': False}
    index, relief, rows = descriptors(directory)
    if index['region'] != REGION or relief['region'] != REGION or not same(index['bbox'], BOUNDS) or not same(relief['bbox'], BOUNDS):
        raise ValueError('atlas régional incompatible')
    leaves = {d['id']: d for d in index['tiles']}
    if len(leaves) != len(index['tiles']) or index['coverage']['complete'] is not True:
        raise ValueError('atlas régional incomplet')
    def covered(tile):
        import acquire_city_world as city
        if tile['id'] in leaves:
            return same(leaves[tile['id']]['queryBbox'], tile['queryBbox'])
        return any(k.startswith(tile['id'] + '-') for k in leaves) and all(covered(c) for c in city.split(tile))
    if not all(covered(t) for t in plan(city_queries())):
        raise ValueError('rectangle régional manquant')
    with ThreadPoolExecutor(4) as pool:
        for d, raw in zip(rows, pool.map(lambda d: read(directory, d), rows)):
            if not deep or 'counts' not in d:
                continue
            bundle = json.loads(raw)
            kinds = [f['properties']['kind'] for f in bundle['features']]
            if bundle['region'] != REGION or bundle['coverages'] != d['coverages'] or {'buildings': kinds.count('building'), 'roads': kinds.count('road')} != d['counts']:
                raise ValueError('comptage différent : ' + d['id'])
    if deep:
        unique = count_unique(directory, index['tiles'])
        if [len(unique['building']), len(unique['road'])] != [index['coverage']['uniqueBuildings'], index['coverage']['uniqueRoads']]:
            raise ValueError('objets uniques différents du reçu')
        seams(directory, relief['tiles'])
    return {'present': True, 'valid': True, 'region': REGION, 'bbox': BOUNDS, 'coverage': index['coverage'], 'source': index['source'],
            'terrain': {'tiles': len(relief['tiles']), 'spacingMeters': relief['spacingMeters'], 'validPoints': sum(d['validPoints'] for d in relief['tiles'])}}


def seams(directory, tiles):
    """Les nœuds partagés de deux dalles voisines portent la même altitude."""
    edges, pairs = {}, 0
    for d in tiles:
        g = json.loads(read(directory, d))
        v, w = g['values'], g['width']
        x, y, x2, y2 = d['globalWindow']
        for key, line in (((x, y, 'h', x2), v[:w]), ((x, y2, 'h', x2), v[-w:]), ((x, y, 'v', y2), v[::w]), ((x2, y, 'v', y2), v[w - 1::w])):
            if key in edges:
                pairs += 1
                if edges[key] != line:
                    raise ValueError('couture de relief différente')
            else:
                edges[key] = line
    return pairs


def pack(directory=DIRECTORY, archives=ARCHIVES):
    audit(directory, True)
    names = ['index.json', 'terrain-index.json', *(Path(d['path']).name for d in descriptors(directory)[2])]
    archives.mkdir(parents=True, exist_ok=True)
    groups, size = [[]], 0
    with ProcessPoolExecutor(4) as pool:
        sizes = list(pool.map(_packed, [(directory, n) for n in names], chunksize=16))
    for name, length in zip(names, sizes):
        if size + length > ZIP_LIMIT:
            groups.append([])
            size = 0
        groups[-1].append(name)
        size += length
    rows = []
    for number, group in enumerate(groups):
        path = archives / f'region-{number}.zip.part'
        with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for name in group:
                archive.writestr(zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)), (directory / name).read_bytes(), zipfile.ZIP_DEFLATED, 9)
        digest = sha(path.read_bytes())
        final = archives / f'region-{number}-{digest[:16]}.zip'
        path.replace(final)
        rows.append({'file': final.name, 'sha256': digest, 'bytes': final.stat().st_size, 'members': len(group)})
    keep = {r['file'] for r in rows}
    for old in archives.glob('region-*.zip'):
        if old.name not in keep:
            old.unlink()
    (archives / 'manifest.json').write_text(json.dumps({'schemaVersion': 1, 'region': REGION, 'archives': rows}, indent=1) + '\n')
    return rows


def _packed(item):
    import zlib
    return len(zlib.compress((item[0] / item[1]).read_bytes(), 9))


def install(directory=DIRECTORY, archives=ARCHIVES):
    """Restaure sans réseau ; un atlas déjà valide n'est jamais réécrit."""
    directory, archives = Path(directory), Path(archives)
    if not (archives / 'manifest.json').is_file():
        return {'installed': False, 'reason': 'archive absente'}
    if (directory / 'index.json').is_file():
        return {'installed': False, 'reason': 'déjà présent', 'audit': audit(directory)}
    directory.mkdir(parents=True, exist_ok=True)
    indices = {}
    for row in json.loads((archives / 'manifest.json').read_text())['archives']:
        path = archives / Path(row['file']).name
        if path.stat().st_size != row['bytes'] or sha(path.read_bytes()) != row['sha256']:
            raise ValueError('archive régionale altérée : ' + path.name)
        with zipfile.ZipFile(path) as archive:
            for item in archive.infolist():
                raw = archive.read(item) if item.file_size <= 16 * 1024 * 1024 else None
                if raw is None or item.filename not in ('index.json', 'terrain-index.json') and (not NAME.fullmatch(item.filename) or sha(raw)[:16] != item.filename[-21:-5]):
                    raise ValueError('membre refusé : ' + item.filename)
                if item.filename in ('index.json', 'terrain-index.json'):
                    indices[item.filename] = raw
                else:
                    (directory / item.filename).write_bytes(raw)
    # L'index n'est publié qu'une fois toutes ses dalles écrites.
    (directory / 'terrain-index.json').write_bytes(indices['terrain-index.json'])
    (directory / 'index.json').write_bytes(indices['index.json'])
    return {'installed': True, 'audit': audit(directory)}


def main():
    sys.path.insert(0, str(Path(__file__).parent))
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', choices=['acquire', 'terrain', 'audit', 'pack', 'install'])
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--archive', action='append', default=[], help='nom=sha256 des archives IGN d’origine')
    parser.add_argument('--acquired', default=dt.date.today().isoformat())
    args = parser.parse_args()
    if args.command == 'acquire':
        result = acquire(args.cache, DIRECTORY)
    elif args.command == 'terrain':
        result = terrain(args.source, DIRECTORY, dict(a.split('=') for a in args.archive), args.acquired)
    elif args.command == 'audit':
        result = audit(DIRECTORY, True)
    else:
        result = {'pack': pack, 'install': install}[args.command]()
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
