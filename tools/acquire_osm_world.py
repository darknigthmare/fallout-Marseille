#!/usr/bin/env python3
"""Convert an OpenStreetMap extract into the local, hash-verified zone atlas.

Input: one or more .osm.pbf published by OpenStreetMap France (one per
department; an object present in two extracts is kept once).
Output: data/osm/index.json, one JSON per zoom 14 tile and one places file. Coordinates are the source values (1e-7 degree), never simplified.
Values the source does not hold (crossing width, facing of a lamp) are derived
from neighbouring source roads and listed under `derived` in the index.

  python3 tools/acquire_osm_world.py \\
      --extract bouches_du_rhone-latest.osm.pbf https://download.openstreetmap.fr/... 2026-12-15T03:39:42Z

Needs osmium and shapely. The game itself needs none of them.
"""
from collections import Counter, defaultdict
from pathlib import Path
import argparse
import hashlib
import json
import math
import re

ROOT = Path(__file__).resolve().parents[1]
BBOX = [43.125, 5.2287, 43.3911, 5.735]  # south, west, north, east: every game region
ZOOM = 14
POINTS = {
    ('natural', 'tree'): 'tree', ('highway', 'street_lamp'): 'lamp', ('highway', 'crossing'): 'crossing',
    ('highway', 'traffic_signals'): 'signals', ('highway', 'bus_stop'): 'bus', ('amenity', 'bench'): 'bench',
    ('amenity', 'waste_basket'): 'basket', ('amenity', 'recycling'): 'recycling', ('amenity', 'post_box'): 'postbox',
    ('emergency', 'fire_hydrant'): 'hydrant', ('barrier', 'bollard'): 'bollard', ('barrier', 'gate'): 'gate',
    ('amenity', 'drinking_water'): 'water_tap', ('amenity', 'fountain'): 'fountain', ('leisure', 'picnic_table'): 'picnic',
    ('power', 'tower'): 'tower', ('power', 'pole'): 'pole', ('man_made', 'crane'): 'crane',
    ('man_made', 'lighthouse'): 'lighthouse', ('man_made', 'mast'): 'mast', ('historic', 'wayside_cross'): 'cross'}
LINES = {
    ('barrier', 'wall'): 'wall', ('barrier', 'retaining_wall'): 'retaining_wall', ('barrier', 'city_wall'): 'city_wall',
    ('barrier', 'fence'): 'fence', ('barrier', 'hedge'): 'hedge', ('barrier', 'guard_rail'): 'guard_rail',
    ('railway', 'rail'): 'rail', ('railway', 'tram'): 'tram', ('railway', 'disused'): 'rail',
    ('man_made', 'pier'): 'pier', ('natural', 'tree_row'): 'tree_row'}
AREAS = {('man_made', 'pier'): 'pier', ('leisure', 'swimming_pool'): 'pool', ('natural', 'water'): 'water'}
for key, values in {
        'landuse': 'residential commercial retail industrial railway cemetery grass meadow farmland vineyard orchard '
                   'allotments forest brownfield construction quarry recreation_ground flowerbed military',
        'natural': 'beach sand bare_rock scree scrub wood heath grassland shingle',
        'leisure': 'park garden pitch playground track golf_course',
        'amenity': 'parking school grave_yard', 'place': 'square', 'highway': 'pedestrian', 'railway': 'platform'}.items():
    for value in values.split():
        AREAS[(key, value)] = value
KEEP = {'height', 'width', 'species', 'genus', 'leaf_type', 'diameter_crown', 'circumference', 'direction', 'lamp_mount',
        'support', 'shelter', 'crossing:markings', 'sport', 'surface', 'tunnel', 'bridge', 'layer', 'gauge', 'name',
        'intermittent', 'location', 'est_height', 'species:fr', 'taxon'}
ROAD_WIDTH = {'motorway': 10.5, 'trunk': 10.5, 'primary': 9, 'secondary': 8, 'tertiary': 7, 'residential': 5.5,
              'unclassified': 5.5, 'living_street': 5, 'service': 4, 'busway': 6.5, 'pedestrian': 5}


def tile_of(lon, lat):
    n = 1 << ZOOM
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


def tile_bounds(x, y):
    n = 1 << ZOOM

    def lat(row):
        return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * row / n))))
    return [lat(y + 1), x / n * 360 - 180, lat(y), (x + 1) / n * 360 - 180]


