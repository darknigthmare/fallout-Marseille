"""Fonctions pures de l'extraction OSM ; aucune dépendance ni réseau."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
import acquire_osm_world as osm


class OsmAcquisition(unittest.TestCase):
    def test_pack_keeps_source_precision(self):
        points = [(5.3799632, 43.3035119), (5.3799631, 43.3035121), (5.38, 43.30)]
        packed, x, y, back = osm.pack(points), 0, 0, []
        for i in range(0, len(packed), 2):
            x, y = x + packed[i], y + packed[i + 1]
            back.append((x / 1e7, y / 1e7))
        self.assertEqual(back, points)

    def test_tile_contains_its_point(self):
        x, y = osm.tile_of(5.3740, 43.2951)
        south, west, north, east = osm.tile_bounds(x, y)
        self.assertEqual((x, y), (8436, 6001))
        self.assertTrue(south < 43.2951 < north and west < 5.3740 < east)

    def test_tags(self):
        self.assertEqual(osm.kind({'power': 'tower'}, osm.POINTS), 'tower')
        self.assertIsNone(osm.kind({'power': 'plant'}, osm.POINTS))
        self.assertEqual(osm.number('3,5 m'), 3.5)
        self.assertIsNone(osm.number('10 ft'))

    def test_crossing_and_lamp_follow_the_source_road(self):
        try:
            import shapely  # noqa: F401
        except ImportError:
            self.skipTest('shapely absent')
        road = ([(5.0, 43.0, 1), (5.0, 43.001, 2), (5.0, 43.002, 3)], 6.0)
        points = [['crossing', 2, (5.0, 43.001), {}], ['lamp', 9, (5.0001, 43.001), {}], ['lamp', 8, (5.1, 43.001), {}]]
        osm.derive(points, [road])
        self.assertEqual((points[0][3]['_axis'], points[0][3]['_width']), (0.0, 6.0))
        self.assertEqual(points[1][3]['_face'], 270)
        self.assertEqual(points[2][3], {})


if __name__ == '__main__':
    unittest.main()