def pack(points):
    """Lossless 1e-7 degree integers: first absolute, then differences."""
    out, px, py = [], 0, 0
    for lon, lat in points:
        x, y = round(lon * 1e7), round(lat * 1e7)
        out += [x - px, y - py]
        px, py = x, y
    return out


def kind(tags, table):
    for key, value in tags.items():
        if (key, value) in table:
            return table[(key, value)]
    return None


def number(value):
    match = re.fullmatch(r'\s*(\d+(?:[.,]\d+)?)\s*m?\s*', value or '')
    return float(match[1].replace(',', '.')) if match else None


def read(paths):
    import osmium
    from shapely import wkb
    south, west, north, east = BBOX
    points, lines, areas, places, roads, seen = [], [], [], [], [], set()
    factory = osmium.geom.WKBFactory()

    def inside(lon, lat):
        return west <= lon <= east and south <= lat <= north

    def objects():
        for path in paths:
            for item in osmium.FileProcessor(str(path)).with_locations().with_areas().with_filter(osmium.filter.EmptyTagFilter()):
                yield item

    for item in objects():
        tags, sort = dict(item.tags), item.type_str()
        props = {k: v for k, v in tags.items() if k in KEEP}
        if sort == 'n':
            if not inside(item.location.lon, item.location.lat):
                continue
            if (sort, item.id) in seen:
                continue
            seen.add((sort, item.id))
            place = (item.location.lon, item.location.lat)
            name = kind(tags, POINTS)
            if name:
                points.append([name, item.id, place, props])
            if tags.get('place') in ('suburb', 'quarter', 'neighbourhood', 'village', 'town') and tags.get('name'):
                places.append({'id': f'n{item.id}', 'name': tags['name'], 'place': tags['place'], 'at': pack([place])})
        elif sort == 'w':
            nodes = [(n.location.lon, n.location.lat, n.ref) for n in item.nodes if n.location.valid()]
            if len(nodes) < 2 or not any(inside(n[0], n[1]) for n in nodes) or (sort, item.id) in seen:
                continue
            seen.add((sort, item.id))
            if tags.get('highway') in ROAD_WIDTH and tags.get('area') != 'yes':
                lanes = number(tags.get('lanes'))
                roads.append((nodes, number(tags.get('width')) or (lanes * 3.2 if lanes else ROAD_WIDTH[tags['highway']])))
            name = kind(tags, LINES)
            if name and tags.get('area') != 'yes' and not (name == 'pier' and item.is_closed()):
                lines.append([name, item.id, [n[:2] for n in nodes], props])
        elif sort == 'a':
            name = kind(tags, AREAS)
            naming = tags.get('place') in ('suburb', 'quarter', 'neighbourhood') and tags.get('name')
            if (not name and not naming) or (sort, item.id) in seen:
                continue
            try:
                shape = wkb.loads(factory.create_multipolygon(item), hex=True)
            except RuntimeError:
                continue
            a, b, c, d = shape.bounds
            if c < west or a > east or d < south or b > north:
                continue
            seen.add((sort, item.id))
            ident = ('w' if item.from_way() else 'r') + str(item.orig_id())
            if name:
                areas.append([name, ident, shape, props])
            if naming:
                places.append({'id': ident, 'name': tags['name'], 'place': tags['place'],
                               'rings': [[pack(r.coords) for r in [p.exterior, *p.interiors]] for p in shape.geoms]})
    return points, lines, areas, places, roads


def derive(points, roads):
    """Crossing axis and width, lamp facing: read from the source road they sit on."""
    from shapely import STRtree, LineString, Point
    by_node, scale = {}, math.cos(math.radians(43.26))
    for nodes, width in roads:
        for i, (lon, lat, ref) in enumerate(nodes):
            a, b = nodes[max(0, i - 1)], nodes[min(len(nodes) - 1, i + 1)]
            by_node.setdefault(ref, (math.degrees(math.atan2((b[0] - a[0]) * scale, b[1] - a[1])) % 180, width))
    shapes = [LineString([(n[0] * scale, n[1]) for n in nodes]) for nodes, _ in roads]
    tree = STRtree(shapes)
    for point in points:
        name, ref, (lon, lat), props = point
        if name == 'crossing' and ref in by_node:
            props['_axis'], props['_width'] = round(by_node[ref][0], 1), round(by_node[ref][1], 1)
        elif name in ('lamp', 'signals', 'bus', 'bench') and 'direction' not in props:
            here = Point(lon * scale, lat)
            near = tree.nearest(here)
            line = shapes[near]
            foot = line.interpolate(line.project(here))
            if 0 < here.distance(foot) * 110540 < 25:
                props['_face'] = round(math.degrees(math.atan2(foot.x - here.x, foot.y - here.y)) % 360)


def write(output, stem, raw):
    digest = hashlib.sha256(raw).hexdigest()
    name = f'{stem}-{digest[:16]}.json'
    (output / name).write_bytes(raw)
    return {'path': 'data/osm/' + name, 'sha256': digest, 'bytes': len(raw)}


def build(args):
    from shapely import box
    points, lines, areas, places, roads = read([Path(e[0]) for e in args.extract])
    derive(points, roads)
    tiles, counts = defaultdict(lambda: {'points': [], 'lines': [], 'areas': []}), Counter()
    x0, y1 = tile_of(BBOX[1], BBOX[0])
    x1, y0 = tile_of(BBOX[3], BBOX[2])
    for name, ref, place, props in points:
        tiles[tile_of(*place)]['points'].append([name, ref, *pack([place]), props])
        counts[name] += 1
    for name, ref, path, props in lines:
        for key in sorted({tile_of(*p) for p in path}):
            tiles[key]['lines'].append([name, ref, pack(path), props])
        counts['line:' + name] += 1
    overlap = .00004  # about 3 m: neighbouring cuts overlap, so no seam is painted
    for name, ref, shape, props in areas:
        a, b, c, d = shape.bounds
        (tx0, ty1), (tx1, ty0) = tile_of(a, b), tile_of(c, d)
        counts['area:' + name] += 1
        for x in range(max(x0, tx0), min(x1, tx1) + 1):
            for y in range(max(y0, ty0), min(y1, ty1) + 1):
                s, w, n, e = tile_bounds(x, y)
                cut = shape if a >= w and c <= e and b >= s and d <= n else shape.buffer(0).intersection(
                    box(w - overlap, s - overlap, e + overlap, n + overlap))
                for part in getattr(cut, 'geoms', [cut]):
                    if part.geom_type == 'Polygon' and part.area > 0:
                        tiles[(x, y)]['areas'].append([name, ref, [pack(r.coords) for r in [part.exterior, *part.interiors]], props])
    output = args.output
    output.mkdir(parents=True, exist_ok=True)
    for old in output.glob('*'):
        if re.fullmatch(r'(tile|places)-.*[0-9a-f]{16}\.json', old.name):
            old.unlink()

    def encode(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'), sort_keys=True).encode()
    records = []
    for (x, y), content in sorted(tiles.items()):
        if not (x0 <= x <= x1 and y0 <= y <= y1):
            continue
        for group in content.values():
            group.sort(key=lambda f: (f[0], str(f[1]), str(f[2])))
        raw = encode({'schemaVersion': 1, 'role': 'osm-tile', 'tile': {'z': ZOOM, 'x': x, 'y': y}, **content})
        records.append({'x': x, 'y': y, **write(output, f'tile-{x}-{y}', raw)})
    index = {
        'schemaVersion': 1, 'kind': 'osm-zones', 'crs': 'EPSG:4326', 'bbox': BBOX, 'zoom': ZOOM,
        'source': {'source': 'OpenStreetMap', 'license': 'ODbL 1.0', 'attribution': '© les contributeurs d’OpenStreetMap'},
        'extracts': [{'url': url, 'snapshot': snapshot, 'sha256': hashlib.sha256(Path(path).read_bytes()).hexdigest()}
                     for path, url, snapshot in args.extract],
        'encoding': 'Entiers de 1e-7 degré : premier point absolu, puis différences. Aucune simplification.',
        'derived': ['_axis et _width des passages : direction et largeur de la voie OSM qui les porte',
                    '_face des lampadaires, feux, arrêts et bancs sans direction : voie OSM la plus proche',
                    'découpe des surfaces aux tuiles, avec 3 m de recouvrement'],
        'counts': dict(sorted(counts.items())), 'tiles': records,
        'places': {**write(output, 'places', encode(sorted(places, key=lambda p: p['id']))), 'count': len(places)}}
    (output / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=1) + '\n')
    return {'tiles': len(records), 'bytes': sum(r['bytes'] for r in records), 'counts': index['counts']}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--extract', nargs=3, action='append', required=True, metavar=('PBF', 'URL', 'SNAPSHOT'))
    parser.add_argument('--output', type=Path, default=ROOT / 'data/osm')
    print(json.dumps(build(parser.parse_args()), ensure_ascii=False))


if __name__ == '__main__':
    main()
